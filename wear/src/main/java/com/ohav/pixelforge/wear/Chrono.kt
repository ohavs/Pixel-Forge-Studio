package com.ohav.pixelforge.wear

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.VibratorManager
import android.util.Log
import androidx.wear.watchface.complications.data.ComplicationData
import androidx.wear.watchface.complications.data.ComplicationType
import androidx.wear.watchface.complications.data.PlainComplicationText
import androidx.wear.watchface.complications.data.RangedValueComplicationData
import androidx.wear.watchface.complications.datasource.ComplicationDataSourceService
import androidx.wear.watchface.complications.datasource.ComplicationDataSourceUpdateRequester
import androidx.wear.watchface.complications.datasource.ComplicationRequest
import java.time.Instant
import java.time.ZoneId

/**
 * The stopwatch behind the chronograph hands. A watch face cannot remember anything, so the time lives here and the face reads it as one number,
 * the way wff.js expects it: while it runs, the second of the day it began, up to [DAY]; standing still, the seconds it counted, up to [STILL].
 */
object Chrono {
    const val DAY = 86400f
    const val STILL = 100000f
    private const val LONGEST = 12 * 3600_000L // the hour counter has gone round once

    private fun prefs(c: Context) = c.getSharedPreferences("chrono", Context.MODE_PRIVATE)

    /** What the face is told: the number and its greatest value. */
    fun read(began: Long, counted: Long, zone: ZoneId = ZoneId.systemDefault()): Pair<Float, Float> =
        if (began > 0) Instant.ofEpochMilli(began - counted).atZone(zone).toLocalTime().let { (it.toNanoOfDay() / 1e9).toFloat().coerceIn(0f, DAY) } to DAY
        else (counted.coerceIn(0, LONGEST) / 1000f) to STILL

    fun now(c: Context) = prefs(c).let { read(it.getLong("began", 0), it.getLong("counted", 0)) }

    /** A sleeping watch draws once a minute, too seldom for a hand that counts seconds: for its first minute a running stopwatch keeps the screen from falling asleep by itself. */
    private fun light(c: Context, on: Boolean) = runCatching {
        val i = Intent(c, ChronoLight::class.java)
        if (on) c.startForegroundService(i) else c.startService(i.setAction("off")) // refused when it is not there, and then there is nothing to put out
    }.onFailure { if (on) Log.w("Chrono", "the screen is not kept on: $it") }

    fun press(c: Context, zero: Boolean, at: Long = System.currentTimeMillis()) {
        val p = prefs(c); val began = p.getLong("began", 0); val counted = p.getLong("counted", 0)
        val (b, n) = when {
            zero -> (if (began > 0) at else 0L) to 0L // set to zero on the run: it starts over
            began > 0 -> 0L to counted + (at - began).coerceAtLeast(0)
            else -> at to counted
        }
        light(c, b > 0)
        p.edit().putLong("began", b).putLong("counted", n).commit()
        for (s in listOf(ChronoService::class.java, ChronoZeroService::class.java)) ComplicationDataSourceUpdateRequester.create(c, ComponentName(c, s)).requestUpdateAll()
    }
}

/** Holds the screen for the first minute. A service, because Android stops everything else of an app that has nothing on the screen after ten seconds. */
class ChronoLight : Service() {
    private var lit: PowerManager.WakeLock? = null
    private val hand = Handler(Looper.getMainLooper())

    override fun onBind(i: Intent?) = null

    override fun onCreate() {
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("chrono", "סטופר", NotificationManager.IMPORTANCE_LOW))
        startForeground(7, Notification.Builder(this, "chrono").setSmallIcon(R.mipmap.rega).setContentTitle("הסטופר רץ").build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_SHORT_SERVICE)
    }

    @Suppress("DEPRECATION")
    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        hand.removeCallbacksAndMessages(null)
        if (i == null || i.action == "off") stopSelf()
        else {
            val l = lit ?: getSystemService(PowerManager::class.java).newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK, "rega:stopwatch").apply { setReferenceCounted(false) }.also { lit = it }
            l.acquire(MINUTE); hand.postDelayed({ stopSelf() }, MINUTE)
        }
        return START_NOT_STICKY
    }

    override fun onTimeout(id: Int) = stopSelf()

    override fun onDestroy() {
        hand.removeCallbacksAndMessages(null); lit?.takeIf { it.isHeld }?.release()
    }

    private companion object { const val MINUTE = 60_000L }
}

/** Two o'clock: start and stop. */
open class ChronoService : ComplicationDataSourceService() {
    protected open val zero = false

    override fun onComplicationRequest(request: ComplicationRequest, listener: ComplicationRequestListener) {
        listener.onComplicationData(if (request.complicationType == ComplicationType.RANGED_VALUE) data(Chrono.now(this)) else null)
    }

    override fun getPreviewData(type: ComplicationType): ComplicationData? = if (type == ComplicationType.RANGED_VALUE) data(0f to Chrono.STILL) else null

    private fun data(v: Pair<Float, Float>): ComplicationData {
        val tap = PendingIntent.getBroadcast(this, if (zero) 1 else 0, Intent(this, ChronoReceiver::class.java).setAction(if (zero) "zero" else "go"), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val name = PlainComplicationText.Builder(if (zero) "איפוס הסטופר" else "סטופר").build()
        return RangedValueComplicationData.Builder(v.first, 0f, v.second, name).setText(name).setTapAction(tap).build()
    }
}

/** Four o'clock: back to zero. */
class ChronoZeroService : ChronoService() {
    override val zero = true
}

class ChronoReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        Chrono.press(c, i.action == "zero")
        runCatching { c.getSystemService(VibratorManager::class.java).defaultVibrator.vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK)) }
    }
}
