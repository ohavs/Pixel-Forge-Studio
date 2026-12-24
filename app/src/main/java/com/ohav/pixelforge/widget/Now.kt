package com.ohav.pixelforge.widget

import android.content.Context
import android.os.BatteryManager
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZoneOffset
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.roundToInt

/** The live values a design can show, read once per picture. Keys are those of studio/export.js. */
class Now(context: Context, private val h24: Boolean, at: LocalDateTime? = null) {
    /** False for a chosen moment (tests), which must not leave pictures behind for the real one. */
    val live = at == null
    private val t = at ?: LocalDateTime.now()
    private val zone = ZoneId.systemDefault()
    val utc: LocalDateTime = t.atZone(zone).withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime()

    /** Where the owner is, in degrees: as the weather knows it, or roughly by the clock's time zone. */
    val place = Weather.place(context) ?: (25f to zone.rules.getStandardOffset(t.atZone(zone).toInstant()).totalSeconds / 240f)
    val hour = t.hour
    val minute = t.minute
    private val shown = if (h24) hour else (hour + 11) % 12 + 1
    private val weekday = t.dayOfWeek.value % 7 // Sunday = 0
    private val battery = context.getSystemService(BatteryManager::class.java).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY).coerceIn(0, 100)
    val sky = Weather.saved(context, t)
    val date: java.time.LocalDate = t.toLocalDate()
    private val rise = sky?.rise ?: (6 * 60)
    private val set = sky?.set?.takeIf { it > rise } ?: (18 * 60)

    val event by lazy { Event.next(context, t) }

    /** Where the day is: 0 sunrise, 1 sunset, 2 the next sunrise. */
    val day = dayAt(hour * 60 + minute)
    private fun dayAt(m: Int) = if (m in rise until set) (m - rise) / (set - rise).toDouble() else 1 + ((m - set + 1440) % 1440) / (1440 - set + rise).toDouble()

    /** Days since the last new moon, 0..28 like the watch counts them. */
    private val moon = ((((t.toEpochSecond(ZoneOffset.UTC) - 947182440L) / 86400.0) % 29.530588 + 29.530588) % 29.530588) / 29.530588 * 28

    fun value(key: String): Int {
        if (key.startsWith("pct:")) {
            val (_, d, n) = key.split(':')
            return ((share(d).coerceIn(0.0, 1.0)) * n.toInt()).roundToInt()
        }
        if (key.startsWith("ang:")) { // which of n pictures of a pointer has the light of its direction
            val n = key.substringAfterLast(':').toInt()
            return (angle(key.substring(4).substringBeforeLast(':')) / 360 * n).roundToInt().mod(n)
        }
        if (key.startsWith("wxh:")) {
            val i = key.substring(4).toInt()
            val icon = sky?.hourIcon(i) ?: 1
            return if (icon < 2 && dayAt((hour * 60 + i * 60) % 1440) >= 1) 4 else icon
        }
        return when (key) {
            "dark" -> if (day in 1.05..1.92) 1 else 0
            "h1" -> shown / 10; "h2" -> shown % 10; "m1" -> minute / 10; "m2" -> minute % 10
            "h12" -> (hour + 11) % 12 + 1; "h0" -> hour % 12; "hh" -> shown; "mm" -> minute
            "dow" -> weekday; "moon" -> moon.roundToInt() % 28; "wx" -> sky?.icon ?: 1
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

    fun angle(key: String): Float = if (key.startsWith("-")) -angle(key.substring(1)) else if (key.startsWith("lin:")) {
        val (_, name, from, each, most) = key.split(':') // the same as homeAng in studio/home.js
        val v = when (name) { "press" -> sky?.press ?: 1013.0; "pressb" -> sky?.pressBefore ?: 1013.0; "battery" -> battery.toDouble(); else -> 0.0 }
        ((v - from.toDouble()) * each.toDouble()).coerceIn(-most.toDouble(), most.toDouble()).toFloat()
    } else when (key) {
        "H" -> hour % 12 * 30 + minute * .5f; "M" -> minute * 6f; "R" -> minute * -6f; else -> 0f
    }

    fun text(key: String, he: Boolean): String {
        fun Int?.or() = this?.toString() ?: "--"
        val full = ((1 - cos(moon / 28 * 2 * PI)) * 50).roundToInt()
        val at = key.substringAfter(':', "0").toIntOrNull() ?: 0
        fun hm(m: Int) = "${m / 60}:${(m % 60).toString().padStart(2, '0')}"
        when (key.substringBefore(':')) {
            "board" -> {
                val d = t.dayOfMonth.toString().padStart(2)
                return if (at == 0) "$shown".padStart(2, '0') + "$minute".padStart(2, '0')
                    else if (he) "$d " + HE_DAYS[weekday].padEnd(5).reversed() else DAYS[weekday].take(3).uppercase() + "   $d"
            }
            "bat" -> return "$battery%"
            "year" -> return "${t.year}"
            "left" -> return (date.lengthOfYear() - date.dayOfYear).let { n -> if (he) (if (n < 1) "היום האחרון בשנה" else if (n == 1) "עוד יום אחד" else "עוד $n ימים") else if (n < 1) "The last day" else if (n == 1) "1 day left" else "$n days left" }
            "ev" -> return event.let { e ->
                when (key.substring(3)) {
                    "title" -> if (e == null) (if (he) "היומן פנוי" else "Nothing ahead") else e.title.ifEmpty { if (he) "אירוע" else "Event" }
                    "in" -> e?.wait(t, he) ?: if (he) "שבועיים קדימה" else "For two weeks"
                    "when" -> if (e == null) "" else e.day(date, he) + if (e.allDay) "" else " " + e.time()
                    "place" -> e?.place.orEmpty()
                    else -> e?.time().orEmpty()
                }
            }
            "time" -> return "$shown:${minute.toString().padStart(2, '0')}"
            "temp" -> return sky?.temp.or() + "°"
            "ht" -> return sky?.hour(at).or() + "°"
            "hr" -> return "${(hour + at) % 24}:00"
            "cond" -> return sky?.let { (if (he) HE_SKY else EN_SKY)[it.icon] } ?: if (he) "אין נתונים" else "No data"
            "hilo" -> return sky?.high.or() + "° · " + sky?.low.or() + "°"
            "rise" -> return hm(rise)
            "set" -> return hm(set)
            "wd" -> return (if (he) HE_DAYS else DAYS)[weekday]
            "mon" -> return (if (he) HE_MONTHS else MONTHS)[t.monthValue - 1]
            "dm" -> return if (he) "${t.dayOfMonth} ב${HE_MONTHS[t.monthValue - 1]}" else "${t.dayOfMonth} ${MONTHS[t.monthValue - 1]}"
            "moonname" -> return (if (he) HE_MOON else EN_MOON)[when { moon < 1 || moon > 27 -> 0; moon < 6.5 -> 1; moon < 7.5 -> 2; moon < 13.5 -> 3; moon < 14.5 -> 4; moon < 20.5 -> 5; moon < 21.5 -> 6; else -> 7 }]
            "moonpct" -> return "$full%" + if (he) " מואר" else " lit"
            "moonfull" -> {
                val days = ((14 - moon + 28) % 28 * 29.53 / 28).roundToInt()
                return when {
                    days < 1 || days > 28 -> if (he) "ירח מלא הלילה" else "Full tonight"
                    days == 1 -> if (he) "ירח מלא מחר" else "Full tomorrow"
                    else -> if (he) "ירח מלא בעוד $days ימים" else "Full in $days days"
                }
            }
        }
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

    companion object {
        private val EN_DAYS = listOf("SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT")
        val EN_MONTHS = listOf("JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC")
        val DAYS = listOf("Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday")
        val MONTHS = listOf("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")
        val EN_SKY = listOf("Clear", "Partly cloudy", "Cloudy", "Rain")
        val HE_SKY = listOf("בהיר", "מעונן חלקית", "מעונן", "גשום")
        val EN_MOON = listOf("New moon", "Young crescent", "First quarter", "Growing moon", "Full moon", "Waning moon", "Last quarter", "Thin crescent")
        val HE_MOON = listOf("מולד הירח", "סהר גדל", "רבע ראשון", "ירח מתמלא", "ירח מלא", "ירח מתמעט", "רבע אחרון", "סהר דק")
        val HE_DAYS = listOf("ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת")
        val HE_MONTHS = listOf("ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר")
    }
}
