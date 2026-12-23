package com.ohav.pixelforge.widget

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.location.LocationManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import kotlin.math.roundToInt

/** Weather for widgets, from Open-Meteo (free, no key). Only a location rounded to about 10 km leaves the phone. */
object Weather {
    /** [icon]: 0 sun, 1 partly cloudy, 2 cloud, 3 rain. */
    class Sky(val temp: Int, val high: Int, val low: Int, val rain: Int, val uv: Int, val icon: Int)

    private const val HOUR = 3_600_000L
    private fun prefs(c: Context) = c.getSharedPreferences("weather", Context.MODE_PRIVATE)

    fun saved(c: Context): Sky? = prefs(c).run {
        if (System.currentTimeMillis() - getLong("at", 0) > 4 * HOUR) return null
        Sky(getInt("temp", 0), getInt("high", 0), getInt("low", 0), getInt("rain", 0), getInt("uv", 0), getInt("icon", 1))
    }

    /** Remembers where the phone is while the app is open; widgets cannot ask for it in the background. */
    fun locate(c: Context): Boolean {
        if (c.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) return false
        val m = c.getSystemService(LocationManager::class.java)
        val l = m.allProviders.mapNotNull { runCatching { m.getLastKnownLocation(it) }.getOrNull() }.maxByOrNull { it.time }
        if (l != null) prefs(c).edit().putFloat("lat", (l.latitude * 10).roundToInt() / 10f).putFloat("lon", (l.longitude * 10).roundToInt() / 10f).apply()
        return l != null || prefs(c).contains("lat")
    }

    /** Fetches when the saved weather is getting old. Quietly keeps the old one when there is no network. */
    suspend fun refresh(c: Context): Boolean = withContext(Dispatchers.IO) {
        val p = prefs(c)
        val now = System.currentTimeMillis()
        if (!p.contains("lat") || now - p.getLong("at", 0) < HOUR * 3 / 4 || now - p.getLong("tried", 0) < HOUR / 12) return@withContext false
        p.edit().putLong("tried", now).apply()
        runCatching {
            val url = "https://api.open-meteo.com/v1/forecast?latitude=${p.getFloat("lat", 0f)}&longitude=${p.getFloat("lon", 0f)}" +
                "&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&forecast_days=1&timezone=auto"
            val http = (URL(url).openConnection() as HttpURLConnection).apply { connectTimeout = 6000; readTimeout = 6000 }
            val j = try { JSONObject(http.inputStream.bufferedReader().readText()) } finally { http.disconnect() }
            val cur = j.getJSONObject("current")
            val day = j.getJSONObject("daily")
            fun first(k: String) = day.getJSONArray(k).optDouble(0, 0.0).roundToInt()
            p.edit().putLong("at", now).putInt("temp", cur.getDouble("temperature_2m").roundToInt()).putInt("high", first("temperature_2m_max")).putInt("low", first("temperature_2m_min"))
                .putInt("rain", first("precipitation_probability_max")).putInt("uv", first("uv_index_max"))
                .putInt("icon", when (cur.getInt("weather_code")) { 0 -> 0; 1, 2 -> 1; 3, 45, 48 -> 2; else -> 3 }).apply()
        }.isSuccess
    }
}
