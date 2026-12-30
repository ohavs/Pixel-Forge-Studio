package com.ohav.pixelforge.widget

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.os.CancellationSignal
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.LocalDateTime
import java.time.temporal.ChronoUnit
import kotlin.coroutines.resume
import kotlin.math.roundToInt

/** Weather for widgets, from Open-Meteo (free, no key). Only a location rounded to about 10 km leaves the phone. */
object Weather {
    class Day(val high: Int, val low: Int, val icon: Int)

    /** What the saved forecast says about [now]. Icons: 0 sun, 1 partly cloudy, 2 cloud, 3 rain. Pressure in hPa, sun times in minutes of the day. */
    class Sky(private val j: JSONObject, private val now: LocalDateTime) {
        private val start = LocalDateTime.parse(j.getJSONObject("hourly").getJSONArray("time").getString(0))
        private val at = ChronoUnit.HOURS.between(start, now).toInt()
        private val day = (at / 24).coerceIn(0, 6)
        private val fresh = ChronoUnit.MINUTES.between(LocalDateTime.parse(j.getJSONObject("current").getString("time")), now) in -20..100
        val valid = at >= 0 && at < 96

        private fun list(group: String, key: String, i: Int): Double? = j.optJSONObject(group)?.optJSONArray(key)?.let { a -> if (i in 0 until a.length() && !a.isNull(i)) a.getDouble(i) else null }
        private fun hourly(key: String, i: Int) = list("hourly", key, at + i)
        private fun daily(key: String) = list("daily", key, day)?.roundToInt()
        private fun current(key: String) = if (fresh) j.getJSONObject("current").optDouble(key).takeIf { !it.isNaN() } else null

        val temp get() = (current("temperature_2m") ?: hourly("temperature_2m", 0))?.roundToInt()
        val icon get() = icon((current("weather_code") ?: hourly("weather_code", 0))?.toInt() ?: 1)
        /** The same in more words, and with the night: sun, moon, partly, night, cloud, rain, storm, snow, fog. */
        val state: String get() {
            val m = now.hour * 60 + now.minute; val dark = m < (rise ?: 360) || m >= (set ?: 1140)
            return when ((current("weather_code") ?: hourly("weather_code", 0))?.toInt() ?: 1) { 0 -> if (dark) "moon" else "sun"; 1, 2 -> if (dark) "night" else "partly"; 3 -> "cloud"; 45, 48 -> "fog"; in 71..77, 85, 86 -> "snow"; in 95..99 -> "storm"; else -> "rain" }
        }
        val press get() = current("pressure_msl") ?: hourly("pressure_msl", 0)
        /** The pressure three hours ago, for the hand one sets by hand on a real barometer. */
        val pressBefore get() = hourly("pressure_msl", -3) ?: press
        val high get() = daily("temperature_2m_max")
        val low get() = daily("temperature_2m_min")
        val rain get() = daily("precipitation_probability_max")
        val uv get() = daily("uv_index_max")
        val wind get() = current("wind_speed_10m")?.roundToInt()
        val damp get() = current("relative_humidity_2m")?.roundToInt()
        fun wet(i: Int) = hourly("precipitation_probability", i)?.roundToInt()
        fun hour(i: Int) = if (i == 0) temp else hourly("temperature_2m", i)?.roundToInt()
        fun hourIcon(i: Int) = icon(hourly("weather_code", i)?.toInt() ?: 1)
        fun day(i: Int): Day? {
            val hi = list("daily", "temperature_2m_max", day + i) ?: return null
            val lo = list("daily", "temperature_2m_min", day + i) ?: return null
            return Day(hi.roundToInt(), lo.roundToInt(), icon(list("daily", "weather_code", day + i)?.toInt() ?: 1))
        }

        private fun sun(key: String) = j.optJSONObject("daily")?.optJSONArray(key)?.optString(day)?.takeIf { it.length > 15 }?.let { LocalDateTime.parse(it) }?.let { it.hour * 60 + it.minute }
        val rise get() = sun("sunrise")
        val set get() = sun("sunset")
    }

    private fun icon(code: Int) = when (code) { 0 -> 0; 1, 2 -> 1; 3, 45, 48 -> 2; else -> 3 }

    private const val HOUR = 3_600_000L
    /** The wallpaper lives in a process of its own and reads the same file, so it is looked at again whenever the other one wrote. */
    @Suppress("DEPRECATION")
    private fun prefs(c: Context) = c.getSharedPreferences("weather", Context.MODE_MULTI_PROCESS)

    fun saved(c: Context, now: LocalDateTime = LocalDateTime.now()): Sky? = runCatching { prefs(c).getString("sky", null)?.let { Sky(JSONObject(it), now) }?.takeIf { it.valid } }.getOrNull()

    /** Remembers where the phone is while the app is open; widgets cannot ask for it in the background. */
    suspend fun locate(c: Context): Boolean {
        if (c.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) return false
        val m = c.getSystemService(LocationManager::class.java)
        // a phone that nobody asked lately does not remember: then look now, for a few seconds
        val l = m.allProviders.mapNotNull { runCatching { m.getLastKnownLocation(it) }.getOrNull() }.maxByOrNull { it.time } ?: if (prefs(c).contains("lat")) null else look(m)
        if (l != null) prefs(c).edit().putFloat("lat", (l.latitude * 10).roundToInt() / 10f).putFloat("lon", (l.longitude * 10).roundToInt() / 10f).apply()
        return l != null || prefs(c).contains("lat")
    }

    @SuppressLint("MissingPermission")
    private suspend fun look(m: LocationManager): Location? {
        val by = listOf(LocationManager.FUSED_PROVIDER, LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER).firstOrNull { runCatching { m.isProviderEnabled(it) }.getOrDefault(false) } ?: return null
        return withTimeoutOrNull(8000) {
            suspendCancellableCoroutine { k ->
                val stop = CancellationSignal()
                k.invokeOnCancellation { stop.cancel() }
                runCatching { m.getCurrentLocation(by, stop, Runnable::run) { if (k.isActive) k.resume(it) } }.onFailure { if (k.isActive) k.resume(null) }
            }
        }
    }

    /** Where the phone was last seen, rounded; null when it never told. */
    fun place(c: Context): Pair<Float, Float>? = prefs(c).let { if (it.contains("lat")) it.getFloat("lat", 0f) to it.getFloat("lon", 0f) else null }

    /** Fetches when the saved weather is getting old. Quietly keeps the old one when there is no network. */
    suspend fun refresh(c: Context): Boolean = withContext(Dispatchers.IO) {
        val p = prefs(c)
        val now = System.currentTimeMillis()
        if (!p.contains("lat") || p.contains("sky") && now - p.getLong("at", 0) < HOUR * 3 / 4 || now - p.getLong("tried", 0) < HOUR / 12) return@withContext false
        p.edit().putLong("tried", now).apply()
        runCatching {
            val url = "https://api.open-meteo.com/v1/forecast?latitude=${p.getFloat("lat", 0f)}&longitude=${p.getFloat("lon", 0f)}" +
                "&current=temperature_2m,weather_code,pressure_msl,wind_speed_10m,relative_humidity_2m&hourly=temperature_2m,weather_code,pressure_msl,precipitation_probability" +
                "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,weather_code,sunrise,sunset&forecast_days=7&timezone=auto"
            val http = (URL(url).openConnection() as HttpURLConnection).apply { connectTimeout = 6000; readTimeout = 6000 }
            val text = try { http.inputStream.bufferedReader().readText() } finally { http.disconnect() }
            Sky(JSONObject(text), LocalDateTime.now()) // must read well before it replaces the one we have
            p.edit().putLong("at", now).putString("sky", text).apply()
        }.isSuccess
    }
}
