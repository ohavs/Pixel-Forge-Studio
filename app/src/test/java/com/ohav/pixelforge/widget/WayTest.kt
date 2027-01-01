package com.ohav.pixelforge.widget

import android.app.Application
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Intent
import android.graphics.Rect
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import java.time.Duration

/** From a touch on a widget to the app it opens, also right after another one was left. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class WayTest {
    private val context = RuntimeEnvironment.getApplication()
    private val rega = "app:" + ComponentName(context, com.ohav.pixelforge.MainActivity::class.java).flattenToString()
    private fun idle(ms: Long) = shadowOf(android.os.Looper.getMainLooper()).idleFor(Duration.ofMillis(ms))
    private fun opened() = generateSequence { shadowOf(context).nextStartedActivity }.toList()
    private fun told() = shadowOf(context).broadcastIntents.lastOrNull { it.hasExtra("passed") }
    /** A finger on it, with what the home screen adds. */
    private fun touch(p: PendingIntent, more: Intent = Intent()) { Way().onReceive(context, Intent(shadowOf(p).savedIntent).apply { fillIn(more, 0) }) }
    private fun tel(n: Int) = Widgets.press(context, "go:tel:$n", "v1")!!
    private fun leave() { idle(5000); Way.home(context, false); Way.home(context, true); opened() }

    /** What is known since the last time anybody went home outlives a test. */
    @org.junit.Before
    fun fresh() { Way.forget(context) }

    /** Nothing of ours stands between a touch and what it opens: the home screen only tells us of it. */
    @Test
    fun noScreenInBetween() {
        for (a in listOf(rega, "go:tel:1", "ALARM", "SETTINGS", "FOLDER", "PAGE", "VIEW", "EDIT", "SONG:ASK", "ITEM:tel:1")) assertTrue(a, shadowOf(Widgets.press(context, a, "v1")!!).isBroadcastIntent)
        assertTrue(shadowOf(Way.list(context, "v1", false)).isBroadcastIntent && shadowOf(Vista.touch(context, 7, "v1", rega, true)).isBroadcastIntent)
        assertNull(Widgets.press(context, "app:no.such/app.Here", "v1"))
    }

    @Test
    fun itOpensWhatWasTouched() {
        touch(Widgets.press(context, rega, "v1")!!); opened().single().let { assertEquals(rega.substring(4), it.component!!.flattenToString()); assertTrue(Intent.CATEGORY_LAUNCHER in it.categories && it.flags and Intent.FLAG_ACTIVITY_NEW_TASK != 0) }
        touch(tel(5)); assertEquals("tel:5", opened().single().dataString)
        // what opens over the home screen grows out of the widget
        touch(Widgets.press(context, "FOLDER", "v1")!!, Intent().apply { sourceBounds = Rect(1, 2, 3, 4) })
        opened().single().let { assertEquals(FolderActivity::class.java.name, it.component!!.className); assertEquals("v1", it.getStringExtra("key")); assertEquals(Rect(1, 2, 3, 4), it.sourceBounds) }
        idle(5000); assertTrue(opened().isEmpty())
    }

    /** A line of a list brings along what it is, and nothing else that it brings is heard. */
    @Test
    fun theListOfAFolder() {
        val list = Way.list(context, "v1", false); assertTrue(shadowOf(list).flags and PendingIntent.FLAG_MUTABLE != 0)
        touch(list, Intent().putExtra(Way.ITEM, "tel:6")); assertEquals("tel:6", opened().single().dataString); assertNull(told())
        touch(list); assertEquals(FolderActivity::class.java.name, opened().single().component!!.className)
        touch(list, Intent().putExtra("way", "screen").putExtra("to", "intent:#Intent;action=x.Y;end").putExtra(Way.ITEM, "tel:7")); assertEquals("tel:7", opened().single().dataString)
        // a folder that learns is told what was opened
        touch(Way.list(context, "v1", true), Intent().putExtra(Way.ITEM, "tel:8")); assertEquals("tel:8", told()!!.getStringExtra(Way.ITEM))
    }

    /** A pane of glass learns where it stands on the way, whatever it does. */
    @Test
    fun whereAWidgetStands() {
        val at = Intent().apply { sourceBounds = Rect(10, 20, 30, 40) }
        touch(Vista.touch(context, 7, "v1", "go:tel:1", true), at); assertEquals("tel:1", opened().single().dataString); told()!!.let { assertEquals(7, it.getIntExtra("stand", 0)); assertEquals(Rect(10, 20, 30, 40), it.sourceBounds) }
        touch(Vista.touch(context, 7, "v1", "SONG:PLAY", true), at); assertTrue(opened().isEmpty()); idle(10); assertTrue(shadowOf(context).broadcastIntents.any { it.getStringExtra("song") == "PLAY" })
        touch(Vista.touch(context, 7, "v1", "app:no.such/app.Here", true), at); assertEquals("widget:v1", opened().single().getStringExtra("open"))
    }

    /** The phone may bring back what was just left, and tells nobody: right after going home it asks again, and only then. */
    @Test
    fun rightAfterGoingHome() {
        leave(); idle(300); touch(tel(1)); assertEquals(1, opened().size); idle(700); assertTrue(opened().isEmpty()); idle(400); assertEquals("tel:1", opened().single().dataString); idle(5000); assertTrue(opened().isEmpty())
        leave(); idle(1500); touch(tel(1)); assertEquals(1, opened().size); idle(5000); assertEquals(1, opened().size)
        leave(); idle(2100); touch(tel(1)); assertEquals(1, opened().size); idle(5000); assertTrue(opened().isEmpty())
    }

    /** Without our wallpaper nobody tells when somebody went home, but one app after another is known. */
    @Test
    fun withoutOurWallpaper() {
        fun app(n: String) = Way.screen(context, n, Intent(Intent.ACTION_MAIN).setComponent(ComponentName(n, "$n.Main")), "v1", false)
        touch(app("a.one")); assertEquals(1, opened().size); idle(5000); assertTrue(opened().isEmpty())
        touch(app("a.one")); assertEquals(1, opened().size); idle(5000); assertTrue(opened().isEmpty())
        touch(app("a.two")); assertEquals(1, opened().size); idle(650); assertTrue(opened().isEmpty()); idle(5000); assertEquals("a.two", opened().single().component!!.packageName)
    }

    @Test
    fun theLastTouchIsTheOneThatCounts() {
        leave(); idle(200); touch(tel(1)); opened(); idle(300); touch(tel(2)); idle(5000); assertTrue(opened().all { it.dataString == "tel:2" })
    }

    /** Whoever went home again wants nothing more of it. */
    @Test
    fun homeAgain() {
        leave(); idle(200); touch(tel(1)); opened(); idle(600); Way.home(context, false); Way.home(context, true); idle(5000); assertTrue(opened().isEmpty())
    }

    /** A journal of it, for a phone where it still happens. */
    @Test
    fun theTale() {
        leave(); idle(120); Way.finger(context, android.os.SystemClock.uptimeMillis()); idle(30); touch(tel(1)); idle(200); Way.home(context, false); idle(5000)
        var t = ""; for (i in 0 until 50) { t = Way.tales(context); if (t.isNotEmpty()) break; Thread.sleep(20) }
        assertTrue(t, Regex(""" · 0 home · 120 finger · 150 touch DIAL · 350 covered · 1300 again DIAL$""").containsMatchIn(t)); assertFalse("tel" in t)
    }
}
