package com.ohav.pixelforge.wall

import kotlin.math.abs
import kotlin.math.hypot

/**
 * The home screen of Samsung tells a wallpaper nothing of a touch. There the phone itself hands over every touch of the home screen, also one that fell on an app, in the
 * drawer or in an open folder, and this finds the ones that were meant for the clock. An app that opens hides the wallpaper, so a touch is believed only after the time
 * that takes on this phone ([wait], measured as apps open). Whatever opens without hiding it leaves the wallpaper untold, so it is guessed from what the finger did.
 */
class Touch(private val slop: Float) {
    private var x0 = 0f
    private var y0 = 0f
    private var at = -1L
    private var last = -9999L
    /** Something of the home screen may stand over it until then: the drawer, or else a folder, which the next touch puts away. */
    private var over = 0L
    private var drawer = false
    /** The last touch that may have opened an app, and how long after such a touch the wallpaper was gone. */
    private var went = -1L
    private var gone = 560L
    /** The home screen itself says that it has stepped back. */
    var back = false

    val wait get() = (gone + 140).coerceIn(480L, 1100L)

    fun down(x: Float, y: Float, n: Long) { x0 = x; y0 = y; at = n }
    /** A second finger: the home screen is being arranged. */
    fun more(n: Long) { at = -1; cover(n, true) }
    /** The phone took the finger for itself. From the lower edge that is the way home, and then nothing stands over it. */
    fun cancel(high: Int) { if (at >= 0 && y0 > high * .92f) over = 0; at = -1 }
    /** The finger left. What of the clock it touched, by [part], or nothing. */
    fun up(x: Float, y: Float, n: Long, part: (Float, Float) -> String?): String? {
        val from = at; at = -1; if (from < 0) return null
        val dx = x - x0; val dy = y - y0; val covered = back || n < over
        if (hypot(dx, dy) > slop * 2) { if (abs(dy) <= abs(dx)) { if (covered) over = n + STAYS } else if (dy < 0) cover(n, true) else over = 0; return null }
        // long: a menu of an app, or the home screen being arranged
        if (n - from > 450) { cover(n, false); return null }
        val twice = from - last < TWICE; last = n; went = n; if (twice) return null
        if (covered) { if (drawer) over = n + STAYS else over = 0; return null }
        return part(x, y) ?: run { cover(n, false); null }
    }
    private fun cover(n: Long, all: Boolean) { drawer = all; over = n + if (all) STAYS else 5000 }

    /** The wallpaper is seen again, or is no longer. */
    fun seen(yes: Boolean, n: Long) { if (yes) over = 0 else if (went >= 0 && n - went in 60..1500) gone = maxOf(n - went, gone - (gone - (n - went)) / 4); went = -1; at = -1 }
    /** What opens now was opened by us, and says nothing of how fast the apps of others open. */
    fun ours() { went = -1 }

    private companion object { const val STAYS = 8000L; const val TWICE = 330L }
}
