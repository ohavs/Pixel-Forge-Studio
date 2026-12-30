package com.ohav.pixelforge.widget

import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Shader
import kotlin.math.PI
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.tan

/** A strip of paper folded along points, and figures folded out of one: the sums of studio/strip.js. */
object Strip {
    /** One piece between two creases: its four corners, the way of its colour, and three colours along it. */
    class Leg(val q: FloatArray, val g: FloatArray, val c: IntArray)

    private class Way(val loop: Boolean, vararg val p: Float)
    private val FIG = mapOf(
        '0' to listOf(Way(true, 0f, 0f, 1f, 0f, 1f, 2f, 0f, 2f)), '1' to listOf(Way(false, .15f, 0f, .72f, 0f, .72f, 2f)), '2' to listOf(Way(false, 0f, 0f, 1f, 0f, 1f, 1f, 0f, 1f, 0f, 2f, 1f, 2f)),
        '3' to listOf(Way(false, 0f, 0f, 1f, 0f, 1f, 2f, 0f, 2f), Way(false, .2f, 1f, 1f, 1f)), '4' to listOf(Way(false, 0f, 0f, 0f, 1f, 1f, 1f), Way(false, 1f, 0f, 1f, 2f)), '5' to listOf(Way(false, 1f, 0f, 0f, 0f, 0f, 1f, 1f, 1f, 1f, 2f, 0f, 2f)),
        '6' to listOf(Way(false, 1f, 0f, 0f, 0f, 0f, 2f, 1f, 2f, 1f, 1f, 0f, 1f)), '7' to listOf(Way(false, 0f, 0f, 1f, 0f, 1f, 2f)), '8' to listOf(Way(true, 0f, 0f, 1f, 0f, 1f, 2f, 0f, 2f), Way(false, 0f, 1f, 1f, 1f)),
        '9' to listOf(Way(false, 1f, 1f, 0f, 1f, 0f, 0f, 1f, 0f, 1f, 2f, 0f, 2f)), '-' to listOf(Way(false, .1f, 1f, .9f, 1f)), '%' to listOf(Way(false, .08f, 2f, .92f, 0f)))
    private val BLACK = floatArrayOf(0f, 0f, 0f)
    private val WHITE = floatArrayOf(255f, 255f, 255f)

    fun rgb(c: Int) = floatArrayOf((c shr 16 and 255).toFloat(), (c shr 8 and 255).toFloat(), (c and 255).toFloat())
    private fun blend(a: FloatArray, b: FloatArray, t: Float) = FloatArray(3) { a[it] + (b[it] - a[it]) * t }
    private fun ink(c: FloatArray) = -0x1000000 or (c[0].roundToInt() shl 16) or (c[1].roundToInt() shl 8) or c[2].roundToInt()
    fun run(c: List<FloatArray>, t: Float): FloatArray { val k = t.coerceIn(0f, 1f) * (c.size - 1); val i = floor(k).toInt(); return blend(c[i], c[min(c.size - 1, i + 1)], k - i) }

    /** Every leg is cut on the crease, and is dark where it goes under. */
    fun legs(p: List<FloatArray>, b: Float, loop: Boolean, sk: Float, col: (Float) -> FloatArray): List<Leg> {
        val n = p.size; val m = if (loop) n else n - 1; val h = b / 2
        fun at(i: Int) = p[(i + n) % n]
        fun un(a: FloatArray, z: FloatArray): FloatArray { val l = hypot(z[0] - a[0], z[1] - a[1]).let { if (it == 0f) 1f else it }; return floatArrayOf((z[0] - a[0]) / l, (z[1] - a[1]) / l) }
        fun bend(u: FloatArray, v: FloatArray) = tan(atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) / 2).coerceIn(-2.5f, 2.5f)
        return List(m) { i ->
            val a = at(i); val z = at(i + 1); val u = un(a, z); val x = -u[1] * h; val y = u[0] * h; val from = loop || i > 0; val to = loop || i < m - 1
            val f = if (from) bend(un(at(i - 1), a), u) * h else 0f; val t = if (to) bend(u, un(z, at(i + 2))) * h else 0f
            val a0 = if (from) f else -h - sk * b; val a1 = if (from) -f else -h + sk * b; val e0 = if (to) -t else h - sk * b; val e1 = if (to) t else h + sk * b; val c = col(if (m > 1) i / (m - 1f) else 0f)
            Leg(floatArrayOf(a[0] + x + u[0] * a0, a[1] + y + u[1] * a0, z[0] + x + u[0] * e0, z[1] + y + u[1] * e0, z[0] - x + u[0] * e1, z[1] - y + u[1] * e1, a[0] - x + u[0] * a1, a[1] - y + u[1] * a1),
                floatArrayOf(a[0] - u[0] * h, a[1] - u[1] * h, z[0] + u[0] * h, z[1] + u[1] * h), intArrayOf(ink(blend(c, BLACK, if (from) .34f else .04f)), ink(c), ink(blend(c, WHITE, .3f))))
        }
    }

    /** A square on its corner, half of it folded over. */
    private fun gem(x: Float, y: Float, r: Float, c: FloatArray): List<Leg> {
        val s = r * .5f; val l = ink(blend(c, WHITE, .35f))
        return listOf(Leg(floatArrayOf(x, y - r, x - r, y, x - s, y + s, x + s, y - s), floatArrayOf(x - r, y, x, y), intArrayOf(ink(blend(c, BLACK, .25f)), ink(c), ink(c))), Leg(floatArrayOf(x + s, y - s, x + r, y, x, y + r, x - s, y + s), floatArrayOf(x, y, x + r, y), intArrayOf(l, l, l)))
    }

    private fun wide(c: Char, m: Float) = when (c) { ':' -> .124f; '°' -> .2f; ' ' -> .16f; else -> .2643f * m + .1124f }
    fun width(s: String, m: Float) = s.fold(-.0472f) { v, c -> v + wide(c, m) + .0472f }

    fun figures(s: String, x: Float, y: Float, z: Float, m: Float, c: List<FloatArray>): List<Leg> {
        val across = .2643f * m * z; val tall = .6076f * z; val b = .1124f * z; val all = width(s, m) * z; val top = y - tall / 2; val out = ArrayList<Leg>(); var at = x
        for (ch in s) {
            val w = wide(ch, m) * z; val t0 = (at - x) / all; val left = at
            val tone = { t: Float -> run(c, t0 + w / all * (.5f + .5f * sin(t * 5))) }
            when (ch) {
                ':' -> for (v in floatArrayOf(.3f, .7f)) out += gem(left + w / 2, top + tall * v, b * .566f, run(c, t0))
                '°' -> out += legs(List(8) { val a = (it + .5f) * PI.toFloat() / 4; floatArrayOf(left + w / 2 + z * .088f * sin(a), top + z * .045f - z * .088f * cos(a)) }, z * .05f, true, .22f, tone)
                else -> FIG[ch]?.asReversed()?.forEach { l -> out += legs(List(l.p.size / 2) { floatArrayOf(left + b / 2 + l.p[it * 2] * across, top + l.p[it * 2 + 1] * tall / 2) }, b, l.loop, .22f, tone) }
            }
            if (ch == '%') { out += gem(left + w * .24f, top + tall * .13f, b * .6f, run(c, t0)); out += gem(left + w * .76f, top + tall * .87f, b * .6f, run(c, t0)) }
            at += w + .0472f * z
        }
        return out
    }

    fun draw(c: Canvas, l: List<Leg>, a: Float) {
        if (a <= 0f || l.isEmpty()) return
        val n = if (a < 1f) c.saveLayerAlpha(null, (a * 255).roundToInt()) else -1
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.DITHER_FLAG).apply { style = Paint.Style.FILL_AND_STROKE; strokeWidth = .8f; strokeJoin = Paint.Join.ROUND }
        for (i in l) {
            paint.shader = LinearGradient(i.g[0], i.g[1], i.g[2], i.g[3], i.c, floatArrayOf(0f, .42f, 1f), Shader.TileMode.CLAMP)
            c.drawPath(Path().apply { moveTo(i.q[0], i.q[1]); lineTo(i.q[2], i.q[3]); lineTo(i.q[4], i.q[5]); lineTo(i.q[6], i.q[7]); close() }, paint)
        }
        if (n >= 0) c.restoreToCount(n)
    }
}
