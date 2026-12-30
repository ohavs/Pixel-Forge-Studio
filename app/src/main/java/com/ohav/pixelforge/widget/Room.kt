package com.ohav.pixelforge.widget

import org.json.JSONObject
import kotlin.math.abs
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.min

/**
 * The place that a widget has on the home screen, and which drawing goes into it. A design brings every shape it has ("alts" of its tree): one that was chosen wide
 * and then made one line high shows its strip, and whatever comes in is stretched to the very edges.
 * [key]: from what size on the phone chooses this one; [w] by [h]: what it is drawn for. All in dp.
 */
class Room(val key: Pair<Float, Float>, val w: Float, val h: Float) {
    companion object {
        /** A wide design is 900 units across four columns of about 368 dp. */
        private const val UNIT = .41f

        /** The shape for a place: the one that was chosen as long as it looks like itself there, or else the one that needs the least stretching and stays readable. */
        fun tree(own: JSONObject, w: Float, h: Float): JSONObject = shape(own, w, h)?.let { own.getJSONObject("alts").getJSONObject(it) } ?: own
        /** The name of that shape. Null: the one that was chosen. */
        fun shape(own: JSONObject, w: Float, h: Float): String? {
            val alts = own.optJSONObject("alts") ?: return null
            if (w <= 0 || h <= 0 || own.optBoolean("round")) return null
            if (pull(own, w, h) <= ln(1.4f) && scale(own, w, h) >= .6f) return null
            return alts.keys().asSequence().minByOrNull { cost(alts.getJSONObject(it), w, h) }?.takeIf { cost(alts.getJSONObject(it), w, h) <= cost(own, w, h) }
        }
        private fun ratio(t: JSONObject) = t.getInt("w") / t.getInt("h").toFloat()
        private fun pull(t: JSONObject, w: Float, h: Float) = abs(ln(w / h / ratio(t)))
        /** How large its letters are there, beside the size they were drawn for. */
        private fun scale(t: JSONObject, w: Float, h: Float) = min(w / t.getInt("w"), h / t.getInt("h")) / UNIT
        private fun cost(t: JSONObject, w: Float, h: Float) = scale(t, w, h).let { pull(t, w, h) + 1.6f * max(0f, ln(.8f / it)) + .3f * max(0f, ln(it / 1.3f)) }

        /**
         * Some launchers tell a widget that it is higher or wider than it is: one that stands in a stack loses the room of the dots under it. The phone itself knows, and
         * takes from several drawings the largest that fits ([android.widget.RemoteViews] by size). So there is one for what was told, and a few for a little less.
         * Only what is lost on the short side is seen, and only while the difference is more than a few hundredths; each costs memory, so there is a [most].
         */
        fun all(w: Float, h: Float, most: Int): List<Room> {
            val wide = w >= h * .9f; val short = if (wide) h else w; val step = max(6f, short * .045f)
            val lost = generateSequence(0f) { it + step }.takeWhile { it <= LOST && short - it > 34 }.take(max(1, most))
            return lost.map { p -> if (wide) Room(w * .6f to h - p, w - p / 2, h - p) else Room(w - p to h * .6f, w - p, h - p / 2) }.toList()
        }
        private const val LOST = 27f
    }
}
