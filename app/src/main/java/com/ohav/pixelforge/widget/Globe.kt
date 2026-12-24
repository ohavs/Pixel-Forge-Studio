package com.ohav.pixelforge.widget

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import java.io.File
import java.time.LocalDateTime
import java.time.temporal.ChronoUnit
import java.util.stream.IntStream
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.asin
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * The Earth as it looks right now from high above the owner: the real sun, night with its city lights, air at the edge.
 * The same steps as globe() in tools/home/earth.py, which also makes the two maps.
 */
object Globe {
    private const val D = (PI / 180).toFloat()

    /** Where the sun stands overhead, in degrees (latitude, longitude); [t] is UTC. */
    fun sun(t: LocalDateTime): Pair<Float, Float> {
        val n = ChronoUnit.SECONDS.between(LocalDateTime.of(2000, 1, 1, 12, 0), t) / 86400.0
        val rad = PI / 180
        val g = (357.528 + .9856003 * n) % 360 * rad
        val q = (280.460 + .9856474 * n) % 360
        val l = (q + 1.915 * sin(g) + .020 * sin(2 * g)) * rad
        val e = 23.439 * rad
        val ra = atan2(cos(e) * sin(l), cos(l)) / rad
        val eot = (q - ra + 180).mod(360.0) - 180
        return (asin(sin(e) * sin(l)) / rad).toFloat() to ((180 - (t.hour * 15 + t.minute * .25) - eot + 180).mod(360.0) - 180).toFloat()
    }

    private class Map(f: File) {
        val w: Int
        val h: Int
        val px: IntArray
        init {
            val b = BitmapFactory.decodeFile(f.path, BitmapFactory.Options().apply { inPremultiplied = false })
            w = b.width; h = b.height; px = IntArray(w * h)
            b.getPixels(px, 0, w, 0, 0, w, h); b.recycle()
        }
        /** Between the four nearest points; adds red, green, blue and alpha (0..1) to [o]. */
        fun at(fx: Float, fy: Float, o: FloatArray) {
            val x0 = floor(fx).toInt(); val y0 = floor(fy).toInt(); val tx = fx - x0; val ty = fy - y0
            o.fill(0f)
            for (j in 0..1) for (i in 0..1) {
                val p = px[(y0 + j).coerceIn(0, h - 1) * w + (x0 + i).mod(w)]
                val k = (if (i == 0) 1 - tx else tx) * (if (j == 0) 1 - ty else ty) / 255f
                o[0] += (p shr 16 and 255) * k; o[1] += (p shr 8 and 255) * k; o[2] += (p and 255) * k; o[3] += (p ushr 24) * k
            }
        }
    }

    /** A picture of [w] x [h] pixels with the ball's middle at [cx], [cy] and radius [r]; the picture's own middle looks at [lat0], [lon0]. */
    fun draw(day: File, night: File, w: Int, h: Int, cx: Float, cy: Float, r: Float, lat0: Float, lon0: Float, t: LocalDateTime): Bitmap {
        val dm = Map(day); val nm = Map(night)
        val (slat, slon) = sun(t)
        val sa = sin(lat0 * D); val ca = cos(lat0 * D)
        val sx = cos(slat * D) * cos((slon - lon0) * D); val sy = cos(slat * D) * sin((slon - lon0) * D); val sz = sin(slat * D)
        val hx = sx + ca; val hz = sz + sa
        val hl = sqrt(hx * hx + sy * sy + hz * hz).coerceAtLeast(1e-3f)
        val out = IntArray(w * h)
        IntStream.range(0, h).parallel().forEach { y ->
            val a = FloatArray(4); val b = FloatArray(4); val c = FloatArray(3)
            for (x in 0 until w) {
                val u = (x + .5f - cx) / r; val v = (cy - y - .5f) / r
                val rr = sqrt(u * u + v * v)
                val ball = ((1 - rr) * r + .5f).coerceIn(0f, 1f)
                c.fill(0f)
                if (ball > 0) {
                    val z = sqrt((1 - rr * rr).coerceAtLeast(0f))
                    val px = z * ca - v * sa; val pz = z * sa + v * ca
                    val lat = asin(pz.coerceIn(-1f, 1f)); val lon = atan2(u, px) + lon0 * D
                    val up = px * sx + u * sy + pz * sz // height of the sun over that place
                    val fx = (lon / (2 * PI.toFloat()) + .5f) * dm.w - .5f; val fy = (.5f - lat / PI.toFloat()) * dm.h - .5f
                    dm.at(fx, fy, a); nm.at(fx, fy, b)
                    var k = ((up + .10f) / .22f).coerceIn(0f, 1f); k = k * k * (3 - 2 * k)
                    val light = k * (.30f + .85f * sqrt(up.coerceIn(0f, 1f)))
                    val warm = (1 - abs(up - .04f) / .13f).coerceIn(0f, 1f)
                    // the sun on the water, half way between the eye and the sun
                    val s = ((px * hx + u * sy + pz * hz) / hl).coerceIn(0f, 1f)
                    val s14 = pow14(s); val shine = (pow90(s, s14) * .55f + s14 * .10f) * ((1 - b[3]) * 2).coerceIn(0f, 1f) * k
                    // air: thicker towards the edge, blue by day
                    val air = ((up + .22f) / .5f).coerceIn(0f, 1f); val edge = (1 - z) * (1 - z) * (1 - z)
                    for (i in 0..2) {
                        val q = a[i] * light * (1 + warm * WARM[i]) + b[i] * (1 - k) + shine * SHINE[i]
                        c[i] = (q * (1 - edge * .45f * air) + edge * .95f * air * AIR[i]).coerceIn(0f, 1f) * ball
                    }
                }
                if (ball < 1) { // outside: the same light at the nearest point of the edge
                    val q = max(rr, 1e-6f); val ex = u / q; val ey = v / q
                    val eu = -ey * sa * sx + ex * sy + ey * ca * sz
                    val g = exp(-max(0f, rr - 1) * 26) * ((eu + .30f) / .6f).coerceIn(0f, 1f) * .62f * (1 - ball)
                    c[0] += g * .36f; c[1] += g * .64f; c[2] += g
                }
                out[y * w + x] = 255 shl 24 or (b8(c[0]) shl 16) or (b8(c[1]) shl 8) or b8(c[2])
            }
        }
        return Bitmap.createBitmap(out, w, h, Bitmap.Config.ARGB_8888)
    }

    private val WARM = floatArrayOf(.35f, -.02f, -.30f)
    private val SHINE = floatArrayOf(1f, .93f, .78f)
    private val AIR = floatArrayOf(.36f, .62f, 1f)
    private fun b8(v: Float) = min(255, (v * 255 + .5f).toInt())
    private fun pow14(s: Float): Float { val a = s * s; val b = a * a; return b * b * b * a }
    private fun pow90(s: Float, s14: Float): Float { val a = s14 * s14 * s14; val b = s * s; return a * a * b * b * b }
}
