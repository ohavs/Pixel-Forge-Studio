package com.ohav.pixelforge.wall

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorMatrixColorFilter
import android.graphics.ImageDecoder
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import com.ohav.pixelforge.widget.Scene
import org.json.JSONObject
import java.io.File
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * One wallpaper, as studio/wall.js draws it: its back, the clock, and its front before the clock. A picture is 1600×3120, of which a screen shows
 * the middle 1440: the rest is room to move. All lengths here are in the points of the picture, and the digits are always in the shape their font
 * was drawn in.
 */
class Paper(private val context: Context, private val q: JSONObject, private val w: Int, private val h: Int, private val hard: Boolean = true) {
    /** The colours of one moment: the sky from above to the horizon, the digits, the light of the sun, and how a picture takes it. */
    class Light(val sky: IntArray, val ink: Int, val sun: Int, val glow: Float, val tint: FloatArray, val sat: Float, val stars: Float) {
        fun to(o: Light, t: Float) = Light(IntArray(3) { mix(sky[it], o.sky[it], t) }, mix(ink, o.ink, t), mix(sun, o.sun, t), glow + (o.glow - glow) * t, FloatArray(3) { tint[it] + (o.tint[it] - tint[it]) * t }, sat + (o.sat - sat) * t, stars + (o.stars - stars) * t)
    }

    /**
     * What the digits do now: one line, or two with a line break between them. [at] tells for each character how far it is on its way up, 1 when it stands.
     * With [from] they come from the clock of another one, and [come] is how far each has left its place, its size and its colour there.
     */
    class Face(val text: String, val date: String, val said: Float, val from: Paper? = null, val come: (Int) -> Float = { 1f }, val at: (Int) -> Float)

    /** How the clock of the lock screen turns into that of the home screen. */
    enum class Way {
        /** Another picture, or another clock: one fades into the other, and the digits rise from behind the landscape. */ FADE,
        /** The same clock in the same place: its digits go down behind the landscape one after the other, and rise again. */ WAVE,
        /** The same clock elsewhere in the same picture: every digit travels to its new place. */ GO,
    }
    fun after(o: Paper?): Way {
        if (o == null || !clock || !o.clock || LOOKS.any { (q.opt(it) ?: 0).toString() != (o.q.opt(it) ?: 0).toString() } || abs(shade - o.shade) + abs(warm - o.warm) + abs(dim - o.dim) > .01f) return Way.FADE
        return if (hypot(cx - o.cx, cy - o.cy) < SEEN * .05f && abs(size / o.size - 1) < .08f) Way.WAVE else Way.GO
    }

    private fun f(k: String, d: Float = 0f) = q.optDouble(k, d.toDouble()).toFloat()

    val clock = q.optInt("clock") == 1
    val date = clock && q.optInt("date") == 1
    /** Its light follows the hour. */
    val day = q.optInt("day") == 1
    val two = q.optInt("l", 1) == 2
    /** The hour of a picture that stands still. */
    val still = q.optInt("m", -1)
    private val sun = q.optInt("sun") == 1
    private val before = q.optInt("z") == 1
    private val shade = f("shade", .2f); private val warm = f("warm"); private val dim = f("dim"); private val clear = f("a", 1f)
    private val own: Int? = q.optString("c").takeIf { it.length == 7 }?.let(Color::parseColor)
    private val behind = f("sky", 120f)

    /** It may show the weather outside, and move with the hand that holds it. */
    val air = q.optInt("air") == 1 && q.has("feet")
    val tilt = q.optInt("tilt") == 1
    /** What the weather does now: which, for how many seconds somebody looks, and how much snow came down on the digits. */
    class Out(val kind: String, val since: Float, val grow: Float)
    fun kind(state: String?) = if (air) Air.kind(state, sun) else null
    private var sky: Pair<String, Air>? = null
    /** Made again when the hour, the light or the weather is another. */
    private fun out(o: Out, l: Light, now: Float, text: String?): Air {
        val s = "${o.kind} ${(now / 10).toInt()} $text"; sky?.let { if (it.first == s) return it.second }
        return Air(o.kind, l, sun, behind, f("hz") * HIGH, f("feet", .6f) * HIGH, (now / 60).toInt() + 3, if (clock && text != null) tops(text) else emptyList(), cy + all / 2, tall).also { sky = s to it }
    }
    private fun tops(text: String): List<Air.Row> {
        val at = places(text); val w = ceil(WIDE / Air.STEP).toInt(); val h = ceil(tall / Air.STEP).toInt() + 4; val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); val c = Canvas(b); val p = IntArray(w * h); var n = 0
        return text.split('\n').map { s ->
            b.eraseColor(0); val top = at[n * 2 + 1] - rise; c.save(); c.translate(0f, 2 - top / Air.STEP); c.scale(1f / Air.STEP, 1f / Air.STEP); digits.color = Color.BLACK; for (ch in s) { c.drawText(ch.toString(), at[n * 2], at[n * 2 + 1], digits); n++ }; n++; c.restore(); b.getPixels(p, 0, w, 0, 0, w, h)
            Air.Row(FloatArray(w) { x -> (0 until h).firstOrNull { p[it * w + x] ushr 24 > 120 }?.let { top + (it - 2) * Air.STEP } ?: 0f }, tall)
        }
    }

    // digits
    private val digits = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG or Paint.LINEAR_TEXT_FLAG).apply { typeface = Scene.face(context, q.optString("f").filter(Char::isLetterOrDigit).ifEmpty { "heebo9" }); textSize = 1000f }
    private val advance = "0123456789:".associateWith { digits.measureText(it.toString()) }
    private val size: Float
    private val rise: Float
    /** How tall a line of digits is, and all of them. */
    private val tall: Float
    private val all: Float
    private val words = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply { typeface = Scene.face(context, "heebo5"); textAlign = Paint.Align.CENTER; textSize = SEEN * .043f }
    init {
        val zero = Rect().also { digits.getTextBounds("0", 0, 1, it) }; val wide = advance.getValue('0')
        size = f("s", .8f) * SEEN * 1000 / if (two) wide * 2 else wide * 4 + advance.getValue(':')
        rise = -zero.top * size / 1000; tall = zero.height() * size / 1000; all = if (two) tall * (2 + GAP) else tall; digits.textSize = size
    }
    private val cx = (WIDE - SEEN) / 2 + f("x", .5f) * SEEN
    private val cy = f("y", .3f) * HIGH

    /** What else stands on the lock screen, and answers a touch. */
    val bits = Bits(context, q.optJSONArray("bits"))

    // the place of the picture on the screen: it covers all of it, and the clock stays in sight
    private val k = max(w / SEEN, h / HIGH)
    /** On a screen that lies on its side the digits are smaller, and stand on the same feet. */
    private val less = min(1f, h * .62f / (SEEN * k))
    private val top = -((cy + all / 2 * (1 - less)) * k - h * .36f).coerceIn(0f, max(0f, HIGH * k - h))

    private val at = q.optJSONArray("at").let { a -> FloatArray(4) { i -> a?.optDouble(i)?.toFloat() ?: if (i < 2) 0f else 1f } }
    private val place = RectF(at[0] * WIDE, at[1] * HIGH, at[2] * WIDE, at[3] * HIGH)
    /** Cut through the middle of something: then its layers do not move apart. */
    private val near = if (q.optInt("one") == 1) FAR else NEAR
    private val name = q.optString("key").filter { it.isLetterOrDigit() || it == '_' }
    private val back: Bitmap? = if (sun) null else load("b", WIDE)
    private val front: Bitmap = load("f", place.width())
    /** From here down the front covers the whole width, so digits can come up from behind it. Without such a front they come out of the line they stand on. */
    private val ground = if (before) 0f else f("g") * HIGH

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply { isDither = true }

    /** Never larger than the screen needs. */
    private fun load(part: String, wide: Float): Bitmap = ImageDecoder.decodeBitmap(if (name.startsWith("my")) ImageDecoder.createSource(Own.file(context, "$name-$part.webp")) else ImageDecoder.createSource(context.assets, "wall/$name-$part.webp")) { d, i, _ ->
        val need = ceil(wide * k).toInt()
        if (need < i.size.width) d.setTargetSize(need, max(1, (i.size.height * need / i.size.width.toFloat()).roundToInt()))
        d.allocator = if (hard) ImageDecoder.ALLOCATOR_HARDWARE else ImageDecoder.ALLOCATOR_SOFTWARE
    }

    /** A touch on the clock of the home screen opens something. A person may turn that off. */
    val hears = clock && q.optInt("deaf") != 1
    /** What stands at this point of the screen: the digits, the date above them, or nothing. */
    fun part(x: Float, y: Float, text: String, day: String, pan: Float): String? {
        if (!clock) return null
        val a = (x - (w - WIDE * k) / 2) / k - pan * MID; val b = (y - top) / k; val foot = cy + all / 2
        val dx = abs(a - cx) / less; val py = foot + (b - foot) / less; val head = cy - all / 2; val line = head - SEEN * .02f
        if (date && dx < words.measureText(day) / 2 + SEEN * .04f && py > head - SEEN * .125f && py < line) return "day"
        return if (dx < text.split('\n').maxOf { s -> s.sumOf { width(it).toDouble() } }.toFloat() / 2 + SEEN * .02f && py >= line && py < foot + SEEN * .03f) "time" else null
    }
    /** The pieces of the lock screen, each where a finger finds it on the screen. */
    fun spots(say: Bits.Say) = bits.spots(say).onEach { it.at.apply { val x = (w - WIDE * k) / 2; set(left * k + x, top * k + this@Paper.top, right * k + x, bottom * k + this@Paper.top) } }
    /** The piece at this point of the screen. */
    fun bit(x: Float, y: Float, say: Bits.Say) = bits.at((x - (w - WIDE * k) / 2) / k, (y - top) / k, say)
    /** Only the pieces, over what is drawn already: on their way out when the phone opens. */
    fun bits(c: Canvas, now: Float, up: Int, down: Int, q: Bits.Shown, air: String? = null) { c.save(); c.translate((w - WIDE * k) / 2, top); c.scale(k, k); bits.draw(c, ink(light(now, up, down, air), air), q); c.restore() }

    /** The light of now, and of the weather when it is let in: it colours a picture too that does not follow the hour. */
    private fun light(now: Float, up: Int, down: Int, air: String?) = light(now, up, down).let { l -> if (air == null) l else Air.grade(if (day) l else Light(l.sky, l.ink, l.sun, l.glow, floatArrayOf(1f, 1f, 1f), 1f, l.stars), air) }

    /** [pan] moves its layers to the sides, and [dip] up and down, the nearer the farther; the landscape stays on its feet. */
    fun draw(c: Canvas, now: Float, up: Int, down: Int, pan: Float, face: Face?, shown: Bits.Shown? = null, o: Out? = null, dip: Float = 0f) {
        val l = light(now, up, down, o?.kind)
        val a = o?.let { out(it, l, now, face?.text) }; val t = o?.let { Air.time(it.since) } ?: 0f
        fun <T> on(x: Float, y: Float, f: () -> T) { c.save(); c.translate(x, y); f(); c.restore() }
        c.save(); c.translate((w - WIDE * k) / 2, top); c.scale(k, k)
        val filter = if (day || o != null || warm != 0f || dim != 0f) ColorMatrixColorFilter(matrix(l, o != null)) else null; val sink = if (tilt) DIP + 2 else 0f
        if (back == null) on(0f, -dip * DIP) { sky(c, l, now, up, down, pan) } else { paint.colorFilter = filter; c.drawBitmap(back, null, RectF(-sink * WIDE / HIGH, -sink, WIDE + sink * WIDE / HIGH, HIGH + sink).apply { offset(pan * FAR, -dip * DIP) }, paint); paint.colorFilter = null }
        if (a != null) on(pan * FAR, -dip * DIP) { a.behind(c, t) }
        val clock = { if (face != null) { time(c, l, pan, face, o?.kind, dip); if (a != null) on(pan * MID, -dip * DIP * .66f) { if (less < 1) c.scale(less, less, cx, cy + all / 2); a.middle(c, t, o.grow) } } }
        if (!before) clock()
        paint.colorFilter = filter; c.drawBitmap(front, null, RectF(place).apply { offset(pan * near, 0f) }, paint); paint.colorFilter = null
        c.restore()
        if (shade > .01f) { paint.shader = LinearGradient(0f, h * .66f, 0f, h.toFloat(), Color.TRANSPARENT.let { alpha(SHADE, 0f) }, alpha(SHADE, shade), Shader.TileMode.CLAMP); c.drawRect(0f, h * .66f, w.toFloat(), h.toFloat(), paint); paint.shader = null } // names of apps are read on the snow too
        c.save(); c.translate((w - WIDE * k) / 2, top); c.scale(k, k); if (before) clock(); if (a != null) on(pan * NEAR, dip * DIP) { a.before(c, t, Air.calm(o.since)) }; c.restore()
        if (shown != null && bits.any) bits(c, now, up, down, shown, o?.kind)
    }

    /** A sky that is painted, for the picture that lives through the whole day. */
    private fun sky(c: Canvas, l: Light, now: Float, up: Int, down: Int, pan: Float) {
        paint.shader = LinearGradient(0f, 0f, 0f, HIGH, l.sky, floatArrayOf(0f, .378f, .675f), Shader.TileMode.CLAMP); c.drawRect(-60f, -30f, WIDE + 60, HIGH + 30, paint); paint.shader = null
        if (l.stars > .02f) { paint.color = Color.WHITE; for (s in STARS) { paint.alpha = (255 * s[3] * l.stars).roundToInt(); c.drawCircle(s[0] + pan * FAR, s[1], s[2], paint) }; paint.alpha = 255 }
        if (l.glow > .02f) { // the sun itself is behind the digits; what is seen is its light
            val d = ((now - up) / (down - up)).coerceIn(-.04f, 1.04f)
            paint.shader = RadialGradient((WIDE - SEEN) / 2 + SEEN * (.06f + .88f * d) + pan * FAR, 1615 + SEEN * .2f - sin(d.coerceIn(0f, 1f) * PI.toFloat()) * SEEN * .95f, SEEN * .78f, intArrayOf(alpha(l.sun, l.glow), alpha(l.sun, l.glow * .34f), alpha(l.sun, 0f)), floatArrayOf(0f, .36f, 1f), Shader.TileMode.CLAMP)
            c.drawRect(0f, 0f, WIDE, HIGH, paint); paint.shader = null
        }
    }

    private fun time(c: Canvas, l: Light, pan: Float, face: Face, air: String?, dip: Float) {
        if (!clock) return
        val ink = ink(l, air); val o = face.from; val to = places(face.text); val from = o?.places(face.text)
        c.save(); c.translate(pan * MID, -dip * DIP * .66f); if (less < 1) c.scale(less, less, cx, cy + all / 2)
        for ((n, ch) in face.text.withIndex()) {
            val p = face.at(n); if (ch == '\n' || p <= 0f) continue
            var x = to[n * 2]; var y = to[n * 2 + 1]; var z = 1f; digits.color = alpha(ink, clear)
            if (o != null) { val t = face.come(n).coerceIn(0f, 1f); x = way(from!![n * 2], x, t); y = way(from[n * 2 + 1], y, t); z = way(o.size / size, 1f, t); digits.color = alpha(mix(o.ink(l, air), ink, t), way(o.clear, clear, t)) }
            c.save(); if (p < 1f) { if (ground <= 0) c.clipRect(-200f, -200f, WIDE + 200, y - rise * z + tall * 1.1f); y += (1 - p) * if (ground > 0) max(tall * 1.2f, ground - y + rise * z + tall * .08f) else tall * 1.24f }
            c.translate(x, y); c.scale(z, z); c.drawText(ch.toString(), 0f, 0f, digits); c.restore()
        }
        // the date goes along with the digits, before the first on the way up and after the last on the way down, or comes up when they stand
        val both = date && o?.date == true; val t = if (o == null) 1f else face.come(if (cy - all / 2 > o.cy - o.all / 2) face.text.length - 1 else 0).coerceIn(0f, 1f); val on = if (both) 1f else if (date) face.said else if (o?.date == true) 1 - t else 0f
        if (on > 0f) { val head = cy - all / 2; words.color = if (o == null) alpha(ink, on * .94f * clear) else alpha(mix(o.ink(l, air), ink, t), on * .94f * way(o.clear, clear, t)); c.drawText(face.date, if (o == null) cx else way(o.cx, cx, t), (if (o == null) head else way(o.cy - o.all / 2, head, t)) - SEEN * .045f + (1 - on) * SEEN * .03f, words) }
        c.restore()
    }
    private fun way(a: Float, b: Float, t: Float) = a + (b - a) * t
    /** Where each character starts, and the line it stands on. */
    private fun places(text: String): FloatArray {
        val r = FloatArray(text.length * 2); var n = 0
        for ((row, s) in text.split('\n').withIndex()) { var x = cx - s.sumOf { width(it).toDouble() }.toFloat() / 2; for (ch in s) { r[n * 2] = x; r[n * 2 + 1] = cy - all / 2 + row * tall * (1 + GAP) + rise; x += width(ch); n++ }; n++ }
        return r
    }
    private fun width(c: Char) = (advance[c] ?: 0f) * size / 1000

    /** The colour of the digits; dark ones turn light when the evening darkens what is behind them. */
    private fun ink(l: Light, air: String? = null): Int {
        val o = own ?: return l.ink; if (air != null && air != "partly") return Air.ink(o, l, behind, air); if (!day) return o
        val y = behind * (l.tint[0] * .3f + l.tint[1] * .59f + l.tint[2] * .11f)
        return if (Color.red(o) * .3f + Color.green(o) * .59f + Color.blue(o) * .11f < 128) mix(o, l.ink, ((140 - y) / 40).coerceIn(0f, 1f)) else o
    }

    private fun matrix(l: Light, out: Boolean): FloatArray {
        val s = if (day || out) l.sat else 1f; val d = 1 - dim * .75f; val a = floatArrayOf(.213f, .715f, .072f)
        val r = FloatArray(3) { (if (day || out) l.tint[it] else 1f) * (1 + WARM[it] * warm) * d }
        return FloatArray(20) { n -> val i = n / 5; val j = n % 5; if (i == 3) (if (j == 3) 1f else 0f) else if (j > 2) 0f else (a[j] * (1 - s) + if (i == j) s else 0f) * r[i] }
    }

    companion object {
        const val WIDE = 1600f
        const val HIGH = 3120f
        const val SEEN = 1440f
        /** What two of them must share for the clock of one to become that of the other. */
        private val LOOKS = listOf("key", "f", "l", "z", "day", "m", "air", "tilt")
        /** Between two lines, in parts of the height of a digit. */
        private const val GAP = .13f
        /** How far each layer goes with the pages of the home screen: the nearer, the farther. */
        private const val FAR = 24f
        private const val MID = 40f
        private const val NEAR = 72f
        /** How far the sky goes up and down when the phone is tilted. */
        private const val DIP = 24f
        private val SHADE = Color.rgb(18, 22, 34)
        private val WARM = floatArrayOf(.14f, .01f, -.2f)
        private val STARS = run { var r = 7L; fun n(): Float { r = r * 16807 % 2147483647; return r / 2147483647f }; List(130) { floatArrayOf(n() * WIDE, n() * n() * 2050, .8f + n() * 2.2f, .25f + n() * .75f) } }

        /** What the phone wears before anything was chosen in the studio. */
        const val FIRST = """{"id":"cliff","key":"cliff","sun":1,"day":1,"at":[0,0.51763,1,1],"g":0.65,"air":1,"tilt":1,"hz":0.6,"feet":0.6,"shade":0.2,"clock":1,"f":"heebo9","s":0.9,"l":1,"x":0.5,"y":0.498,"date":1}"""

        private fun file(c: Context, name: String) = File(c.filesDir, "wall/$name")
        private fun write(f: File, s: String) { f.parentFile!!.mkdirs(); val t = File(f.path + ".new"); t.writeText(s); check(t.renameTo(f)) }
        /** The one that was chosen for the home screen. The studio writes it, and the wallpaper reads it in a process of its own. */
        fun kept(c: Context): String = runCatching { file(c, "home.json").readText().also(::JSONObject) }.getOrDefault(FIRST)
        fun keep(c: Context, q: JSONObject) = write(file(c, "home.json"), q.toString())
        /** The one of the lock screen, or null when nothing was chosen for it alone: then it is that of the home screen, without its clock. */
        fun gate(c: Context): String? = runCatching { file(c, "lock.json").readText().also(::JSONObject) }.getOrNull()
        fun gate(c: Context, q: JSONObject?) { if (q == null) file(c, "lock.json").delete() else write(file(c, "lock.json"), q.toString()) }
        /** Which of the two the phone is about to ask about: its preview shows that one. */
        fun asks(c: Context) = runCatching { file(c, "asks").readText() == "lock" }.getOrDefault(false)
        fun asks(c: Context, lock: Boolean) = write(file(c, "asks"), if (lock) "lock" else "home")
        /** Whether the lock screen of this phone was really seen showing the living one: not every phone tells the truth about it when it is asked. */
        fun met(c: Context) = file(c, "met").exists()
        fun met(c: Context, yes: Boolean) { val f = file(c, "met"); if (yes) write(f, "1") else f.delete() }

        private fun light(a: Int, b: Int, c: Int, ink: Int, sun: Int, glow: Float, tint: FloatArray, ex: Float, sat: Float = 1f, stars: Float = 0f) =
            Light(intArrayOf(a, b, c).map { it or (255 shl 24) }.toIntArray(), ink or (255 shl 24), sun or (255 shl 24), glow, FloatArray(3) { tint[it] * ex }, sat, stars)
        private val NIGHT = light(0x050a1c, 0x0e1f45, 0x2f4c7c, 0xeaf1ff, 0xdfe8ff, 0f, floatArrayOf(.40f, .52f, .84f), .62f, .72f, 1f)
        private val ROSE = light(0x4f66b4, 0xd796b4, 0xffd3c2, 0xfffaf4, 0xffe2c0, .5f, floatArrayOf(1.02f, .86f, .90f), .92f)
        private val MORNING = light(0x3f7cc8, 0x8fbbe6, 0xffe9d2, 0xffffff, 0xfff1d0, .42f, floatArrayOf(1.04f, .98f, .92f), 1f)
        private val DAY = light(0x2464ba, 0x5a9bdc, 0xbfdcf2, 0xffffff, 0xfffaf0, .2f, floatArrayOf(1f, 1f, 1f), 1f)
        private val GOLD = light(0x4d62a4, 0xe0977a, 0xffcf8e, 0xfff8ec, 0xffe2a4, .6f, floatArrayOf(1.10f, .87f, .70f), .95f)
        private val DUSK = light(0x1e1b4c, 0x74417f, 0xee8a6c, 0xffe9da, 0xffb48a, .34f, floatArrayOf(.80f, .58f, .72f), .76f, 1f, .25f)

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
