package com.ohav.pixelforge.widget

import org.json.JSONObject
import java.time.ZoneId
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan
import kotlin.math.cos
import kotlin.math.sign
import kotlin.math.sin
import kotlin.math.sqrt

/** The hour in other cities, and where on the map it is night now. studio/world.js writes [tree] and counts the same way. */
class World(tree: JSONObject, private val now: Now) {
    private class City(val name: String, val english: String, val lat: Double, val lon: Double, val ahead: Int)

    private val at = now.at.atZone(ZoneId.systemDefault()).toInstant()
    private val here = ZoneId.systemDefault().rules.getOffset(at).totalSeconds / 60
    /** [City.ahead] is in minutes ahead of here. A zone this phone has never heard of keeps the hours it had when the widget was made. */
    private val cities = tree.optJSONArray("l").let { l -> (0 until (l?.length() ?: 0)).map { l!!.getJSONObject(it) } }.map {
        val zone = runCatching { ZoneId.of(it.getString("z")).rules.getOffset(at).totalSeconds / 60 }.getOrDefault(it.optInt("m"))
        City(it.optString("n"), it.optString("e").ifEmpty { it.optString("n") }, it.optDouble("a", 0.0), it.optDouble("o", 0.0), zone - here)
    }
    private val today = now.hour * 60 + now.minute

    private fun minute(i: Int) = (today + (cities.getOrNull(i)?.ahead ?: 0)).mod(1440)
    private fun day(i: Int) = Math.floorDiv(today + (cities.getOrNull(i)?.ahead ?: 0), 1440)

    /** The sine of the sun's height above the equator, and how far west of Greenwich it stands. */
    private val sun: Pair<Double, Double> by lazy {
        val n = now.date.dayOfYear
        val b = .0172142 * (n - 81)
        val e = 9.87 * sin(2 * b) - 7.53 * cos(b) - 1.5 * sin(b)
        -.39779 * cos(.0172028 * (n + 9.5) + .0334 * sin(.0172028 * (n - 2.5))) to (today - here + e) / 4 - 180
    }

    private fun night(i: Int): Boolean {
        val c = cities.getOrNull(i) ?: return now.value("dark") == 1
        val (d, w) = sun
        val f = c.lat * RAD
        return sin(f) * d + cos(f) * sqrt(1 - d * d) * cos((w + c.lon) * RAD) < -.0145
    }

    /** How low the edge of the night stands at [x], both from 0 to 1 on the map. */
    private fun dusk(x: Double): Double {
        val (d, w) = sun
        val t = (d / sqrt(1 - d * d)).let { if (abs(it) < 1e-3) (if (it < 0) -1e-3 else 1e-3) else it }
        return ((TOP - atan(-cos((w + x * 360 - 180) * RAD) / t) / RAD) / (TOP - BOTTOM)).coerceIn(-.1, 1.1)
    }

    /** Between eight in the morning and ten at night there, [h] hours from the hour that is on now. */
    private fun awake(i: Int, h: Int) = (minute(i) - now.minute + h * 60).mod(1440) in 480 until 1320
    private fun all(n: Int, h: Int) = (-1 until minOf(n, cities.size)).all { awake(it, h) }

    fun num(name: String): Double? = when (name) {
        "zn" -> cities.size.toDouble()
        "zs" -> if (sun.first > 0) 1.0 else 0.0 // the night lies in the south
        else -> null
    }

    fun num(list: String, i: Int): Double? = when (list) {
        "zm" -> minute(i).toDouble()
        "zk" -> if (night(i)) 1.0 else 0.0
        "zx" -> cities.getOrNull(i)?.let { (it.lon + 180) / 360 } ?: 0.0
        "zy" -> cities.getOrNull(i)?.let { (TOP - it.lat) / (TOP - BOTTOM) } ?: 0.0
        "dusk" -> dusk(i / 60.0)
        "zup" -> if (awake(Math.floorDiv(i, 100), i.mod(100))) 1.0 else 0.0
        "zall" -> if (all(i / 100, i % 100)) 1.0 else 0.0
        else -> null
    }

    private fun two(n: Int) = n.toString().padStart(2, '0')
    private fun hour(m: Int) = if (now.h24) m / 60 else (m / 60 + 11) % 12 + 1
    private fun clock(m: Int) = "${hour(m)}:${two(m % 60)}"
    private fun day(i: Int, he: Boolean) = if (i !in cities.indices) "" else when (day(i)) { -1 -> if (he) "אתמול" else "Yesterday"; 1 -> if (he) "מחר" else "Tomorrow"; else -> "" }

    private fun far(i: Int, he: Boolean): String {
        val d = cities.getOrNull(i)?.ahead ?: 0
        val a = abs(d)
        if (d == 0) return if (he) "כמו כאן" else "Same time"
        val much = if (a % 60 == 0) "${a / 60}" else "${a / 60}:${two(a % 60)}"
        return if (he) (when { a == 60 -> "שעה"; a == 120 -> "שעתיים"; a < 60 -> "$a דקות"; else -> "$much שעות" }) + if (d.sign > 0) " קדימה" else " אחורה"
        else (if (a < 60) "$a min" else "$much h") + if (d.sign > 0) " ahead" else " behind"
    }

    fun text(key: String, he: Boolean): String? {
        val i = key.substringAfter(':', "0").toIntOrNull() ?: 0
        return when (key.substringBefore(':')) {
            "zc" -> if (i < 0) (if (he) "כאן" else "Here") else cities.getOrNull(i)?.let { if (he) it.name else it.english }.orEmpty()
            "zt" -> clock(minute(i))
            "zh" -> two(hour(minute(i)))
            "zi" -> two(minute(i) % 60)
            "zd" -> day(i, he)
            "zw" -> far(i, he)
            "zg" -> day(i, he).let { if (it.isEmpty()) "" else "$it, " } + far(i, he)
            "ze" -> day(i, he).ifEmpty { far(i, he) }
            "zb" -> when (val n = (0 until 24).firstOrNull { all(i, it) }) {
                null -> if (he) "אין שעה שנוחה לכולם" else "No hour suits all"
                0 -> if (he) "עכשיו נוח לכולם" else "Now is good for all"
                else -> (if (he) "נוח לכולם מ־" else "Good for all from ") + clock((now.hour + n) % 24 * 60)
            }
            else -> null
        }
    }

    /** What the widget says to somebody who hears it instead of seeing it. */
    fun aloud(): String = cities.joinToString(", ") { "${it.name} ${clock((today + it.ahead).mod(1440))}" }

    private companion object {
        /** The degrees at the two edges of the map. */
        const val TOP = 78
        const val BOTTOM = -56
        const val RAD = PI / 180
    }
}
