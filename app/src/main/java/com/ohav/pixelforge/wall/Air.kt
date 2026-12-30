package com.ohav.pixelforge.wall

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * The weather outside, inside the wallpaper: clouds and mist behind the clock, rain and snow before and behind it, snow that lies on the digits.
 * studio/air.js draws the same, with the same sums. All lengths are in the points of the picture. [hz] is where the sky ends, 0 where there is none, and
 * [feet] where the landscape begins; [low] and [tall] are the feet of the clock and the height of its digits.
 */
class Air(kind: String, private val l: Paper.Light, private val sun: Boolean, light: Float, private val hz: Float, private val feet: Float, seed: Int, private val tops: List<Row>, private val low: Float, private val tall: Float) {
    /** The upper edge of a line of digits, a number for every [STEP] points, 0 where there is none; and how tall the line is. */
    class Row(val e: FloatArray, val h: Float) {
        /** The parts of it that are flat enough for something to lie there. */
        val flats = ArrayList<IntArray>().apply { var a = -1; for (i in 2 until e.size - 2) { val ok = e[i - 2] > 0 && e[i + 2] > 0 && e[i] > 0 && abs(e[i + 2] - e[i - 2]) < STEP * 4.4f; if (ok && a < 0) a = i; if (!ok && a >= 0) { if ((i - a) * STEP > h * .09f) add(intArrayOf(a, i - 1)); a = -1 } } }
    }
    class Tones(val lite: FloatArray, val dark: FloatArray, val mist: FloatArray)
    /** What the sky does: how much of it is cloud, how far a painted one goes to grey, what is left of the sun, of the colours, the tint, the mist, and what falls. */
    class Sort(val cover: Float, val grey: Float, val glow: Float, val sat: Float, val tint: FloatArray, val mist: Float, val rain: Float = 0f, val snow: Boolean = false, val bolt: Boolean = false)

    private val q = SORTS.getValue(kind)
    private val tones = tones(l, sun, light, kind)
    private val cloud = if (hz > 0) cover(q.cover, tones, seed) else null
    private val wisp = if (q.mist > 0) wisp(tones, seed) else null
    private val white = floatArrayOf(255f, 255f, 255f).lit(); private val shaded = floatArrayOf(214f, 226f, 243f).lit()
    private fun FloatArray.lit() = FloatArray(3) { min(255f, this[it] * (.42f + .58f * l.tint[it])) }
    private val fall = .35f + .65f * min(1f, l.tint.max())
    /** Whether something comes down on the digits. */
    val lies = tops.isNotEmpty() && (q.snow || q.rain > 0)

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply { isDither = true }
    private val at = RectF()
    private val m = Matrix()

    private fun fade(c: Canvas, a: Float, b: Float, col: FloatArray, p: Float, from: Float = 0f) { paint.alpha = 255; paint.shader = LinearGradient(0f, a, 0f, b, tone(col, from), tone(col, p), Shader.TileMode.CLAMP); c.drawRect(-60f, a, Paper.WIDE + 60, b, paint); paint.shader = null }
    private fun put(c: Canvas, b: Bitmap, x: Float, y: Float, w: Float, h: Float, o: Float) { paint.color = Color.WHITE; paint.alpha = (255 * o.coerceIn(0f, 1f)).roundToInt(); at.set(x, y, x + w, y + h); c.drawBitmap(b, null, at, paint); paint.alpha = 255 }

    /** Behind the clock. */
    fun behind(c: Canvas, t: Float) {
        if (cloud != null) {
            if (!sun) { val m = FloatArray(3) { tones.dark[it] * .6f + tones.lite[it] * .4f }; val p = .5f * q.cover; fade(c, -30f, hz * .55f, m, p * .6f, p); fade(c, hz * .55f, hz, m, 0f, p * .6f) }
            put(c, cloud, -90 - t * 3, -30f, Paper.WIDE + 240, hz + 30, 1f)
        }
        val f = if (q.bolt) bolt(t) else 0f; if (f > 0) { paint.color = Color.argb((255 * .5f * f).roundToInt(), 214, 226, 255); c.drawRect(-60f, -30f, Paper.WIDE + 60, Paper.HIGH + 30, paint) }
        if (wisp != null) {
            fade(c, feet - 1100, feet, tones.mist, .8f * q.mist); paint.color = tone(tones.mist, .8f * q.mist); c.drawRect(-60f, feet, Paper.WIDE + 60, Paper.HIGH + 30, paint)
            put(c, wisp, -700 + t * 14, feet - 620, 2700f, 640f, .55f + q.mist * .45f)
        }
        if (q.rain > 0) fall(c, DROPS.first, t, .8f * fall * min(1.25f, q.rain)); if (q.snow) drift(c, FLAKES.first, t, fall)
    }
    /** On the clock, and before its feet. [grow]: how much of the snow has come down on it. */
    fun middle(c: Canvas, t: Float, grow: Float) {
        if (q.snow) caps(c, grow); if (q.rain > 0 && grow > 0) springs(c, t, min(1f, grow * 2) * fall)
        if (wisp != null && low > 0) {
            val p = .34f * q.mist + .12f * q.mist * q.mist; fade(c, low - tall * .72f, low, tones.mist, p); fade(c, low, low + 420, tones.mist, 0f, p)
            put(c, wisp, -300 - t * 11, low - tall * .5f - 60, 2500f, tall * .7f + 120, .6f * q.mist)
        }
    }
    /** Before everything. [calm]: how far it has come to rest. */
    fun before(c: Canvas, t: Float, calm: Float) {
        if (wisp != null && q.mist > .9f) { fade(c, feet - 200, feet + 500, tones.mist, .42f); fade(c, feet + 500, Paper.HIGH, tones.mist, .12f, .42f); put(c, wisp, -800 + t * 20, feet - 60, 3000f, 760f, .7f) }
        if (q.rain > 0) fall(c, DROPS.second, t, (1 - .55f * calm) * fall * min(1.25f, q.rain)); if (q.snow) drift(c, FLAKES.second, t, (1 - .35f * calm) * fall)
    }

    private fun fall(c: Canvas, l: List<FloatArray>, t: Float, far: Float) {
        val h = Paper.HIGH + 900; val a = atan(LEAN) * 180 / PI.toFloat(); paint.color = Color.WHITE
        for (f in l) {
            val y = (f[1] + t * f[2] / h) % 1 * h - 700; m.setTranslate(-DROP.width / 2f, 0f); m.postScale(f[4] / DROP.width, f[3] / DROP.height); m.postRotate(a); m.postTranslate(f[0] - y * LEAN, y)
            paint.alpha = (255 * (f[5] * far).coerceIn(0f, 1f)).roundToInt(); c.drawBitmap(DROP, m, paint)
        }
        paint.alpha = 255
    }
    private fun drift(c: Canvas, l: List<FloatArray>, t: Float, far: Float) { val h = Paper.HIGH + 120; for (f in l) { val r = f[3]; val y = (f[1] + t * f[2] / h) % 1 * h - 60; put(c, FLAKE, f[0] + sin(t * .9f + f[4]) * r * 1.6f - r, y - r, r * 2, r * 2, f[5] * far) } }

    private val edge = Path()
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND }
    private fun caps(c: Canvas, grow: Float) {
        if (grow <= 0) return
        for (row in tops) for ((a, b) in row.flats) {
            val n = b - a + 1; val h = row.h
            fun away(i: Int) = (min(i, n - 1 - i) + .5f) * STEP
            fun x(i: Int) = (a + i + .5f) * STEP
            val level = FloatArray(n) { i -> var s = 0f; for (j in -3..3) s += row.e[a + (i + j).coerceIn(0, n - 1)]; s / 7 }
            fun y(i: Int) = level[i]
            fun thick(i: Int): Float { val k = min(1f, away(i) / (h * .17f)); return h * .1f * min(1f, sqrt(n * STEP / (h * .45f))) * sqrt(k * (2 - k)) * (.6f + .8f * noise((a + i) * STEP / 70f, 3.5f)) * grow }
            fun low(i: Int) = h * .012f + h * .03f * noise((a + i) * STEP / 34f, 9.5f) * grow * min(1f, away(i) / (h * .06f))
            edge.rewind(); for (i in 1 until n - 1) if (i > 1) edge.lineTo(x(i), y(i) + low(i)) else edge.moveTo(x(i), y(i) + low(i))
            for ((w, o) in UNDER) { line.color = Color.argb((255 * o * grow).roundToInt(), 38, 58, 96); line.strokeWidth = h * w; c.drawPath(edge, line) }
            var top = 1e9f; edge.rewind(); for (i in 0 until n) { val v = y(i) - thick(i); top = min(top, v); if (i > 0) edge.lineTo(x(i), v) else edge.moveTo(x(i), v) }; for (i in n - 1 downTo 0) edge.lineTo(x(i), y(i) + low(i)); edge.close()
            paint.alpha = 255; paint.shader = LinearGradient(0f, top, 0f, top + h * .15f, intArrayOf(tone(white, 1f), tone(white, 1f), tone(shaded, 1f)), floatArrayOf(0f, .55f, 1f), Shader.TileMode.CLAMP); c.drawPath(edge, paint); paint.shader = null
        }
    }
    /** Drops that meet the digits spring up again. The same places all the time, each with a beat of its own. */
    private fun springs(c: Canvas, t: Float, far: Float) {
        val n = Rand(57)
        for (row in tops) for ((a, b) in row.flats) { val m = max(1, ((b - a) * STEP / 46f).roundToInt()); for (i in 0 until m) {
            val x = (a + (b - a) * (i + n.next()) / m) * STEP; val y = row.e[min(row.e.size - 1, (x / STEP).roundToInt())].let { if (it > 0) it else row.e[a] }; val p = (n.next() + t * (1.5f + n.next() * .9f)) % 1; val s = n.next() - .5f
            for (j in 0..2) { val v = (j - 1) * 34 + s * 24; val up = 40 + 18 * ((j * 7 + i) % 3) / 2f; val r = 3.4f - 1.2f * p; put(c, FLAKE, x + v * p - r, y - up * 4 * p * (1 - p) * (if (j == 1) 1.25f else .8f) - r, r * 2, r * 2, far * .85f * (1 - p * p)) }
        } }
    }

    /** The numbers of studio/air.js, one after the other. */
    private class Rand(seed: Int) { private var r = seed.toLong(); fun next(): Float { r = r * 16807 % 2147483647; return r / 2147483647f } }

    companion object {
        const val STEP = 4
        private const val LEAN = .085f
        /** Seconds it falls while somebody looks, and until it stands after that. */
        private const val LIVE = 7f
        private const val REST = 3f
        const val ALL = LIVE + REST
        fun calm(s: Float) = ((s - LIVE) / REST).coerceIn(0f, 1f)
        fun time(s: Float) = calm(s).let { min(s, LIVE) + (it - it * it / 2) * REST }

        private val SORTS = mapOf(
            "partly" to Sort(.56f, .05f, .9f, 1f, floatArrayOf(1f, 1f, 1f), 0f),
            "cloud" to Sort(.78f, .6f, .2f, .74f, floatArrayOf(.88f, .91f, .95f), .2f),
            "fog" to Sort(.5f, .8f, .1f, .55f, floatArrayOf(.92f, .94f, .96f), 1f),
            "rain" to Sort(.92f, .86f, 0f, .66f, floatArrayOf(.66f, .73f, .82f), .42f, rain = 1f),
            "storm" to Sort(1f, .95f, 0f, .58f, floatArrayOf(.5f, .57f, .69f), .42f, rain = 1.4f, bolt = true),
            "snow" to Sort(.86f, .8f, 0f, .6f, floatArrayOf(.9f, .95f, 1.02f), .5f, snow = true),
        )
        /** What of the weather outside is drawn: a few clouds only where the sky is painted, for a picture has its own; and a clear sky is what is there already. */
        fun kind(state: String?, sun: Boolean): String? = (if (state == "night") "partly" else state)?.takeIf { it in SORTS && (it != "partly" || sun) }

        private fun lum(c: FloatArray) = c[0] * .3f + c[1] * .59f + c[2] * .11f
        private fun rgb(c: Int) = floatArrayOf(Color.red(c).toFloat(), Color.green(c).toFloat(), Color.blue(c).toFloat())
        private fun rgb(c: FloatArray) = Color.rgb(c[0].coerceIn(0f, 255f).roundToInt(), c[1].coerceIn(0f, 255f).roundToInt(), c[2].coerceIn(0f, 255f).roundToInt())
        private fun tone(c: FloatArray, a: Float) = Paper.alpha(rgb(c), a)
        private fun up(c: FloatArray, a: Float) = FloatArray(3) { c[it] + (255 - c[it]) * a }

        /** What the light of the hour becomes under it. */
        fun grade(l: Paper.Light, kind: String): Paper.Light {
            val q = SORTS.getValue(kind); val s = l.sky.map(::rgb); val mid = lum(s[1]); val dim = lum(q.tint) * .92f + .08f
            return Paper.Light(IntArray(3) { n -> val c = s[n]; val g = (lum(c) * .55f + mid * .45f) * dim; val d = 1 - min(1f, g / 120); val to = floatArrayOf(.9f - .14f * d, .985f, 1.12f + .3f * d); rgb(FloatArray(3) { c[it] + (g * to[it] + 4 * d - c[it]) * q.grey }) },
                l.ink, l.sun, l.glow * q.glow, FloatArray(3) { l.tint[it] * q.tint[it] }, l.sat * q.sat, l.stars * max(0f, 1 - q.cover * 1.3f))
        }
        private fun tones(l: Paper.Light, sun: Boolean, y: Float, kind: String): Tones {
            if (sun) { val (a, b, c) = l.sky.map(::rgb); return if (kind == "partly") Tones(up(c, .8f), FloatArray(3) { b[it] * .35f + (c[it] * .7f + 255 * .3f) * .65f }, c) else Tones(up(c, .3f), FloatArray(3) { (a[it] * .45f + b[it] * .55f) * .86f }, up(c, .12f)) }
            val g = 46 + 190 * y / 255; val t = l.tint; val most = t.max(); val lite = FloatArray(3) { min(255f, g * floatArrayOf(.95f, .975f, 1f)[it] * (.25f + .75f * t[it] / most) * (.35f + .65f * most)) }
            return Tones(lite, FloatArray(3) { lite[it] * floatArrayOf(.6f, .64f, .7f)[it] }, FloatArray(3) { lite[it] * .94f })
        }
        /** Digits that would be lost before these clouds go away from them, to the light or to the dark. */
        fun ink(c: Int, l: Paper.Light, y: Float, kind: String): Int {
            val t = tones(l, false, y, kind); val b = lum(FloatArray(3) { (t.lite[it] + t.dark[it]) / 2 }); val now = lum(rgb(c)); if (abs(now - b) > 84) return c
            val to = Color.parseColor(if (b < 150) "#f4f7ff" else "#1c2534"); return Paper.mix(c, to, (((if (b < 150) b + 92 else b - 92) - now) / (lum(rgb(to)) - now)).coerceIn(0f, 1f))
        }

        private val GRID = Rand(11).let { r -> FloatArray(4096) { r.next() } }
        private fun noise(x: Float, y: Float): Float {
            val i = floor(x).toInt(); val j = floor(y).toInt(); val f = x - i; val h = y - j; val u = f * f * (3 - 2 * f); val v = h * h * (3 - 2 * h); val a = i and 63; val b = (i + 1) and 63; val c = (j and 63) * 64; val d = ((j + 1) and 63) * 64
            val p = GRID[c + a] + (GRID[c + b] - GRID[c + a]) * u; val q = GRID[d + a] + (GRID[d + b] - GRID[d + a]) * u; return p + (q - p) * v
        }
        private fun sm(a: Float, b: Float, v: Float) = ((v - a) / (b - a)).coerceIn(0f, 1f).let { it * it * (3 - 2 * it) }
        private fun byte(v: Float) = v.coerceIn(0f, 255f).roundToInt()

        /** Clouds as they are seen from below: near and large above, small and close together at the horizon. */
        private fun cover(cover: Float, t: Tones, seed: Int): Bitmap {
            val w = 240; val h = 200; val d = IntArray(w * h); val lo = .74f - .62f * cover; val fine = FloatArray(5); var o = 0
            for (j in 0 until h) {
                val v = j / (h - 1f); val z = 1 / (1.16f - v); val a = 2.1f * z; val b = z * 3.4f + seed; val edge = 1 - sm(.66f, .99f, v); for (m in 0..4) fine[m] = HALF[m] * (w / (a * (1 shl m)) / 3 - .4f).coerceIn(0f, 1f)
                for (i in 0 until w) {
                    val u = (i / (w - 1f) - .5f) * a + 20; var f = 0f; var g = 0f
                    for (m in 0..4) { val k = (1 shl m).toFloat(); val n = fine[m]; if (n > 0) f += n * noise(u * k, b * k); f += (HALF[m] - n) * .5f; if (m < 3) g += HALF[m] * noise(u * k, (b + .42f) * k) }
                    f /= 1.9375f; val s = sm(lo, lo + .34f, f); val l = (.5f + (g / 1.75f - f) * 2.6f + (.5f - s) * .5f * (1 - cover * .5f)).coerceIn(0f, 1f)
                    d[o++] = Color.argb(byte(255 * s * edge * (.9f + .1f * cover)), byte(t.dark[0] + (t.lite[0] - t.dark[0]) * l), byte(t.dark[1] + (t.lite[1] - t.dark[1]) * l), byte(t.dark[2] + (t.lite[2] - t.dark[2]) * l))
                }
            }
            return Bitmap.createBitmap(d, w, h, Bitmap.Config.ARGB_8888)
        }
        private fun wisp(t: Tones, seed: Int): Bitmap {
            val w = 160; val h = 48; val d = IntArray(w * h); val c = rgb(t.mist) and 0xffffff; var o = 0
            for (j in 0 until h) { val b = sin(PI.toFloat() * (j + .5f) / h).pow(1.5f); for (i in 0 until w) {
                val x = i / w.toFloat(); val e = min(1f, min(x, 1 - x) * 5); var f = 0f; for (m in 0..3) { val k = (1 shl m).toFloat(); f += HALF[m] * noise(x * 7 * k + seed, j / h.toFloat() * 2.6f * k + seed) }
                d[o++] = c or (byte(255 * ((f / 1.875f - .3f) / .42f).coerceIn(0f, 1f) * b * e) shl 24)
            } }
            return Bitmap.createBitmap(d, w, h, Bitmap.Config.ARGB_8888)
        }
        private val HALF = floatArrayOf(1f, .5f, .25f, .125f, .0625f)
        private fun white(w: Int, h: Int, a: (Float, Float) -> Float) = Bitmap.createBitmap(IntArray(w * h) { Color.argb(byte(255 * a(it % w + .5f, it / w + .5f)), 255, 255, 255) }, w, h, Bitmap.Config.ARGB_8888)
        /** A drop on its way, thin above and full below, and a flake. */
        private val DROP by lazy { white(9, 64) { x, y -> val v = y / 64; val u = x / 9 * 2 - 1; v.pow(1.6f) * min(1f, (1 - v) * 9) * max(0f, 1 - u * u).pow(1.5f) } }
        private val FLAKE by lazy { white(32, 32) { x, y -> val v = ((1 - hypot(x - 16, y - 16) / 16) / .62f).coerceIn(0f, 1f); v * v * (3 - 2 * v) } }
        /** What falls: far ones behind the landscape, near ones before everything. Where, when, how fast, how long or large, how wide or where it sways, how strong. */
        private val DROPS = Rand(21).let { n -> List(170) { floatArrayOf(n.next() * 2000 - 160, n.next(), 1700 + 900 * n.next(), 110 + 90 * n.next(), 4.5f + 2.5f * n.next(), .26f + .3f * n.next()) } to List(30) { floatArrayOf(n.next() * 2200 - 160, n.next(), 3300 + 1500 * n.next(), 340 + 280 * n.next(), 9 + 7 * n.next(), .12f + .16f * n.next()) } }
        private val FLAKES = Rand(33).let { n -> List(150) { floatArrayOf(n.next() * 1700 - 50, n.next(), 120 + 110 * n.next(), 5 + 7 * n.next(), n.next() * 6.28f, .45f + .5f * n.next()) } to List(26) { floatArrayOf(n.next() * 1700 - 50, n.next(), 260 + 170 * n.next(), 20 + 26 * n.next(), n.next() * 6.28f, .35f + .35f * n.next()) } }
        private val UNDER = listOf(.05f to .1f, .03f to .12f, .014f to .14f)
        /** Two short flashes, far behind the landscape. */
        private fun bolt(t: Float): Float { var f = 0f; for (b in floatArrayOf(1.3f, 5.1f)) { val e = t - b; if (e > 0 && e < .5f) f = max(f, if (e < .06f) 1f else if (e < .13f) .2f else .75f * (1 - (e - .13f) / .37f)) }; return f }
    }
}
