package com.ohav.pixelforge.widget

import android.content.Context
import android.os.BatteryManager
import java.time.LocalDateTime
import java.time.ZoneOffset
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.roundToInt

/** The live values a design can show, read once per picture. Keys are those of studio/export.js. */
class Now(context: Context, private val h24: Boolean, private val t: LocalDateTime = LocalDateTime.now()) {
    val hour = t.hour
    val minute = t.minute
    private val shown = if (h24) hour else (hour + 11) % 12 + 1
    private val weekday = t.dayOfWeek.value % 7 // Sunday = 0
    private val battery = context.getSystemService(BatteryManager::class.java).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY).coerceIn(0, 100)
    private val sky = Weather.saved(context)

    /** Days since the last new moon, 0..28 like the watch counts them. */
    private val moon = ((((t.toEpochSecond(ZoneOffset.UTC) - 947182440L) / 86400.0) % 29.530588 + 29.530588) % 29.530588) / 29.530588 * 28

    fun value(key: String): Int {
        if (key.startsWith("pct:")) {
            val (_, d, n) = key.split(':')
            return ((share(d).coerceIn(0.0, 1.0)) * n.toInt()).roundToInt()
        }
        return when (key) {
            "h1" -> shown / 10; "h2" -> shown % 10; "m1" -> minute / 10; "m2" -> minute % 10
            "h12" -> (hour + 11) % 12 + 1; "h0" -> hour % 12; "hh" -> shown; "mm" -> minute
            "dow" -> weekday; "moon" -> moon.roundToInt().coerceAtMost(27); "wx" -> sky?.icon ?: 1
            else -> 0
        }
    }

    private fun share(d: String): Double = when (d) {
        "battery" -> battery / 100.0
        "rain" -> (sky?.rain ?: 0) / 100.0
        "uv" -> (sky?.uv ?: 0) / 11.0
        "weather" -> (sky?.temp ?: 0) / 40.0
        "moon" -> moon / 28
        else -> 0.0
    }

    fun angle(key: String): Float = if (key.startsWith("-")) -angle(key.substring(1)) else when (key) {
        "H" -> hour % 12 * 30 + minute * .5f; "M" -> minute * 6f; "R" -> minute * -6f; else -> 0f
    }

    fun text(key: String, he: Boolean): String {
        fun Int?.or() = this?.toString() ?: "--"
        val full = ((1 - cos(moon / 28 * 2 * PI)) * 50).roundToInt()
        val d = if (he) "יום " + HE_DAYS[weekday] else EN_DAYS[weekday]
        return when (key) {
            "battery" -> "$battery%"; "batteryn" -> "$battery"
            "weather" -> sky?.temp.or() + "°"; "weathern" -> sky?.temp.or(); "whi" -> sky?.high.or() + "°"; "wlo" -> sky?.low.or() + "°"
            "rain" -> sky?.rain.or() + "%"; "rainn" -> sky?.rain.or(); "uv" -> sky?.uv.or()
            "moon" -> "$full%"; "moonn" -> "$full"
            "d" -> d; "n" -> "${t.dayOfMonth}"
            "line" -> "$d ${t.dayOfMonth} " + (if (he) HE_MONTHS else EN_MONTHS)[t.monthValue - 1]
            else -> "--"
        }
    }

    private companion object {
        val EN_DAYS = listOf("SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT")
        val EN_MONTHS = listOf("JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC")
        val HE_DAYS = listOf("ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת")
        val HE_MONTHS = listOf("ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר")
    }
}
