package com.ohav.pixelforge.widget

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.hardware.camera2.CameraManager
import android.os.Build
import android.os.Handler
import android.util.Log
import android.widget.Toast
import com.ohav.pixelforge.R
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

/** Holds the light of the camera on for as long as it is wanted. Every call turns it over; it ends when the light goes out, whoever put it out. */
class Torch : Service() {
    private val cameras by lazy { getSystemService(CameraManager::class.java) }
    private var lamp: String? = null
    private val ear = object : CameraManager.TorchCallback() {
        override fun onTorchModeChanged(id: String, on: Boolean) { if (id == lamp) { if (on && !burns) { burns = true; show() } else if (!on && burns) end() } }
        override fun onTorchModeUnavailable(id: String) { if (id == lamp && burns) end() }
    }

    override fun onBind(i: Intent?) = null

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        // the phone wants to see the notification before anything else, also when the light only goes out
        val note = note()
        if (Build.VERSION.SDK_INT >= 34) startForeground(NOTE, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE) else startForeground(NOTE, note)
        com.ohav.pixelforge.wall.Wall.took(this)
        val on = burns || Keys.torch(this)
        lamp = lamp ?: Keys.lamp(this)
        val l = lamp
        if (l == null || i == null) { end(); return START_NOT_STICKY }
        try {
            cameras.setTorchMode(l, !on)
            if (on) end() else cameras.registerTorchCallback(ear, Handler(mainLooper))
        } catch (e: Exception) {
            Log.w("Rega", "torch: ${e.message}")
            Toast.makeText(this, "המצלמה תפוסה עכשיו, ולכן הפנס לא נדלק", Toast.LENGTH_SHORT).show()
            end()
        }
        return START_NOT_STICKY
    }

    private fun end() {
        burns = false
        runCatching { cameras.unregisterTorchCallback(ear) }
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
        show()
    }

    override fun onDestroy() { burns = false; runCatching { cameras.unregisterTorchCallback(ear) }; super.onDestroy() }

    /** The widgets say what is on. */
    private fun show() { val c = applicationContext; CoroutineScope(Dispatchers.Default).launch { Widgets.updateKeys(c) } }

    private fun note(): Notification {
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(CHANNEL, "פנס", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
        val off = PendingIntent.getForegroundService(this, 0, Intent(this, Torch::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        return Notification.Builder(this, CHANNEL).setSmallIcon(R.drawable.rega_note).setContentTitle("הפנס דולק").setContentText("נגיעה מכבה אותו").setContentIntent(off).setOngoing(true).setShowWhen(false)
            .addAction(Notification.Action.Builder(null, "כיבוי", off).build()).build()
    }

    companion object {
        /** It was lit from here and is still on. */
        @Volatile var burns = false
            internal set
        private const val NOTE = 52
        private const val CHANNEL = "torch"
    }
}
