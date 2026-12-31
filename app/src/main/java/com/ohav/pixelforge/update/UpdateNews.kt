package com.ohav.pixelforge.update

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.util.Log
import com.ohav.pixelforge.BuildConfig
import com.ohav.pixelforge.MainActivity
import com.ohav.pixelforge.R
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

/**
 * Looks for a new version once an hour, also while the app is closed, and says so in a notification that drops onto the screen.
 * Every version is told once. Without a network or an answer it stays quiet and looks again an hour later.
 */
class UpdateNews : JobService() {
    private var work: Job? = null

    override fun onStartJob(p: JobParameters): Boolean {
        work = CoroutineScope(Dispatchers.IO).launch {
            val r = try { UpdateManager.latest(applicationContext) } catch (e: CancellationException) { throw e } catch (e: Exception) { Log.w("Rega", "no news: ${e.message}"); null }
            if (r != null) tell(applicationContext, r)
            jobFinished(p, false)
        }
        return true
    }

    override fun onStopJob(p: JobParameters): Boolean { work?.cancel(); return false }

    companion object {
        const val JOB = 41
        private const val NOTE = 41
        private const val CHANNEL = "updates"
        private const val HOUR = 3_600_000L

        private fun prefs(c: Context) = c.getSharedPreferences("news", Context.MODE_PRIVATE)
        private fun notes(c: Context) = c.getSystemService(NotificationManager::class.java)

        /** Sets the hourly look, which also lives through restarts of the phone, and takes away the news of a version that is already here. */
        fun start(c: Context) {
            if (prefs(c).getInt("told", 0) <= BuildConfig.VERSION_CODE) notes(c).cancel(NOTE)
            val jobs = c.getSystemService(JobScheduler::class.java)
            if (jobs.getPendingJob(JOB)?.intervalMillis == HOUR) return
            jobs.schedule(JobInfo.Builder(JOB, ComponentName(c, UpdateNews::class.java)).setPeriodic(HOUR).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build())
        }

        fun allowed(c: Context) = Build.VERSION.SDK_INT < 33 || c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

        /** True the first time only: the phone's question about notifications is asked once. */
        fun askNow(c: Context): Boolean = !allowed(c) && !prefs(c).getBoolean("asked", false) && prefs(c).edit().putBoolean("asked", true).commit()

        /** The app itself has shown this version, so the notification has nothing to add. */
        fun seen(c: Context, r: Release) { prefs(c).edit().putInt("told", r.versionCode).apply(); notes(c).cancel(NOTE) }

        fun tell(c: Context, r: Release) {
            if (!UpdateManager.isNewer(r) || !allowed(c) || prefs(c).getInt("told", 0) >= r.versionCode) return
            say(c, c.getString(R.string.news_title, r.versionName), c.getString(R.string.news_text), Intent(c, MainActivity::class.java).putExtra("open", "update"))
            prefs(c).edit().putInt("told", r.versionCode).apply()
        }

        /** An update that asks nothing closes the app and leaves no button to open it again: it is remembered here, and [came] tells when the new version is in place. */
        fun going(c: Context, on: Boolean) { prefs(c).edit().putBoolean("going", on).commit() }

        fun came(c: Context) {
            if (!prefs(c).getBoolean("going", false)) return
            going(c, false)
            if (allowed(c)) say(c, c.getString(R.string.news_came, BuildConfig.VERSION_NAME), c.getString(R.string.news_open), Intent(c, MainActivity::class.java))
        }

        // high: it comes down over whatever is on the screen
        private fun say(c: Context, title: String, text: String, to: Intent) {
            notes(c).createNotificationChannel(NotificationChannel(CHANNEL, c.getString(R.string.news_channel), NotificationManager.IMPORTANCE_HIGH))
            val open = PendingIntent.getActivity(c, NOTE, to.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            notes(c).notify(NOTE, Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.rega_note).setColor(0xFFFF5A2A.toInt())
                .setContentTitle(title).setContentText(text)
                .setCategory(Notification.CATEGORY_RECOMMENDATION).setContentIntent(open).setAutoCancel(true).build())
        }
    }
}
