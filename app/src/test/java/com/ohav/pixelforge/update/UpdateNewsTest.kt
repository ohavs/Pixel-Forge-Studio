package com.ohav.pixelforge.update

import android.Manifest
import android.app.Application
import android.app.NotificationManager
import android.app.job.JobScheduler
import com.ohav.pixelforge.BuildConfig
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** A new version is told once, only when it is new and the phone allows it, and the hourly look is set once. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class UpdateNewsTest {
    private val c: Application = RuntimeEnvironment.getApplication()
    private val notes = shadowOf(c.getSystemService(NotificationManager::class.java))
    private fun version(by: Int) = (BuildConfig.VERSION_CODE + by).let { Release("1.0.$it", it, "", 0, null) }

    @Test fun toldOnce() {
        UpdateNews.tell(c, version(1)); assertEquals("not allowed yet", 0, notes.size())
        assertTrue(UpdateNews.askNow(c)); assertFalse("asked once", UpdateNews.askNow(c))
        shadowOf(c).grantPermissions(Manifest.permission.POST_NOTIFICATIONS)
        UpdateNews.tell(c, version(0)); assertEquals("the same version is no news", 0, notes.size())
        UpdateNews.tell(c, version(1)); assertEquals(1, notes.size())
        val n = notes.allNotifications.single()
        assertEquals("update", shadowOf(n.contentIntent).savedIntent.getStringExtra("open"))
        assertEquals(NotificationManager.IMPORTANCE_HIGH, c.getSystemService(NotificationManager::class.java).getNotificationChannel(n.channelId).importance)
        c.getSystemService(NotificationManager::class.java).cancelAll()
        UpdateNews.tell(c, version(1)); assertEquals("told already", 0, notes.size())
        UpdateNews.tell(c, version(2)); assertEquals("a newer one is news again", 1, notes.size())
        UpdateNews.seen(c, version(2)); assertEquals("shown inside the app", 0, notes.size())
    }

    @Test fun looksEveryHour() {
        UpdateNews.start(c); UpdateNews.start(c)
        val job = c.getSystemService(JobScheduler::class.java).allPendingJobs.single()
        assertEquals(3_600_000L, job.intervalMillis); assertTrue(job.isPersisted)
    }
}
