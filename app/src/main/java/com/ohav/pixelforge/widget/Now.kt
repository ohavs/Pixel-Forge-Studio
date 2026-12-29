package com.ohav.pixelforge.widget

import android.app.AlarmManager
import android.content.Context
import android.os.BatteryManager
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.temporal.ChronoUnit
import kotlin.math.PI
import kotlin.math.acos
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/** The live values a design can show, read once per picture. Keys are those of studio/export.js. */
class Now(context: Context, private val h24: Boolean, at: LocalDateTime? = null) {
    /** False for a chosen moment (tests), which must not leave pictures behind for the real one. */
    val live = at == null
    private val t = at ?: LocalDateTime.now()
    val at: LocalDateTime get() = t
    private val zone = ZoneId.systemDefault()
    val utc: LocalDateTime = t.atZone(zone).withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime()

    /** Where the owner is, in degrees: as the weather knows it, or roughly by the clock's time zone. */
    val place = Weather.place(context) ?: (25f to zone.rules.getStandardOffset(t.atZone(zone).toInstant()).totalSeconds / 240f)
    val hour = t.hour
    val minute = t.minute
    private val shown = if (h24) hour else (hour + 11) % 12 + 1
    private val weekday = t.dayOfWeek.value % 7 // Sunday = 0
    private val power = context.getSystemService(BatteryManager::class.java)
    private val battery = power.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY).coerceIn(0, 100)
    private val charging = power.isCharging
    /** Minutes until the battery is full, while the phone knows it. */
    private val full by lazy { power.computeChargeTimeRemaining().takeIf { charging && it > 0 }?.let { (it / 60_000).toInt() } }
    /** How much of the storage is taken, 0..100, and how much is free. */
    private val disk by lazy { runCatching { android.os.StatFs(android.os.Environment.getDataDirectory().path).let { it.availableBytes to it.totalBytes } }.getOrDefault(0L to 1L) }
    private val memory by lazy { android.app.ActivityManager.MemoryInfo().also { context.getSystemService(android.app.ActivityManager::class.java).getMemoryInfo(it) } }
    val sky = Weather.saved(context, t)
    val date: java.time.LocalDate = t.toLocalDate()
    private val sun = sunAt(place.first, place.second, date.dayOfYear, zone.rules.getOffset(t.atZone(zone).toInstant()).totalSeconds / 60)
    val rise = sky?.rise ?: sun.first
    val set = sky?.set?.takeIf { it > rise } ?: sun.second

    /** When the phone's alarm clock rings next, whichever app has set it. */
    val alarm: LocalDateTime? = context.getSystemService(AlarmManager::class.java).nextAlarmClock?.let { Instant.ofEpochMilli(it.triggerTime).atZone(zone).toLocalDateTime().truncatedTo(ChronoUnit.MINUTES) }?.takeIf { it.isAfter(t) }

    /** Minutes until then, or null. */
    val wait: Int? = alarm?.let { ChronoUnit.MINUTES.between(t.truncatedTo(ChronoUnit.MINUTES), it).toInt() }

    val event by lazy { Event.next(context, t) }
    private val events by lazy { Event.coming(context, t) }

    /** The values a sum can ask for; the names are those of EXV and EXF in studio/vec.js. */
    fun num(name: String): Double = when (name) {
        "bat" -> battery.toDouble()
        "chg" -> if (charging) 1.0 else 0.0
        "hr" -> hour.toDouble(); "mn" -> minute.toDouble(); "now" -> hour * 60.0 + minute
        "HA" -> hour % 12 * 30 + minute * .5; "MA" -> minute * 6.0
        "dom" -> t.dayOfMonth.toDouble(); "dow" -> weekday.toDouble(); "mon" -> t.monthValue.toDouble()
        "first" -> (date.withDayOfMonth(1).dayOfWeek.value % 7).toDouble(); "mlen" -> date.lengthOfMonth().toDouble()
        "yday" -> date.dayOfYear.toDouble(); "ylen" -> date.lengthOfYear().toDouble()
        "sun" -> day; "dark" -> value("dark").toDouble()
        "temp" -> (sky?.temp ?: 0).toDouble(); "wx" -> value("wx").toDouble(); "rain" -> (sky?.rain ?: 0).toDouble(); "uv" -> (sky?.uv ?: 0).toDouble()
        "wind" -> (sky?.wind ?: 0).toDouble(); "hum" -> (sky?.damp ?: 0).toDouble(); "moon" -> moon
        "rise" -> rise.toDouble(); "set" -> set.toDouble(); "wait" -> (wait ?: -1).toDouble()
        "till" -> (events.firstOrNull { it.begin.isAfter(t) }?.let { ChronoUnit.MINUTES.between(t, it.begin) } ?: -1).toDouble()
        "store" -> (1 - disk.first / disk.second.toDouble()) * 100; "mem" -> memory.let { (1 - it.availMem / it.totalMem.coerceAtLeast(1).toDouble()) * 100 }
        else -> error("no value $name")
    }

    fun num(list: String, i: Int): Double = when (list) {
        "t" -> (sky?.hour(i) ?: 0).toDouble()
        "ic" -> value("wxh:$i").toDouble()
        "wet" -> (sky?.wet(i) ?: 0).toDouble()
        "hi" -> (sky?.day(i)?.high ?: 0).toDouble(); "lo" -> (sky?.day(i)?.low ?: 0).toDouble(); "di" -> (sky?.day(i)?.icon ?: 1).toDouble()
        "tmin" -> (0 until i).mapNotNull { sky?.hour(it) }.minOrNull()?.toDouble() ?: 0.0
        "tmax" -> (0 until i).mapNotNull { sky?.hour(it) }.maxOrNull()?.toDouble() ?: 0.0
        "wmin" -> (0 until i).mapNotNull { sky?.day(it)?.low }.minOrNull()?.toDouble() ?: 0.0
        "wmax" -> (0 until i).mapNotNull { sky?.day(it)?.high }.maxOrNull()?.toDouble() ?: 0.0
        "ev" -> if (i < events.size) 1.0 else 0.0
        else -> error("no list $list")
    }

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
                    else -> e?.let { if (it.allDay) it.day(date, he) else it.time() }.orEmpty() // a whole day has no hour
                }
            }
            "light" -> {
                val m = hour * 60 + minute
                val up = m in rise until set
                val n = if (key == "light:len") set - rise else if (up) set - m else (rise - m + 1440) % 1440
                val much = if (n < 60) "$n" else hm(n)
                val unit = if (he) (if (n < 60) "דקות" else "שעות") else if (n < 60) "min" else "h"
                return when {
                    key == "light:len" -> if (he) "$much $unit של אור היום" else "$much $unit of daylight"
                    up -> if (he) "עוד $much $unit של אור" else "$much $unit of light left"
                    else -> if (he) "זריחה בעוד $much $unit" else "Sunrise in $much $unit"
                }
            }
            "al" -> {
                val a = alarm ?: return when (key) { "al:time" -> "--:--"; "al:in" -> if (he) "אין שעון מעורר" else "No alarm set"; else -> "" }
                val days = ChronoUnit.DAYS.between(date, a.toLocalDate()).toInt()
                val n = wait!!
                return when (key) {
                    "al:time" -> "${if (h24) a.hour else (a.hour + 11) % 12 + 1}:${a.minute.toString().padStart(2, '0')}"
                    "al:day" -> when {
                        days == 0 -> if (he) "היום" else "Today"
                        days == 1 -> if (he) "מחר" else "Tomorrow"
                        days < 7 -> (if (he) HE_DAYS else DAYS)[a.dayOfWeek.value % 7].let { if (he) "יום $it" else it }
                        else -> "${a.dayOfMonth}.${a.monthValue}"
                    }
                    else -> if (n >= 48 * 60) (if (he) "בעוד $days ימים" else "In $days days") else {
                        val much = if (n < 60) "$n" else hm(n)
                        if (he) "בעוד $much " + (if (n < 60) "דקות" else "שעות") else "In $much " + if (n < 60) "min" else "h"
                    }
                }
            }
            "et" -> return events.getOrNull(at).let { e -> if (e == null) (if (at > 0) "" else if (he) "היומן פנוי" else "Nothing ahead") else e.title.ifEmpty { if (he) "אירוע" else "Event" } }
            "eh" -> return events.getOrNull(at)?.let { if (it.allDay) (if (he) "כל היום" else "All day") else it.hours(t, he) }.orEmpty()
            "ed" -> return events.getOrNull(at)?.day(date, he).orEmpty()
            "ep" -> return events.getOrNull(at)?.place.orEmpty()
            "dn" -> return (weekday + at).mod(7).let { if (at == 0) (if (he) "היום" else "Today") else if (he) HE_DAYS[it] else DAYS[it] }
            "dl" -> return (weekday + at).mod(7).let { if (he) "אבגדהוש"[it].toString() else DAYS[it].take(1) }
            "lt" -> return at.mod(7).let { if (he) "אבגדהוש"[it].toString() else DAYS[it].take(1) }
            "dh" -> return sky?.day(at)?.high.or() + "°"
            "dw" -> return sky?.day(at)?.low.or() + "°"
            "hh" -> return "${(hour + at) % 24}"
            "power" -> return full?.let { n -> val m = if (n < 60) "$n" else hm(n); if (he) (if (n < 2) "עוד רגע מלא" else "מלא בעוד $m " + if (n < 60) "דקות" else "שעות") else if (n < 2) "Almost full" else "Full in $m " + if (n < 60) "min" else "h" }
                ?: if (charging) (if (he) "בטעינה" else "Charging") else if (he) (if (battery <= 20) "כדאי לטעון" else "הסוללה") else if (battery <= 20) "Running low" else "Battery"
            "free" -> return (disk.first / 1e9).let { g -> if (he) "${g.roundToInt()} GB פנויים" else "${g.roundToInt()} GB free" }
            "wind" -> return sky?.wind.or() + if (he) " קמ״ש" else " km/h"
            "hum" -> return sky?.damp.or() + "%"
            "skw" -> return if (sky == null) "--" else (if (he) HE_SIGN else EN_SIGN)[value("wxh:0")]
            "h2d" -> return "$shown".padStart(2, '0')
            "m2d" -> return "$minute".padStart(2, '0')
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
        /** Sunrise and sunset in minutes of a clock [offset] minutes ahead of Greenwich; the same as PLACE.sun in studio/place.js. */
        fun sunAt(lat: Float, lon: Float, day: Int, offset: Int): Pair<Int, Int> {
            val b = .0172142 * (day - 81)
            val d = -.39779 * cos(.0172028 * (day + 9.5) + .0334 * sin(.0172028 * (day - 2.5))) // the sine of its height above the equator
            val f = lat * PI / 180
            val noon = 720 - lon * 4 - (9.87 * sin(2 * b) - 7.53 * cos(b) - 1.5 * sin(b)) + offset
            val half = acos(((-.01454 - sin(f) * d) / (cos(f) * sqrt(1 - d * d))).coerceIn(-1.0, 1.0)) * 720 / PI
            return (noon - half).roundToInt().coerceIn(0, 1438) to (noon + half).roundToInt().coerceIn(1, 1439)
        }

        private val EN_DAYS = listOf("SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT")
        val EN_MONTHS = listOf("JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC")
        val DAYS = listOf("Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday")
        val MONTHS = listOf("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")
        val EN_SKY = listOf("Clear", "Partly cloudy", "Cloudy", "Rain")
        val HE_SIGN = listOf("שמש", "מעונן", "עננים", "גשם", "לילה")
        val EN_SIGN = listOf("SUN", "FAIR", "CLOUD", "RAIN", "NIGHT")
        val HE_SKY = listOf("בהיר", "מעונן חלקית", "מעונן", "גשום")
        val EN_MOON = listOf("New moon", "Young crescent", "First quarter", "Growing moon", "Full moon", "Waning moon", "Last quarter", "Thin crescent")
        val HE_MOON = listOf("מולד הירח", "סהר גדל", "רבע ראשון", "ירח מתמלא", "ירח מלא", "ירח מתמעט", "רבע אחרון", "סהר דק")
        val HE_DAYS = listOf("ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת")
        val HE_MONTHS = listOf("ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר")
    }
}
