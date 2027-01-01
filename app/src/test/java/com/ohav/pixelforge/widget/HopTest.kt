package com.ohav.pixelforge.widget

import android.content.Intent
import android.app.Application
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import java.time.Duration

/** From a widget to an app while the phone still puts the one before away. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class HopTest {
    private val context = RuntimeEnvironment.getApplication()
    private fun hop(go: String) = Robolectric.buildActivity(HopActivity::class.java, Intent(context, HopActivity::class.java).putExtra("go", go))
    private fun idle(ms: Long) = shadowOf(android.os.Looper.getMainLooper()).idleFor(Duration.ofMillis(ms))

    /** It asks at once, stays while nothing covers it, and once more when something does. */
    @Test
    fun anAppIsAskedForUntilItStands() {
        val c = hop("app:" + android.content.ComponentName(context, com.ohav.pixelforge.MainActivity::class.java).flattenToString()).create()
        val a = c.get(); val s = shadowOf(a)
        assertEquals(Intent.ACTION_MAIN, s.nextStartedActivity.action)
        assertFalse(a.isFinishing)
        c.start().resume(); idle(200); assertNull(s.nextStartedActivity)
        idle(300); assertEquals(Intent.ACTION_MAIN, s.nextStartedActivity.action)
        c.pause().stop()
        assertEquals(Intent.ACTION_MAIN, s.nextStartedActivity.action)
        assertTrue(a.isFinishing); idle(5000); assertNull(s.nextStartedActivity)
    }

    /** A site or a number would open twice. */
    @Test
    fun aPageIsAskedForOnce() {
        val c = hop("go:https://example.com").create(); val s = shadowOf(c.get())
        assertEquals(Intent.ACTION_VIEW, s.nextStartedActivity.action)
        c.start().resume().pause().stop(); assertNull(s.nextStartedActivity); assertTrue(c.get().isFinishing)
    }

    /** The next touch may come while it still waits with the one before. */
    @Test
    fun theLastTouchIsTheOneThatCounts() {
        val c = hop("go:tel:1").create().start().resume(); val s = shadowOf(c.get()); s.nextStartedActivity
        c.newIntent(Intent(context, HopActivity::class.java).putExtra("go", "go:tel:2"))
        assertEquals("tel:2", s.nextStartedActivity.dataString)
        c.pause().stop(); assertNull(s.nextStartedActivity); assertTrue(c.get().isFinishing)
    }

    @Test
    fun nothingToOpenLeavesNothingBehind() { assertTrue(hop("app:no.such/app.Here").create().get().isFinishing) }

    /** Only a widget that opens several apps takes this way, and only to another app. */
    @Test
    fun whoGoesThisWay() {
        fun at(a: String, many: Boolean) = shadowOf(Widgets.press(context, a, "k", many)).savedIntent.component?.className?.substringAfterLast('.')
        assertEquals("HopActivity", at("go:https://example.com", true)); assertNull(at("go:https://example.com", false))
        assertEquals("FolderActivity", at("FOLDER", true)); assertEquals("WidgetTick", at("SONG:PLAY", true)); assertEquals("MainActivity", at("EDIT", true))
        assertNull(Widgets.press(context, "app:no.such/app.Here", "k", true))
    }
}
