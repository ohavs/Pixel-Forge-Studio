package com.ohav.pixelforge.widget

import android.graphics.Bitmap
import android.graphics.Color
import android.util.LruCache
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Widgets made of a material: what stands out is drawn first as a mask ([Vec]), and then every point of the picture is reckoned out of it. The same sums as studio/matter.js,
 * once for every picture that is really new: a new hour, another size, or the sun ten minutes further. What is soft by itself is reckoned at half the size.
 */
object Matter {
    /** One unit of the sketches (368 across a wide one) in the units of the widgets (900 across). */
    private const val U = 900f / 368
    private val kept = object : LruCache<Long, Bitmap>(16 shl 20) { override fun sizeOf(key: Long, value: Bitmap) = value.byteCount }

    /** What a material asks for besides the mask: its kind, its colours and its numbers, as each of them reads them. */
    data class Of(val kind: String, val c: List<Int>, val v: List<Float>)

    /** The picture of a [mask], [q] points to a unit, and [keep]: what the matter keeps clear of. The masks are not needed any more afterwards. */
    fun picture(mask: Bitmap, q: Float, of: Of, sun: Sun, keep: Bitmap? = null): Bitmap {
        val w = mask.width; val h = mask.height; val a = IntArray(w * h); mask.getPixels(a, 0, w, 0, 0, w, h); mask.recycle()
        var key = 5381L; val white = if (of.kind == "knit") IntArray(w * h) { (a[it] ushr 24) * Color.red(a[it]) / 255 } else null
        for (i in a.indices) { a[i] = a[i] ushr 24; key = key * 33 + a[i]; if (white != null) key = key * 33 + white[i] }
        val clear = keep?.let { b -> IntArray(w * h).also { o -> b.getPixels(o, 0, w, 0, 0, w, h); b.recycle(); for (i in o.indices) { o[i] = o[i] ushr 24; key = key * 33 + o[i] } } }
        key = ((key * 31 + w) * 31 + of.hashCode()) * 31 + if (of.kind == "shade") sun.hashCode() else 0
        kept[key]?.let { return it }
        when (of.kind) { "quick" -> quick(a, w, h, q, of); "prism" -> prism(a, w, h, q, of); "wind" -> wind(a, w, h, q, of); "heat" -> heat(a, w, h, q, of); "canyon" -> canyon(a, w, h, q, of, clear); "knit" -> knit(a, w, h, q, of, white!!); "haze" -> haze(a, w, h, q, of); else -> shade(a, w, h, q, of, sun) }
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
        fun row(y: Int, out: FloatArray) = at(y * k, out)
        /** The same with a place of its own down the rows. */
        fun at(q: Float, out: FloatArray) { val t = table; val i = floor(q).toInt(); val f = q - i; val v = f * f * (3 - 2 * f); val c = i and 63; val d = (i + 1) and 63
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

    /** A smooth wall and what stands out of it, told by its shadow. c: the wall, the shadow. v: how far it stands out. [a] holds the mask, 0 to 255, and then the colours. */
    private fun shade(a: IntArray, w: Int, h: Int, q: Float, n: Of, s: Sun) {
        val g = q * U; val wall = rgb(n.c[0]); val base = mix(mix(wall, of(250, 196, 150), s.warm * .38f), mix(wall, of(34, 42, 78), .62f), s.moon); val dark = mix(mix(rgb(n.c[1]), of(128, 72, 96), s.warm * .5f), of(24, 27, 48), s.moon); val top = mix(base, of(255, 255, 255), .35f)
        val l = hypot(s.dx, s.dy); val ux = s.dx / l; val uy = s.dy / l
        // the shadow, at half the size
        val hw = (w + 1) / 2; val hh = (h + 1) / 2; val t = half(a, w, h)
        sweep(t, hw, hh, ux, uy, s.len * n.v[0] * g / 2)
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

    private fun half(a: IntArray, w: Int, h: Int): FloatArray { val hw = (w + 1) / 2; val hh = (h + 1) / 2; val t = FloatArray(hw * hh)
        for (y in 0 until hh) for (x in 0 until hw) { val i = y * 2 * w + x * 2; val r = if (x * 2 + 1 < w) 1 else 0; val d = if (y * 2 + 1 < h) w else 0; t[y * hw + x] = (a[i] + a[i + r] + a[i + d] + a[i + r + d]) / 1020f }
        return t }

    /** How far every point inside is from the edge, in points. The edge is where [a] passes a half, somewhere between two points: first down the columns, then along the rows. */
    private fun dist(a: FloatArray, w: Int, h: Int): FloatArray {
        val far = 1e9f; val f = FloatArray(w * h); val v = FloatArray(2 * w + 2); val u = FloatArray(2 * w + 2); val z = FloatArray(2 * w + 3); val d = FloatArray(w); d.fill(far)
        for (y in 0 until h) { val b = y * w; for (x in 0 until w) { val c = a[b + x]; d[x] = if (c <= .5f) 0f else if (d[x] != 0f) d[x] + 1 else (c - .5f) / (c - a[b - w + x]); f[b + x] = d[x] } }
        d.fill(far)
        for (y in h - 1 downTo 0) { val b = y * w; for (x in 0 until w) { val c = a[b + x]; d[x] = if (c <= .5f) 0f else if (d[x] != 0f) d[x] + 1 else (c - .5f) / (c - a[b + w + x]); if (d[x] < f[b + x]) f[b + x] = d[x] } }
        for (y in 0 until h) { val o = y * w; var j = -1
            fun put(p: Float, q: Float) { var s = -far; while (j >= 0) { s = (q + p * p - u[j] - v[j] * v[j]) / (2 * (p - v[j])); if (s > z[j]) break; j-- }; if (j < 0) s = -far; j++; v[j] = p; u[j] = q; z[j] = s }
            for (x in 0 until w) { val c = a[o + x]; if (c > .5f) { val e = f[o + x]; if (e < 3e4f) put(x.toFloat(), e * e); continue }
                val l = if (x > 0) a[o + x - 1] else 0f; val r = if (x + 1 < w) a[o + x + 1] else 0f; if (l > .5f) put(x - min(.98f, (.5f - c) / (l - c)), 0f); if (r > .5f) put(x + min(.98f, (.5f - c) / (r - c)), 0f) }
            if (j < 0) continue
            z[j + 1] = far; var k = 0
            for (x in 0 until w) { if (a[o + x] <= .5f) continue; while (z[k + 1] < x) k++; val e = x - v[k]; f[o + x] = sqrt(e * e + u[k]) }
        }
        return f
    }

    /** A row of what was reckoned at half the size, as wide as the picture. */
    private fun full(t: FloatArray, w: Int, h: Int, y: Int, out: FloatArray) {
        val v = (y - .5f) / 2; val y0 = floor(v).toInt().coerceIn(0, h - 1); val a = y0 * w; val b = min(h - 1, y0 + 1) * w; val k = (v - y0).coerceIn(0f, 1f)
        var p = t[a] + (t[b] - t[a]) * k; var i = 0; out[0] = p
        while (i < w) { val j = min(w - 1, i + 1); val n = t[a + j] + (t[b + j] - t[a + j]) * k; val x = i * 2 + 1; if (x < out.size) out[x] = p + (n - p) * .25f; if (x + 1 < out.size) out[x + 1] = p + (n - p) * .75f; p = n; i++ }
    }

    private fun sm(a: Float, b: Float, x: Float): Float { val v = (x - a) / (b - a); return if (v <= 0) 0f else if (v >= 1) 1f else v * v * (3 - 2 * v) }
    private val wave by lazy { FloatArray(1024) { (.5 + .5 * cos(it / 512.0 * PI)).toFloat() } }

    /**
     * Quicksilver over a dark lake: a round body that mirrors a bright sky and a dark ground, under a thin film of colour. c: the lake, two lights over it, the metal.
     * v: how much film, how round the body is, how much neighbours run into each other. The body is reckoned at half the size: its edge, its height, and how steep it is.
     */
    private fun quick(a: IntArray, w: Int, h: Int, q: Float, n: Of) {
        val g = q * U; val (bg, la, lb, metal) = n.c.map(::rgb); val (film, round, melt) = n.v; val hw = (w + 1) / 2; val hh = (h + 1) / 2
        val s = blur(half(a, w, h), hw, hh, melt * g / 2); val d = dist(s, hw, hh); for (i in d.indices) if (d[i] > 0) { val e = 1 - min(round, d[i] * 2 / g) / round; d[i] = round * sqrt(1 - e * e) }
        val z = blur(d, hw, hh, g / 2); val sx = FloatArray(hw * hh); val sy = FloatArray(hw * hh)
        for (y in 0 until hh) for (x in 0 until hw) { val i = y * hw + x; sx[i] = ((if (x > 0) z[i - 1] else 0f) - (if (x + 1 < hw) z[i + 1] else 0f)) * g / 4; sy[i] = ((if (y > 0) z[i - hw] else 0f) - (if (y + 1 < hh) z[i + hw] else 0f)) * g / 4 }
        val dark = blur(s, hw, hh, 3.5f * g); val lum = (bg[0] * .3f + bg[1] * .6f + bg[2] * .1f) / 255; val rim = .2f * (1 - lum); val glad = ((lum - .35f) / .35f).coerceIn(0f, 1f) * .42f; val c0 = mix(bg, la, .15f); val c1 = FloatArray(3) { bg[it] * (.62f + .28f * lum) }
        val fine = Noise(w, 1.7f / g); val f = FloatArray(w); val es = FloatArray(w); val ex = FloatArray(w); val ey = FloatArray(w); val ez = FloatArray(w); val ed = FloatArray(w); val off = (7 * g).roundToInt(); val wave = wave
        val gx = .342f * w; val gy = .94f * h; val gl = 1 / (gx * gx + gy * gy); val ra = 1 / max(w * .55f, h * .45f); val rb = 1 / max(w * .5f, h * .42f); val (tr, tg, tb) = metal
        for (y in 0 until h) {
            full(s, hw, hh, y, es); full(sx, hw, hh, y, ex); full(sy, hw, hh, y, ey); if (glad > 0) full(z, hw, hh, y, ez); if (y >= off) full(dark, hw, hh, y - off, ed); fine.row(y, f); val v = y / h.toFloat(); val fl = .22f + .16f * (1 - v)
            for (x in 0 until w) {
                val k = ((x - w / 2f) * gx + (y - h / 2f) * gy).let { it * gl + .5f }.coerceIn(0f, 1f); val m = 1 - .6f * ed[x]; val gr = (f[x] - .5f) * 1.6f
                val e = (1 - far(x - w * .8f, y.toFloat()) * ra).let { if (it > 0) it * it * .34f else 0f }; val u = (1 - far(x - w * .1f, y - h.toFloat()) * rb).let { if (it > 0) it * it * .26f else 0f }
                var r = c0[0] + (c1[0] - c0[0]) * k; var l = c0[1] + (c1[1] - c0[1]) * k; var b = c0[2] + (c1[2] - c0[2]) * k
                r += (la[0] - r) * e; l += (la[1] - l) * e; b += (la[2] - b) * e; r += (lb[0] - r) * u; l += (lb[1] - l) * u; b += (lb[2] - b) * u; r = r * m + gr; l = l * m + gr; b = b * m + gr
                val c = sm(.44f, .56f, es[x])
                if (c > 0) {
                    val j = 1 / sqrt(1 + ex[x] * ex[x] + ey[x] * ey[x]); val nx = ex[x] * j; val ny = ey[x] * j; val rx = 2 * j * nx; val vv = -2 * j * ny
                    val lit = fl * sm(.7f, 1f, j) + .05f + rim * (1 - j) + (if (glad > 0) glad * sm(.96f, 1f, ez[x] / round) else 0f) + sm(-.12f, .8f, vv) * .78f + sm(.14f, 0f, abs(vv - .4f + rx * .3f)) * .8f + sm(-.1f, -.95f, vv) * .5f
                    val ph = j * 1.7f + rx * .35f + v * .35f + 8; val o = film * (1 - j * .45f); val p = max(0f, -nx * .5f - ny * .62f + j * .6f).let { val s2 = it * it; val s4 = s2 * s2; val s8 = s4 * s4; s8 * s8 * s8 * s8 * s8 * s4 * s2 * 220 }
                    r += (tr * min(1f, lit * (1 + (wave[((ph + .12f) * 1024).toInt() and 1023] * 1.35f - 1) * o)) + p - r) * c
                    l += (tg * min(1f, lit * (1 + (wave[((ph + .43f) * 1024).toInt() and 1023] * 1.35f - 1) * o)) + p - l) * c
                    b += (tb * min(1f, lit * (1 + (wave[((ph + .74f) * 1024).toInt() and 1023] * 1.35f - 1) * o)) + p - b) * c
                }
                a[y * w + x] = -0x1000000 or (byte(r) shl 16) or (byte(l) shl 8) or byte(b)
            }
        }
    }

    /** The hue of a colour, and the bright colour of a hue. */
    private fun hue(c: FloatArray): Float { val (r, g, b) = c; val m = max(r, max(g, b)); val d = m - min(r, min(g, b)); return if (d == 0f) 0f else 60 * (if (m == r) ((g - b) / d + 6) % 6 else if (m == g) (b - r) / d + 2 else (r - g) / d + 4) }
    private fun pure(h: Float, l: Float): FloatArray { val a = min(l, 1 - l); return FloatArray(3) { i -> val k = ((if (i == 0) 0 else if (i == 1) 8 else 4) + h / 30).mod(12f); 255 * (l - a * max(-1f, min(min(k - 3, 9 - k), 1f))) } }

    /**
     * White light in the dark: only the edges of the mask are lit, and what goes on behind them is taken apart into its colours. c: the dark, the light, the first and the last colour,
     * which run up the wheel. v: how far the colours are dragged (x, y), how bright they are, how thick the edge is; then 1 for a fan (from x, y, between two angles, how far), 2 for a ring
     * (round x, y, from one radius to another, how many degrees) or 3 for a bar (x, y, width, height, and how long all the colours are, below zero from the right), 0 for none.
     */
    private fun prism(a: IntArray, w: Int, h: Int, q: Float, n: Of) {
        val (bg, ink, first, last) = n.c.map(::rgb); val v = n.v; val dx = v[0]; val dy = v[1]; val sw = v[3]; val kind = v[4].toInt(); val fx = v[5]; val fy = v[6]; val p = v[7]; val o = v[8]; val reach = v[9]
        val h0 = hue(first); val h1 = h0 + (hue(last) - h0).mod(360f); val tone = Array(64) { pure(h0 + (h1 - h0) * it / 63, .58f + .06f * it / 63) }
        val e = FloatArray(w * h) { a[it] / 255f }; val d = dist(e, w, h); val k0 = sw * q + .5f
        for (i in e.indices) if (e[i] > 0) { val k = k0 - d[i]; if (k < 1) e[i] = if (k > 0) e[i] * k else 0f; a[i] = (e[i] * 255).roundToInt() } else a[i] = 0
        val hw = (w + 1) / 2; val hh = (h + 1) / 2; val t = half(a, w, h); val light = Array(3) { FloatArray(hw * hh) }; val way = far(dx, dy); val steps = if (way > 0) ceil(way * q / 2).toInt().coerceIn(8, 48) else 0; val lead = .12f + .2f * ((40 - way) / 24).coerceIn(0f, 1f)
        val at = IntArray(t.size); var many = 0; for (i in t.indices) if (t[i] > .02f) at[many++] = i
        val (l0, l1, l2) = light
        for (s in 0 until steps) {
            val u = (s + .5f) / steps; val (cr, cg, cb) = tone[(u * 63 + .5f).toInt()]; val k = v[2] * way / (sw * steps); val x = (u - lead) * dx * q / 2; val y = (u - lead) * dy * q / 2; val ix = floor(x).toInt(); val iy = floor(y).toInt(); val fu = x - ix; val fv = y - iy
            val part = floatArrayOf((1 - fu) * (1 - fv) * k, fu * (1 - fv) * k, (1 - fu) * fv * k, fu * fv * k)
            for (m in 0 until many) { val i = at[m]; val f = t[i]; val cx = i % hw + ix; val cy = i / hw + iy
                for (j in 0..3) { val xx = cx + (j and 1); val yy = cy + (j shr 1); if (xx < 0 || yy < 0 || xx >= hw || yy >= hh) continue; val b = yy * hw + xx; val g = f * part[j]; l0[b] += cr * g; l1[b] += cg * g; l2[b] += cb * g } }
        }
        val r0 = FloatArray(w); val r1 = FloatArray(w); val r2 = FloatArray(w); val fine = Noise(w, .9f / q / U); val f = FloatArray(w); val pale = bg[0] * .3f + bg[1] * .6f + bg[2] * .1f > 140; val rad = (PI / 180).toFloat()
        val ux = cos((p + o) / 2 * rad); val uy = sin((p + o) / 2 * rad); val near = cos((o - p) / 2 * rad); val gx = w * .5f; val gy = h * .55f; val gr = 1 / (w * .6f)
        for (y in 0 until h) {
            full(l0, hw, hh, y, r0); full(l1, hw, hh, y, r1); full(l2, hw, hh, y, r2); fine.row(y, f); val yy = (y + .5f) / q - fy
            for (x in 0 until w) {
                var lr = r0[x]; var lg = r1[x]; var lb = r2[x]
                if (kind != 0) {
                    val xx = (x + .5f) / q - fx; val m = far(xx, yy); var u = -1f; var k = 0f
                    if (kind == 1) { if (m > .5f && xx * ux + yy * uy >= near * m) { val g = atan2(yy, xx) / rad - (p + o) / 2; u = .5f + (g - 360 * floor(g / 360 + .5f)) / (o - p); k = sm(0f, .07f, u) * sm(1f, .93f, u) * (.85f - .73f * min(1f, m / reach)) * sm(0f, 15f, m) * sm(reach * 1.7f, reach, m) } }
                    else if (kind == 3) { if (xx > -1 && yy > -1 && xx < p + 1 && yy < o + 1 && p > 0) { u = if (reach > 0) xx / reach else (xx - p) / reach; k = one(xx * q + .5f) * one((p - xx) * q + .5f) * one(yy * q + .5f) * one((o - yy) * q + .5f) } }
                    else if (m > p - 1 && m < o + 1 && reach > 0) { var g = atan2(xx, -yy) / rad; if (g < 0) g += 360; val edge = one((m - p) * q + .5f) * one((o - m) * q + .5f); u = (m - p) / (o - p); k = if (reach >= 359.9f) edge else edge * one((reach - g) * rad * m * q + .5f) * min(1f, g * rad * m * q + .5f) }
                    if (k > 0) { val s = (u * 63).coerceIn(0f, 62.999f); val i = s.toInt(); val g = s - i; val c = tone[i]; val e2 = tone[i + 1]; lr += (c[0] + (e2[0] - c[0]) * g) * k; lg += (c[1] + (e2[1] - c[1]) * g) * k; lb += (c[2] + (e2[2] - c[2]) * g) * k }
                }
                val m = 1 - far(x - gx, y - gy) * gr; val z = if (m > 0) m * m * .075f else 0f; val gr2 = (f[x] - .5f) * 2.4f
                var r = bg[0] + (ink[0] - bg[0]) * z + gr2; var g = bg[1] + (ink[1] - bg[1]) * z + gr2; var b = bg[2] + (ink[2] - bg[2]) * z + gr2
                if (pale) { val s = max(lr, max(lg, lb)); r -= s - lr; g -= s - lg; b -= s - lb } else { r += lr; g += lg; b += lb }
                r = r.coerceIn(0f, 255f); g = g.coerceIn(0f, 255f); b = b.coerceIn(0f, 255f); val s = e[y * w + x]
                a[y * w + x] = -0x1000000 or (byte(r + (ink[0] - r) * s) shl 16) or (byte(g + (ink[1] - g) * s) shl 8) or byte(b + (ink[2] - b) * s)
            }
        }
    }

    /** Smooth noise at one point, and numbers out of a hat that are the same on both sides. */
    private fun noise(x: Float, y: Float): Float { val t = table; val i = floor(x).toInt(); val j = floor(y).toInt(); val f = x - i; val g = y - j; val u = f * f * (3 - 2 * f); val v = g * g * (3 - 2 * g); val a = (i and 63) * 64; val b = ((i + 1) and 63) * 64; val c = j and 63; val d = (j + 1) and 63
        val p = t[a + c] + (t[b + c] - t[a + c]) * u; return p + (t[a + d] + (t[b + d] - t[a + d]) * u - p) * v }
    private class Hat(private var s: Int) { fun next(): Float { s += 0x6d2b79f5; var t = (s xor (s ushr 15)) * (1 or s); t = (t + (t xor (t ushr 7)) * (61 or t)) xor t; return ((t xor (t ushr 14)).toLong() and 0xffffffffL) / 4294967296f } }

    /**
     * Thousands of short strokes that lie as the wind blows, and in the mask it blows another way. c: the ground, the strokes from one colour to another, and in the mask from one to another.
     * v: how fine the strokes in the mask are, the seed, how far the field has moved on, how hard it blows, how quiet the ground is.
     */
    private fun wind(a: IntArray, w: Int, h: Int, q: Float, n: Of) {
        val g = q * U; val (bg, o1, o2, i1, i2) = n.c.map(::rgb); val (fine, seed, on, gust, calm) = n.v; val ww = w / g; val hh = h / g; val hat = Hat((seed * 977).roundToInt() + 8); val many = ceil(ww * hh / 3).toInt(); val turn = 2.4f * (.75f + .9f * min(1f, gust / 40))
        val pr = FloatArray(w * h); val pg = FloatArray(w * h); val pb = FloatArray(w * h); pr.fill(bg[0]); pg.fill(bg[1]); pb.fill(bg[2])
        for (inside in arrayOf(false, true)) repeat(if (inside) ceil(many * 1.5f / fine).toInt() else many) {
            val x = hat.next() * ww; val y = hat.next() * hh; val l = .6f + hat.next() * .7f; val j = hat.next(); val z = .7f + hat.next() * .6f; val cx = x * g; val cy = y * g
            if ((a[min(h - 1, cy.toInt()) * w + min(w - 1, cx.toInt())] > 127) != inside) return@repeat
            val t = (noise(x / 70 + seed * 7.3f + on, y / 70 + seed * 3.1f) - .5f) * turn + .1f + if (inside) 1.45f else 0f; val long = (if (inside) 7.2f * fine else 9f) * l * g / 2; val dx = cos(t) * long; val dy = sin(t) * long
            val half = (if (inside) 1.25f * (1 + (fine - 1) * .6f) else .8f) * z * g / 2; val f = if (inside) j else j * (1 - calm); val p = if (inside) i1 else o1; val r = if (inside) i2 else o2; val cr = p[0] + (r[0] - p[0]) * f; val cg = p[1] + (r[1] - p[1]) * f; val cb = p[2] + (r[2] - p[2]) * f; val al = if (inside) .95f else .8f
            // along the longer way, a slice at a time
            val flat = abs(dx) >= abs(dy); val m = if (flat) abs(dx) else abs(dy); val k = if (flat) dy / dx else dx / dy; val th = half * long / m; val c0 = if (flat) cx else cy; val d0 = if (flat) cy else cx; val top = if (flat) w else h; val side = if (flat) h else w
            for (s in max(0, floor(c0 - m).toInt())..min(top - 1, floor(c0 + m).toInt())) {
                val cap = min(s + 1f, c0 + m) - max(s.toFloat(), c0 - m); val mid = d0 + (s + .5f - c0) * k
                for (u in max(0, floor(mid - th).toInt())..min(side - 1, floor(mid + th).toInt())) { val c = (min(u + 1f, mid + th) - max(u.toFloat(), mid - th)) * cap * al; val b = if (flat) u * w + s else s * w + u; pr[b] += (cr - pr[b]) * c; pg[b] += (cg - pg[b]) * c; pb[b] += (cb - pb[b]) * c }
            }
        }
        for (i in a.indices) a[i] = -0x1000000 or (byte(pr[i]) shl 16) or (byte(pg[i]) shl 8) or byte(pb[i])
    }

    private val STEPS = floatArrayOf(0f, .12f, .28f, .44f, .6f, .76f, .92f)
    private fun ramp(c: List<Int>): IntArray { val l = c.map(::rgb); return IntArray(512) { val v = it / 511f; var k = 0; while (k < 5 && v > STEPS[k + 1]) k++; val m = mix(l[k], l[k + 1], min(1f, (v - STEPS[k]) / (STEPS[k + 1] - STEPS[k]))); -0x1000000 or (byte(m[0]) shl 16) or (byte(m[1]) shl 8) or byte(m[2]) } }

    /**
     * What stands out is warm, and the warmth leaks out of it: three lenses, one softer than the other, and the heat is told by its colour. c: seven colours, from the cold to the hottest.
     * v: how far it leaks, how warm it is outside. What is far away is reckoned at half the size.
     */
    private fun heat(a: IntArray, w: Int, h: Int, q: Float, n: Of) {
        val g = q * U; val (z, gain) = n.v; val ramp = ramp(n.c); val sharp = blur(FloatArray(w * h) { a[it] / 255f }, w, h, 1.6f * z * g); val hw = (w + 1) / 2; val hh = (h + 1) / 2; val t = half(a, w, h); val near = blur(t, hw, hh, 4 * z * g); val far = blur(t, hw, hh, 12 * z * g)
        val wide = Noise(w, 1 / 52f / g); val hat = Hat(4); val f = FloatArray(w); val b = FloatArray(w); val d = FloatArray(w); var i = 0
        for (y in 0 until h) { full(near, hw, hh, y, b); full(far, hw, hh, y, d); wide.row(y, f)
            for (x in 0 until w) { val v = (d[x] * .52f + b[x] * .5f + sharp[i] * .16f + (f[x] - .5f) * .2f * (.25f + d[x] * 1.5f)) * gain + (hat.next() - .5f) * .075f; a[i++] = ramp[if (v <= 0) 0 else if (v >= 1) 511 else (v * 511).toInt()] } }
    }

    /**
     * Sheets of coloured paper, cut one under the other, down to the figures. c: the top sheet, four walls, the floor. v: how wide a step is, and which cut it is this time.
     * [keep]: what is written on the top sheet. The paper keeps clear of it: where there is little room the steps are narrow, and the wall is steep. All but the figures is reckoned at half the size.
     */
    private fun canyon(a: IntArray, w: Int, h: Int, q: Float, n: Of, keep: IntArray?) {
        val g = q * U; val (step, seed) = n.v; val col = n.c.map(::rgb); val hw = (w + 1) / 2; val hh = (h + 1) / 2; val m = hw * hh; val t = half(a, w, h); val k2 = 2 / g; val off = (seed * 53 / k2).roundToInt(); val dim = (step / 6).coerceIn(.42f, 1.15f)
        val wide = FloatArray(5) { .5f + 1.4f * (5 - it) / 5 }; val d = dist(FloatArray(m) { 1 - t[it] }, hw, hh); val r = keep?.let { k -> half(k, w, h).let { o -> dist(FloatArray(m) { 1 - one((o[it] - t[it]) * 3) }, hw, hh) } }
        val s = FloatArray(m); val z = FloatArray(m); val coarse = Noise(hw, k2 / 34); val fine = Noise(hw, k2 / 13); val u = FloatArray(hw); val v = FloatArray(hw); var i = 0
        for (y in 0 until hh) { coarse.row(y + off, u); fine.row(y + off, v)
            for (x in 0 until hw) { d[i] = min(4e3f, d[i] * k2); s[i] = if (r == null) step else min(step, max(.5f, (d[i] + r[i] * k2 - 1.6f) / 5.2f)); z[i] = s[i] * ((u[x] - .5f) * 1.3f + (v[x] - .5f) * .35f); i++ } }
        // the soft shadow of the edge of every sheet
        val soft = Array(5) { l -> val j = 4 - l; blur(FloatArray(m) { 1 - if (j > 0) one((j * s[it] + wide[l + 1] * z[it] - d[it]) * g / 2 + .5f) else t[it] }, hw, hh, (if (j > 0) 1.7f else 1.2f) * dim * g) }
        val d1 = FloatArray(w); val s1 = FloatArray(w); val z1 = FloatArray(w); val d2 = FloatArray(w); val s2 = FloatArray(w); val z2 = FloatArray(w); val sh = Array(5) { FloatArray(w) }; val c = FloatArray(6)
        val ox = (1.6f * dim * g).roundToInt(); val oy = (3.4f * dim * g).roundToInt(); val lip = max(1, (.8f * g).roundToInt()); val mask = a.copyOf(); i = 0
        for (y in 0 until h) {
            val y2 = min(h - 1, y + lip); val ys = max(0, y - oy); full(d, hw, hh, y, d1); full(s, hw, hh, y, s1); full(z, hw, hh, y, z1); full(d, hw, hh, y2, d2); full(s, hw, hh, y2, s2); full(z, hw, hh, y2, z2); for (l in 0..4) full(soft[l], hw, hh, ys, sh[l])
            for (x in 0 until w) {
                c[5] = mask[i] / 255f; var l = 5; while (l > 0 && c[l] < 1) { l--; if (l > 0) c[l] = one(((5 - l) * s1[x] + wide[l] * z1[x] - d1[x]) * g + .5f) }
                var (cr, cg, cb) = col[0]; val xs = max(0, x - ox); l = max(1, l)
                while (l <= 5) { val k = c[l]
                    if (k > 0) { val under = if (l < 5) one(((5 - l) * s2[x] + wide[l] * z2[x] - d2[x]) * g + .5f) else mask[y2 * w + x] / 255f; val f = 1 - .62f * min(1f, sh[l - 1][xs] * 1.05f); val e = .28f * (1 - under); val p = col[l]
                        val pr = p[0] * f; val pg = p[1] * f; val pb = p[2] * f; cr += (pr + (255 - pr) * e - cr) * k; cg += (pg + (255 - pg) * e - cg) * k; cb += (pb + (255 - pb) * e - cb) * k }
                    l++ }
                a[i++] = -0x1000000 or (byte(cr) shl 16) or (byte(cg) shl 8) or byte(cb)
            }
        }
    }

    /** One stitch: two legs of twisted wool that lean on each other, with a few hairs. Four of them, each at sixteen places between the points. How much wool there is, and its shade, 0 to 63, 37 is the wool itself. */
    private class Stitch(val sw: Float) {
        private val sh = sw * .84f; val w = ceil(sw * 1.3f).toInt() + 1; val h = ceil(sh * 1.75f).toInt() + 1; val wool = Array(64) { FloatArray(w * h) }; val shade = Array(64) { ByteArray(w * h) }
        init {
            val ca = cos(.42f); val sa = sin(.42f); val a = .285f * sw; val b = .8f * sh
            for (j in 0..3) { val r = Hat(j + 1); val hx = FloatArray(14); val hd = FloatArray(14); for (n in 0..13) { hx[n] = (r.next() - .5f) * sw * .4f; hd[n] = if (r.next() > .5f) .3f else -.4f }
                for (p in 0..15) { val al = wool[j * 16 + p]; val kk = shade[j * 16 + p]
                    for (y in 0 until h) for (x in 0 until w) { var c = 0f; var k = 0f
                        for (l in 0..1) { val s = if (l == 1) 1 else -1; val dx = x + .5f - ((p and 3) + .5f) / 4 - sw * (.65f + s * .25f); val dy = y + .5f - ((p shr 2) + .5f) / 4 - sh * .86f; val u = dx * ca - dy * sa * s; val v = dx * sa * s + dy * ca
                            val f = sqrt(u * u / (a * a) + v * v / (b * b)); val e = if (f < .01f) 1f else one((1 - f) * f / sqrt(u * u / (a * a * a * a) + v * v / (b * b * b * b)) + .5f); if (e <= 0) continue
                            val t = one((u / (.3f * sw) + 1) / 2); var o = if (s < 0) { if (t < .45f) .1f * t / .45f else .1f - .52f * (t - .45f) / .55f } else if (t < .45f) -.42f + .52f * t / .45f else .1f * (1 - t) / .55f; val q = one((v / (.6f * sh) + 1) / 2)
                            if (abs(v) < .6f * sh) for (n in l * 7 until l * 7 + 7) { val i = one(.057f * sw / 2 - abs(u - hx[n] - sw * (-.05f * (1 - q) * (1 - q) + .24f * q * (1 - q) + .02f * q * q)) + .5f); o += (hd[n] - o) * .4f * i }
                            k = if (c > 0) (k * c * (1 - e) + o * e) / (c * (1 - e) + e) else o; c += (1 - c) * e }
                        al[y * w + x] = c; kk[y * w + x] = ((k + .58f) * 64).roundToInt().coerceIn(0, 63).toByte() } } }
        }
    }
    @Volatile private var last: Stitch? = null
    /** The borders of the cloth, a stitch to a letter: the ordinary one, flakes in the winter, drops in the rain. The first one is the same from both sides. */
    private val BORDER = arrayOf(arrayOf("B...", "AA.A", ".B.B"), arrayOf("...A....", ".A.A.A..", "..AAA..B", ".A.A.A..", "...A...."), arrayOf(".A......", ".A...B..", "AAA..B..", "AAA.BBB.", ".A..BBB.", ".....B.."))

    /** Knitted out of wool, one stitch after the other, and the figures with it. c: the cloth, the figures, the other wool ([b], what is white in the mask). v: how wide a stitch is, and which border there is, none below zero. */
    private fun knit(a: IntArray, w: Int, h: Int, q: Float, n: Of, b: IntArray) {
        val g = q * U; val sw = n.v[0] * g; val sh = sw * .84f; val edge = n.v[1].roundToInt(); val col = n.c.map(::rgb); val st = last?.takeIf { it.sw == sw } ?: Stitch(sw).also { last = it }
        val nx = ceil(w / sw - .01f).toInt() + 1; val ny = ceil(h / sh - .01f).toInt() + 1; val x0 = (w - (nx - 1) * sw) / 2; val r = Hat(3); val mid = nx shr 1; val border = BORDER.getOrNull(edge)
        val pr = FloatArray(w * h); val pg = FloatArray(w * h); val pb = FloatArray(w * h); pr.fill(col[0][0] * .45f); pg.fill(col[0][1] * .45f); pb.fill(col[0][2] * .45f)
        val tone = Array(3) { c -> FloatArray(192) { val v = (it / 3) / 64f - .58f + .002f; val m = col[c][it % 3]; if (v < 0) m * (1 + v) else m + (255 - m) * v } }
        for (y in ny downTo -1) for (x in 0 until nx) {
            val cx = x0 + x * sw; val cy = y * sh; val j = (r.next() * 4).toInt() * 16; var on = 0; var sa = 0; var sb = 0; var m = 0
            val ax = max(0, (cx - sw / 2).roundToInt()); val bx = min(w, (cx + sw / 2).roundToInt()); for (v in max(0, (cy - sh * .25f).roundToInt()) until min(h, (cy + sh * .75f).roundToInt())) for (i in v * w + ax until v * w + bx) { sa += a[i]; sb += b[i]; m++ }
            if (m > 0 && sa > m * 112.2f) on = if (sb * 2 > sa) 2 else 1
            else if (border != null) { val e = if (y - 1 < border.size) y - 1 else if (edge == 2) border.size - (ny - 2 - y) else ny - 3 - y; border.getOrNull(e)?.let { on = when (it[(x - mid).mod(it.length)]) { 'A' -> 1; 'B' -> 2; else -> 0 } } }
            val fx = cx - sw * .65f; val fy = cy - sh * .9f; val ix = floor(fx).toInt(); val iy = floor(fy).toInt(); val s = j + ((fx - ix) * 4).toInt() + ((fy - iy) * 4).toInt() * 4; val al = st.wool[s]; val kk = st.shade[s]; val t = tone[on]
            for (v in max(0, -iy) until min(st.h, h - iy)) for (u in max(0, -ix) until min(st.w, w - ix)) { val i = v * st.w + u; val c = al[i]; if (c <= 0) continue; val o = (v + iy) * w + u + ix; val k = kk[i] * 3; pr[o] += (t[k] - pr[o]) * c; pg[o] += (t[k + 1] - pg[o]) * c; pb[o] += (t[k + 2] - pb[o]) * c }
        }
        for (i in a.indices) a[i] = -0x1000000 or (byte(pr[i]) shl 16) or (byte(pg[i]) shl 8) or byte(pb[i])
    }

    /**
     * Things that stand in the fog, and the light comes from behind them: their shadows fan out of the light, away from it. c: the sky above and below, the light, the dark.
     * v: where the light is, in the units of the widget, and how far the shadows go. The shadows are reckoned at half the size.
     */
    private fun haze(a: IntArray, w: Int, h: Int, q: Float, n: Of) {
        val g = q * U; val (lx, ly, reach) = n.v; val (s0, s1, light, dark) = n.c.map(::rgb); val hw = (w + 1) / 2; val hh = (h + 1) / 2; var t = half(a, w, h); val cx = lx * q / 2 - .5f; val cy = ly * q / 2 - .5f; val at = IntArray(hw); val part = FloatArray(hw); var e = .012f * reach
        // every pass throws what there is a little further, so that six of them are a long way
        repeat(6) {
            val o = FloatArray(hw * hh); val k = 1 / (1 + e); for (x in 0 until hw) { val v = (cx + (x - cx) * k).coerceIn(0f, hw - 1.001f); at[x] = v.toInt(); part[x] = v - at[x] }; var i = 0
            for (y in 0 until hh) { val v = (cy + (y - cy) * k).coerceIn(0f, hh - 1.001f); val j = v.toInt(); val f = v - j; val b = j * hw
                for (x in 0 until hw) { val c = b + at[x]; val u = part[x]; val m = t[c] + (t[c + 1] - t[c]) * u; val r = t[c + hw] + (t[c + hw + 1] - t[c + hw]) * u; o[i] = 1 - (1 - t[i]) * (1 - .5f * (m + (r - m) * f)); i++ } }
            t = o; e *= 1.75f
        }
        val soft = blur(t, hw, hh, .4f * g); val body = blur(FloatArray(w * h) { a[it] / 255f }, w, h, .35f * g); val fog = Noise(w, 1 / 46f / g); val f = FloatArray(w); val s = FloatArray(w); val hat = Hat(7); val rad = 1 / (w * .62f); val sd = mix(s1, dark, .55f); var i = 0
        val (ar, ag, ab) = s0; val (br, bg, bb) = s1; val (lr, lg, lb) = light; val (kr, kg, kb) = dark; val (sr, sg, sb) = sd
        for (y in 0 until h) {
            full(soft, hw, hh, y, s); fog.at(y / 22f / g, f); val dy = (y + .5f - ly * q) * 1.25f; val yy = y / h.toFloat()
            for (x in 0 until w) {
                val d = far(x + .5f - lx * q, dy) * rad; val b = sm(1f, 0f, d); val m = (f[x] - .5f) * .16f; val v = one(yy + m); val lit = max(0f, b * b * .95f + m * .3f); val z = one(s[x] * 1.05f) * (.62f - .32f * one(d * 1.3f)); val k = .12f * b + .1f * yy; val grain = (hat.next() - .5f) * 7; val o = body[i]
                var r = ar + (br - ar) * v; var l = ag + (bg - ag) * v; var u = ab + (bb - ab) * v; r += (lr - r) * lit; l += (lg - l) * lit; u += (lb - u) * lit; r += (sr - r) * z; l += (sg - l) * z; u += (sb - u) * z
                r += (kr + (lr - kr) * k - r) * o + grain; l += (kg + (lg - kg) * k - l) * o + grain; u += (kb + (lb - kb) * k - u) * o + grain; a[i++] = -0x1000000 or (byte(r) shl 16) or (byte(l) shl 8) or byte(u)
            }
        }
    }
    private fun one(v: Float) = if (v < 0) 0f else if (v > 1) 1f else v
    private fun far(x: Float, y: Float) = sqrt(x * x + y * y)
    private fun byte(v: Float) = (v + .5f).toInt().let { if (it < 0) 0 else if (it > 255) 255 else it }
}
