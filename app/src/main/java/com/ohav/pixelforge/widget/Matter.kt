package com.ohav.pixelforge.widget

import android.graphics.Bitmap
import android.graphics.Color
import android.util.LruCache
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * Widgets made of a material: what stands out is drawn first as a mask ([Vec]), and then every point of the picture is reckoned out of it. The same sums as studio/matter.js,
 * once for every picture that is really new: a new hour, another size, or the sun ten minutes further. What is soft by itself is reckoned at half the size.
 */
object Matter {
    /** One unit of the sketches (368 across a wide one) in the units of the widgets (900 across). */
    private const val U = 900f / 368
    private val kept = object : LruCache<Long, Bitmap>(16 shl 20) { override fun sizeOf(key: Long, value: Bitmap) = value.byteCount }

    /** What a material asks for besides the mask: its kind, the colours of the wall and of the shadow, and how far things stand out. */
    data class Of(val kind: String, val wall: Int, val dark: Int, val far: Float)

    /** The picture of a [mask], [q] points to a unit. The mask is not needed any more afterwards. */
    fun picture(mask: Bitmap, q: Float, of: Of, sun: Sun): Bitmap {
        val w = mask.width; val h = mask.height; val a = IntArray(w * h); mask.getPixels(a, 0, w, 0, 0, w, h); mask.recycle()
        var key = 5381L; for (i in a.indices) { a[i] = a[i] ushr 24; key = key * 33 + a[i] }
        key = ((key * 31 + w) * 31 + of.hashCode()) * 31 + sun.hashCode()
        kept[key]?.let { return it }
        shade(a, w, h, q, of, sun)
        return Bitmap.createBitmap(a, w, h, Bitmap.Config.ARGB_8888).also { kept.put(key, it) }
    }

    /** Where the sun stands: the way of the shadow, its length, how warm it is, how much of it is the moon, and how deep the shadow is while the one takes the place of the other. */
    data class Sun(val dx: Float, val dy: Float, val len: Float, val warm: Float, val moon: Float, val force: Float) {
        companion object {
            fun at(now: Double, rise: Double, set: Double): Sun {
                val t = floor(now / 10) * 10; val moon = ((max(rise - t, t - set) + 20) / 40).coerceIn(0.0, 1.0); val day = ((t - rise) / max(1.0, set - rise)).coerceIn(0.0, 1.0); val up = sin(day * PI); val night = moon > .5
                return Sun(if (night) .8f else (1 - 2 * day).toFloat(), .62f, if (night) 20f else (44 - 31 * up).toFloat(), (1 - up).toFloat(), moon.toFloat(), (.3 + .7 * abs(2 * moon - 1)).toFloat())
            }
        }
    }

    /** Smooth noise, the same on both sides. A row at a time: where every point falls among the knots is reckoned once. */
    private val table by lazy { FloatArray(4096).also { r -> var s = 3; for (i in r.indices) { s += 0x6d2b79f5; var t = (s xor (s ushr 15)) * (1 or s); t = (t + (t xor (t ushr 7)) * (61 or t)) xor t; r[i] = ((t xor (t ushr 14)).toLong() and 0xffffffffL) / 4294967296f } } }
    private class Noise(w: Int, private val k: Float) {
        private val p = IntArray(w); private val n = IntArray(w); private val u = FloatArray(w)
        init { for (x in 0 until w) { val v = x * k; val i = floor(v).toInt(); val f = v - i; p[x] = (i and 63) * 64; n[x] = ((i + 1) and 63) * 64; u[x] = f * f * (3 - 2 * f) } }
        fun row(y: Int, out: FloatArray) { val t = table; val q = y * k; val i = floor(q).toInt(); val f = q - i; val v = f * f * (3 - 2 * f); val c = i and 63; val d = (i + 1) and 63
            for (x in out.indices) { val a = p[x]; val b = n[x]; val g = u[x]; val up = t[a + c] + (t[b + c] - t[a + c]) * g; out[x] = up + (t[a + d] + (t[b + d] - t[a + d]) * g - up) * v } }
    }

    /** Two box passes, as near to a soft lens as the eye can tell. */
    private fun blur(a: FloatArray, w: Int, h: Int, radius: Float): FloatArray {
        val r = max(1, radius.roundToInt()); val m = 1f / (2 * r + 1); var s = a; val t = FloatArray(a.size); val o = FloatArray(a.size); val sum = FloatArray(w)
        repeat(2) {
            for (y in 0 until h) { val b = y * w; var v = 0f; for (i in -r..r) v += s[b + i.coerceIn(0, w - 1)]; for (x in 0 until w) { t[b + x] = v * m; v += s[b + min(w - 1, x + r + 1)] - s[b + max(0, x - r)] } }
            // down the columns, all of them together: a row lies in one piece in the memory
            sum.fill(0f); for (i in -r..r) { val b = i.coerceIn(0, h - 1) * w; for (x in 0 until w) sum[x] += t[b + x] }
            for (y in 0 until h) { val b = y * w; val i = min(h - 1, y + r + 1) * w; val u = max(0, y - r) * w; for (x in 0 until w) { o[b + x] = sum[x] * m; sum[x] += t[i + x] - t[u + x] } }
            s = o
        }
        return o
    }

    /** What a thing covers when it is drawn along a way: every copy doubles the last. The way always goes down, and to one of the sides. */
    private fun sweep(t: FloatArray, w: Int, h: Int, ux: Float, uy: Float, long: Float) {
        var r = 1f
        while (r < long) {
            val e = min(r, long - r + 1); val sx = (ux * e).roundToInt(); val sy = (uy * e).roundToInt()
            if (sx != 0 || sy != 0) for (y in h - 1 downTo sy) { val b = y * w; val f = (y - sy) * w - sx
                if (sx > 0) for (x in w - 1 downTo sx) { val v = t[f + x]; if (v > t[b + x]) t[b + x] = v } else for (x in 0 until w + sx) { val v = t[f + x]; if (v > t[b + x]) t[b + x] = v } }
            r *= 2
        }
    }

    private fun rgb(c: Int) = floatArrayOf(Color.red(c).toFloat(), Color.green(c).toFloat(), Color.blue(c).toFloat())
    private fun mix(a: FloatArray, b: FloatArray, t: Float) = FloatArray(3) { a[it] + (b[it] - a[it]) * t }
    private fun of(r: Int, g: Int, b: Int) = floatArrayOf(r.toFloat(), g.toFloat(), b.toFloat())

    /** A smooth wall and what stands out of it, told by its shadow. [a] holds the mask, 0 to 255, and then the colours. */
    private fun shade(a: IntArray, w: Int, h: Int, q: Float, n: Of, s: Sun) {
        val g = q * U; val base = mix(mix(rgb(n.wall), of(250, 196, 150), s.warm * .38f), mix(rgb(n.wall), of(34, 42, 78), .62f), s.moon); val dark = mix(mix(rgb(n.dark), of(128, 72, 96), s.warm * .5f), of(24, 27, 48), s.moon); val top = mix(base, of(255, 255, 255), .35f)
        val l = hypot(s.dx, s.dy); val ux = s.dx / l; val uy = s.dy / l
        // the shadow, at half the size
        val hw = (w + 1) / 2; val hh = (h + 1) / 2; val t = FloatArray(hw * hh)
        for (y in 0 until hh) for (x in 0 until hw) { val i = y * 2 * w + x * 2; val r = if (x * 2 + 1 < w) 1 else 0; val d = if (y * 2 + 1 < h) w else 0; t[y * hw + x] = (a[i] + a[i + r] + a[i + d] + a[i + r + d]) / 1020f }
        sweep(t, hw, hh, ux, uy, s.len * n.far * g / 2)
        val near = blur(t, hw, hh, .35f * g); val far = blur(t, hw, hh, 1.5f * g); for (i in t.indices) t[i] = (near[i] * .62f + far[i] * .38f) * .74f * s.force
        val x1 = (ux * 1.4f * g).roundToInt(); val y1 = (uy * 1.4f * g).roundToInt(); val x2 = (ux * .7f * g).roundToInt(); val y2 = (uy * .7f * g).roundToInt()
        val mask = a.copyOf(); fun at(x: Int, y: Int) = if (x < 0 || y < 0 || x >= w || y >= h) 0 else mask[y * w + x]
        val fine = Noise(w, .9f / g); val wide = Noise(w, 1 / 40f / g); val f = FloatArray(w); val c = FloatArray(w); val row = FloatArray(hw)
        val (br, bg, bb) = base; val (dr, dg, db) = dark; val (tr, tg, tb) = top
        for (y in 0 until h) {
            fine.row(y, f); wide.row(y, c); val v = (y - .5f) / 2; val y0 = floor(v).toInt().coerceIn(0, hh - 1); val yy = min(hh - 1, y0 + 1); val k = (v - y0).coerceIn(0f, 1f); for (x in 0 until hw) row[x] = t[y0 * hw + x].let { it + (t[yy * hw + x] - it) * k }
            val down = 1 - .0175f - .025f - (y / h.toFloat() - .5f) * .05f + .025f * s.dx; val across = .05f * s.dx / w
            for (x in 0 until w) {
                val i = y * w + x; val m = down + f[x] * .035f + c[x] * .05f - x * across; val e = max(0, x - 1); val o = e shr 1; val d = if (x == 0) row[0] else { val p = row[o]; p + (row[min(hw - 1, o + 1)] - p) * (if (e and 1 == 0) .25f else .75f) }
                var r = br * m; var u = bg * m; var b = bb * m; r += (dr - r) * d; u += (dg - u) * d; b += (db - b) * d
                val z = mask[i]
                if (z > 0) {
                    val hi = 1 - (at(x - x1, y - y1) + at(x - x2, y - y2)) / 510f; val lo = 1 - .12f * (1 - (at(x + x1, y + y1) + at(x + x2, y + y2)) / 510f); val j = hi * .85f; val p = z / 255f
                    r += ((tr + (255 - tr) * j) * lo - r) * p; u += ((tg + (255 - tg) * j) * lo - u) * p; b += ((tb + (255 - tb) * j) * lo - b) * p
                }
                a[i] = -0x1000000 or (byte(r) shl 16) or (byte(u) shl 8) or byte(b)
            }
        }
    }
    private fun byte(v: Float) = (v + .5f).toInt().let { if (it < 0) 0 else if (it > 255) 255 else it }
}
