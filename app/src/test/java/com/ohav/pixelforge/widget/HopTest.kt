package com.ohav.pixelforge.widget

import android.app.Application
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Intent
import org.json.JSONObject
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

/** From a widget to an app right after another one was left, when Android lets only the home screen open anything. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class HopTest {
    private val context = RuntimeEnvironment.getApplication()
    private val rega = "app:" + ComponentName(context, com.ohav.pixelforge.MainActivity::class.java).flattenToString()
    private fun vista(go: String) = Intent(context, VistaActivity::class.java).putExtra("go", go).putExtra("key", "v1")
    private fun idle(ms: Long) = shadowOf(android.os.Looper.getMainLooper()).idleFor(Duration.ofMillis(ms))

    /** Nobody says that it was refused: it is still in front, and asks again until it is not. */
    @Test
    fun itAsksUntilSomethingCame() {
        val c = Robolectric.buildActivity(VistaActivity::class.java, vista(rega)).create(); val s = shadowOf(c.get())
        assertEquals(Intent.ACTION_MAIN, s.nextStartedActivity.action); assertFalse(c.get().isFinishing)
        c.start().resume(); idle(150); assertNull(s.nextStartedActivity)
        idle(500); assertEquals(Intent.ACTION_MAIN, s.nextStartedActivity.action); assertEquals(Intent.ACTION_MAIN, s.nextStartedActivity.action)
        while (s.nextStartedActivity != null) Unit
        c.pause(); assertTrue(c.get().isFinishing); idle(5000); assertNull(s.nextStartedActivity)
    }

    @Test
    fun itDoesNotStayForever() {
        val c = Robolectric.buildActivity(VistaActivity::class.java, vista(rega)).setup(); idle(3100); assertTrue(c.get().isFinishing)
    }

    /** The next touch may come while it still waits with the one before. */
    @Test
    fun theLastTouchIsTheOneThatCounts() {
        val c = Robolectric.buildActivity(VistaActivity::class.java, vista("go:tel:1")).setup(); val s = shadowOf(c.get()); assertEquals("tel:1", s.nextStartedActivity.dataString)
        c.newIntent(vista("go:tel:2")); assertEquals("tel:2", s.nextStartedActivity.dataString); idle(250)
        generateSequence { s.nextStartedActivity }.forEach { assertEquals("tel:2", it.dataString) }
    }

    /** What is done without a screen leaves at once. */
    @Test
    fun nothingToWaitFor() { assertTrue(Robolectric.buildActivity(VistaActivity::class.java, vista("SONG:PLAY")).create().get().isFinishing) }

    /** The home screen opens the apps of a folder by itself; whatever the folder has to hear of passes through it. */
    @Test
    fun whatTheHomeScreenOpensByItself() {
        fun fold(more: String = "") = Folder(context, "v1", JSONObject("""{"bg":"#ffffff","ink":"#000000","l":[{"t":"app","v":"${rega.substring(4)}","n":"Rega"}]$more}"""), 10) { android.graphics.Typeface.DEFAULT }
        assertEquals(rega.substring(4), fold().straight(rega)!!.component!!.flattenToString())
        assertNull(fold(""","learn":1""").straight(rega)); assertNull(fold(""","lock":1""").straight(rega)); assertNull(fold().straight("tel:5")); assertNull(fold().straight("app:no.such/app.Here"))
        val each = shadowOf(Widgets.things(context, "v1"))
        // without these two the touch could not say which app it is
        assertTrue(each.flags and PendingIntent.FLAG_MUTABLE != 0 && each.flags and Intent.FILL_IN_COMPONENT != 0)
        // and the app is not told anything of ours
        assertNull(each.savedIntent.extras); assertEquals(FolderActivity::class.java.name, each.savedIntent.component!!.className)
    }
}
