package com.ohav.pixelforge.widget

import android.graphics.Bitmap
import android.graphics.Color
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cbrt
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin

/** The two hues the eye meets first in a picture, and how much of a colour there is in it. The same sums as PIC.hues and SONG.look of the studio. */
class Tones(val first: Double, val second: Double, val strength: Double) {
    /** A colour of a given lightness and strength in one of the two hues, as strong as a screen can show it. */
    fun of(light: Double, much: Double, which: Int, a: Double = 1.0): Int {
        val h = if (which == 0) first else second
        var c = much * strength
        while (true) {
            val x = c * cos(h); val y = c * sin(h)
            val l = (light + .3963377774 * x + .2158037573 * y).pow(3); val m = (light - .1055613458 * x - .0638541728 * y).pow(3); val s = (light - .0894841775 * x - 1.291485548 * y).pow(3)
            val v = doubleArrayOf(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s)
            if (c < .002 || v.all { it > -.002 && it < 1.002 }) return v.map { (255 * (if (it <= .0031308) 12.92 * it else 1.055 * it.pow(1 / 2.4) - .055).coerceIn(0.0, 1.0)).roundToInt() }.let { (r, g, b) -> Color.argb((a * 255).roundToInt(), r, g, b) }
            c *= .92
        }
    }

    companion object {
        /** Until there is a cover: the colours of the first sample. */
        val PLAIN = Tones(-.424, .437, .95)
        private val GREY = Tones(1.35, 1.35, .12)
        private const val SIDE = 48

        private fun line(v: Int) = (v / 255.0).let { if (it <= .04045) it / 12.92 else ((it + .055) / 1.055).pow(2.4) }

        /** How light a colour is, and where it lies between green and red and between blue and yellow. */
        private fun lab(p: Int): Triple<Double, Double, Double> {
            val r = line(Color.red(p)); val g = line(Color.green(p)); val u = line(Color.blue(p))
            val l = cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * u); val m = cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * u); val s = cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * u)
            return Triple(.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s)
        }

        /** The hue of one colour: a grey one stays nearly grey. */
        fun sees(p: Int): Tones = lab(p).let { (_, x, y) -> val h = atan2(y, x); Tones(h, h, min(1.0, .1 + hypot(x, y) * 7)) }

        fun see(b: Bitmap): Tones {
            val px = IntArray(SIDE * SIDE)
            Bitmap.createScaledBitmap(b, SIDE, SIDE, true).let { if (it.config == Bitmap.Config.HARDWARE) it.copy(Bitmap.Config.ARGB_8888, false) else it }.getPixels(px, 0, SIDE, 0, 0, SIDE, SIDE)
            val bins = Array(36) { DoubleArray(4) }
            var all = 0.0
            for (p in px) {
                val (light, x, y) = lab(p)
                val c = hypot(x, y)
                val w = c * c * if (light > .12 && light < .97) 1.0 else .2
                all += c
                bins[((atan2(y, x) / PI * 18 + 36) % 36).toInt()].let { it[0] += w; it[1] += x * w; it[2] += y * w; it[3] += c * w }
            }
            if (all / px.size < .012) return GREY
            fun near(i: Int, k: Int) = (-1..1).sumOf { bins[(i + it + 36) % 36][k] }
            val sum = DoubleArray(36) { near(it, 0) }
            val p = sum.indices.maxByOrNull { sum[it] }!!
            var q = -1
            for (i in sum.indices) { val far = abs(i - p).let { min(it, 36 - it) }; if (far >= 5 && sum[i] > sum[p] * .04 && (q < 0 || sum[i] > sum[q])) q = i }
            fun hue(i: Int) = atan2(near(i, 2), near(i, 1))
            return Tones(hue(p), if (q < 0) hue(p) + .9 else hue(q), min(1.0, .5 + near(p, 3) / near(p, 0).let { if (it == 0.0) 1.0 else it } * 3.4))
        }
    }
}
