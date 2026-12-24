package com.ohav.pixelforge.wear

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.util.Log
import kotlinx.coroutines.runBlocking
import java.io.File
import kotlin.concurrent.thread

/**
 * A new version of this very app, come from the phone the way faces do. An app may replace itself without asking,
 * so nobody has to open the watch's developer settings again after the first installation.
 */
object Renewal {
    const val STATUS = "com.ohav.pixelforge.wear.RENEWED"

    /** Hands the file to the system but does not start yet: starting ends this process, and the phone should hear an answer first. */
    fun prepare(context: Context, apk: File): () -> Unit {
        val installer = context.packageManager.packageInstaller
        installer.mySessions.forEach { runCatching { installer.abandonSession(it.sessionId) } }
        val id = installer.createSession(PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
            setAppPackageName(context.packageName); setSize(apk.length()); setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        })
        installer.openSession(id).use { s -> s.openWrite("app", 0, apk.length()).use { o -> apk.inputStream().use { it.copyTo(o) }; s.fsync(o) } }
        return {
            val back = PendingIntent.getBroadcast(context, id, Intent(STATUS).setClass(context, RenewalReceiver::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE)
            installer.openSession(id).use { it.commit(back.intentSender) }
        }
    }
}

/** Hears how the installation went, and wakes up as the new version. */
class RenewalReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) { // the system may have put the bundled face back in our place
            val wait = goAsync()
            thread { runCatching { runBlocking { FacePusher.restore(context) } }.onFailure { Log.w("Rega", "face not restored", it) }.onSuccess { Log.i("Rega", "after the update: $it") }; wait.finish() }
            return
        }
        val status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, 99)
        Log.i("Rega", "renewal: $status ${intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)}")
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java)?.let { runCatching { context.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } }
    }
}
