package com.ohav.pixelforge.wall

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffColorFilter
import android.graphics.BitmapShader
import android.graphics.Shader
import android.graphics.Rect
import android.graphics.RectF
import androidx.core.graphics.PathParser
import com.ohav.pixelforge.widget.Icons
import com.ohav.pixelforge.widget.Scene
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.max
import kotlin.math.min

/**
 * What stands on the lock screen beside the clock and answers a touch: a microphone, the alarm clock, the day, the battery of the watch or of the earphones, the light, the weather, and apps.
 * studio/bits.js places them and draws the same; its spec brings the signs and the words of each. All lengths are in the points of the picture, see [Paper].
 */
class Bits(context: Context, l: JSONArray?) {
    /** What they tell now: the next alarm or nothing, the short name of the day and its number, the whole date, the battery of the watch while it is known, how long it records already, whether a recording was kept a moment ago, the day of the alarm when it is further than a day away, the long name of the day, whether the light burns, the weather, and the battery of the earphones while they are connected: they come before the watch. */
    class Say(val alarm: String, val day: String, val number: String, val date: String, val wrist: Int?, val tape: String? = null, val kept: Boolean = false, val far: String = "", val week: String = "", val lit: Boolean = false, val sky: Air? = null, val ears: Int? = null) { val power get() = ears ?: wrist }
    /** What is over the head now: its name in the signs of the spec, the degrees, and the high and the low of the day. */
    class Air(val state: String, val now: Int, val high: Int?, val low: Int?)
    /** [on]: how much of them is there; [hit]: the one under the finger, and how far its answer has gone. */
    class Shown(val say: Say, val on: Float = 1f, val hit: String? = null, val beat: Float = 0f)

    /** One of them as a finger, or somebody who listens to the screen, meets it. */
    class Spot(val k: String, val at: RectF, val said: String)

    /** A sign: what is full of the colour, and a tint under it. */
    private class Mark(d: String?, e: String?) { val full: Path? = path(d); val tint: Path? = path(e); private fun path(d: String?) = d?.takeIf { it.isNotEmpty() }?.let(PathParser::createPathFromPathData) }

    private class Bit(c: Context, q: JSONObject) {
        val k: String = q.getString("k")
        /** There may be more than one app: app, app2, app3. */
        val kind = k.trimEnd { it.isDigit() }
        val x = (Paper.WIDE - Paper.SEEN) / 2 + q.getDouble("x").toFloat() * Paper.SEEN; val y = q.getDouble("y").toFloat() * Paper.HIGH; val d = SIZE * q.optDouble("s", 1.0).toFloat()
        val wide = q.optInt("w") == 1
        /** 0: nothing behind it, 1: glass, 2: full of its colour. */
        val plate = q.optInt("p", 1)
        val own: Int? = q.optString("c").takeIf { it.length == 7 }?.let(Color::parseColor)
        private val sign = Mark(q.optString("d"), q.optString("e")).takeIf { it.full != null }
        /** One for every weather; and for a watch, that of the earphones. */
        private val signs = q.optJSONObject("m")?.let { m -> m.keys().asSequence().associateWith { m.getJSONArray(it).let { l -> Mark(l.getString(0), l.optString(1)) } } }
        fun mark(s: Say) = if (signs == null) sign else if (kind == "watch") signs["buds"].takeIf { s.ears != null } ?: sign else signs[s.sky?.state] ?: signs["partly"]
        /** A calendar with the number of the day in it. */
        val page = q.optInt("n") == 1
        /** What it opens, app:package/screen. */
        val app: String? = q.optString("a").takeIf { it.startsWith("app:") }
        /** The sign of the app itself in our colour, or its whole icon. */
        private val pic = q.optString("pic")
        val lone: Bitmap? = if (pic == "mono") app?.let { runCatching { Icons.sign(c, it.substring(4)) }.getOrNull() } else null
        val whole: Bitmap? = if (pic == "icon" || pic == "mono" && lone == null) app?.let { runCatching { Icons.full(c, it.substring(4), 192) }.getOrNull() } else null
        /** One choice more: the microphone hands the work to the recorder of the phone; the alarm clock is there only when there is an alarm; the weather tells the high and the low too. */
        val more = q.optInt("o") == 1
        val name: String = q.optString("t"); val rtl = q.optInt("r") == 1
    }
    private val all = List(l?.length() ?: 0) { l!!.getJSONObject(it) }.mapNotNull { runCatching { Bit(context, it) }.getOrNull() }
    val any get() = all.isNotEmpty()
    fun has(k: String) = all.any { it.k == k }
    fun more(k: String) = all.any { it.k == k && it.more }
    /** What a touch on it opens, when that is an app. */
    fun app(k: String) = all.firstOrNull { it.k == k }?.app
    private fun there(s: Say) = all.filter { it.kind != "alarm" || !it.more || s.alarm.isNotEmpty() }

    private val pen = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG)
    private val thin = Scene.face(context, "heebo5"); private val thick = Scene.face(context, "heebo7")

    private fun none(b: Bit) = if (b.wide) (if (b.rtl) "אין התראה" else "No alarm") else if (b.rtl) "אין" else "None"
    private fun range(s: Say) = s.sky?.let { a -> a.high?.let { h -> a.low?.let { l -> "$h°/$l°" } } }.orEmpty()
    private fun warm(s: Say) = s.sky?.let { "${it.now}°" } ?: "–"
    private fun words(b: Bit, s: Say) = when (b.kind) { "alarm" -> if (s.alarm.isEmpty()) none(b) else listOf(s.far, s.alarm).filter { it.isNotEmpty() }.joinToString(" "); "day" -> if (b.page) s.week else s.date; "watch" -> level(s); "sky" -> if (b.more && range(s).isNotEmpty()) warm(s) + "  " + range(s) else warm(s); else -> s.tape.takeIf { b.k == "mic" } ?: b.name }
    private fun level(s: Say) = s.power?.let { "$it%" } ?: "–"
    private fun long(b: Bit, s: Say): Float { pen.typeface = thin; pen.textSize = b.d * TEXT; return pen.measureText(words(b, s)).let { if (b.k == "mic") max(it, pen.measureText(b.name)) else it } }
    /** How large the sign of a wide one is, or nothing. */
    private fun sign(b: Bit, s: Say) = if (b.page || b.whole != null) b.d * PAGE else if (b.lone != null || b.mark(s) != null) b.d * SIGN else 0f
    private fun box(b: Bit, s: Say): RectF {
        val h = if (b.wide) b.d * LOW else b.d; val t = if (b.wide) long(b, s) else 0f; val z = sign(b, s); val g = if (z > 0) z + if (t > 0) b.d * GAP else 0f else 0f
        val w = if (b.wide) max(h, t + g + b.d * PAD * 2) else b.d; return RectF(b.x - w / 2, b.y - h / 2, b.x + w / 2, b.y + h / 2)
    }

    /** Where a finger finds it. A finger is wider than a small one of them. */
    private fun room(b: Bit, s: Say) = box(b, s).apply { inset(-max(ROOM, (FINGER - width()) / 2), -max(ROOM, (FINGER - height()) / 2)) }
    fun spots(s: Say) = there(s).map { Spot(it.k, room(it, s), listOf(it.name, words(it, s)).filter { t -> t.isNotEmpty() }.distinct().joinToString(", ")) }
    /** The one at this point of the picture. */
    fun at(x: Float, y: Float, s: Say): String? = there(s).map { it to room(it, s) }.filter { it.second.contains(x, y) }.minByOrNull { (b, _) -> (b.x - x) * (b.x - x) + (b.y - y) * (b.y - y) }?.first?.k

    fun draw(c: Canvas, clock: Int, q: Shown) { if (q.on > 0f) for (b in there(q.say)) {
        // a microphone that hears is red and a light that burns is yellow, whatever they look like at rest
        val tape = q.say.tape.takeIf { b.k == "mic" }; val kept = b.k == "mic" && tape == null && q.say.kept; val lit = b.k == "torch" && q.say.lit; val ink = if (tape != null) RED else if (lit) FLAME else b.own ?: clock; val plate = if (tape != null || lit) 2 else b.plate; val r = box(b, q.say); val beat = if (q.hit == b.k) 1 - q.beat.coerceIn(0f, 1f) else 0f
        c.save(); val z = 1 + .14f * beat; c.scale(z, z, b.x, b.y)
        fun fill(color: Int, a: Float) { pen.style = Paint.Style.FILL; pen.color = Paper.alpha(color, a * q.on) }
        // read on any picture: glass is a shade of the other end under a breath of its colour, and what has no plate drops a soft shadow
        fun lum(v: Int) = Color.red(v) * .3f + Color.green(v) * .59f + Color.blue(v) * .11f
        val bright = lum(ink) > 120; val round = r.height() / 2; when (plate) {
            1 -> { fill(if (bright) DARK else Color.WHITE, if (bright) .3f else .4f); c.drawRoundRect(r, round, round, pen); fill(ink, .1f + .3f * beat); c.drawRoundRect(r, round, round, pen); fill(ink, .26f); pen.style = Paint.Style.STROKE; pen.strokeWidth = EDGE; c.drawRoundRect(RectF(r).apply { inset(EDGE / 2, EDGE / 2) }, round, round, pen) }
            2 -> { fill(ink, 1f); c.drawRoundRect(r, round, round, pen) }
        }
        val on = if (plate != 2) ink else if (lum(ink) > 150) DARK else Color.WHITE
        fun sign(x: Float, y: Float, w: Float) {
            b.whole?.let { m -> pen.style = Paint.Style.FILL; pen.color = Paper.alpha(Color.BLACK, q.on); pen.shader = BitmapShader(m, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP).apply { setLocalMatrix(Matrix().apply { setScale(w / m.width, w / m.height); postTranslate(x - w / 2, y - w / 2) }) }; c.drawCircle(x, y, w / 2, pen); pen.shader = null; return }
            b.lone?.let { m -> fill(on, 1f); val z = w / max(m.width, m.height); pen.colorFilter = PorterDuffColorFilter(Paper.alpha(on, 1f), PorterDuff.Mode.SRC_IN); pen.isFilterBitmap = true; c.drawBitmap(m, Rect(0, 0, m.width, m.height), RectF(x - m.width * z / 2, y - m.height * z / 2, x + m.width * z / 2, y + m.height * z / 2), pen); pen.colorFilter = null; return }
            val p = b.mark(q.say) ?: return; fill(on, 1f)
            if (tape != null) { val h = w * .34f; c.drawRoundRect(RectF(x - h, y - h, x + h, y + h), h * .36f, h * .36f, pen); return }
            if (kept) { pen.style = Paint.Style.STROKE; pen.strokeWidth = w * .11f; pen.strokeCap = Paint.Cap.ROUND; pen.strokeJoin = Paint.Join.ROUND; c.drawPath(Path().apply { moveTo(x - w * .32f, y + w * .02f); lineTo(x - w * .08f, y + w * .26f); lineTo(x + w * .34f, y - w * .24f) }, pen); pen.strokeCap = Paint.Cap.BUTT; return }
            val to = Matrix().apply { setTranslate(-12f, -12f); postScale(w / 24, w / 24); postTranslate(x, y) }
            // the tint has no shadow of its own: it would be seen through it
            p.tint?.let { val was = pen.color; val t = Paint(pen).apply { clearShadowLayer(); color = Paper.alpha(on, TINT * q.on) }; c.drawPath(Path(it).apply { transform(to) }, t); pen.color = was }
            c.drawPath(Path(p.full!!).apply { transform(to) }, pen)
            if (b.page) { pen.typeface = thick; pen.textSize = w * 8.8f / 24; pen.textAlign = Paint.Align.CENTER; c.drawText(q.say.number, x, y + w * 5.9f / 24, pen) } }
        fun say(t: String, x: Float, y: Float, size: Float, heavy: Boolean, how: Paint.Align = Paint.Align.CENTER) { fill(on, 1f); pen.typeface = if (heavy) thick else thin; pen.textSize = size; pen.textAlign = how; c.drawText(t, x, y, pen) }
        val d = b.d; if (plate == 0 && bright) pen.setShadowLayer(d * .07f, 0f, d * .012f, Paper.alpha(Color.BLACK, .55f * q.on))
        if (b.wide) {
            val t = words(b, q.say); val s = sign(b, q.say); val x0 = r.left + d * PAD; val x1 = r.right - d * PAD
            if (t.isEmpty()) sign(b.x, b.y, d * SIGN) else { if (s > 0) sign(if (b.rtl) x1 - s / 2 else x0 + s / 2, b.y, s); say(t, if (b.rtl) x0 else x1 - long(b, q.say), b.y + d * TEXT * .355f, d * TEXT, false, Paint.Align.LEFT) }
        } else when (if (b.kind == "day" && b.page) "page" else b.kind) {
            "page" -> sign(b.x, b.y, d * .64f)
            "day" -> { say(q.say.day, b.x, b.y - d * .13f, d * .19f, false); say(q.say.number, b.x, b.y + d * .27f, d * .46f, true) }
            "watch" -> {
                val t = d * RING; val o = RectF(r).apply { inset(t / 2 + if (b.plate > 0) d * .045f else 0f, t / 2 + if (b.plate > 0) d * .045f else 0f) }
                fill(on, .24f); pen.style = Paint.Style.STROKE; pen.strokeWidth = t; c.drawOval(o, pen)
                q.say.power?.let { fill(on, 1f); pen.style = Paint.Style.STROKE; pen.strokeCap = Paint.Cap.ROUND; c.drawArc(o, -90f, 360 * it.coerceIn(2, 100) / 100f, false, pen); pen.strokeCap = Paint.Cap.BUTT }
                sign(b.x, b.y - d * .13f, d * .28f); say(level(q.say), b.x, b.y + d * .24f, d * .23f, true)
            }
            // the hour is what one looks for: as large as fits, under a small sign that tells what it is
            "alarm" -> if (q.say.alarm.isEmpty()) { sign(b.x, b.y - d * .12f, d * .38f); say(none(b), b.x, b.y + d * .3f, d * .2f, false) } else {
                pen.typeface = thick; pen.textSize = 100f; val z = d * min(HOUR, ROOMY * 100 / pen.measureText(q.say.alarm)); val far = q.say.far.isNotEmpty()
                sign(b.x, b.y - d * if (far) .28f else .21f, d * if (far) .2f else .25f); say(q.say.alarm, b.x, b.y + d * if (far) .11f else .21f, z, true); if (far) say(q.say.far, b.x, b.y + d * .33f, d * .18f, false)
            }
            "sky" -> { val z = if (b.more) range(q.say) else ""
                if (z.isEmpty()) { sign(b.x, b.y - d * .15f, d * .42f); say(warm(q.say), b.x + d * .03f, b.y + d * .31f, d * .29f, true) }
                else { sign(b.x, b.y - d * .26f, d * .32f); say(warm(q.say), b.x + d * .02f, b.y + d * .15f, d * .28f, true); say(z, b.x, b.y + d * .33f, d * .155f, false) } }
            else -> if (tape == null) sign(b.x, b.y, d * if (b.whole != null) 1f else .5f) else { sign(b.x, b.y - d * .12f, d * .4f); say(tape, b.x, b.y + d * .28f, d * if (tape.length > 5) .19f else .24f, true) }
        }
        pen.clearShadowLayer(); c.restore()
    } }

    companion object {
        /** A round one of size 1, across. The other numbers are parts of it. */
        const val SIZE = 172f
        private const val LOW = .64f; private const val TEXT = .29f; private const val SIGN = .34f; private const val PAGE = .46f; private const val TINT = .28f; private const val GAP = .08f; private const val PAD = .21f; private const val RING = .055f; private const val HOUR = .36f; private const val ROOMY = .8f
        private const val EDGE = 2.5f; private const val ROOM = 14f; private const val FINGER = 176f
        private val DARK = Color.rgb(20, 22, 28); private val RED = Color.rgb(224, 49, 44); private val FLAME = Color.rgb(255, 209, 92)
    }
}
