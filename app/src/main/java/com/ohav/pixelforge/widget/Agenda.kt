package com.ohav.pixelforge.widget

import android.Manifest
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.CalendarContract
import android.provider.CalendarContract.Instances
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.temporal.ChronoUnit

/** The next thing in the phone's own calendar. Nothing of it leaves the phone. */
class Event(private val id: Long, val title: String, val place: String, val begin: LocalDateTime, private val end: LocalDateTime, val allDay: Boolean, val millis: Long) {
    val uri: Uri get() = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, id)

    fun open(): Intent = Intent(Intent.ACTION_VIEW, uri).putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, millis).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    fun time() = "${begin.hour}:${begin.minute.toString().padStart(2, '0')}"

    fun day(today: LocalDate, he: Boolean): String = when (val n = ChronoUnit.DAYS.between(today, begin.toLocalDate())) {
        in Long.MIN_VALUE..0L -> if (he) "היום" else "Today"
        1L -> if (he) "מחר" else "Tomorrow"
        else -> begin.dayOfWeek.value.rem(7).let { d -> if (n > 6) "${begin.dayOfMonth}.${begin.monthValue}" else if (he) "יום " + Now.HE_DAYS[d] else Now.DAYS[d] }
    }

    /** When it starts; once it has begun, until when. */
    fun hours(now: LocalDateTime, he: Boolean) = if (begin.isAfter(now) || end.toLocalDate() != now.toLocalDate()) time() else "${end.hour}:${end.minute.toString().padStart(2, '0')}".let { if (he) "עד $it" else "until $it" }

    /** How long until it starts, in the largest unit that still says something. */
    fun wait(now: LocalDateTime, he: Boolean): String {
        val m = ChronoUnit.MINUTES.between(now, begin)
        val h = (m + 30) / 60
        return when {
            allDay -> if (he) "כל היום" else "All day"
            m <= 0 && end.isAfter(now) -> if (he) "עכשיו" else "Now"
            m <= 1 -> if (he) "בעוד דקה" else "In a minute"
            m < 60 -> if (he) "בעוד $m דקות" else "In $m minutes"
            m < 90 -> if (he) "בעוד שעה" else "In an hour"
            m < 150 -> if (he) "בעוד שעתיים" else "In 2 hours"
            begin.toLocalDate() == now.toLocalDate() || h < 12 -> if (he) "בעוד $h שעות" else "In $h hours"
            else -> day(now.toLocalDate(), he)
        }
    }

    companion object {
        /** What has long begun gives way to what comes next; a whole day counts only when nothing has an hour. */
        fun next(c: Context, now: LocalDateTime): Event? = coming(c, now).let { l -> l.firstOrNull { !it.allDay && ChronoUnit.MINUTES.between(it.begin, now) < 30 } ?: l.firstOrNull() }

        /** Everything of the next two weeks that has not ended, in order. */
        fun coming(c: Context, now: LocalDateTime): List<Event> = runCatching {
            if (c.checkSelfPermission(Manifest.permission.READ_CALENDAR) != PackageManager.PERMISSION_GRANTED) return emptyList()
            val zone = ZoneId.systemDefault()
            val from = now.atZone(zone).toInstant().toEpochMilli()
            val uri = Instances.CONTENT_URI.buildUpon().let { ContentUris.appendId(it, from); ContentUris.appendId(it, from + 14L * 86_400_000); it.build() }
            val cols = arrayOf(Instances.EVENT_ID, Instances.TITLE, Instances.EVENT_LOCATION, Instances.BEGIN, Instances.END, Instances.ALL_DAY, Instances.SELF_ATTENDEE_STATUS)
            val list = mutableListOf<Event>()
            c.contentResolver.query(uri, cols, "${Instances.VISIBLE} = 1", null, "${Instances.BEGIN} ASC")?.use { q ->
                while (q.moveToNext() && list.size < 40) {
                    if (q.getInt(6) == CalendarContract.Attendees.ATTENDEE_STATUS_DECLINED) continue
                    val day = q.getInt(5) == 1 // whole days are kept in UTC
                    fun at(i: Int) = LocalDateTime.ofInstant(Instant.ofEpochMilli(q.getLong(i)), if (day) ZoneOffset.UTC else zone)
                    list += Event(q.getLong(0), q.getString(1)?.trim().orEmpty(), q.getString(2)?.substringBefore(',')?.trim().orEmpty(), at(3), at(4), day, q.getLong(3))
                }
            }
            list.filter { it.end.isAfter(now) }
        }.getOrDefault(emptyList())
    }
}
