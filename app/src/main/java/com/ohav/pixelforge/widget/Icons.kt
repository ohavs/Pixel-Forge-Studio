package com.ohav.pixelforge.widget

import android.content.ComponentName
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Rect
import android.graphics.drawable.AdaptiveIconDrawable
import android.graphics.drawable.Drawable
import android.os.Build
import android.util.LruCache
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

/**
 * The icons of apps for a folder that has a look of its own: either the whole square of an icon, to be cut in any shape,
 * or only its sign, to be painted in any colour.
 */
object Icons {
    private val kept = object : LruCache<String, Bitmap>(10 shl 20) { override fun sizeOf(key: String, value: Bitmap) = value.byteCount }
    private const val N = 192

    private fun icon(c: Context, id: String): Drawable = c.packageManager.let { m ->
        val part = ComponentName.unflattenFromString(id)!!
        runCatching { m.getActivityIcon(part) }.getOrElse { m.getApplicationIcon(part.packageName) }
    }

    private fun paint(n: Int, f: (Canvas) -> Unit) = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888).also { f(Canvas(it)) }
    /** The layers of an icon are half as large again as what a launcher shows of them. */
    private fun Drawable.layer(c: Canvas, n: Int) { setBounds(-n / 4, -n / 4, n + n / 4, n + n / 4); draw(c) }

    /** The icon from edge to edge, without the shape the launcher gives it. */
    fun full(c: Context, id: String, px: Int): Bitmap = kept["f$px$id"] ?: icon(c, id).let { d ->
        if (d is AdaptiveIconDrawable) paint(px) { k -> k.drawColor(Color.WHITE); d.background?.layer(k, px); d.foreground?.layer(k, px) }
        else {
            // an old icon: one that fills its square is widened by its own edge, one with a shape of its own stands on white
            val b = paint(px) { d.setBounds(0, 0, px, px); d.draw(it) }
            val edge = edge(b)
            paint(px) { k ->
                k.drawColor(edge ?: Color.WHITE)
                if (edge != null) k.drawBitmap(b, 0f, 0f, null) else { val q = (px * .14f).roundToInt(); d.setBounds(q, q, px - q, px - q); d.draw(k) }
            }
        }
    }.also { kept.put("f$px$id", it) }

    /** The colour along the edge of a picture that covers its square (or a circle in it), or null. */
    private fun edge(b: Bitmap): Int? {
        val p = b.pixels()
        if (p.count { Color.alpha(it) > 200 } < p.size * .76f) return null
        val rim = (0 until 72).mapNotNull { a ->
            val x = kotlin.math.cos(a * Math.PI / 36); val y = kotlin.math.sin(a * Math.PI / 36)
            p[((.5 + y * .465) * b.height).toInt() * b.width + ((.5 + x * .465) * b.width).toInt()].takeIf { Color.alpha(it) > 200 }
        }
        return middle(rim)
    }

    private fun middle(l: List<Int>): Int? {
        if (l.isEmpty()) return null
        fun m(f: (Int) -> Int) = l.map(f).sorted()[l.size / 2]
        return Color.rgb(m(Color::red), m(Color::green), m(Color::blue))
    }

    private fun Bitmap.pixels() = IntArray(width * height).also { getPixels(it, 0, width, 0, 0, width, height) }

    /** Only the sign of an icon, white on nothing, cut to its own size. Null for an icon that has none to be found. */
    fun sign(c: Context, id: String): Bitmap? = kept["s$id"] ?: runCatching { find(icon(c, id)) }.getOrNull()?.also { kept.put("s$id", it) }

    private fun find(d: Drawable): Bitmap? {
        val own = if (d is AdaptiveIconDrawable && Build.VERSION.SDK_INT >= 33) d.monochrome else null
        if (own != null) return cut(paint(N) { own.setTint(Color.WHITE); own.layer(it, N) }.pixels().let { p -> FloatArray(p.size) { Color.alpha(p[it]) / 255f } })
        val whole: IntArray
        val ground: (Int) -> Int
        if (d is AdaptiveIconDrawable) {
            val back = paint(N) { it.drawColor(Color.WHITE); d.background?.layer(it, N) }.pixels()
            val front = paint(N) { d.foreground?.layer(it, N) }
            whole = paint(N) { it.drawColor(Color.WHITE); d.background?.layer(it, N); d.foreground?.layer(it, N) }.pixels()
            // a picture that was put whole in the front layer hides the ground: then its own edge is the ground
            val f = front.pixels()
            val rim = (0 until N).flatMap { listOf(it, (N - 1) * N + it, it * N, it * N + N - 1) }
            val over = rim.count { Color.alpha(f[it]) > 200 } > rim.size * .6f
            val g = if (over) middle(rim.map { whole[it] })!! else 0
            ground = if (over) { _ -> g } else { i -> back[i] }
        } else {
            val b = paint(N) { d.setBounds(0, 0, N, N); d.draw(it) }
            val edge = edge(b) ?: return cut(b.pixels().let { p -> FloatArray(p.size) { Color.alpha(p[it]) / 255f } })
            whole = paint(N) { it.drawColor(edge); it.drawBitmap(b, 0f, 0f, null) }.pixels()
            ground = { edge }
        }
        val far = FloatArray(whole.size) { i -> apart(whole[i], ground(i)) }
        // the corners belong to the launcher, not to the sign
        for (i in far.indices) { val x = i % N - N / 2f; val y = i / N - N / 2f; if (x * x + y * y > N * N * .25f) far[i] = 0f }
        val top = far.sortedArray().let { it[(it.size * .985f).toInt()] }
        if (top < .1f) return null
        return cut(FloatArray(far.size) { ((far[it] / top - .16f) / .38f).coerceIn(0f, 1f) })
    }

    private fun apart(a: Int, b: Int): Float {
        val r = Color.red(a) - Color.red(b); val g = Color.green(a) - Color.green(b); val l = Color.blue(a) - Color.blue(b)
        return sqrt((r * r * .3f + g * g * .55f + l * l * .15f)) / 255f
    }

    /** What is inked, in the middle of a square of its size. */
    private fun cut(ink: FloatArray): Bitmap? {
        val r = Rect(N, N, -1, -1)
        var n = 0
        for (i in ink.indices) if (ink[i] > .35f) { val x = i % N; val y = i / N; n++; r.set(min(r.left, x), min(r.top, y), max(r.right, x), max(r.bottom, y)) }
        if (n < N * N * .012f) return null
        val side = max(r.width(), r.height()) + 5
        val all = Bitmap.createBitmap(IntArray(ink.size) { Color.argb((ink[it] * 255).roundToInt(), 255, 255, 255) }, N, N, Bitmap.Config.ARGB_8888)
        return paint(side) { it.drawBitmap(all, side / 2f - r.exactCenterX() - .5f, side / 2f - r.exactCenterY() - .5f, null) }
    }
}
