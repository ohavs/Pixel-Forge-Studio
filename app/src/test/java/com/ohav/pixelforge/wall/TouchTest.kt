package com.ohav.pixelforge.wall

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The clock is at 400..600 of a screen of 1000×2000. */
class TouchTest {
    private val t = Touch(20f)
    private var n = 10_000L
    private fun tap(y: Float, after: Long = 1000, long: Long = 80): String? { n += after; t.down(500f, y, n); n += long; return t.up(502f, y + 3, n) { _, b -> if (b in 400f..600f) "time" else null } }
    private fun swipe(dx: Float, dy: Float, y: Float = 1000f) { n += 1000; t.down(500f, y, n); n += 150; assertNull(t.up(500f + dx, y + dy, n) { _, _ -> "time" }) }

    @Test fun aTouchOnTheClockIsMeantForIt() { assertEquals("time", tap(500f)); assertEquals("time", tap(500f)) }
    @Test fun twoTouchesPutThePhoneToSleep() { assertEquals("time", tap(500f)); assertNull(tap(500f, after = 120)) }
    @Test fun aDrawerTakesTouchesUntilItIsPutAway() {
        swipe(10f, -500f); assertNull(tap(500f)); assertNull(tap(500f)); swipe(5f, 500f); assertEquals("time", tap(500f))
        swipe(10f, -500f); n += 9000; assertEquals("time", tap(500f))
        swipe(10f, -500f); n += 500; t.down(500f, 1990f, n); t.cancel(2000); assertEquals("time", tap(500f))
    }
    @Test fun aFolderIsPutAwayByTheNextTouch() { assertNull(tap(1200f)); assertNull(tap(500f)); assertEquals("time", tap(500f)) }
    @Test fun aLongTouchOpensAMenu() { assertNull(tap(500f, long = 700)); assertNull(tap(500f)); assertEquals("time", tap(500f)) }
    @Test fun turningAPageChangesNothing() { swipe(-400f, 20f); assertEquals("time", tap(500f)) }
    @Test fun aHomeScreenThatSteppedBack() { t.back = true; assertNull(tap(500f)); t.back = false; n += 9000; assertEquals("time", tap(500f)) }
    /** It waits as long as an app of this phone takes to come, and no longer. */
    @Test fun learnsHowLongAnAppTakes() {
        val first = t.wait
        repeat(3) { tap(1200f); n += 800; t.seen(false, n); n += 3000; t.seen(true, n) }; assertEquals(940L, t.wait); assertEquals("time", tap(500f))
        repeat(12) { tap(1200f); n += 350; t.seen(false, n); n += 3000; t.seen(true, n) }; assertTrue("${t.wait}", t.wait < first)
        tap(500f); t.ours(); n += 1400; t.seen(false, n); assertTrue(t.wait < first)
    }
}
