package com.ohav.pixelforge.widget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Rect
import android.graphics.RectF
import android.app.Activity
import android.os.Bundle

/**
 * One landscape behind the whole home screen (studio/view.js): a widget is a window, and shows the part that lies where it stands.
 * The landscape is measured in the width of a screen, 412 across. No launcher tells a widget where it is, but every touch does:
 * the first one only sets the widget in its place, and any later one corrects it on the way to what it opens.
 */
class Vista(private val x: Float, private val y: Float, private val scale: Float, private val known: Boolean) {
    /** What the sums of view.js ask: the point of the landscape at the corner, how many units of the widget one of its units takes, and whether the place is known. */
    fun num(name: String): Double? = when (name) { "sx" -> x.toDouble(); "sy" -> y.toDouble(); "sz" -> scale.toDouble(); "aln" -> if (known) 1.0 else 0.0; else -> null }

    companion object {
        private const val ACROSS = 412f
        private fun prefs(c: Context) = c.getSharedPreferences("vista", Context.MODE_PRIVATE)

        /** Where the widget stands, in the units of the landscape; null before the first touch, and empty when the launcher does not say. */
        fun of(c: Context, id: Int, place: Pair<Int, Int>): RectF? {
            val l = (prefs(c).getString("w$id", null) ?: return null).split(',').mapNotNull { it.toFloatOrNull() }
            if (l.size < 6) return RectF()
            // it was stretched since: the corner stays, the rest grows with the place
            val a = if (l[4] > 0 && place.first > 0) place.first / l[4] else 1f
            val b = if (l[5] > 0 && place.second > 0) place.second / l[5] else 1f
            return RectF(l[0], l[1], l[0] + l[2] * a, l[1] + l[3] * b)
        }

        /** Learns the place from a touch. True when it is news. */
        fun learn(c: Context, id: Int, at: Rect?, place: Pair<Int, Int>): Boolean {
            val was = prefs(c).getString("w$id", null)
            val k = ACROSS / c.resources.displayMetrics.widthPixels
            val now = if (at == null || at.isEmpty) was ?: "-" else listOf(at.left * k, at.top * k, at.width() * k, at.height() * k, place.first, place.second).joinToString(",")
            if (com.ohav.pixelforge.BuildConfig.LAB) android.util.Log.i("Rega", "view: widget $id stands at $now")
            if (now != was) prefs(c).edit().putString("w$id", now).commit()
            return now != was
        }

        fun forget(c: Context, ids: IntArray) = prefs(c).edit().apply { ids.forEach { remove("w$it") } }.apply()

        /** The picture of [w] by [h] units in the middle of its place, as the launcher shows it. */
        fun window(tree: org.json.JSONObject, stand: RectF?, w: Int, h: Int, asks: Boolean): Vista? {
            val v = tree.optJSONObject("view") ?: return null
            if (stand == null || stand.isEmpty) return Vista(v.getDouble("x").toFloat(), v.getDouble("y").toFloat(), (w / v.getDouble("w")).toFloat(), !asks || stand != null || tree.has("glass"))
            val k = minOf(stand.width() / w, stand.height() / h)
            return Vista(stand.left + (stand.width() - w * k) / 2, stand.top + (stand.height() - h * k) / 2, 1 / k, true)
        }

        /** A touch on the whole widget. [go] is what it opens; while the place is unknown it opens nothing. */
        fun touch(c: Context, id: Int, key: String, go: String, known: Boolean): PendingIntent {
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE // the launcher adds the place
            if (!known) return PendingIntent.getBroadcast(c, id, Intent(c, WidgetTick::class.java).setAction("STAND:$id").putExtra("stand", id).putExtra("key", key).addFlags(Intent.FLAG_RECEIVER_FOREGROUND), flags)
            return PendingIntent.getActivity(c, id, Intent(c, VistaActivity::class.java).setAction("STAND:$id").putExtra("stand", id).putExtra("key", key).putExtra("go", go).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION), flags)
        }
    }
}

/** On the way to what a widget opens: nothing is seen of it. */
class VistaActivity : Activity() {
    override fun onCreate(state: Bundle?) { super.onCreate(state); begin() }
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent); begin() }

    private fun begin() {
        Hop.leave(this)
        com.ohav.pixelforge.wall.Wall.took(this)
        val id = intent.getIntExtra("stand", 0)
        val key = intent.getStringExtra("key").orEmpty()
        val news = id != 0 && Vista.learn(this, id, intent.sourceBounds, Widgets.place(this, id))
        if (news) sendBroadcast(Intent(this, WidgetTick::class.java).putExtra("key", key).putExtra("stood", true))
        val go = intent.getStringExtra("go").orEmpty()
        val done = Widgets.press(this, go, key)
        // a screen is waited for; what is done without one is not
        if ((Widgets.screen(this, go, key) ?: if (done == null) Widgets.screen(this, "EDIT", key) else null)?.let { Hop.to(this, it) } == true) return
        done?.let { p -> runCatching { startIntentSender(p.intentSender, null, 0, 0, 0) } }
        finish()
    }
}
