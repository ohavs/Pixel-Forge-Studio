package com.ohav.pixelforge.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BlendMode
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Typeface
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import kotlin.math.PI
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * Draws the node tree that studio/export.js writes (the same tree the watch face is made from) at one moment.
 * A widget is a still picture, so nodes that belong only to an awake watch (vis "act") are skipped.
 */
class Scene(private val context: Context, private val dir: File, private val tree: JSONObject, private val now: Now) {
    val width = tree.getInt("w")
    val height = tree.getInt("h")
    private val w get() = width
    private val h get() = height
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

    /** Areas that open another app, in tree pixels. */
    val taps = mutableListOf<Pair<RectF, String>>()

    fun draw(scale: Float): Bitmap {
        val out = Bitmap.createBitmap((w * scale).roundToInt(), (h * scale).roundToInt(), Bitmap.Config.ARGB_8888)
        val c = Canvas(out)
        c.scale(scale, scale)
        val clip = Path().apply { if (tree.optBoolean("round")) addOval(0f, 0f, w.toFloat(), h.toFloat(), Path.Direction.CW) else tree.optInt("r", 60).toFloat().let { addRoundRect(0f, 0f, w.toFloat(), h.toFloat(), it, it, Path.Direction.CW) } }
        // Painted square, then trimmed with a soft edge: clipPath alone would leave a jagged rim.
        c.drawColor(color(tree.getString("back")))
        each(tree.getJSONArray("nodes")) { node(c, it) }
        paint.reset(); paint.isAntiAlias = true; paint.blendMode = BlendMode.DST_IN; paint.color = Color.BLACK
        val mask = Bitmap.createBitmap(out.width, out.height, Bitmap.Config.ALPHA_8)
        Canvas(mask).apply { scale(scale, scale); drawPath(clip, Paint(Paint.ANTI_ALIAS_FLAG)) }
        c.setMatrix(null); c.drawBitmap(mask, 0f, 0f, paint)
        return out
    }

    private inline fun each(l: JSONArray?, f: (JSONObject) -> Unit) { if (l != null) for (i in 0 until l.length()) l.optJSONObject(i)?.let(f) }
    private fun JSONObject.f(k: String) = optDouble(k, 0.0).toFloat()

    private fun slide(n: JSONObject): Float {
        val l = n.optJSONArray("dx") ?: return 0f
        var t = 0f
        for (i in 0 until l.length()) l.getJSONArray(i).let { t += it.getJSONArray(1).optDouble(now.value(it.getString(0)), 0.0).toFloat() }
        return t
    }

    private fun node(c: Canvas, n: JSONObject) {
        if (n.optString("vis") == "act") return
        when (n.getString("k")) {
            "img" -> image(c, n)
            "sw" -> {
                val v = now.value(n.getString("key"))
                val cases = n.getJSONArray("cases")
                for (i in 0 until cases.length()) cases.getJSONArray(i).let { if (it.getString(0).toIntOrNull() == v) { each(it.getJSONArray(1)) { q -> node(c, q) }; return } }
            }
            "if" -> {
                val v = now.value(n.getString("key"))
                val l = n.getJSONArray("in")
                each(n.getJSONArray(if ((0 until l.length()).any { l.getInt(it) == v }) "kids" else "other")) { node(c, it) }
            }
            "g" -> group(c, n)
            "disc" -> { fill(n.getString("c")); c.drawCircle(n.f("x"), n.f("y"), n.f("r"), paint) }
            "fan" -> fan(c, n)
            "tx" -> text(c, n)
            "curve" -> curve(c, n)
        }
    }

    private fun fill(c: String) { paint.reset(); paint.isAntiAlias = true; paint.color = color(c) }

    private fun image(c: Canvas, n: JSONObject) {
        val b = bitmap(n.getString("r")) ?: return
        paint.reset(); paint.isAntiAlias = true; paint.isFilterBitmap = true
        paint.blendMode = when (n.optString("blend")) { "DST_OUT" -> BlendMode.DST_OUT; "MULTIPLY" -> BlendMode.MULTIPLY; "SCREEN" -> BlendMode.SCREEN; else -> null }
        val x = n.f("x") + slide(n)
        c.drawBitmap(b, null, RectF(x, n.f("y"), x + n.f("w"), n.f("y") + n.f("h")), paint)
    }

    private fun bitmap(name: String): Bitmap? = BitmapFactory.decodeFile(File(dir, name).path)

    private fun group(c: Canvas, n: JSONObject) {
        var x = n.f("x") + slide(n)
        var y = n.f("y")
        val gw = n.f("w")
        val gh = n.f("h")
        if (n.has("launch")) taps += RectF(x, y, x + gw, y + gh) to n.getString("launch")
        if (n.has("sun")) { // the disc that climbs and sets twice a day
            val t = ((now.hour + now.minute / 60.0 + 18) % 12) / 12
            x += (n.getDouble("sun") * (300 * t - 150)).toFloat()
            y -= (n.getDouble("sun") * (40 + 110 * sin(PI * t))).toFloat()
        }
        val level = c.save()
        c.translate(x, y)
        if (n.has("rot")) c.rotate(now.angle(n.getString("rot")), gw / 2, gh / 2)
        // Holes (DST_OUT) may only cut what is inside their own group.
        val kids = n.getJSONArray("kids")
        if (kids.toString().contains("DST_OUT")) c.saveLayer(0f, 0f, gw, gh, null)
        each(kids) { node(c, it) }
        c.restoreToCount(level)
    }

    private fun fan(c: Canvas, n: JSONObject) {
        val x = n.f("x"); val y = n.f("y"); val r = n.f("r"); val count = n.getInt("n")
        val a = color(n.getString("a")); val b = color(n.getString("b"))
        val from = now.angle("H"); val span = (now.angle("M") - from + 720) % 360
        val box = RectF(x - r, y - r, x + r, y + r)
        for (i in 0 until count) {
            val t = i / (count - 1f)
            paint.reset(); paint.isAntiAlias = true
            paint.color = Color.rgb(mix(Color.red(a), Color.red(b), t), mix(Color.green(a), Color.green(b), t), mix(Color.blue(a), Color.blue(b), t))
            c.drawArc(box, from - 90 + span * i / count, span * (min(1f, (i + 1.6f) / count) - i / count.toFloat()), true, paint)
        }
    }

    private fun mix(a: Int, b: Int, t: Float) = (a + (b - a) * t).roundToInt()

    private fun pen(n: JSONObject) {
        fill(n.getString("c"))
        paint.typeface = face(n.getString("fam"))
        paint.textSize = n.f("z")
        paint.letterSpacing = n.f("ls")
    }

    private fun face(name: String): Typeface = FONTS.getOrPut(name) { Typeface.createFromAsset(context.assets, "studio/ttf/$name.ttf") }

    private fun text(c: Canvas, n: JSONObject) {
        val s = now.text(n.getString("key"), n.optBoolean("he"))
        pen(n)
        val wide = paint.measureText(s)
        if (wide > n.f("w")) paint.textSize *= n.f("w") / wide
        val b = Rect().also { paint.getTextBounds("8", 0, 1, it) }
        val x = when (n.getString("al")) { "START" -> n.f("x"); "END" -> n.f("x") + n.f("w"); else -> n.f("x") + n.f("w") / 2 }
        paint.textAlign = when (n.getString("al")) { "START" -> Paint.Align.LEFT; "END" -> Paint.Align.RIGHT; else -> Paint.Align.CENTER }
        c.drawText(s, x, n.f("y") + n.f("h") / 2 - b.exactCenterY(), paint)
    }

    private fun curve(c: Canvas, n: JSONObject) {
        pen(n)
        val b = Rect().also { paint.getTextBounds("8", 0, 1, it) }
        val r = n.f("r") + b.exactCenterY()
        paint.textAlign = Paint.Align.CENTER
        c.drawTextOnPath(now.text("line", n.optBoolean("he")), Path().apply { addArc(w / 2f - r, h / 2f - r, w / 2f + r, h / 2f + r, -170f, 160f) }, 0f, 0f, paint)
    }

    companion object {
        private val FONTS = HashMap<String, Typeface>()

        /** #RRGGBB, or #RRGGBBAA as the page writes it. */
        fun color(s: String): Int = if (s.length == 9) Color.parseColor("#" + s.substring(7) + s.substring(1, 7)) else Color.parseColor(s)
    }
}
