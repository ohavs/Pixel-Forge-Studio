package com.ohav.pixelforge.widget

import android.content.ComponentName
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffColorFilter
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Typeface
import android.net.Uri
import androidx.core.graphics.PathParser
import androidx.core.graphics.withSave
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.pow

/**
 * What a folder widget holds at one moment, and how one thing in it looks. studio/fold.js writes [j] and draws the same.
 * A widget of people and one of quick actions are folders of another [kind]: studio/keys.js says what stands in them.
 * [key] is the widget: what is opened from it is counted under that name, here on the phone only.
 */
class Folder(private val context: Context, private val key: String, private val j: JSONObject, private val hour: Int, private val face: (String) -> Typeface) {
    class Item(val t: String, val v: String, val name: String, val sign: String? = null, val tint: Int? = null, val photo: Photos.One? = null, val says: String? = null, val on: Boolean = false) { val id = "$t:$v" }

    private val kind = j.optString("kind")
    /** How many pixels of the screen one of the widget's own is, for the size a photograph is read at. */
    var scale = 1f

    val shut = j.optInt("lock") == 1
    val learns = j.optInt("learn") == 1
    val rtl = j.optBoolean("rtl", true)
    /** How it is set out in the widget, when that is a list of its own (Rows.kt). */
    val grid: JSONObject? = j.optJSONObject("grid")
    private fun JSONObject.colour(k: String, or: Int) = optString(k).takeIf { it.isNotEmpty() }?.let { Scene.color(it) } ?: or
    val ground = j.colour("bg", Color.WHITE)
    val ink = j.colour("ink", Color.BLACK)

    private fun read(l: JSONArray?) = (0 until (l?.length() ?: 0)).map { l!!.getJSONObject(it) }.map { q ->
        val t = q.getString("t"); val v = q.getString("v")
        val on = t == "act" && Keys.lit(context, v)
        // what can be on and off has a sign and a word for each
        Item(t, v, q.optString("n"), (if (on) "" else q.optString("off")).ifEmpty { q.optString("d") }.ifEmpty { null }, q.optString("c").takeIf { it.isNotEmpty() }?.let { Scene.color(it) }, q.optJSONObject("p")?.let { Photos.one(it) }, q.optJSONArray("w")?.optString(if (on) 0 else 1), on)
    }

    /** All of it, whatever fits in the widget: by hand, by the hour, by kind or by age. */
    val items: List<Item> by lazy {
        val by = j.optString("by")
        fun item(a: Apps.App) = Item("app", a.id, a.name)
        val l = if (by.isNotEmpty()) {
            val out = j.optJSONArray("not").let { l -> (0 until (l?.length() ?: 0)).map { l!!.getString(it) }.toSet() }
            val apps = Apps.all(context)
            (if (by == "new") apps.filter { it.since > 0 }.sortedByDescending { it.since }.take(16) else apps.filter { it.kind == by.substringAfter(':') }).map(::item).filter { it.id !in out }
        } else {
            val parts = j.optJSONArray("hours").let { l -> (0 until (l?.length() ?: 0)).map { l!!.getJSONObject(it) }.sortedBy { it.getInt("h") } }
            val now = parts.lastOrNull { it.getInt("h") <= hour } ?: parts.lastOrNull()
            read(now?.optJSONArray("l")).ifEmpty { if (j.has("l")) read(j.getJSONArray("l")) else Apps.basics(context).map(::item) }.filter { if (it.t == "app") there(it.v) else it.t != "act" || Keys.there(context, it.v) }
        }
        if (learns) { val s = scores(); l.sortedByDescending { s[it.id] ?: 0.0 } } else l
    }

    private fun there(v: String): Boolean {
        val part = ComponentName.unflattenFromString(v) ?: return false
        val m = context.packageManager
        return runCatching { m.getActivityInfo(part, 0) }.isSuccess || m.getLaunchIntentForPackage(part.packageName) != null
    }

    fun type(name: String) = face(name)
    /** All that changes how it looks from the outside. */
    fun seen(): String = "$shut " + items.joinToString("|") { "${it.id} ${it.name} ${it.on}" }

    fun num(name: String): Double? = when (name) { "cnt" -> items.size.toDouble(); "more" -> if (shut) 0.0 else 1.0; else -> null }

    /** What is known of one of them: is it on, has it a photograph, how long is its name. Null when that is not what was asked. */
    fun num(list: String, at: Int): Double? = when (list) {
        "lit" -> if (items.getOrNull(at)?.on == true) 1.0 else 0.0
        "pho" -> if (items.getOrNull(at)?.photo != null) 1.0 else 0.0
        "len" -> items.getOrNull(at)?.name.orEmpty().length.toDouble()
        else -> null
    }

    /** For whoever hears the screen: the people themselves, or the name of the folder. */
    fun aloud(): String = if (kind == "people" && items.isNotEmpty()) items.joinToString { it.name } else name()

    fun name(he: Boolean = rtl): String {
        val by = j.optString("by")
        return j.optString("name").ifEmpty { if (by.startsWith("kind:")) j.optJSONObject("names")?.optString(by.substring(5)).orEmpty() else if (by == "new") (if (he) "חדשות" else "New") else if (he) "כל יום" else "Daily" }
    }

    fun text(key: String, he: Boolean): String? = when {
        key == "fold" -> name(he)
        key.startsWith("it:") -> if (shut) "" else items.getOrNull(key.substring(3).toInt())?.name.orEmpty()
        else -> null
    }

    /** An app that the home screen can open by itself. Null for anything that has to pass through the folder: another kind, or a folder that counts what is opened. */
    fun straight(id: String): android.content.Intent? = if (shut || learns || !id.startsWith("app:")) null else runCatching { Widgets.target(context, id) }.getOrNull()

    /** What a touch on one of them does: straight to it, or through the folder when it has to notice. */
    fun action(i: Int): String? = if (shut) null else items.getOrNull(i)?.let { if (learns) "ITEM:" + it.id else action(it) }

    /** Another way to the same person, [t] being the way; the one that was chosen for them when there is none. */
    fun action(i: Int, t: String): String? = if (t.isEmpty()) action(i) else items.getOrNull(i)?.let { action(Item(t, it.v, it.name)) }

    /* ---- the look ---- */
    /** Dips the pen in the photograph of one of them, as it fills a box. False when they have none. */
    fun ink(paint: Paint, i: Int, x: Float, y: Float, w: Float, h: Float): Matrix? = items.getOrNull(i)?.photo?.let { Photos.dip(context, paint, it, x, y, w, h, scale, ground) }
    fun dots(c: Canvas, paint: Paint, i: Int, x: Float, y: Float, w: Float, h: Float, cols: Int, neg: Boolean, own: Boolean) { items.getOrNull(i)?.photo?.let { Photos.grid(context, c, paint, it, x, y, w, h, cols, neg, own) } }

    private val pen = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private fun fresh(c: Int) { pen.reset(); pen.isAntiAlias = true; pen.isFilterBitmap = true; pen.color = c }
    private fun tint(t: String) = j.optJSONObject("tint")?.colour(t, Color.GRAY) ?: Color.GRAY
    private fun path(d: String, k: Float) = Path(PATHS.getOrPut(d) { PathParser.createPathFromPathData(d) }).apply { transform(Matrix().apply { setScale(k, k) }) }

    /** The sign of a thing in one colour, [z] wide, around the middle of the canvas. A locked folder shows a lock and hides the rest. */
    private fun sign(c: Canvas, i: Int, z: Float, colour: Int) {
        fresh(colour)
        val it = if (shut) null else items[i]
        if (shut && i > 0) { c.drawCircle(0f, 0f, z * .13f, pen); return }
        val d = if (shut) j.optString("key") else it!!.sign
        if (!d.isNullOrEmpty()) { c.withSave { translate(-z / 2, -z / 2); drawPath(path(d, z / 24), pen) }; return }
        if (it!!.t == "app") Icons.sign(context, it.v)?.let { b ->
            pen.colorFilter = PorterDuffColorFilter(colour, PorterDuff.Mode.SRC_IN)
            val r = z * 4 / 9
            c.drawBitmap(b, null, RectF(-r, -r, r, r), pen)
            return
        }
        val t = it.name.trim().let { s -> if (s.isEmpty()) "?" else s.substring(0, s.offsetByCodePoints(0, 1)).uppercase() }
        pen.typeface = face("heebo7"); pen.textSize = z
        val b = Rect().also { r -> pen.getTextBounds(t, 0, t.length, r) }
        c.drawText(t, -b.exactCenterX(), -b.exactCenterY(), pen)
    }

    /** One thing around a point: [look] is full, ink, dots, face or how, as in the node vk of studio/fold.js. A face stands on [under], its sign [inner] of it wide. */
    fun draw(c: Canvas, i: Int, x: Float, y: Float, z: Float, look: String, colour: Int, off: Int?, d: String?, under: Int = ground, inner: Float = .5f, px: Int = 192) = c.withSave {
        translate(x, y)
        when (look) {
            "ink" -> sign(this, i, z, colour)
            "how" -> j.optJSONObject("how")?.optString(items[i].t)?.takeIf { it.isNotEmpty() }?.let { fresh(colour); translate(-z / 2, -z / 2); drawPath(path(it, z / 24), pen) }
            "face" -> {
                fresh(under)
                val photo = ink(pen, i, -z / 2, -z / 2, z, z) != null
                drawPath(path(d ?: DISC, z / 100), pen)
                if (!photo) sign(this, i, z * inner, colour)
            }
            "dots" -> {
                val ink = if (shut && i > 0) FloatArray(225) else cells(i)
                val s = z / 15
                for (q in 0 until 225) {
                    val v = ink[q]
                    val k = if (v < .12f) .24f else if (v < .38f) .42f else if (v < .7f) .66f else .86f
                    fresh(if (v < .12f) off ?: continue else colour)
                    drawCircle((q % 15 - 7) * s, (q / 15 - 7) * s, s * k / 2, pen)
                }
            }
            else -> {
                val shape = path(d ?: SQUIRCLE, z / 100)
                val it = if (shut) null else items[i]
                if (it?.t == "app") {
                    val b = Icons.full(context, it.v, px)
                    fresh(Color.BLACK)
                    pen.shader = android.graphics.BitmapShader(b, android.graphics.Shader.TileMode.CLAMP, android.graphics.Shader.TileMode.CLAMP).apply { setLocalMatrix(Matrix().apply { setScale(z / b.width, z / b.height); postTranslate(-z / 2, -z / 2) }) }
                    drawPath(shape, pen)
                } else {
                    fresh(if (it == null) 0xff8a8f9c.toInt() else it.tint ?: tint(it.t))
                    if (shut && i > 0) pen.alpha = 115
                    drawPath(shape, pen)
                    if (!shut || i == 0) sign(this, i, z * if (it?.sign == null && !shut) .54f else .52f, Color.WHITE)
                }
            }
        }
    }

    private fun cells(i: Int): FloatArray {
        val n = 90
        val b = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888)
        Canvas(b).withSave { translate(n / 2f, n / 2f); sign(this, i, n.toFloat(), Color.BLACK) }
        val p = IntArray(n * n).also { b.getPixels(it, 0, n, 0, 0, n, n) }
        return FloatArray(225) { q ->
            var s = 0
            for (y in 0 until 6) for (x in 0 until 6) s += Color.alpha(p[(q / 15 * 6 + y) * n + q % 15 * 6 + x])
            s / 36f / 255f
        }
    }

    /** One place of the open folder, [px] wide. */
    fun place(i: Int, px: Int): Bitmap = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888).also { b ->
        val c = Canvas(b)
        val m = px / 2f
        val l = j.optJSONArray("cells")
        val cell = l?.getJSONObject(i % l.length())
        if (cell != null) { fresh(Scene.color(cell.getString("f"))); c.withSave { translate(m, m); drawPath(path(cell.getString("d"), px / 100f), pen) } }
        val look = j.optString("as", "full")
        if (items[i].photo != null) {
            if (look == "dots") { fresh(ink); dots(c, pen, i, 0f, 0f, px.toFloat(), px.toFloat(), 19, Color.luminance(ground) > .2f, false) }
            else draw(c, i, m, m, px.toFloat(), "face", ink, null, cell?.getString("d"))
            return@also
        }
        draw(c, i, m, m, px * j.optDouble("z", 1.0).toFloat(), look, cell?.colour("c", ink) ?: if (i == 0) j.colour("a", ink) else ink, j.optString("off").takeIf { it.isNotEmpty() }?.let { Scene.color(it) }, null)
    }

    /* ---- the habit ---- */
    private fun prefs() = context.getSharedPreferences("folds", Context.MODE_PRIVATE)
    private fun book() = runCatching { JSONObject(prefs().getString(key, "{}")!!) }.getOrDefault(JSONObject())
    /** What was opened from here lately weighs more: half of it is forgotten in two weeks. */
    private fun scores(now: Long = System.currentTimeMillis()): Map<String, Double> = book().let { b -> b.keys().asSequence().associateWith { k -> b.getJSONArray(k).let { fade(it.getDouble(0), now - it.getLong(1)) } } }

    fun opened(id: String, now: Long = System.currentTimeMillis()) {
        val was = scores(now)[id] ?: 0.0
        prefs().edit().putString(key, book().put(id, JSONArray().put(was + 1).put(now)).toString()).apply()
    }

    companion object {
        const val SQUIRCLE = "M0 -50C38 -50 50 -38 50 0C50 38 38 50 0 50C-38 50 -50 38 -50 0C-50 -38 -38 -50 0 -50Z"
        const val DISC = "M0 -50A50 50 0 0 1 0 50A50 50 0 0 1 0 -50Z"
        private val PATHS = java.util.concurrent.ConcurrentHashMap<String, Path>()
        fun fade(v: Double, ms: Long) = v * .5.pow(ms.coerceAtLeast(0) / (14 * 86_400_000.0))
        fun forget(c: Context, keys: Collection<String>) { val p = c.getSharedPreferences("folds", Context.MODE_PRIVATE); p.edit().apply { p.all.keys.filter { it !in keys }.forEach { remove(it) } }.apply() }

        /** The same words that Widgets.press reads. */
        fun action(it: Item): String = when (it.t) {
            "app" -> "app:" + it.v
            "tel" -> "go:tel:" + Uri.encode(it.v, "+")
            "sms" -> "go:smsto:" + Uri.encode(it.v, "+")
            "wa" -> "go:https://wa.me/" + it.v.filter { q -> q.isDigit() }
            "geo" -> "go:geo:0,0?q=" + Uri.encode(it.v)
            "act" -> "KEY:" + it.v
            else -> "go:" + it.v
        }
    }
}
