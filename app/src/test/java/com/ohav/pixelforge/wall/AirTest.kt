package com.ohav.pixelforge.wall

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** What of the weather is drawn, and that it comes to rest: a wallpaper that never stands still empties the battery. */
class AirTest {
    @Test fun aClearSkyChangesNothing() { for (s in listOf("sun", "moon", null, "what")) for (sun in listOf(true, false)) assertNull(s, Air.kind(s, sun)) }

    @Test fun someCloudsAreForAPaintedSkyAlone() { for (s in listOf("partly", "night")) { assertEquals("partly", Air.kind(s, true)); assertNull(Air.kind(s, false)) } }

    @Test fun everyOtherWeatherIsDrawn() { for (s in listOf("cloud", "rain", "storm", "snow", "fog")) for (sun in listOf(true, false)) assertEquals(s, Air.kind(s, sun)) }

    @Test fun itFallsSlowsDownAndRests() {
        var was = 0f; var step = 0f
        for (i in 1..1500) { val t = Air.time(i / 100f); val d = t - was; assertTrue("never back, at $i", d >= 0); if (i > 1) assertTrue("no jerk at $i: $step, $d", d <= step + .0005f && step - d < .001f); step = d; was = t }
        assertEquals("at rest", Air.time(Air.ALL), Air.time(3600f), 0f); assertEquals(0f, Air.calm(1f), 0f); assertEquals(1f, Air.calm(Air.ALL), 0f)
    }
}
