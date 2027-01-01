package com.ohav.pixelforge.widget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BlurMaskFilter
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.os.Build
import android.text.TextPaint
import android.text.TextUtils
import android.view.View
import android.view.ViewGroup
import android.widget.RemoteViews
import androidx.annotation.RequiresApi
import com.ohav.pixelforge.R
import org.json.JSONObject
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/**
 * The invisible folder: what is inside stands straight on the wallpaper, and scrolls in the widget itself without anything being opened.
 * [j] is written by studio/void.js, which sets the same things out by the same sums; here they are lines of a real list. All sizes are in dp.
 */
class Rows(j: JSONObject) {
    val side = j.optString("dir") == "x"
    private val cols = j.optInt("c", 4).coerceIn(1, MOST)
    private val lines = j.optInt("r", 2).coerceIn(1, MOST)
    /** How large an icon is, 1 the largest that fits without touching its neighbours, and how far they are spread: 1 over the whole widget, 0 together in its middle. */
    private val big = j.optDouble("i", .9).toFloat().coerceIn(.1f, 1f)
    private val air = j.optDouble("a", 1.0).toFloat().coerceIn(0f, 1f)
    private val right: Boolean? = if (j.has("rtl")) j.optBoolean("rtl") else null
    /** Whether the first one stands on the right: as the phone counts its pages, and not as its letters are read. One that was made before that was asked goes by the letters. */
    fun rtl(f: Folder) = right ?: f.rtl
    private val names = j.optInt("t") == 1
    private val shape = j.optString("d").ifEmpty { Folder.SQUIRCLE }
    private val look = j.optString("as", "full")
    private val all = j.optInt("all") == 1
    /**
     * A list on its side may be larger than it is seen, and then it takes the finger that much earlier: three times is 2.7 dp instead of 8. On an emulator the home
     * screen turns its page after 8, and twice as large still loses every quick swipe. On a Samsung every list that took the finger within 4 dp was followed by the
     * menu of a long press: that home screen gives the press up only once it has seen the finger move, so there the list waits a little longer than 8.
     * Phones differ, so a person can choose (voidui.js), from Android 14 on, where it is known that a widget may be told so.
     */
    val times = (if (j.has("h") || !SAMSUNG) j.optDouble("k", SIDE.toDouble()).toFloat().coerceIn(.5f, 8f) else SOFT).let { if (Build.VERSION.SDK_INT >= 34) it else if (it < 1.5f) SOFT else SIDE }

    /** How it is set out in a place: from the middle of one thing to the middle of the next, across the widget and down it, the thing itself, its letters and the room they take. */
    class Plan(val cell: Float, val line: Float, val icon: Float, val font: Float, val label: Float)
    fun set(w: Float, h: Float): Plan {
        val cw = w / cols; val rh = h / lines
        val font = min(cw * .155f, rh * .2f).coerceIn(8f, 14f); val label = if (names) font * 1.3f else 0f
        val icon = max(8f, min(cw * .92f, (rh - label) * (if (names) .94f else .92f)) * big)
        fun near(l: Float, m: Float) = min(l, m) * (1 - air) + l * air
        return Plan(near(cw, max(icon * 1.1f, if (names) font * 4.6f else 0f)), near(rh, (icon + label) * 1.07f), icon, font, label)
    }

    /** Which of [n] things stand in each line of the list, from where reading begins; -1 where nothing does. They follow one another a row after a row, and sideways, where a line of the list is a column, each screen is filled like that before the next one. */
    fun lines(n: Int): List<List<Int>> {
        if (!side) return (0 until n).chunked(cols).map { it + List(cols - it.size) { -1 } }
        val one = cols * lines; val out = ArrayList<List<Int>>()
        for (p in 0 until n step one) for (c in 0 until min(cols, n - p)) out += List(lines) { r -> (p + r * cols + c).let { if (it < n) it else -1 } }
        return out
    }

    /** One thing as it is seen, and how large. */
    private class Seen(val b: Bitmap, val w: Float, val h: Float, val name: String, val item: String?)

    /** The things of [f], each a picture of its own with its name under it. On a list that lies on its side they are turned back. */
    private fun things(f: Folder, s: Plan, density: Float, ink: Int, room: Float): List<Seen> {
        // a locked one shows a lock, and an empty one a plus: both open it
        val bare = !f.shut && f.items.isEmpty()
        val n = if (f.shut || bare) 1 else f.items.size
        val pen = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER; color = ink }
        // letters keep apart from the wallpaper by a soft edge of the other kind
        val edge = if (Color.luminance(ink) > .3f) 0x85000000.toInt() else 0x90ffffff.toInt()
        val pad = 2f
        val each = (s.cell - 2f) * (s.icon + s.label + 2 * pad) * density * density * 4 * n
        val k = density * min(1f, sqrt(room / max(1f, each)))
        pen.textSize = s.font * k
        val said = s.label > 0
        if (said || look == "ink") pen.setShadowLayer(1.6f * k, 0f, .7f * k, edge)
        return List(n) { i ->
            val name = if (f.shut || bare) f.name() else f.items[i].name
            pen.typeface = f.type(if (name.any { it in '\u0590'..'\u05ff' }) "heebo5" else "geist5")
            val t = if (!said || bare) "" else TextUtils.ellipsize(name, pen, (s.cell - 4f) * k, TextUtils.TruncateAt.END).toString()
            val w = max(s.icon, pen.measureText(t) / k) + 2 * pad; val h = s.icon + s.label + 2 * pad
            val bw = max(1, ceil(w * k).toInt()); val bh = max(1, ceil(h * k).toInt())
            val b = Bitmap.createBitmap(if (side) bh else bw, if (side) bw else bh, Bitmap.Config.ARGB_8888)
            val c = Canvas(b)
            if (side) { if (rtl(f)) { c.translate(0f, bw.toFloat()); c.rotate(-90f) } else { c.translate(bh.toFloat(), 0f); c.rotate(90f) } }
            if (bare) {
                val m = (pad + s.icon / 2) * k; val r = s.icon * k * .24f
                pen.strokeWidth = s.icon * k * .07f; pen.strokeCap = Paint.Cap.ROUND
                c.drawLine(bw / 2f - r, m, bw / 2f + r, m, pen); c.drawLine(bw / 2f, m - r, bw / 2f, m + r, pen)
                return@List Seen(b, w, h, name, null)
            }
            val full = look != "ink"
            if (!full) shade(c, f, i, bw, bh, (pad + s.icon / 2) * k, s.icon * k, edge, k)
            f.draw(c, i, bw / 2f, (pad + s.icon / 2) * k, s.icon * k, if (full) "full" else "ink", ink, null, shape, px = (s.icon * k).toInt().coerceIn(192, 432))
            if (t.isNotEmpty()) c.drawText(t, bw / 2f, (pad + s.icon + s.label * .52f) * k + s.font * k * .36f, pen)
            Seen(b, w, h, name, if (f.shut) null else f.items[i].id)
        }
    }

    /** The same soft edge around a sign of one colour. */
    private fun shade(c: Canvas, f: Folder, i: Int, w: Int, h: Int, y: Float, z: Float, edge: Int, k: Float) {
        val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        f.draw(Canvas(b), i, w / 2f, y, z, "ink", Color.BLACK, null, shape)
        val off = IntArray(2)
        val soft = b.extractAlpha(Paint().apply { maskFilter = BlurMaskFilter(1.8f * k, BlurMaskFilter.Blur.NORMAL) }, off)
        c.drawBitmap(soft, off[0].toFloat(), off[1] + .7f * k, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = edge })
        b.recycle(); soft.recycle()
    }

    /** A line of the list, [tall] dp high: [l] from its left, null where nothing stands. The whole of it is [k] times larger than it is seen. */
    @RequiresApi(31) private fun line(c: Context, f: Folder, tall: Float, l: List<Seen?>, k: Float, key: String) = RemoteViews(c.packageName, R.layout.folder_row).apply {
        setViewLayoutHeight(R.id.rest, tall, DP); setViewLayoutHeight(R.id.line, tall, DP)
        fun folder() = Intent().putExtra("key", key).addFlags(Intent.FLAG_ACTIVITY_NO_ANIMATION)
        if (all) setOnClickFillInIntent(R.id.rest, folder())
        for (p in 0 until MOST) {
            setViewVisibility(CELLS[p], if (p < l.size) View.VISIBLE else View.GONE)
            val s = l.getOrNull(p)
            setViewVisibility(THINGS[p], if (s == null) View.GONE else View.VISIBLE)
            if (s == null) continue
            setImageViewBitmap(THINGS[p], s.b)
            setViewLayoutWidth(THINGS[p], (if (side) s.h else s.w) * k, DP); setViewLayoutHeight(THINGS[p], (if (side) s.w else s.h) * k, DP)
            setContentDescription(THINGS[p], s.name)
            setOnClickFillInIntent(THINGS[p], s.item?.let(f::straight) ?: folder().apply { if (s.item != null) putExtra(FolderActivity.ITEM, s.item) })
        }
    }

    /**
     * The widget, for each of the [rooms] it may turn out to stand in, by the size from which on it is chosen. [open] opens the folder; [each] is for the
     * things in it, and a touch adds which (Widgets.things). [screen]: how many pixels the phone has, for a widget may hold about one and a half of them in pictures.
     */
    @RequiresApi(31) fun views(c: Context, f: Folder, rooms: List<Room>, density: Float, screen: Int, ink: Int, open: PendingIntent, each: PendingIntent, key: String): List<Pair<Room, RemoteViews>> {
        // drawn once for all of them
        val plans = rooms.map { set(it.w, it.h) }; val first = plans.first()
        val seen = things(f, first, density, ink, screen * 4.4f); val order = lines(seen.size)
        return rooms.mapIndexed { i0, r ->
            val s = plans[i0]; val k = if (side) times else 1f; val u = s.icon / first.icon
            val here = if (u == 1f) seen else seen.map { Seen(it.b, it.w * u, it.h * u, it.name, it.item) }
            // so much of the widget the list takes, in its middle: the rows and the columns that are asked for, and no more
            val wide = min(r.w, s.cell * cols); val high = min(r.h, s.line * lines)
            val tall = if (side) s.cell else s.line; val room = if (side) wide else high
            // a line begins where reading does; on its side the left of the list is the top of the screen, or its bottom
            val back = if (side) !rtl(f) else rtl(f)
            val l = order.map { q -> q.map(here::getOrNull).let { if (back) it.reversed() else it } }
            // what is left over stands at the end, and opens the folder as well
            val rest = room - l.size * tall
            val items = RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true).setViewTypeCount(1)
            l.forEachIndexed { i, q -> items.addItem(i.toLong(), line(c, f, tall * k, q, k, key)) }
            if (rest > .5f) items.addItem(1_000_001, line(c, f, rest * k, emptyList(), k, key))
            r to RemoteViews(c.packageName, if (!side) R.layout.folder_down else if (times < 1.5f) (if (rtl(f)) R.layout.folder_soft_rtl else R.layout.folder_soft_ltr) else if (rtl(f)) R.layout.folder_side_rtl else R.layout.folder_side_ltr).apply {
                // always, also when it is what the layout says: the home screen dresses the same list again, and what was told of it before stays
                if (side && Build.VERSION.SDK_INT >= 34) { setFloat(R.id.list, "setScaleX", 1 / times); setFloat(R.id.list, "setScaleY", 1 / times) }
                if (side) { setViewLayoutWidth(R.id.list, high * k, DP); setViewLayoutHeight(R.id.list, wide * k, DP) }
                else {
                    // MATCH_PARENT is told in pixels: in dp the screen would multiply it, and it would mean something else
                    fun tell(own: Float, room: Float, f: RemoteViews.(Float, Int) -> Unit) = if (own > room - .5f) f(ViewGroup.LayoutParams.MATCH_PARENT.toFloat(), PX) else f(own, DP)
                    tell(wide, r.w) { v, u -> setViewLayoutWidth(R.id.list, v, u) }; tell(high, r.h) { v, u -> setViewLayoutHeight(R.id.list, v, u) }
                }
                setRemoteAdapter(R.id.list, items.build())
                setPendingIntentTemplate(R.id.list, each)
                setOnClickPendingIntent(R.id.face, open)
                setContentDescription(R.id.list, f.name())
            }
        }
    }

    companion object {
        const val MOST = 8
        /** As it is written in folder_side_*.xml. */
        private const val SIDE = 3f
        /** As it is written in folder_soft_*.xml. */
        private const val SOFT = .95f
        private val SAMSUNG = Build.MANUFACTURER.equals("samsung", true)
        private const val DP = android.util.TypedValue.COMPLEX_UNIT_DIP
        private const val PX = android.util.TypedValue.COMPLEX_UNIT_PX
        private val CELLS = intArrayOf(R.id.cell1, R.id.cell2, R.id.cell3, R.id.cell4, R.id.cell5, R.id.cell6, R.id.cell7, R.id.cell8)
        private val THINGS = intArrayOf(R.id.thing1, R.id.thing2, R.id.thing3, R.id.thing4, R.id.thing5, R.id.thing6, R.id.thing7, R.id.thing8)

        /** Null for any other widget, and on a phone that cannot hold a list inside a widget: there the folder is a picture that opens. */
        fun of(tree: JSONObject): Rows? = if (Build.VERSION.SDK_INT < 31) null else tree.optJSONObject("fold")?.optJSONObject("grid")?.let(::Rows)

        /** Where a touched line really is on the screen: the launcher tells it as if the list did not lie on its side. */
        fun stood(b: Rect, rtl: Boolean, k: Float): Rect { val w = (b.height() / k).toInt(); val h = (b.width() / k).toInt(); return if (rtl) Rect(b.left - w, b.top, b.left, b.top + h) else Rect(b.left, b.top - h, b.left + w, b.top) }
    }
}
