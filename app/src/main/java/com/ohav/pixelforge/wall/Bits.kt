package com.ohav.pixelforge.wall

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import androidx.core.graphics.PathParser
import com.ohav.pixelforge.widget.Scene
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.max

/**
 * What stands on the lock screen beside the clock and answers a touch: a microphone, the alarm clock, the day, the battery of the watch.
 * studio/bits.js places them and draws the same; its spec brings the sign and the words of each. All lengths are in the points of the picture, see [Paper].
 */
class Bits(context: Context, l: JSONArray?) {
    /** What they tell now: the next alarm or nothing, the short name of the day and its number, the whole date, and the battery of the watch while it is known. */
    class Say(val alarm: String, val day: String, val number: String, val date: String, val wrist: Int?)
    /** [on]: how much of them is there; [hit]: the one under the finger, and how far its answer has gone. */
    class Shown(val say: Say, val on: Float = 1f, val hit: String? = null, val beat: Float = 0f)

    /** One of them as a finger, or somebody who listens to the screen, meets it. */
    class Spot(val k: String, val at: RectF, val said: String)

    private class Bit(q: JSONObject) {
        val k: String = q.getString("k")
        val x = (Paper.WIDE - Paper.SEEN) / 2 + q.getDouble("x").toFloat() * Paper.SEEN; val y = q.getDouble("y").toFloat() * Paper.HIGH; val d = SIZE * q.optDouble("s", 1.0).toFloat()
        val wide = q.optInt("w") == 1
        /** 0: nothing behind it, 1: glass, 2: full of its colour. */
        val plate = q.optInt("p", 1)
        val own: Int? = q.optString("c").takeIf { it.length == 7 }?.let(Color::parseColor)
        val sign: Path? = q.optString("d").takeIf { it.isNotEmpty() }?.let(PathParser::createPathFromPathData)
        val name: String = q.optString("t"); val rtl = q.optInt("r") == 1
    }
    private val all = List(l?.length() ?: 0) { l!!.getJSONObject(it) }.mapNotNull { runCatching { Bit(it) }.getOrNull() }
    val any get() = all.isNotEmpty()
    fun has(k: String) = all.any { it.k == k }

    private val pen = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG)
    private val thin = Scene.face(context, "heebo5"); private val thick = Scene.face(context, "heebo7")

    private fun words(b: Bit, s: Say) = when (b.k) { "alarm" -> s.alarm; "day" -> s.date; "watch" -> level(s); else -> b.name }
    private fun level(s: Say) = s.wrist?.let { "$it%" } ?: "–"
    private fun long(b: Bit, s: Say): Float { pen.typeface = thin; pen.textSize = b.d * TEXT; return pen.measureText(words(b, s)) }
    private fun box(b: Bit, s: Say): RectF {
        val h = if (b.wide) b.d * LOW else b.d; val t = if (b.wide) long(b, s) else 0f; val g = if (b.sign != null && b.k != "day") b.d * SIGN + if (t > 0) b.d * GAP else 0f else 0f
        val w = if (b.wide) max(h, t + g + b.d * PAD * 2) else b.d; return RectF(b.x - w / 2, b.y - h / 2, b.x + w / 2, b.y + h / 2)
    }

    /** Where a finger finds it. A finger is wider than a small one of them. */
    private fun room(b: Bit, s: Say) = box(b, s).apply { inset(-max(ROOM, (FINGER - width()) / 2), -max(ROOM, (FINGER - height()) / 2)) }
    fun spots(s: Say) = all.map { Spot(it.k, room(it, s), listOf(it.name, words(it, s)).filter { t -> t.isNotEmpty() }.distinct().joinToString(", ")) }
    /** The one at this point of the picture. */
    fun at(x: Float, y: Float, s: Say): String? = all.map { it to room(it, s) }.filter { it.second.contains(x, y) }.minByOrNull { (b, _) -> (b.x - x) * (b.x - x) + (b.y - y) * (b.y - y) }?.first?.k

    fun draw(c: Canvas, clock: Int, q: Shown) { if (q.on > 0f) for (b in all) {
        val ink = b.own ?: clock; val r = box(b, q.say); val beat = if (q.hit == b.k) 1 - q.beat.coerceIn(0f, 1f) else 0f
        c.save(); val z = 1 + .14f * beat; c.scale(z, z, b.x, b.y)
        fun fill(color: Int, a: Float) { pen.style = Paint.Style.FILL; pen.color = Paper.alpha(color, a * q.on) }
        // read on any picture: glass is a shade of the other end under a breath of its colour, and what has no plate drops a soft shadow
        fun lum(v: Int) = Color.red(v) * .3f + Color.green(v) * .59f + Color.blue(v) * .11f
        val bright = lum(ink) > 120; val round = r.height() / 2; when (b.plate) {
            1 -> { fill(if (bright) DARK else Color.WHITE, if (bright) .3f else .4f); c.drawRoundRect(r, round, round, pen); fill(ink, .1f + .3f * beat); c.drawRoundRect(r, round, round, pen); fill(ink, .26f); pen.style = Paint.Style.STROKE; pen.strokeWidth = EDGE; c.drawRoundRect(RectF(r).apply { inset(EDGE / 2, EDGE / 2) }, round, round, pen) }
            2 -> { fill(ink, 1f); c.drawRoundRect(r, round, round, pen) }
        }
        val on = if (b.plate != 2) ink else if (lum(ink) > 150) DARK else Color.WHITE
        fun sign(x: Float, y: Float, w: Float) { val p = b.sign ?: return; fill(on, 1f); c.drawPath(Path(p).apply { transform(Matrix().apply { setTranslate(-12f, -12f); postScale(w / 24, w / 24); postTranslate(x, y) }) }, pen) }
        fun say(t: String, x: Float, y: Float, size: Float, heavy: Boolean, how: Paint.Align = Paint.Align.CENTER) { fill(on, 1f); pen.typeface = if (heavy) thick else thin; pen.textSize = size; pen.textAlign = how; c.drawText(t, x, y, pen) }
        val d = b.d; if (b.plate == 0 && bright) pen.setShadowLayer(d * .07f, 0f, d * .012f, Paper.alpha(Color.BLACK, .55f * q.on))
        if (b.wide) {
            val t = words(b, q.say); val s = if (b.k == "day") 0f else d * SIGN; val x0 = r.left + d * PAD; val x1 = r.right - d * PAD
            if (t.isEmpty()) sign(b.x, b.y, d * SIGN) else { if (s > 0) sign(if (b.rtl) x1 - s / 2 else x0 + s / 2, b.y, s); say(t, if (b.rtl) x0 else x1 - long(b, q.say), b.y + d * TEXT * .355f, d * TEXT, false, Paint.Align.LEFT) }
        } else when (b.k) {
            "day" -> { say(q.say.day, b.x, b.y - d * .13f, d * .19f, false); say(q.say.number, b.x, b.y + d * .27f, d * .46f, true) }
            "watch" -> {
                val t = d * RING; val o = RectF(r).apply { inset(t / 2 + if (b.plate > 0) d * .045f else 0f, t / 2 + if (b.plate > 0) d * .045f else 0f) }
                fill(on, .24f); pen.style = Paint.Style.STROKE; pen.strokeWidth = t; c.drawOval(o, pen)
                q.say.wrist?.let { fill(on, 1f); pen.style = Paint.Style.STROKE; pen.strokeCap = Paint.Cap.ROUND; c.drawArc(o, -90f, 360 * it.coerceIn(2, 100) / 100f, false, pen); pen.strokeCap = Paint.Cap.BUTT }
                sign(b.x, b.y - d * .13f, d * .26f); say(level(q.say), b.x, b.y + d * .24f, d * .23f, true)
            }
            else -> sign(b.x, b.y, d * .5f)
        }
        pen.clearShadowLayer(); c.restore()
    } }

    companion object {
        /** A round one of size 1, across. The other numbers are parts of it. */
        const val SIZE = 172f
        private const val LOW = .64f; private const val TEXT = .29f; private const val SIGN = .34f; private const val GAP = .08f; private const val PAD = .21f; private const val RING = .055f
        private const val EDGE = 2.5f; private const val ROOM = 14f; private const val FINGER = 176f
        private val DARK = Color.rgb(20, 22, 28)
    }
}
