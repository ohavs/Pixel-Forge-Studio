package com.ohav.pixelforge.wall

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

class TiltTest {
    private var at = 1L
    private val f = Tilt.Feel()
    /** Holds it for some seconds at these angles, in degrees, with a hand that trembles, and tells how many times it was drawn. */
    private fun hold(side: Double, back: Double, s: Double, shake: Double = .0): Int {
        val r = Random(5); return (0 until (s * 50).toInt()).count { at += 20_000_000; val a = Math.toRadians(side + (r.nextDouble() * 2 - 1) * shake); val b = Math.toRadians(back + (r.nextDouble() * 2 - 1) * shake); f.push((-9.8 * sin(a)).toFloat(), (9.8 * cos(a) * cos(b)).toFloat(), (9.8 * cos(a) * sin(b)).toFloat(), at) }
    }

    @Test fun aPhoneThatLiesStillDrawsNothing() { assertEquals(0, hold(0.0, 90.0, 20.0)); assertEquals("a hand trembles a little", 0, hold(0.0, 90.0, 20.0, .25)) }

    @Test fun itFollowsTheHandAndComesBackToRest() {
        hold(0.0, 40.0, 2.0); assertTrue(hold(12.0, 40.0, .5) > 10); assertTrue("to the side ${f.x}", f.x > .45f); assertTrue("and not down ${f.y}", abs(f.y) < .1f)
        hold(12.0, 40.0, 14.0); assertTrue("held like that it is the rest: ${f.x}", abs(f.x) < .05f); assertEquals("and draws no more", 0, hold(12.0, 40.0, 5.0))
        hold(12.0, 58.0, .5); assertTrue("back ${f.y}", f.y > .45f); hold(-60.0, 40.0, .6); assertTrue("never beyond its room", f.x in -1f..0f)
    }
}
