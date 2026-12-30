package com.ohav.pixelforge.widget

import android.app.PendingIntent
import android.graphics.RectF
import android.view.View
import android.widget.RemoteViews
import com.ohav.pixelforge.R
import kotlin.math.max

/**
 * The parts of a widget that take a touch of their own. A launcher may tell another size than the widget really has, so a place is never told in points:
 * it is a part of the widget, and the phone finds it by itself (res/values/styles.xml, WidgetArea).
 */
object Spots {
    private val area = intArrayOf(R.id.tap1, R.id.tap2, R.id.tap3, R.id.tap4, R.id.tap5, R.id.tap6, R.id.tap7, R.id.tap8, R.id.tap9, R.id.tap10, R.id.tap11, R.id.tap12, R.id.tap13, R.id.tap14, R.id.tap15, R.id.tap16, R.id.tap17, R.id.tap18, R.id.tap19, R.id.tap20)
    private val low = intArrayOf(R.id.tap1y, R.id.tap2y, R.id.tap3y, R.id.tap4y, R.id.tap5y, R.id.tap6y, R.id.tap7y, R.id.tap8y, R.id.tap9y, R.id.tap10y, R.id.tap11y, R.id.tap12y, R.id.tap13y, R.id.tap14y, R.id.tap15y, R.id.tap16y, R.id.tap17y, R.id.tap18y, R.id.tap19y, R.id.tap20y)
    private val wide = intArrayOf(R.id.tap1w, R.id.tap2w, R.id.tap3w, R.id.tap4w, R.id.tap5w, R.id.tap6w, R.id.tap7w, R.id.tap8w, R.id.tap9w, R.id.tap10w, R.id.tap11w, R.id.tap12w, R.id.tap13w, R.id.tap14w, R.id.tap15w, R.id.tap16w, R.id.tap17w, R.id.tap18w, R.id.tap19w, R.id.tap20w)
    private val high = intArrayOf(R.id.tap1h, R.id.tap2h, R.id.tap3h, R.id.tap4h, R.id.tap5h, R.id.tap6h, R.id.tap7h, R.id.tap8h, R.id.tap9h, R.id.tap10h, R.id.tap11h, R.id.tap12h, R.id.tap13h, R.id.tap14h, R.id.tap15h, R.id.tap16h, R.id.tap17h, R.id.tap18h, R.id.tap19h, R.id.tap20h)
    private val go = intArrayOf(R.id.tap1go, R.id.tap2go, R.id.tap3go, R.id.tap4go, R.id.tap5go, R.id.tap6go, R.id.tap7go, R.id.tap8go, R.id.tap9go, R.id.tap10go, R.id.tap11go, R.id.tap12go, R.id.tap13go, R.id.tap14go, R.id.tap15go, R.id.tap16go, R.id.tap17go, R.id.tap18go, R.id.tap19go, R.id.tap20go)
    val many get() = area.size

    /** [list] what each opens, from the lowest to the highest, with its place: 0 to 1 of the width and of the height. */
    fun lay(v: RemoteViews, list: List<Pair<RectF, PendingIntent>>) {
        for (i in area.indices) {
            val one = list.getOrNull(i)
            v.setViewVisibility(area[i], if (one == null) View.GONE else View.VISIBLE)
            val (r, press) = one ?: continue
            val x = r.left.coerceIn(0f, .99f); val y = r.top.coerceIn(0f, .99f)
            val w = (r.right.coerceAtMost(1f) - x).coerceAtLeast(.01f); val h = (r.bottom.coerceAtMost(1f) - y).coerceAtLeast(.01f)
            v.setFloat(area[i], "setWeightSum", 1 / (1 - x))
            v.setFloat(low[i], "setWeightSum", 1 / (1 - y))
            v.setFloat(wide[i], "setWeightSum", max(1f, (1 - x) / w))
            v.setFloat(high[i], "setWeightSum", max(1f, (1 - y) / h))
            // a new sum alone does not move anything; this does
            v.setInt(area[i], "setMinimumHeight", 0)
            for (q in listOf(low[i], wide[i], high[i])) v.setInt(q, "setMinimumHeight", 0)
            v.setOnClickPendingIntent(go[i], press)
        }
    }
}
