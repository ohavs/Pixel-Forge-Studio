package com.ohav.pixelforge.wall

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import com.ohav.pixelforge.widget.Scene
import java.util.Random
import kotlin.math.PI
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * One mountain through the whole day: a sky that is painted, the clock in front of it, and the mountain in front of the clock.
 * Lengths are parts of the width of the screen, so that the mountain and the digits always meet in the same place.
 */
class Cliff(private val context: Context, private val w: Int, private val h: Int, hard: Boolean = true) {
    /** The colours of one moment: the sky from above to the horizon, the digits, the light of the sun, and how the mountain takes it. */
    class Light(val sky: IntArray, val ink: Int, val sun: Int, val glow: Float, val tint: FloatArray, val sat: Float, val stars: Float, val shade: Float) {
        fun to(o: Light, t: Float) = Light(IntArray(3) { mix(sky[it], o.sky[it], t) }, mix(ink, o.ink, t), mix(sun, o.sun, t), glow + (o.glow - glow) * t, FloatArray(3) { tint[it] + (o.tint[it] - tint[it]) * t }, sat + (o.sat - sat) * t, stars + (o.stars - stars) * t, shade + (o.shade - shade) * t)
    }

    /** What the digits do now. [at] tells for each character how far it is on its way up, 1 when it stands. */
    class Face(val text: String, val date: String, val said: Float, val at: (Int) -> Float)

    private val mountain: Bitmap = context.assets.open("wall/cliff.webp").use {
        BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inPreferredConfig = if (hard) Bitmap.Config.HARDWARE else Bitmap.Config.ARGB_8888 })!!
    }
    private val across = w.toFloat()
    /** The width of the screen, or less when it lies on its side. */
    private val u = min(across, h * .62f)
    /** Pixels of the screen to a pixel of the photo: one on a screen 1440 wide. */
    private val k = max(across / SEEN, h * .44f / mountain.height)
    private val top = max(h - mountain.height * k, h * .4f)

    private val digits = Paint(Paint.ANTI_ALIAS_FLAG).apply { typeface = Scene.face(context, "anton"); textSize = 400f }
    private val words = Paint(Paint.ANTI_ALIAS_FLAG).apply { typeface = Scene.face(context, "heebo5"); textAlign = Paint.Align.CENTER; textSize = u * .043f }
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply { isDither = true }
    private val zero = Rect().also { digits.getTextBounds("0", 0, 1, it) }
    private val wide = digits.measureText("00:00")
    private val foot = top + u * SINK
    private val tall = u * TALL
    private val sx = u * WIDE / wide
    private val sy = tall / zero.height()
    /** So far down no part of the digits is seen, not even at the feet of the mountain. */
    private val travel = tall + u * .36f
    private val stars = Random(7).let { r -> List(130) { floatArrayOf(r.nextFloat() * w, r.nextFloat() * r.nextFloat() * (top + u * .3f), .6f + r.nextFloat() * 1.7f, .25f + r.nextFloat() * .75f) } }

    fun draw(c: Canvas, now: Float, rise: Int, set: Int, pan: Float, face: Face?) {
        val l = light(now, rise, set)
        paint.colorFilter = null; paint.alpha = 255
        paint.shader = LinearGradient(0f, 0f, 0f, top + u * .34f, l.sky, floatArrayOf(0f, .56f, 1f), Shader.TileMode.CLAMP); c.drawRect(0f, 0f, across, h.toFloat(), paint)
        if (l.stars > .01f) { paint.shader = null; paint.color = Color.WHITE; for (s in stars) { paint.alpha = (255 * s[3] * l.stars).roundToInt(); c.drawCircle(s[0] + pan * u * .004f, s[1], s[2] * u / SEEN, paint) } }
        if (l.glow > .01f) { // the sun itself is behind the digits; what is seen is its light
            val d = ((now - rise) / (set - rise)).coerceIn(-.04f, 1.04f); val x = across * (.06f + .88f * d); val y = top + u * .2f - sin(d.coerceIn(0f, 1f) * PI.toFloat()) * u * .95f
            paint.shader = RadialGradient(x, y, u * .78f, intArrayOf(alpha(l.sun, l.glow), alpha(l.sun, l.glow * .34f), alpha(l.sun, 0f)), floatArrayOf(0f, .36f, 1f), Shader.TileMode.CLAMP); paint.alpha = 255; c.drawRect(0f, 0f, across, h.toFloat(), paint)
        }
        if (face != null) {
            digits.color = l.ink; var x = (across - digits.measureText(face.text) * sx) / 2 + pan * u * .014f
            for (i in face.text.indices) {
                val s = face.text.substring(i, i + 1); val up = face.at(i)
                if (up > 0f) { c.save(); c.translate(x, foot + (1 - up) * travel); c.scale(sx, sy); c.drawText(s, 0f, -zero.bottom.toFloat(), digits); c.restore() }
                x += digits.measureText(s) * sx
            }
            if (face.said > 0f) { words.color = alpha(l.ink, face.said * .94f); c.drawText(face.date, across / 2 + pan * u * .014f, foot - tall - u * .05f + (1 - face.said) * u * .03f, words) }
        }
        paint.shader = null; paint.alpha = 255; paint.colorFilter = ColorMatrixColorFilter(ColorMatrix().apply { setSaturation(l.sat); postConcat(ColorMatrix().apply { setScale(l.tint[0], l.tint[1], l.tint[2], 1f) }) })
        val x = across / 2 - mountain.width * k / 2 + pan * across * MOVE
        c.drawBitmap(mountain, null, RectF(x, top, x + mountain.width * k, top + mountain.height * k), paint)
        paint.colorFilter = null // names of apps are read on the snow too
        if (l.shade > .01f) { paint.shader = LinearGradient(0f, h * .66f, 0f, h.toFloat(), Color.TRANSPARENT, alpha(Color.rgb(18, 22, 34), l.shade), Shader.TileMode.CLAMP); c.drawRect(0f, h * .66f, across, h.toFloat(), paint) }
        paint.shader = null
    }

    companion object {
        private const val SEEN = 1440f
        private const val SINK = .145f
        private const val TALL = .68f
        private const val WIDE = .87f
        /** How far the mountain goes to each side with the pages of the home screen. The picture is wider than the screen by a little more. */
        private const val MOVE = .05f

        private fun light(a: Int, b: Int, c: Int, ink: Int, sun: Int, glow: Float, tint: FloatArray, ex: Float, sat: Float = 1f, stars: Float = 0f, shade: Float = .2f) =
            Light(intArrayOf(a, b, c).map { it or (255 shl 24) }.toIntArray(), ink or (255 shl 24), sun or (255 shl 24), glow, FloatArray(3) { tint[it] * ex }, sat, stars, shade)
        private val NIGHT = light(0x050a1c, 0x0e1f45, 0x2f4c7c, 0xeaf1ff, 0xdfe8ff, 0f, floatArrayOf(.40f, .52f, .84f), .62f, .72f, 1f, .1f)
        private val ROSE = light(0x4f66b4, 0xd796b4, 0xffd3c2, 0xfffaf4, 0xffe2c0, .5f, floatArrayOf(1.02f, .86f, .90f), .92f)
        private val MORNING = light(0x3f7cc8, 0x8fbbe6, 0xffe9d2, 0xffffff, 0xfff1d0, .42f, floatArrayOf(1.04f, .98f, .92f), 1f, shade = .28f)
        private val DAY = light(0x2464ba, 0x5a9bdc, 0xbfdcf2, 0xffffff, 0xfffaf0, .2f, floatArrayOf(1f, 1f, 1f), 1f, shade = .34f)
        private val GOLD = light(0x4d62a4, 0xe0977a, 0xffcf8e, 0xfff8ec, 0xffe2a4, .6f, floatArrayOf(1.10f, .87f, .70f), .95f, shade = .26f)
        private val DUSK = light(0x1e1b4c, 0x74417f, 0xee8a6c, 0xffe9da, 0xffb48a, .34f, floatArrayOf(.80f, .58f, .72f), .76f, 1f, .25f, .14f)

        /** The light at a minute of the day, between the ones that stand around it. */
        fun light(now: Float, rise: Int, set: Int): Light {
            val half = (set - rise) / 2f
            fun near(m: Float) = m * (half / 160).coerceAtMost(1f) // a very short day has it all, closer together
            val l = listOf(rise - 80f to NIGHT, rise - 8f to ROSE, rise + near(45f) to MORNING, rise + near(130f) to DAY, set - near(120f) to DAY, set - near(28f) to GOLD, set + 16f to DUSK, set + 78f to NIGHT)
            if (now <= l.first().first || now >= l.last().first) return NIGHT
            val i = l.indexOfLast { it.first <= now }; val (a, b) = l[i] to l[i + 1]
            val t = (now - a.first) / (b.first - a.first); return a.second.to(b.second, t * t * (3 - 2 * t))
        }

        fun mix(a: Int, b: Int, t: Float): Int {
            fun m(x: Int, y: Int) = (x + (y - x) * t).roundToInt()
            return Color.rgb(m(Color.red(a), Color.red(b)), m(Color.green(a), Color.green(b)), m(Color.blue(a), Color.blue(b)))
        }
        fun alpha(c: Int, a: Float) = (c and 0xffffff) or ((255 * a.coerceIn(0f, 1f)).roundToInt() shl 24)
    }
}
