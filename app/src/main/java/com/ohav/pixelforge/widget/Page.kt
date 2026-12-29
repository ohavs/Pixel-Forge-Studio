package com.ohav.pixelforge.widget

import android.content.Context
import android.graphics.Color
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.time.LocalDate
import java.time.YearMonth
import kotlin.math.abs
import kotlin.math.min

/**
 * What a person wrote into a widget: a list, habits, a day to wait for or a note. studio/page.js writes [tree] and reads the same words.
 * What is changed on the home screen is kept here, under the [key] of the widget, and the newer of the two is the one that counts.
 */
class Page(context: Context, key: String, private val tree: JSONObject, date: LocalDate) {
    class Line(val id: String, val text: String, val done: Boolean, val days: Set<Int> = emptySet())

    private val j = kept(context, key, tree) ?: tree
    private val year = date.year
    val today = date.toEpochDay().toInt()
    val kind: String = tree.optString("kind")
    val rtl = tree.optBoolean("rtl", true)
    private fun colour(k: String, or: Int) = tree.optString(k).takeIf { it.isNotEmpty() }?.let { Scene.color(it) } ?: or
    val ground = colour("bg", Color.WHITE)
    val ink = colour("ink", Color.BLACK)
    val accent = colour("a", Color.BLACK)
    val onAccent = colour("on", Color.WHITE)
    val note: String = j.optString("t")

    /** The lines in the order they were written. */
    val lines: List<Line> = j.optJSONArray("l").let { l -> (0 until (l?.length() ?: 0)).map { l!!.getJSONObject(it) } }.filter { !gone(j, it, today) }.map {
        val on = it.optJSONArray("on").let { l -> (0 until (l?.length() ?: 0)).mapTo(HashSet()) { i -> l!!.getInt(i) } }
        Line(it.getString("i"), it.getString("t"), if (kind == "habit") today in on else done(j, it, today), on)
    }
    /** As the widget shows them: what is still open comes first. */
    val shown = if (kind == "habit") lines else lines.sortedBy { it.done }

    fun hit(i: Int, back: Int) = lines.getOrNull(i)?.days?.contains(today - back) == true
    /** Days in a row, up to today or, while today is still open, up to yesterday. */
    fun run(i: Int): Int { var b = if (hit(i, 0)) 0 else 1; var n = 0; while (hit(i, b)) { n++; b++ }; return n }

    /** The same day in another year. The 29th of February moves to the 28th. */
    private fun turn(d: Int, y: Int) = LocalDate.ofEpochDay(d.toLong()).let { YearMonth.of(y, it.month).let { m -> m.atDay(min(it.dayOfMonth, m.lengthOfMonth())) } }.toEpochDay().toInt()

    /** From when until when a countdown goes. Without a day of its own it waits for the new year. */
    private val span: Pair<Int, Int> by lazy {
        val to = j.optInt("to")
        if (!j.has("to")) turn(0, year) to turn(0, year + 1)
        else if (j.optInt("y") == 0) min(j.optInt("from", to - 30), to - 1) to to
        else turn(to, year).let { if (it >= today) turn(to, year - 1) to it else it to turn(to, year + 1) }
    }
    private val left get() = span.second - today

    fun num(name: String): Double? = when (name) {
        "pn" -> lines.size.toDouble()
        "pd" -> lines.count { it.done }.toDouble()
        "say" -> if (when (kind) { "note" -> note.isNotEmpty(); "count" -> true; else -> (j.optJSONArray("l")?.length() ?: 0) > 0 }) 1.0 else 0.0
        "left" -> left.toDouble()
        "part" -> ((today - span.first) / (span.second - span.first).toDouble()).coerceIn(0.0, 1.0)
        else -> null
    }

    fun num(list: String, i: Int): Double? = when (list) {
        "dn" -> if (shown.getOrNull(i)?.done == true) 1.0 else 0.0
        "hit" -> if (hit(i / 100, i % 100)) 1.0 else 0.0
        "run" -> run(i).toDouble()
        "wk" -> (0 until 7).count { hit(i, it) }.toDouble()
        else -> null
    }

    fun name(he: Boolean = rtl): String = j.optString("n").ifEmpty {
        when (kind) {
            "todo" -> if (he) "רשימה" else "List"
            "habit" -> if (he) "הרגלים" else "Habits"
            "count" -> if (!j.has("to")) (if (he) "שנה חדשה" else "New year") else if (he) "היום הגדול" else "The big day"
            else -> if (he) "פתק" else "Note"
        }
    }

    fun text(key: String, he: Boolean): String? {
        val n = left; val a = abs(n)
        return when (key.substringBefore(':')) {
            "pg" -> name(he)
            "pi" -> shown.getOrNull(key.substring(3).toInt())?.text.orEmpty()
            "rn" -> "${run(key.substring(3).toInt())}"
            "cd" -> if (n != 0) "$a" else if (he) "היום" else "Today"
            "cw" -> if (n == 0) "" else if (he) (if (a == 1) "יום" else "ימים") + (if (n < 0) " עברו" else "") else (if (a == 1) "day" else "days") + (if (n < 0) " ago" else "")
            "cs" -> if (he) when { n == 0 -> "היום"; n == 1 -> "מחר"; n == 2 -> "מחרתיים"; n > 0 -> "עוד $n ימים"; n == -1 -> "אתמול"; else -> "לפני $a ימים" }
                else when { n == 0 -> "Today"; n == 1 -> "Tomorrow"; n > 0 -> "In $n days"; n == -1 -> "Yesterday"; else -> "$a days ago" }
            "cdt" -> LocalDate.ofEpochDay(span.second.toLong()).let { if (he) "${it.dayOfMonth} ב${Now.HE_MONTHS[it.monthValue - 1]}" else "${it.dayOfMonth} ${it.month.getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.ENGLISH)}" }
            "nt" -> note
            "ph" -> when (kind) {
                "todo" -> if (he) "נגיעה כאן מוסיפה את השורה הראשונה" else "Tap to add the first line"
                "habit" -> if (he) "נגיעה כאן מוסיפה הרגל" else "Tap to add a habit"
                "note" -> if (he) "נגיעה כאן פותחת פתק לכתיבה" else "Tap to write a note"
                else -> ""
            }
            else -> null
        }
    }

    /** What the widget says to somebody who hears it instead of seeing it. */
    fun aloud(): String = when (kind) {
        "note" -> name() + ": " + note.ifEmpty { text("ph", rtl)!! }
        "count" -> name() + ", " + text("cs", rtl)
        else -> name() + shown.filter { !it.done }.joinToString("") { ", " + it.text }.ifEmpty { ", " + if (lines.isEmpty()) text("ph", rtl) else if (rtl) "הכול בוצע" else "All done" }
    }

    companion object {
        private val LOOK = setOf("kind", "rtl", "bg", "ink", "a", "on")
        private fun prefs(c: Context) = c.getSharedPreferences("pages", Context.MODE_PRIVATE)

        private fun done(j: JSONObject, x: JSONObject, today: Int) = if (j.optString("after") == "daily") x.optInt("d", -1) == today else x.has("d")
        /** A line that was ticked yesterday, on a list that clears itself. */
        private fun gone(j: JSONObject, x: JSONObject, today: Int) = j.optString("after") == "clear" && x.has("d") && x.getInt("d") < today

        /** What was written on the home screen after the studio wrote [tree]; null when the studio was the last. */
        fun kept(c: Context, key: String, tree: JSONObject): JSONObject? =
            prefs(c).getString(key, null)?.let { runCatching { JSONObject(it) }.getOrNull() }?.takeIf { it.optLong("v") > tree.optLong("v") }

        /** One change to the page of a widget, for the home screen now and for the studio when it opens. */
        @Synchronized
        fun edit(c: Context, dir: File, today: Int = LocalDate.now().toEpochDay().toInt(), change: (JSONObject) -> Unit) {
            val tree = runCatching { JSONObject(File(dir, "tree.json").readText()).getJSONObject("page") }.getOrNull() ?: return
            val j = kept(c, dir.name, tree) ?: JSONObject().apply { for (k in tree.keys()) if (k !in LOOK) put(k, tree.get(k)) }
            change(j)
            j.optJSONArray("l")?.let { l -> j.put("l", JSONArray().apply { for (i in 0 until l.length()) l.getJSONObject(i).let { if (!gone(j, it, today)) put(it) } }) }
            j.put("v", maxOf(System.currentTimeMillis(), j.optLong("v") + 1))
            prefs(c).edit().putString(dir.name, j.toString()).apply()
        }

        fun line(j: JSONObject, id: String): JSONObject? = j.optJSONArray("l")?.let { l -> (0 until l.length()).map { l.getJSONObject(it) }.firstOrNull { it.getString("i") == id } }

        /** A tick on a line or, on a habit, on one of its [day]s; a second one takes it back. */
        fun tick(c: Context, dir: File, id: String, today: Int = LocalDate.now().toEpochDay().toInt(), day: Int = today) = edit(c, dir, today) { j ->
            val x = line(j, id) ?: return@edit
            if (runCatching { JSONObject(File(dir, "tree.json").readText()).getJSONObject("page").getString("kind") }.getOrNull() == "habit") {
                val on = x.optJSONArray("on").let { l -> (0 until (l?.length() ?: 0)).map { l!!.getInt(it) } }
                x.put("on", JSONArray(if (day in on) on - day else (on + day).sorted()))
            } else if (done(j, x, today)) x.remove("d") else x.put("d", today)
        }

        fun forget(c: Context, keys: Collection<String>) { val p = prefs(c); p.edit().apply { p.all.keys.filter { it !in keys }.forEach { remove(it) } }.apply() }
    }
}
