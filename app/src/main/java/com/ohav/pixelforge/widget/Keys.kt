package com.ohav.pixelforge.widget

import android.app.PendingIntent
import android.app.SearchManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.net.Uri
import android.os.Vibrator
import android.provider.AlarmClock
import android.provider.CalendarContract
import android.provider.MediaStore
import android.provider.Settings
import android.speech.RecognizerIntent
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * The quick actions a widget can hold: what each opens or switches, which are on at this moment and which this phone has no answer to.
 * studio/keys.js names them and draws their signs. An action is its name, or its name and a number: TIMER:5.
 */
object Keys {
    val ALL = listOf("TORCH", "CAMERA", "SOUND", "TIMER", "WIFI", "NEWALARM", "SEARCH", "VOICE", "LENS", "NEWEVENT", "VIDEO", "BLUETOOTH", "VOLUME", "HOTSPOT")

    /** Every way to do it that is worth trying, the best one first. */
    internal fun ways(v: String): List<Intent> {
        val n = v.substringAfter(':', "").toIntOrNull()
        return when (v.substringBefore(':')) {
            "CAMERA" -> listOf(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA))
            "VIDEO" -> listOf(Intent(MediaStore.INTENT_ACTION_VIDEO_CAMERA))
            "SEARCH" -> listOf(Intent(SearchManager.INTENT_ACTION_GLOBAL_SEARCH), Intent(Intent.ACTION_WEB_SEARCH), Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com")))
            "VOICE" -> listOf(Intent(RecognizerIntent.ACTION_WEB_SEARCH), Intent(Intent.ACTION_VOICE_COMMAND))
            "LENS" -> listOf(Intent(Intent.ACTION_VIEW, Uri.parse("google://lens")), Intent(Intent.ACTION_VIEW, Uri.parse("googleapp://lens")))
            "TIMER" -> if (n == null) listOf(Intent(AlarmClock.ACTION_SET_TIMER), Intent(AlarmClock.ACTION_SHOW_TIMERS))
                else listOf(Intent(AlarmClock.ACTION_SET_TIMER).putExtra(AlarmClock.EXTRA_LENGTH, n * 60).putExtra(AlarmClock.EXTRA_SKIP_UI, true))
            "NEWALARM" -> listOf(Intent(AlarmClock.ACTION_SET_ALARM))
            "NEWEVENT" -> listOf(Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI))
            "WIFI" -> listOf(Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY), Intent(Settings.ACTION_WIFI_SETTINGS))
            "VOLUME", "SOUND" -> listOf(Intent(Settings.Panel.ACTION_VOLUME), Intent(Settings.ACTION_SOUND_SETTINGS))
            "BLUETOOTH" -> listOf(Intent(Settings.ACTION_BLUETOOTH_SETTINGS))
            "HOTSPOT" -> listOf(Intent("android.settings.TETHER_SETTINGS"), Intent(Settings.ACTION_WIRELESS_SETTINGS))
            else -> emptyList()
        }
    }

    fun target(c: Context, v: String): Intent? = ways(v).firstOrNull { c.packageManager.resolveActivity(it, 0) != null }?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    fun there(c: Context, v: String): Boolean = when (v.substringBefore(':')) {
        "TORCH" -> lamp(c) != null
        "SOUND" -> @Suppress("DEPRECATION") c.getSystemService(Vibrator::class.java)?.hasVibrator() == true
        else -> target(c, v) != null
    }

    fun lit(c: Context, v: String): Boolean = when (v) {
        "TORCH" -> torch(c)
        "SOUND" -> c.getSystemService(AudioManager::class.java).ringerMode == AudioManager.RINGER_MODE_NORMAL
        else -> false
    }

    /** What is turned on or off in its place. All the others open something. */
    fun flips(c: Context, v: String) = v == "TORCH" || v == "SOUND" && !hushed(c)

    /** For a touch on the home screen; null for what opens something. The torch lives in a service, or it would go out when the phone puts the app away. */
    fun press(c: Context, v: String, flags: Int): PendingIntent? = when {
        v == "TORCH" -> if (lamp(c) == null) null else PendingIntent.getForegroundService(c, 0, Intent(c, Torch::class.java), flags)
        flips(c, v) -> PendingIntent.getBroadcast(c, 0, Intent(c, WidgetTick::class.java).setAction("SOUND").putExtra("flip", true).addFlags(Intent.FLAG_RECEIVER_FOREGROUND), flags)
        else -> null
    }

    /** For a touch inside the app: true when it was done here, with nothing to open. */
    fun flip(c: Context, v: String): Boolean = when {
        v == "TORCH" -> runCatching { c.startForegroundService(Intent(c, Torch::class.java)) }.isSuccess
        v == "SOUND" && !hushed(c) -> ring(c)
        else -> false
    }

    /** Out of silence only the person can take the phone. */
    private fun hushed(c: Context) = c.getSystemService(AudioManager::class.java).ringerMode == AudioManager.RINGER_MODE_SILENT

    /** From ringing to vibrating and back. */
    fun ring(c: Context): Boolean = runCatching {
        c.getSystemService(AudioManager::class.java).run { ringerMode = if (ringerMode == AudioManager.RINGER_MODE_NORMAL) AudioManager.RINGER_MODE_VIBRATE else AudioManager.RINGER_MODE_NORMAL }
    }.isSuccess

    /** The camera that has a light, the one on the back before any other. */
    fun lamp(c: Context): String? = if (!c.packageManager.hasSystemFeature(PackageManager.FEATURE_CAMERA_FLASH)) null else runCatching {
        val m = c.getSystemService(CameraManager::class.java)
        val l = m.cameraIdList.map { it to m.getCameraCharacteristics(it) }.filter { it.second.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true }
        (l.firstOrNull { it.second.get(CameraCharacteristics.LENS_FACING) == CameraCharacteristics.LENS_FACING_BACK } ?: l.firstOrNull())?.first
    }.getOrNull()

    /** Is the light on, whoever turned it on. The phone tells it once to anybody who begins to listen. */
    fun torch(c: Context): Boolean {
        if (Torch.burns) return true
        val lamp = lamp(c) ?: return false
        var on = false
        val told = CountDownLatch(1)
        val ear = object : CameraManager.TorchCallback() {
            override fun onTorchModeChanged(id: String, now: Boolean) { if (id == lamp) { on = now; told.countDown() } }
            override fun onTorchModeUnavailable(id: String) { if (id == lamp) told.countDown() }
        }
        return runCatching {
            val m = c.getSystemService(CameraManager::class.java)
            m.registerTorchCallback({ it.run() }, ear)
            told.await(250, TimeUnit.MILLISECONDS)
            m.unregisterTorchCallback(ear)
            on
        }.getOrDefault(false)
    }
}
