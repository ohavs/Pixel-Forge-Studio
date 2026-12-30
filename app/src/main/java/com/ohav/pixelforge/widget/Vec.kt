package com.ohav.pixelforge.widget

import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.text.TextPaint
import androidx.core.graphics.PathParser
import androidx.core.graphics.withSave
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.abs
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * The shapes of studio/vec.js. Every number may be a sum in the values of the moment and in W and H, the size the widget
 * has on this home screen; [other] draws the nodes that belong to the scene itself.
 */
class Vec(private val now: Now, private val w: Float, private val h: Float, private val face: (String) -> Typeface, private val heat: (Int) -> Int, private val folder: Folder?, private val page: Page?, private val photos: Photos?, private val world: World?, private val song: Song?, private val vista: Vista?, private val glass: Glass?, private val touch: (RectF, String, Int) -> Unit, private val button: (RectF, String) -> Unit, private val other: (Canvas, JSONObject) -> Unit) : Values {
    private val steps = HashMap<String, Double>()
    private val paint = TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val paths = HashMap<String, Path>()

    override fun of(name: String): Double = steps[name] ?: when (name) { "W" -> w.toDouble(); "H" -> h.toDouble(); else -> folder?.num(name) ?: page?.num(name) ?: photos?.num(name) ?: world?.num(name) ?: song?.num(name) ?: vista?.num(name) ?: glass?.num(name) ?: now.num(name) }
    override fun of(list: String, at: Int): Double = folder?.num(list, at) ?: page?.num(list, at) ?: world?.num(list, at) ?: now.num(list, at)

    fun num(v: Any?): Float = when (v) { is Number -> v.toFloat(); is String -> Sums.of(v, this).toFloat(); else -> 0f }
    private fun JSONObject.f(k: String) = num(opt(k))

    fun draw(c: Canvas, n: JSONObject) {
        when (n.getString("k")) {
            "vr", "vo", "vp" -> look(c, n) { shape(n) }
            "va" -> arc(c, n)
            "vl" -> look(c, n) { line(n) }
            "vt" -> text(c, n)
            "vw" -> fill(c, n)
            // a mask has no faces and no photographs
            "vk" -> if (!stamp) inside(c, n)
            "vh" -> if (!stamp) {
                fresh(); ink(n.opt("c"))
                val cols = max(2, n.f("n").roundToInt())
                if (n.has("song")) song?.dots(c, paint, n.f("x"), n.f("y"), n.f("w"), n.f("h"), cols, n.has("neg"), n.has("own"))
                else if (n.has("who")) folder?.dots(c, paint, n.f("who").roundToInt(), n.f("x"), n.f("y"), n.f("w"), n.f("h"), cols, n.has("neg"), n.has("own"))
                else photos?.dots(c, paint, n.f("pic").roundToInt(), n.f("x"), n.f("y"), n.f("w"), n.f("h"), cols, n.has("neg"), n.has("own"))
            }
            // another way to somebody: nothing is seen of it
            "vq" -> if (!stamp) folder?.action(n.f("i").roundToInt(), n.optString("t"))?.let { val x = n.f("x"); val y = n.f("y"); touch(RectF(x, y, x + n.f("w"), y + n.f("h")), it, 1) }
            // a button of the player
            "vm" -> if (song != null && !stamp) { val x = n.f("x"); val y = n.f("y"); button(RectF(x, y, x + n.f("w"), y + n.f("h")), "SONG:" + n.getString("t")) }
            "vz" -> if (!stamp) page?.shown?.getOrNull(n.f("i").roundToInt())?.let { val x = n.f("x"); val y = n.f("y"); touch(RectF(x, y, x + n.f("w"), y + n.f("h")), "TICK:" + it.id, 3) }
            "vx" -> matter(c, n)
            "vs" -> strip(c, n)
            "vn" -> figures(c, n)
            "vg" -> if (n.has("drop") && !stamp) shadowed(c, n) else group(c, n)
            "vf" -> loop(c, n)
            "vi" -> each(c, if (num(n.get("q")) != 0f) n.getJSONArray("kids") else n.optJSONArray("other"))
            else -> other(c, n)
        }
    }

    private fun each(c: Canvas, l: JSONArray?) { if (l != null) for (i in 0 until l.length()) draw(c, l.getJSONObject(i)) }

    private fun loop(c: Canvas, n: JSONObject) {
        val v = n.optString("v", "i")
        val was = steps[v]
        for (i in 0 until n.f("n").roundToInt()) { steps[v] = i.toDouble(); each(c, n.getJSONArray("kids")) }
        if (was == null) steps.remove(v) else steps[v] = was
    }

    /** Where the photograph in the pen lies, while there is one. */
    private var lies: android.graphics.Matrix? = null

    /** Fills the pen with a colour, one of two, the colour of a temperature, a gradient or a photograph. False for nothing at all. */
    private fun ink(v: Any?): Boolean {
        paint.shader = null
        lies = null
        when (v) {
            is String -> paint.color = Scene.color(v)
            is JSONObject -> when {
                v.has("q") -> return ink(v.opt(if (num(v.get("q")) != 0f) "a" else "b"))
                v.has("tone") -> paint.color = hue(v)
                v.has("song") -> lies = (song ?: return false).ink(paint, num(v.get("x")), num(v.get("y")), num(v.get("w")), num(v.get("h")))
                v.has("who") -> lies = (folder ?: return false).ink(paint, num(v.get("who")).roundToInt(), num(v.get("x")), num(v.get("y")), num(v.get("w")), num(v.get("h")))
                v.has("pic") -> lies = (photos ?: return false).ink(paint, num(v.get("pic")).roundToInt(), num(v.get("x")), num(v.get("y")), num(v.get("w")), num(v.get("h")))
                v.has("heat") -> paint.color = heat(num(v.get("heat")).roundToInt())
                else -> {
                    val stops = v.getJSONArray("c")
                    val at = FloatArray(stops.length()) { stops.getJSONArray(it).getDouble(0).toFloat() }
                    val colours = IntArray(at.size) { hue(stops.getJSONArray(it).get(1)) }
                    val l = v.optJSONArray("l")
                    paint.color = -0x1000000
                    paint.shader = if (l != null) LinearGradient(num(l.get(0)), num(l.get(1)), num(l.get(2)), num(l.get(3)), colours, at, Shader.TileMode.CLAMP)
                        else v.getJSONArray("r").let { RadialGradient(num(it.get(0)), num(it.get(1)), max(.01f, num(it.get(2))), colours, at, Shader.TileMode.CLAMP) }
                }
            }
            else -> return false
        }
        return true
    }

    /** A colour as it is written, or one in the hue of the cover. */
    private fun hue(v: Any): Int = if (v is JSONObject) v.getJSONArray("tone").let { glass?.tone(it) ?: song?.tone(it) ?: Tones.PLAIN.of(it.getDouble(0), it.getDouble(1), it.optInt(2), it.optDouble(3, 1.0)) } else Scene.color(v as String)

    private fun faint(n: JSONObject) { if (n.has("a")) paint.alpha = (paint.alpha * n.f("a").coerceIn(0f, 1f)).roundToInt() }

    /** In a mask: it takes away instead. */
    private fun cut(n: JSONObject) { if (n.has("cut")) paint.blendMode = android.graphics.BlendMode.DST_OUT }

    /** It mixes with what is under it, as coloured glass does. */
    private fun mode(n: JSONObject) { if (n.has("mode")) paint.blendMode = if (n.getString("mode") == "screen") android.graphics.BlendMode.SCREEN else android.graphics.BlendMode.MULTIPLY }

    /** How many points of the picture one unit has. */
    var scale = 1f
    /** A mask is being drawn: whatever answers a finger is drawn again over it, and is told only once. */
    private var stamp = false
    private fun matter(c: Canvas, n: JSONObject) {
        fun mask(of: JSONArray): android.graphics.Bitmap { val b = android.graphics.Bitmap.createBitmap(max(1, (w * scale).roundToInt()), max(1, (h * scale).roundToInt()), android.graphics.Bitmap.Config.ARGB_8888)
            stamp = true; Canvas(b).let { it.scale(scale, scale); each(it, of) }; stamp = false; return b }
        val b = mask(n.getJSONArray("kids"))
        val p = Matter.picture(b, scale, Matter.Of(n.getString("m"), n.getJSONArray("c").let { l -> List(l.length()) { Scene.color(l.getString(it)) } }, n.getJSONArray("v").let { l -> List(l.length()) { (num(l.get(it)) * 1000).roundToInt() / 1000f } }), Matter.Sun.at(of("now"), of("rise"), of("set")), n.optJSONArray("keep")?.let(::mask))
        fresh(); paint.isFilterBitmap = true; c.drawBitmap(p, null, RectF(0f, 0f, w, h), paint)
    }

    private fun colours(n: JSONObject) = n.getJSONArray("c").let { l -> List(l.length()) { Strip.rgb(Scene.color(l.getString(it))) } }

    /** A strip of paper through points, as far as it goes. */
    private fun strip(c: Canvas, n: JSONObject) {
        val p = n.optJSONArray("p"); val loop = n.has("loop"); val x = n.f("x"); val y = n.f("y"); val z = if (n.has("z")) n.f("z") else 1f
        val of = if (p != null) p.length() - (if (loop) 0 else 1) else n.f("of").roundToInt()
        val m = (if (n.has("n")) n.f("n") else of.toFloat()).coerceIn(0f, of.toFloat())
        val was = steps["k"]
        fun at(k: Int): FloatArray = if (p != null) p.getJSONArray(k % p.length()).let { floatArrayOf(x + it.getDouble(0).toFloat() * z, y + it.getDouble(1).toFloat() * z) } else { steps["k"] = k.toDouble(); floatArrayOf(n.f("px"), n.f("py")) }
        val full = loop && m >= of; val i = m.toInt(); val f = m - i
        val pts = if (full) List(of, ::at) else List(i + 1, ::at) + if (f > .05f) { val a = at(i); val b = at(i + 1); listOf(floatArrayOf(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)) } else emptyList()
        if (was == null) steps.remove("k") else steps["k"] = was
        if (pts.size < 2) return
        val cs = colours(n)
        Strip.draw(c, Strip.legs(pts, n.f("b") * z, full, if (n.has("sk")) n.f("sk") else .22f) { Strip.run(cs, it) }, if (n.has("a")) n.f("a") else 1f)
    }

    /** Figures folded out of one strip. */
    private fun figures(c: Canvas, n: JSONObject) {
        val s = says(n).trim()
        if (s.isEmpty()) return
        val m = if (n.has("m")) n.f("m") else 1f; val all = Strip.width(s, m); val z = if (n.has("w")) min(n.f("z"), n.f("w") / all) else n.f("z")
        val x = n.f("x") - when (n.optString("al")) { "c" -> all * z / 2; "e" -> all * z; else -> 0f }
        Strip.draw(c, Strip.figures(s, x, n.f("y"), z, m, colours(n)), if (n.has("a")) n.f("a") else 1f)
    }

    /** What is in it throws one soft shadow. */
    private fun shadowed(c: Canvas, n: JSONObject) {
        val b = android.graphics.Bitmap.createBitmap(max(1, (w * scale).roundToInt()), max(1, (h * scale).roundToInt()), android.graphics.Bitmap.Config.ARGB_8888)
        Canvas(b).let { it.scale(scale, scale); each(it, n.getJSONArray("kids")) }
        val d = n.getJSONArray("drop"); val soft = d.getDouble(1).toFloat() * scale; val off = IntArray(2)
        val a = b.extractAlpha(Paint().apply { if (soft > .6f) maskFilter = android.graphics.BlurMaskFilter((soft - .5f) / .57735f, android.graphics.BlurMaskFilter.Blur.NORMAL) }, off)
        c.withSave {
            scale(1 / this@Vec.scale, 1 / this@Vec.scale)
            fresh(); paint.color = Scene.color(d.getString(2)); drawBitmap(a, off[0].toFloat(), off[1] + d.getDouble(0).toFloat() * this@Vec.scale, paint)
            fresh(); paint.isFilterBitmap = true; drawBitmap(b, 0f, 0f, paint)
        }
        a.recycle(); b.recycle()
    }

    private fun fresh() { paint.reset(); paint.isAntiAlias = true; paint.isDither = true }

    private fun stroke(n: JSONObject) {
        paint.style = Paint.Style.STROKE
        paint.strokeWidth = n.f("sw") * if (n.optString("k") == "vp" && n.has("z")) n.f("z") else 1f // the line of a sign grows with it, as in the studio
        paint.strokeCap = when (n.optString("cap")) { "butt" -> Paint.Cap.BUTT; "square" -> Paint.Cap.SQUARE; else -> Paint.Cap.ROUND }
        paint.strokeJoin = Paint.Join.ROUND
    }

    private inline fun look(c: Canvas, n: JSONObject, path: () -> Path) {
        val p = path()
        fresh()
        if (ink(n.opt("f"))) { faint(n); cut(n); mode(n); c.drawPath(p, paint) }
        fresh()
        if (ink(n.opt("s"))) { faint(n); cut(n); stroke(n); c.drawPath(p, paint) }
    }

    private fun shape(n: JSONObject): Path = when (n.getString("k")) {
        "vr" -> Path().apply {
            val x = n.f("x"); val y = n.f("y"); val a = max(0f, n.f("w")); val b = max(0f, n.f("h")); val r = min(n.f("r"), min(a, b) / 2)
            addRoundRect(x, y, x + a, y + b, r, r, Path.Direction.CW)
        }
        "vo" -> Path().apply { addCircle(n.f("x"), n.f("y"), max(0f, n.f("r")), Path.Direction.CW) }
        else -> Path(paths.getOrPut(n.getString("d")) { PathParser.createPathFromPathData(n.getString("d")) }).apply {
            transform(android.graphics.Matrix().apply {
                if (n.has("z")) n.f("z").let { postScale(it, it) }
                if (n.has("rot")) postRotate(n.f("rot"))
                postTranslate(n.f("x"), n.f("y"))
            })
        }
    }

    private fun arc(c: Canvas, n: JSONObject) {
        val x = n.f("x"); val y = n.f("y"); val r = n.f("r"); val from = n.f("a0"); val to = n.f("a1")
        if (to - from <= .01f) return
        fresh()
        if (!ink(n.opt("s"))) return
        faint(n); stroke(n)
        if (to - from >= 359.9f) c.drawCircle(x, y, r, paint) else c.drawArc(RectF(x - r, y - r, x + r, y + r), from - 90, to - from, false, paint)
    }

    private fun line(n: JSONObject): Path {
        val count = n.f("n").roundToInt()
        val was = steps["i"]
        val p = List(count) { steps["i"] = it.toDouble(); floatArrayOf(n.f("px"), n.f("py")) }
        if (was == null) steps.remove("i") else steps["i"] = was
        return Path().apply {
            if (p.isEmpty()) return@apply
            moveTo(p[0][0], p[0][1])
            for (i in 0 until count - 1) {
                val b = p[i]; val d = p[i + 1]
                if (n.has("hard")) { lineTo(d[0], d[1]); continue }
                val a = p[max(0, i - 1)]; val e = p[min(count - 1, i + 2)]
                cubicTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1])
            }
            if (n.has("to")) { val y = n.f("to"); lineTo(p[count - 1][0], y); lineTo(p[0][0], y); close() }
        }
    }

    private fun group(c: Canvas, n: JSONObject) = c.withSave {
        val a = if (n.has("a")) n.f("a").coerceIn(0f, 1f) else 1f
        if (a <= 0f) return
        translate(n.f("x"), n.f("y"))
        if (n.has("rot")) rotate(n.f("rot"))
        if (n.has("z")) n.f("z").let { scale(it, it) }
        val cut = n.optJSONObject("clip")?.let { shape(it) }
        // a cut through clipPath leaves a jagged edge: draw apart, then wipe what is outside
        if (a < 1f || cut != null) saveLayerAlpha(null, (a * 255).roundToInt())
        each(this, n.getJSONArray("kids"))
        if (cut != null) {
            fresh()
            paint.color = -0x1000000
            paint.blendMode = android.graphics.BlendMode.DST_OUT
            drawPath(cut.apply { toggleInverseFillType() }, paint)
        }
    }

    /** One of the things in a folder. The place around it opens it, unless the whole widget is one touch. */
    private fun inside(c: Canvas, n: JSONObject) {
        val f = folder ?: return
        val i = n.f("i").roundToInt()
        if (i >= f.items.size) return
        val x = n.f("x"); val y = n.f("y")
        fresh()
        val off = if (ink(n.opt("off"))) paint.color else null
        val colour = if (ink(n.opt("c"))) paint.color else -1
        val under = if (ink(n.opt("f"))) paint.color else f.ground
        f.draw(c, i, x, y, n.f("z"), n.optString("as"), colour, off, n.optString("d").ifEmpty { null }, under, n.optDouble("in", .5).toFloat())
        if (n.has("tw") && !stamp) f.action(i)?.let { val w = n.f("tw") / 2; val h = n.f("th") / 2; touch(RectF(x - w, y - h, x + w, y + h), it, 1) }
    }

    private fun word(key: String, he: Boolean) = folder?.text(key, he) ?: page?.text(key, he) ?: photos?.text(key, he, now) ?: world?.text(key, he) ?: song?.text(key, he) ?: now.text(key, he)

    private val mark = Regex("\\{(=?)([^}:]*):?([^}]*)\\}")
    private val plain = Regex("[a-z]+")

    private fun says(n: JSONObject): String = mark.replace(n.getString("t")) { m ->
        val (sum, k, i) = m.destructured
        when {
            sum == "=" -> kotlin.math.floor(num(if (i.isEmpty()) k else "$k:$i") + .5).toInt().toString()
            i.isEmpty() -> word(k, n.optBoolean("he"))
            plain.matches(i) && i !in LOOPS -> word("$k:$i", n.optBoolean("he"))
            else -> word("$k:${num(i).roundToInt()}", n.optBoolean("he"))
        }
    }

    private fun text(c: Canvas, n: JSONObject) {
        val s = says(n).let { if (n.has("lines")) it.trim() else it.replace('\n', ' ') }
        if (s.isEmpty()) return
        fresh()
        if (!ink(n.opt("c"))) return
        faint(n); cut(n)
        paint.typeface = face(if (n.has("fh") && s.any { it in '\u0590'..'\u05ff' }) n.getString("fh") else n.getString("fam"))
        paint.letterSpacing = if (n.has("ls")) n.f("ls") else 0f
        paint.textAlign = when (n.optString("al")) { "e" -> Paint.Align.RIGHT; "c" -> Paint.Align.CENTER; else -> Paint.Align.LEFT }
        val wide = if (n.has("w")) n.f("w") else Float.MAX_VALUE
        val x = n.f("x"); val y = n.f("y")
        var z = n.f("z")
        paint.textSize = z
        fun put(t: String, y: Float) { val b = Rect().also { paint.getTextBounds("8", 0, 1, it) }; c.drawText(t, x, y - b.exactCenterY(), paint) }
        if (!n.has("lines")) {
            val m = paint.measureText(s)
            if (m > wide) paint.textSize = z * wide / m
            put(s, y)
            return
        }
        val most = n.getInt("lines")
        val least = z * n.optDouble("least", .6).toFloat()
        var l: MutableList<String>
        fun wrap(w: Float) = s.split('\n').flatMap { part ->
            mutableListOf("").also { l -> for (q in part.split(' ')) (if (l.last().isEmpty()) q else l.last() + " " + q).let { if (l.last().isEmpty() || paint.measureText(it) <= w) l[l.size - 1] = it else l.add(q) } }
        }.toMutableList()
        fun fits(l: List<String>, w: Float) = l.all { paint.measureText(it) <= w }
        while (true) {
            paint.textSize = z
            l = wrap(wide)
            if (z < least || l.size <= most && fits(l, wide)) break
            z *= .95f
        }
        // lines of one length, not a last word alone
        if (l.size <= most) {
            var q = wide * .95f
            while (l.size > 1) { val m = wrap(q); if (m.size > l.size || !fits(m, q)) break; l = m; q *= .95f }
        }
        if (l.size > most) l = (l.take(most - 1) + l.drop(most - 1).joinToString(" ")).toMutableList()
        val lead = z * n.optDouble("lead", 1.12).toFloat()
        val top = when (n.optString("from")) { "mid" -> y - lead * (l.size - 1) / 2; "end" -> y - lead * (l.size - 1); else -> y }
        for ((i, t) in l.withIndex()) put(if (paint.measureText(t) <= wide) t else cut(t, wide), top + i * lead)
    }

    /** Words drawn out until their ink fills a box, the same way as vw in studio/vec.js. */
    private fun fill(c: Canvas, n: JSONObject) {
        val s = says(n)
        var q = s.split(' ', '\n').filter { it.isNotEmpty() }
        if (q.isEmpty()) return
        if (q.size > 10) q = q.take(9) + (q[9] + "…")
        fresh()
        if (!ink(n.opt("c"))) return
        faint(n)
        paint.typeface = face(if (n.has("fh") && s.any { it in '\u0590'..'\u05ff' }) n.getString("fh") else n.getString("fam"))
        paint.textAlign = Paint.Align.LEFT
        paint.textSize = 400f
        val x = n.f("x"); val y = n.f("y"); val w = max(1f, n.f("w")); val h = max(1f, n.f("h")); val gap = n.f("gap")
        val hi = n.optDouble("hi", 2.7).toFloat(); val lo = n.optDouble("lo", .8).toFloat()
        val inks = HashMap<String, Rect>()
        fun ink(t: String) = inks.getOrPut(t) { Rect().also { paint.getTextBounds(t, 0, t.length, it) } }
        var best: List<String> = emptyList(); var least = Double.MAX_VALUE; var row = h
        fun go(l: List<String>, from: Int, left: Int) {
            if (left == 0) {
                val r = (h - gap * (l.size - 1)) / l.size
                val v = l.maxOf { t -> ink(t).let { abs(ln(r / it.height() / (w / it.width()) / 1.3)) } }
                if (v < least - 1e-3) { least = v; best = l; row = r }
                return
            }
            for (i in from + 1..q.size - left + 1) if (left > 1 || i == q.size) go(l + q.subList(from, i).joinToString(" "), i, left - 1)
        }
        for (l in 1..min(n.optInt("lines", 1), q.size)) go(emptyList(), 0, l)
        for ((i, t) in best.withIndex()) {
            val m = ink(t)
            var sx = w / m.width(); var sy = row / m.height()
            if (sy > sx * hi) sy = sx * hi
            if (sy < sx * lo) sx = sy / lo
            val room = w - m.width() * sx
            c.withSave {
                val left = x + (when (n.optString("al")) { "c" -> room / 2; "e" -> room; else -> 0f }) - m.left * sx
                val base = y + i * (row + gap) + (row - m.height() * sy) / 2 - m.top * sy
                translate(left, base)
                scale(sx, sy)
                // the words are drawn out, and the photograph they are made of is not
                lies?.let { paint.shader.setLocalMatrix(android.graphics.Matrix(it).apply { postTranslate(-left, -base); postScale(1 / sx, 1 / sy) }) }
                drawText(t, 0f, 0f, paint)
            }
        }
    }

    private fun cut(t: String, wide: Float): String {
        var s = t
        while (s.length > 1 && paint.measureText("$s…") > wide) s = s.dropLast(1).trimEnd()
        return "$s…"
    }

    companion object { private val LOOPS = setOf("i", "j", "k") }
}
