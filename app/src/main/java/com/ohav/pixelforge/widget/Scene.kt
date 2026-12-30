package com.ohav.pixelforge.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.BlendMode
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorMatrixColorFilter
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffColorFilter
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.os.Build
import android.text.TextPaint
import android.text.TextUtils
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * Draws the node tree that studio/export.js writes (the same tree the watch face is made from) at one moment.
 * A widget is a still picture, so nodes that belong only to an awake watch (vis "act") are skipped.
 */
class Scene(private val context: Context, private val dir: File, private val tree: JSONObject, private val now: Now, shape: Float = 0f, stand: RectF? = null, asks: Boolean = false) {
    /** What is painted: a design that can stretch takes the [shape] (width by height) of its place, to the edges. */
    private val size = (tree.getInt("w") to tree.getInt("h")).let { (a, b) -> if (shape <= 0 || !tree.optBoolean("flex")) a to b else grown(a, b, shape) }
    private val w = size.first
    private val h = size.second
    /** One made of pictures stays as it is in the middle, and what is behind it goes on to the edges ([far]). A round one is a thing by itself. */
    private val all = if (shape <= 0 || tree.optBoolean("flex") || tree.optBoolean("round") || tree.optBoolean("bare")) size else grown(w, h, shape)
    val width = all.first
    val height = all.second
    /** Nothing was added at its sides. */
    val whole get() = all == size
    private val dx = (width - w) / 2f
    private val dy = (height - h) / 2f
    private fun grown(a: Int, b: Int, shape: Float) = (shape / (a / b.toFloat())).coerceIn(.2f, 5f).let { if (it >= 1) (a * it).roundToInt() to b else a to (b / it).roundToInt() }
    private val paint = TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

    /** Areas that open another app, in tree pixels. */
    val taps = mutableListOf<Pair<RectF, String>>()
    private val floors = mutableListOf<Int>()
    /** What the person gave to a button of the design instead of what it did by itself. */
    private val swap: JSONObject? = tree.optJSONObject("swap")
    /** What lies on a higher [floor] takes the touch: 0 the places of the design, 1 what stands in a folder, 2 the areas that the person drew, 3 small buttons. */
    private fun tap(r: RectF, a: String, floor: Int) { if (!whole) aside(r); val i = floors.indexOfLast { it <= floor } + 1; floors.add(i, floor); taps.add(i, r to (swap?.optString(a)?.ifEmpty { null } ?: a)) }
    /** All of the place, in the units of a picture that stands in the middle of it. */
    private val far = RectF(-dx, -dy, w + dx, h + dy)
    /** Moved with the picture; what reached its edge reaches the edge of the place. */
    private fun aside(r: RectF) = r.set(if (r.left <= .5f) 0f else r.left + dx, if (r.top <= .5f) 0f else r.top + dy, if (r.right >= w - .5f) width.toFloat() else r.right + dx, if (r.bottom >= h - .5f) height.toFloat() else r.bottom + dy)
    /** The buttons of a player, as they are drawn. */
    private val keys = mutableListOf<RectF>()
    private fun key(r: RectF, a: String) { keys += r; tap(r, a, 3) }
    /**
     * A finger easily falls a little above or below a small button, and then it would open the app instead. So a button takes more of the height, never of the width:
     * all of it in a strip, and elsewhere about half of its own height on both sides, and what is left when it stands near an edge. A large one is not missed.
     * The same sums are in taps.js.
     */
    private fun reach() {
        val was = keys.map { RectF(it) }
        for ((i, r) in keys.withIndex()) {
            val b = was[i]
            if (h > 300 && b.height() > 160) continue
            val near = was.filterIndexed { j, o -> j != i && o.left < b.right - 1 && o.right > b.left + 1 }
            val up = near.filter { it.bottom <= b.top + 1 }.minOfOrNull { (b.top - it.bottom) / 2 }
            val down = near.filter { it.top >= b.bottom - 1 }.minOfOrNull { (it.top - b.bottom) / 2 }
            fun more(left: Float, other: Float?): Float {
                val free = max(0f, other?.let { min(it, left) } ?: left)
                return if (h <= 300 || other == null && left <= b.height() * .9f) free else min(free, b.height() * .55f)
            }
            r.top = b.top - more(b.top, up); r.bottom = b.bottom + more(h - b.bottom, down)
        }
        keys.clear()
    }
    /** What the widget holds, when it is a folder. */
    val folder: Folder? = tree.optJSONObject("fold")?.let { Folder(context, dir.name, it, now.hour, ::face) }
    /** What was written into the widget, when it is a list, a countdown or a note. */
    val page: Page? = tree.optJSONObject("page")?.let { Page(context, dir.name, it, now.date) }
    /** The cities of a world clock. */
    val world: World? = tree.optJSONObject("world")?.let { World(it, now) }
    /** Where it stands in the landscape, when it is a window of one. [stand] is its place on the screen; without it, it [asks] for a touch. */
    private val vista: Vista? = Vista.window(tree, stand, width, height, asks)
    /** The light of the wallpaper, when it is a pane of glass. */
    private val glass: Glass? = if (tree.has("glass")) Glass.of(context) else null
    /** The photographs it shows, when it shows any. */
    var photos: Photos? = null
        private set
    /** The song that plays, when it is a widget of music. */
    var song: Song? = null
        private set
    /** What a touch opens wherever no place of its own was marked. */
    val name: String = tree.optJSONObject("meta")?.optString("name").orEmpty()
    val open: String = tree.optString("open").ifEmpty { "EDIT" }

    fun draw(scale: Float): Bitmap {
        photos = tree.optJSONObject("pics")?.let { Photos(context, dir.name, it, now.at, scale) }
        if (tree.has("song")) song = Song(context, scale)
        folder?.scale = scale; vec.scale = scale
        val out = Bitmap.createBitmap((width * scale).roundToInt(), (height * scale).roundToInt(), Bitmap.Config.ARGB_8888)
        val c = Canvas(out)
        c.scale(scale, scale)
        c.drawColor(color(tree.getString("back")))
        c.save(); c.translate(dx, dy)
        each(tree.getJSONArray("nodes")) { node(c, it) }
        c.restore()
        reach()
        // Painted square, then everything outside the shape is wiped with a soft edge (clipPath would leave a jagged rim).
        // A bare design is shapes that stand on the home screen by themselves.
        if (!tree.optBoolean("bare")) {
            fill("#000000")
            paint.blendMode = BlendMode.DST_OUT
            c.drawPath(Path().apply {
                val r = tree.optInt("r", 60).toFloat()
                if (tree.optBoolean("round")) addOval(0f, 0f, width.toFloat(), height.toFloat(), Path.Direction.CW) else addRoundRect(0f, 0f, width.toFloat(), height.toFloat(), r, r, Path.Direction.CW)
                fillType = Path.FillType.INVERSE_WINDING
            }, paint)
        }
        return out
    }
    /** What a touch does on this very phone, now. */
    fun acts(a: String) = photos?.action(a) ?: song?.action(a) ?: a

    private inline fun each(l: JSONArray?, f: (JSONObject) -> Unit) { if (l != null) for (i in 0 until l.length()) l.optJSONObject(i)?.let(f) }
    private fun JSONObject.f(k: String) = opt(k).let { if (it is Number) it.toFloat() else vec.num(it) }
    private val vec: Vec by lazy { Vec(now, w.toFloat(), h.toFloat(), ::face, { heat(tree, it) }, folder, page, photos, world, song, vista, glass, ::tap, ::key) { c, n -> node(c, n) } }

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
            "sky" -> sky(c, n)
            "hill" -> hill(c, n)
            "globe" -> globe(c, n)
            "flap" -> flap(c, n)
            "para" -> para(c, n)
            "dots" -> dots(c, n)
            "fit" -> fit(c, n)
            "month" -> month(c, n)
            "arc" -> arc(c, n)
            "ring" -> ring(c, n)
            "week" -> week(c, n)
            "curve" -> curve(c, n)
            "vr", "vo", "vp", "va", "vl", "vt", "vw", "vk", "vg", "vf", "vi", "vh", "vq", "vm", "vx" -> vec.draw(c, n)
        }
    }

    private fun fill(c: String) { paint.reset(); paint.isAntiAlias = true; paint.color = color(c) }

    private fun image(c: Canvas, n: JSONObject) {
        val b = bitmap(n.getString("r")) ?: return
        paint.reset(); paint.isAntiAlias = true; paint.isFilterBitmap = true
        paint.blendMode = when (n.optString("blend")) { "DST_OUT" -> BlendMode.DST_OUT; "MULTIPLY" -> BlendMode.MULTIPLY; "SCREEN" -> BlendMode.SCREEN; else -> null }
        if (n.optString("tint") == "sky") paint.colorFilter = PorterDuffColorFilter(light.cloud, PorterDuff.Mode.MULTIPLY)
        if (n.has("a")) paint.alpha = (n.getDouble("a") * 255).roundToInt()
        val x = n.f("x") + slide(n)
        val to = RectF(x, n.f("y"), x + n.f("w"), n.f("y") + n.f("h"))
        // a picture that lies behind everything: paper goes on as in a mirror, and in any other its last lines do
        if (!whole && !n.has("tint") && to.left <= .5f && to.top <= .5f && to.right >= w - .5f && to.bottom >= h - .5f) {
            val t = if (n.has("m")) Shader.TileMode.MIRROR else Shader.TileMode.CLAMP
            paint.shader = BitmapShader(b, t, t).apply { setLocalMatrix(Matrix().apply { setScale(to.width() / b.width, to.height() / b.height); postTranslate(to.left, to.top) }) }
            c.drawRect(far, paint); paint.shader = null
        } else c.drawBitmap(b, null, to, paint)
    }

    private fun bitmap(name: String): Bitmap? = BitmapFactory.decodeFile(File(dir, name).path)

    private fun group(c: Canvas, n: JSONObject) {
        var x = n.f("x") + slide(n)
        var y = n.f("y")
        val gw = n.f("w")
        val gh = n.f("h")
        if (n.has("launch")) { tap(RectF(x, y, x + gw, y + gh), n.getString("launch"), n.optInt("floor")) }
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

    private fun face(name: String): Typeface = face(context, name)

    private fun text(c: Canvas, n: JSONObject) {
        val s = now.text(n.getString("key"), n.optBoolean("he"))
        pen(n)
        val wide = paint.measureText(s)
        if (wide > n.f("w")) paint.textSize *= n.f("w") / wide
        val b = Rect().also { paint.getTextBounds("8", 0, 1, it) }
        // older phones leave the spacing of the last letter inside the text, which pushes it off its middle
        val trail = if (Build.VERSION.SDK_INT < 35) paint.letterSpacing * paint.textSize / 2 else 0f
        val x = when (n.getString("al")) { "START" -> n.f("x"); "END" -> n.f("x") + n.f("w"); else -> n.f("x") + n.f("w") / 2 + trail }
        paint.textAlign = when (n.getString("al")) { "START" -> Paint.Align.LEFT; "END" -> Paint.Align.RIGHT; else -> Paint.Align.CENTER }
        if (n.has("sh")) paint.setShadowLayer(9f, 0f, 1.5f, 0x66000000)
        c.drawText(s, x, n.f("y") + n.f("h") / 2 - b.exactCenterY(), paint)
    }

    private fun curve(c: Canvas, n: JSONObject) {
        pen(n)
        val b = Rect().also { paint.getTextBounds("8", 0, 1, it) }
        val r = n.f("r") + b.exactCenterY()
        paint.textAlign = Paint.Align.CENTER
        c.drawTextOnPath(now.text("line", n.optBoolean("he")), Path().apply { addArc(w / 2f - r, h / 2f - r, w / 2f + r, h / 2f + r, -170f, 160f) }, 0f, 0f, paint)
    }

    /* ---- widgets born for the phone; studio/home.js draws the same for the preview ---- */

    /** The sky at one moment: four colours from the top down, the light on the clouds, stars, the ground. */
    private class Light(val top: IntArray, val cloud: Int, val stars: Float, val ground: IntArray)

    private val light by lazy {
        var found: JSONObject? = null
        each(tree.getJSONArray("nodes")) { if (it.getString("k") == "sky") found = it }
        val keys = found!!.getJSONArray("keys")
        val rows = (0 until keys.length()).map { keys.getJSONArray(it) }
        val p = if (now.day > 1.78) now.day - 2 else now.day
        val i = rows.indexOfLast { it.getDouble(0) <= p }.coerceAtLeast(0)
        val a = rows[i]
        val b = rows.getOrNull(i + 1)
        val from = a.getDouble(0)
        val t = if (b == null) 0f else ((p - from) / (b.getDouble(0) - from)).coerceIn(0.0, 1.0).toFloat()
        val wx = now.value("wx")
        fun at(j: Int) = color(a.getString(j)).let { x -> if (b == null) x else blend(x, color(b.getString(j)), t) }
        // bad weather takes the colour out of the sky
        val g = when (wx) { 2 -> .68f; 3 -> .9f; else -> 0f }
        fun grey(x: Int) = if (g == 0f) x else {
            val y = (Color.red(x) * .3f + Color.green(x) * .59f + Color.blue(x) * .11f) * if (wx == 3) .62f else .82f
            blend(x, Color.rgb((y * .93f).roundToInt(), y.roundToInt(), min(255, (y * 1.08f).roundToInt())), g)
        }
        val stars = if (g > 0) 0f else (a.getDouble(6) + ((b ?: a).getDouble(6) - a.getDouble(6)) * t).toFloat()
        Light(IntArray(4) { grey(at(it + 1)) }, blend(at(5), Color.BLACK, when (wx) { 3 -> .42f; 2 -> .2f; else -> 0f }), stars, intArrayOf(grey(at(7)), grey(at(8))))
    }

    private fun blend(a: Int, b: Int, t: Float) = Color.rgb(mix(Color.red(a), Color.red(b), t), mix(Color.green(a), Color.green(b), t), mix(Color.blue(a), Color.blue(b), t))
    private fun fade(c: Int, a: Float) = c and 0xFFFFFF or ((a * 255).roundToInt() shl 24)

    private fun sky(c: Canvas, n: JSONObject) {
        paint.reset(); paint.isAntiAlias = true; paint.isDither = true
        paint.shader = LinearGradient(0f, 0f, 0f, h.toFloat(), light.top, floatArrayOf(0f, .36f, .72f, 1f), Shader.TileMode.CLAMP)
        c.drawRect(far, paint)
        paint.shader = null
        if (light.stars > .02f) n.getJSONArray("stars").let { l ->
            for (i in 0 until l.length()) l.getJSONArray(i).let { s -> paint.color = fade(Color.WHITE, s.getDouble(3).toFloat() * light.stars); c.drawCircle((s.getDouble(0) * width).toFloat() - dx, (s.getDouble(1) * height).toFloat() - dy, s.getDouble(2).toFloat(), paint) }
        }
        if (now.day >= 1 || now.value("wx") > 1) return
        val s = n.getJSONArray("sun")
        val up = sin(now.day * PI).toFloat()
        val x = (s.getDouble(0) + (s.getDouble(1) - s.getDouble(0)) * now.day).toFloat()
        val y = (s.getDouble(2) - up * s.getDouble(3)).toFloat()
        val r = s.getDouble(4).toFloat()
        val low = 1 - min(1f, up * 1.6f)
        val glow = blend(color("#fff7dc"), color("#ffb45a"), low)
        paint.shader = RadialGradient(x, y, r * 6, intArrayOf(fade(Color.WHITE, .95f), fade(glow, .75f), fade(glow, .22f), fade(glow, 0f)), floatArrayOf(0f, .12f, .36f, 1f), Shader.TileMode.CLAMP)
        c.drawCircle(x, y, r * 6, paint)
        paint.shader = null
        paint.color = blend(color("#fffdf2"), color("#ffd9a0"), low)
        c.drawCircle(x, y, r, paint)
    }

    /** A title over a few lines: as large as it can be without breaking a word. */
    private fun para(c: Canvas, n: JSONObject) {
        val s = now.text(n.getString("key"), n.optBoolean("he"))
        words(n)
        val most = n.getInt("lines"); val lead = n.f("lead"); val end = n.getString("al") == "END"
        var z = n.f("z")
        var l: MutableList<String>
        while (true) {
            paint.textSize = z
            l = mutableListOf("")
            for (w in s.split(' ')) (if (l.last().isEmpty()) w else l.last() + " " + w).let { if (l.last().isEmpty() || paint.measureText(it) <= n.f("w")) l[l.size - 1] = it else l.add(w) }
            if (z < n.f("z") * .45f || l.size <= most && l.size * z * lead <= n.f("h") && l.all { paint.measureText(it) <= n.f("w") }) break
            z *= .94f
        }
        val b = Rect().also { paint.getTextBounds("8", 0, 1, it) }
        paint.textAlign = if (end) Paint.Align.RIGHT else Paint.Align.LEFT
        for (i in 0 until min(most, l.size)) {
            val t = TextUtils.ellipsize(if (i == most - 1) l.drop(i).joinToString(" ") else l[i], paint, n.f("w"), TextUtils.TruncateAt.END).toString()
            c.drawText(t, if (end) n.f("x") + n.f("w") else n.f("x"), n.f("y") + z * lead * (i + .5f) - b.exactCenterY(), paint)
        }
    }

    /** Every day of the year: a row for each month, or one long run. */
    private fun dots(c: Canvas, n: JSONObject) {
        val months = n.has("months")
        val len = now.date.lengthOfYear(); val today = now.date.dayOfYear
        val cols = if (months) 31 else n.getInt("cols")
        val rows = if (months) 12 else (len + cols - 1) / cols
        val pw = n.f("w") / cols; val ph = n.f("h") / rows
        val r = min(pw, ph) * n.f("r")
        fill("#000000")
        for (d in 1..len) {
            val t = now.date.withDayOfYear(d)
            val row = if (months) t.monthValue - 1 else (d - 1) / cols
            val col = if (months) t.dayOfMonth - 1 else (d - 1) % cols
            val q = if (d == today) r * n.f("big") else r
            val x = n.f("x") + ((if (n.optBoolean("he")) cols - 1 - col else col) + .5f) * pw; val y = n.f("y") + (row + .5f) * ph
            paint.color = color(n.getString(if (d == today) "on" else if (d < today) "c" else "mute"))
            c.drawRoundRect(x - q, y - q, x + q, y + q, q * n.f("q"), q * n.f("q"), paint)
        }
    }

    /** Letters printed on the leaves of a board; the slit is laid over them again from the picture of the empty board. */
    private fun flap(c: Canvas, n: JSONObject) {
        val s = now.text(n.getString("key"), n.optBoolean("he"))
        val board = BitmapFactory.decodeFile(File(dir, n.getString("src")).path)
        val kx = board.width / w.toFloat(); val ky = board.height / h.toFloat()
        val ink = n.getJSONArray("ink"); val m = ink.length()
        val at = FloatArray(m) { ink.getJSONArray(it).getDouble(0).toFloat() }
        val col = color(n.getString("c")); val light = IntArray(m) { blend(Color.BLACK, col, ink.getJSONArray(it).getDouble(1).toFloat()) }
        val cells = n.getJSONArray("cells")
        words(n)
        for (i in 0 until min(cells.length(), s.length)) {
            if (s[i] == ' ') continue
            val q = cells.getJSONArray(i).let { l -> FloatArray(4) { l.getDouble(it).toFloat() } }
            paint.shader = LinearGradient(0f, q[1], 0f, q[1] + q[3], light, at, Shader.TileMode.CLAMP)
            word(c, s[i].toString(), q[0] + q[2] / 2, q[1] + q[3] / 2, n.f("z") * q[3], col)
            paint.shader = null
            val y = q[1] + q[3] / 2; val e = q[3] * n.f("slit")
            val from = Rect((q[0] * kx).roundToInt(), ((y - e) * ky).roundToInt(), ((q[0] + q[2]) * kx).roundToInt(), ((y + e) * ky).roundToInt())
            paint.color = Color.WHITE; paint.isFilterBitmap = true
            c.drawBitmap(board, from, RectF(from.left / kx, from.top / ky, from.right / kx, from.bottom / ky), paint)
        }
        board.recycle()
    }

    /** The live Earth. It moves a degree in four minutes, so a picture that young is used again. */
    private fun globe(c: Canvas, n: JSONObject) {
        val m = Matrix().also { c.getMatrix(it) }
        val k = m.mapRadius(1f)
        val pw = (width * k).roundToInt(); val ph = (height * k).roundToInt()
        val (lat, lon) = now.place
        val kept = File(dir, "globe-$pw-$ph.jpg")
        val age = System.currentTimeMillis() - kept.lastModified()
        val b = (if (now.live && age in 0..230_000) BitmapFactory.decodeFile(kept.path) else null)
            ?: Globe.draw(File(dir, n.getString("day")), File(dir, n.getString("night")), pw, ph, (n.f("cx") + dx) * k, (n.f("cy") + dy) * k, n.f("r") * k, (lat - n.f("south")).coerceIn(-60f, 60f), lon, now.utc)
                .also { b -> if (now.live) runCatching { kept.outputStream().use { b.compress(Bitmap.CompressFormat.JPEG, 94, it) } } }
        paint.reset(); paint.isFilterBitmap = true
        n.optJSONArray("tone")?.let { l -> paint.colorFilter = ColorMatrixColorFilter(FloatArray(20) { l.getDouble(it).toFloat() }) }
        c.drawBitmap(b, null, far, paint)
        b.recycle()
    }

    /** The temperature of the coming hours as a line of hills. */
    private fun hill(c: Canvas, n: JSONObject) {
        val count = n.getInt("n")
        val l = (0..count).map { now.sky?.hour(it) }
        val lo = l.filterNotNull().minOrNull() ?: 0
        val hi = l.filterNotNull().maxOrNull() ?: 0
        val y0 = n.f("y0"); val y1 = n.f("y1")
        val rtl = n.optBoolean("rtl")
        var p = l.mapIndexed { i, v -> floatArrayOf((if (rtl) 1 - i / count.toFloat() else i / count.toFloat()) * w, if (v != null && hi > lo) y1 + (y0 - y1) * (v - lo) / (hi - lo) else (y0 + y1) / 2) }
        if (rtl) p = p.reversed()
        val line = Path().apply {
            moveTo(p[0][0] - dx, p[0][1]); lineTo(p[0][0], p[0][1])
            for (i in 0 until p.size - 1) {
                val a = p[max(0, i - 1)]; val b = p[i]; val d = p[i + 1]; val e = p[min(p.size - 1, i + 2)]
                cubicTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1])
            }
            lineTo(p.last()[0] + dx, p.last()[1])
        }
        val a = n.f("a")
        paint.reset(); paint.isAntiAlias = true; paint.isDither = true
        paint.shader = LinearGradient(0f, y0, 0f, h.toFloat(), fade(light.ground[0], a), fade(light.ground[1], a), Shader.TileMode.CLAMP)
        c.drawPath(Path(line).apply { lineTo(far.right, far.bottom); lineTo(far.left, far.bottom); close() }, paint)
        paint.shader = null
        paint.style = Paint.Style.STROKE; paint.strokeWidth = 2.4f; paint.color = fade(Color.WHITE, .5f)
        c.drawPath(line, paint)
    }

    /** The way of the sun from its rising to its setting, and of the moon after it: a dot for every hour, rings of light, the ground in front. */
    private fun arc(c: Canvas, n: JSONObject) {
        val up = now.day < 1
        val q = if (up) now.day else now.day - 1
        val look = n.getJSONObject(if (up) "day" else "night")
        val glow = look.getJSONArray("g"); val rings = n.getJSONArray("rings")
        val y0 = n.f("y"); val r = n.f("r")
        fun x(t: Double) = (n.getDouble("x0") + (n.getDouble("x1") - n.getDouble("x0")) * t).toFloat()
        fun y(t: Double) = (y0 - sin(t * PI) * n.getDouble("h")).toFloat()
        fun disc(x: Float, y: Float, r: Float, col: Int) { paint.color = col; c.drawCircle(x, y, r, paint) }
        fill(look.getString("bg"))
        c.drawRect(far, paint)
        for (i in 0 until rings.length()) disc(x(q), y(q), r * rings.getDouble(i).toFloat(), color(glow.getString(i)))
        val from = if (up) now.rise else now.set
        val to = if (up) now.set else now.rise + 1440
        for (m in from / 60 * 60 + 60 until to step 60) ((m - from) / (to - from).toDouble()).let { disc(x(it), y(it), r * .075f, fade(color(look.getString("t")), if (it < q) .28f else .9f)) }
        disc(x(q), y(q), r, color(look.getString("s")))
        if (!up) disc(x(q) + r * .42f, y(q) - r * .2f, r * .86f, color(glow.getString(rings.length() - 1)))
        paint.color = color(look.getString("gr"))
        c.drawRect(far.left, y0, far.right, far.bottom, paint)
    }

    /** A clock as a ring: from where the hour hand is now to where it will be when the alarm rings. */
    private fun ring(c: Canvas, n: JSONObject) {
        val x = n.f("x"); val y = n.f("y"); val r = n.f("r"); val wide = n.f("w")
        val c0 = color(n.getString("c0")); val c1 = color(n.getString("c1"))
        fun dot(turn: Float, size: Float, col: Int) { paint.color = col; c.drawCircle(x + r * sin(turn * PI / 180).toFloat(), y - r * cos(turn * PI / 180).toFloat(), size, paint) }
        fun band(on: Boolean) { paint.style = if (on) Paint.Style.STROKE else Paint.Style.FILL; paint.strokeWidth = if (on) wide else 0f }
        fill(n.getString("track"))
        band(true); c.drawCircle(x, y, r, paint); band(false)
        val tick = color(n.getString("tick"))
        for (i in 0 until 12) dot(i * 30f, wide * if (i % 3 == 0) .14f else .07f, tick)
        val wait = now.wait ?: return
        val from = (now.hour % 12 * 60 + now.minute) / 2f; val span = wait / 2f
        if (wait <= 720) {
            dot(from, wide / 2, c0)
            val box = RectF(x - r, y - r, x + r, y + r)
            val count = max(2, kotlin.math.ceil(span / 3).toInt())
            band(true)
            for (i in 0 until count) { paint.color = blend(c0, c1, i / (count - 1f)); c.drawArc(box, from - 90 + span * i / count, min(span * 1.3f / count, span - span * i / count), false, paint) }
            band(false)
        }
        dot(from + span, wide / 2, c1)
        dot(from + span, wide * .2f, color(n.getString("mark")))
    }

    /** A word stretched to fill its box. */
    private fun fit(c: Canvas, n: JSONObject) {
        val s = now.text(n.getString("key"), n.optBoolean("he"))
        fill(n.getString("c"))
        paint.typeface = face(n.getString("fam")); paint.textSize = 400f
        val p = Path().also { paint.getTextPath(s, 0, s.length, 0f, 0f, it) }
        val b = RectF().also { p.computeBounds(it, true) }
        val k = n.f("h") / b.height()
        val kx = min(n.f("w") / b.width(), k * n.f("max"))
        p.transform(Matrix().apply { setScale(kx, k); postTranslate(n.f("x") + n.f("w") / 2 - b.centerX() * kx, n.f("y") + n.f("h") - b.bottom * k) })
        c.drawPath(p, paint)
    }

    /** One small text on its middle, in the pen's font. */
    private fun word(c: Canvas, s: String, x: Float, y: Float, z: Float, col: Int) {
        paint.textSize = z; paint.color = col
        val b = Rect().also { paint.getTextBounds("8", 0, 1, it) }
        c.drawText(s, x, y - b.exactCenterY(), paint)
    }

    private fun words(n: JSONObject) { fill(n.getString("c")); paint.typeface = face(n.getString("fam")); paint.textAlign = Paint.Align.CENTER }

    private fun month(c: Canvas, n: JSONObject) {
        words(n)
        val today = now.date.dayOfMonth
        val first = now.date.withDayOfMonth(1).dayOfWeek.value % 7
        val len = now.date.lengthOfMonth()
        val z = n.f("z"); val top = n.f("top"); val cw = n.f("w") / 7
        val rh = (n.f("h") - top) / max(5, (first + len + 6) / 7)
        val he = n.optBoolean("he")
        fun x(col: Int) = n.f("x") + (if (he) 6 - col else col) * cw + cw / 2
        (if (he) "אבגדהוש" else "SMTWTFS").forEachIndexed { i, l -> word(c, l.toString(), x(i), n.f("y") + top * .36f, z * .82f, color(n.getString("mute"))) }
        for (d in 1..len) {
            val i = first + d - 1
            val y = n.f("y") + top + rh * (i / 7 + .5f)
            if (d == today) { paint.color = color(n.getString("mark")); c.drawCircle(x(i % 7), y, min(cw, rh) * n.f("r"), paint) }
            word(c, "$d", x(i % 7), y, z, color(n.getString(when { d == today -> "on"; d < today -> "past"; i % 7 == 6 -> "rest"; else -> "c" })))
        }
    }

    /** Seven days, each as long as the way from its night to its noon. */
    private fun week(c: Canvas, n: JSONObject) {
        words(n)
        val days = (0..6).map { now.sky?.day(it) }
        val lo = days.minOfOrNull { it?.low ?: 99 } ?: 0
        val hi = days.maxOfOrNull { it?.high ?: -99 } ?: 0
        val cw = n.f("w") / 7; val bar = n.f("bar"); val z = n.f("z")
        val he = n.optBoolean("he")
        val y = { v: Int -> n.f("y") + n.f("h") - (v - lo) / max(1, hi - lo).toFloat() * n.f("h") }
        val on = color(n.getString("on"))
        for ((i, d) in days.withIndex()) {
            val x = n.f("x") + (if (he) 6 - i else i) * cw + cw / 2
            val name = (now.date.dayOfWeek.value % 7 + i) % 7
            word(c, if (he) "אבגדהוש"[name] + "׳" else Now.DAYS[name].take(3), x, n.f("dy"), z * .92f, color(n.getString(if (i == 0) "c" else "mute")))
            if (d == null) continue
            val a = y(d.high) - bar / 2; val b = y(d.low) + bar / 2
            paint.shader = LinearGradient(0f, a, 0f, b, heat(n, d.high), heat(n, d.low), Shader.TileMode.CLAMP)
            c.drawRoundRect(x - bar / 2, a, x + bar / 2, b, bar / 2, bar / 2, paint)
            paint.shader = null
            word(c, "${d.high}°", x, a + bar / 2, z, on)
            if (b - a > bar * 1.7f) word(c, "${d.low}°", x, b - bar / 2, z * .86f, on)
        }
    }

    private fun heat(n: JSONObject, t: Int): Int {
        val l = n.getJSONArray("heat")
        var i = 0
        while (i < l.length() - 2 && t > l.getJSONArray(i + 1).getInt(0)) i++
        val a = l.getJSONArray(i); val b = l.getJSONArray(i + 1)
        return blend(color(a.getString(1)), color(b.getString(1)), ((t - a.getDouble(0)) / (b.getDouble(0) - a.getDouble(0))).coerceIn(0.0, 1.0).toFloat())
    }

    companion object {
        private val FONTS = java.util.concurrent.ConcurrentHashMap<String, Typeface>()
        fun face(c: Context, name: String): Typeface = FONTS.getOrPut(name) { Typeface.createFromAsset(c.assets, "studio/ttf/$name.ttf") }

        /** #RRGGBB, or #RRGGBBAA as the page writes it. */
        fun color(s: String): Int = if (s.length == 9) Color.parseColor("#" + s.substring(7) + s.substring(1, 7)) else Color.parseColor(s)
    }
}
