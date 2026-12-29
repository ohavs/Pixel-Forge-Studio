package com.ohav.pixelforge.widget

import android.Manifest
import android.app.ActivityManager
import android.app.Application
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.MatrixCursor
import android.graphics.Bitmap
import android.net.Uri
import android.os.BatteryManager
import android.provider.CalendarContract
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowStatFs
import java.io.File
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZoneOffset

/**
 * Draws baked widgets with the phone's own code. Without folders to draw it only checks the clock rules.
 * A folder named ...@1.5 is drawn stretched, half as wide again as it is high. tools/studio/widgets.cjs writes the folders: widgetIn=<baked> widgetOut=<pictures> [widgetAt=2026-10-10T22:10] ./gradlew :app:testDebugUnitTest
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class WidgetPictureTest {
    private val context: Context get() = RuntimeEnvironment.getApplication()

    @Test
    fun clockValues() {
        fun digits(h: Int, m: Int, h24: Boolean) = Now(context, h24, LocalDateTime.of(2026, 10, 10, h, m)).let { n -> listOf("h1", "h2", "m1", "m2").joinToString("") { "${n.value(it)}" } }
        assertTrue(digits(0, 5, true) == "0005" && digits(0, 5, false) == "1205" && digits(13, 47, false) == "0147" && digits(12, 0, false) == "1200")
        val now = Now(context, true, LocalDateTime.of(2026, 10, 10, 10, 8))
        assertTrue(now.text("line", false) == "SAT 10 OCT" && now.text("line", true) == "יום שבת 10 אוקטובר")
        // New moon on 10 October 2026, full on 26 October 2026.
        assertTrue(now.value("moon") in listOf(26, 27, 0, 1) && Now(context, true, LocalDateTime.of(2026, 10, 26, 4, 0)).value("moon") in 13..15)
    }

    /** A calendar with a long meeting that has begun, a declined one, a whole day and a dinner. */
    class Calendar : ContentProvider() {
        override fun onCreate() = true
        override fun query(uri: Uri, cols: Array<String>?, where: String?, args: Array<String>?, order: String?): Cursor = MatrixCursor(cols!!).apply {
            fun ms(d: Int, h: Int, m: Int, z: ZoneId = ZoneId.systemDefault()) = LocalDateTime.of(2026, 10, d, h, m).atZone(z).toInstant().toEpochMilli()
            addRow(arrayOf<Any?>(1, "Fair", null, ms(10, 0, 0, ZoneOffset.UTC), ms(11, 0, 0, ZoneOffset.UTC), 1, 0))
            addRow(arrayOf<Any?>(2, "Workshop", null, ms(10, 8, 0), ms(10, 23, 0), 0, 1))
            addRow(arrayOf<Any?>(3, "Declined", null, ms(10, 10, 30), ms(10, 11, 0), 0, 2))
            addRow(arrayOf<Any?>(4, "ארוחת ערב אצל ההורים", "חיפה, שדרות הנשיא 1", ms(10, 19, 30), ms(10, 22, 0), 0, 1))
        }
        override fun getType(uri: Uri) = null
        override fun insert(uri: Uri, v: ContentValues?) = null
        override fun delete(uri: Uri, w: String?, a: Array<String>?) = 0
        override fun update(uri: Uri, v: ContentValues?, w: String?, a: Array<String>?) = 0
    }

    private fun calendar() {
        shadowOf(RuntimeEnvironment.getApplication()).grantPermissions(Manifest.permission.READ_CALENDAR)
        Robolectric.setupContentProvider(Calendar::class.java, CalendarContract.AUTHORITY)
    }

    @Test
    fun nextEvent() {
        fun at(h: Int, m: Int) = Now(context, true, LocalDateTime.of(2026, 10, 10, h, m))
        assertEquals("היומן פנוי", at(10, 8).text("ev:title", true)) // no permission, no crash
        calendar()
        val n = at(10, 8)
        assertEquals(listOf("ארוחת ערב אצל ההורים", "בעוד 9 שעות", "היום 19:30", "חיפה"), listOf("title", "in", "when", "place").map { n.text("ev:$it", true) })
        assertEquals("Now", at(19, 40).text("ev:in", false))
        assertEquals("In 5 minutes", at(19, 25).text("ev:in", false))
        assertEquals("בעוד שעתיים", at(17, 30).text("ev:in", true))
        assertEquals("82 days left", n.text("left", false))
        assertEquals("10" + "     תבש".takeLast(6), n.text("board:1", true)) // read from the left, a letter to a cell
    }

    /** What a touch opens: a place of its own, and one thing for the rest. A widget from an older version opens the studio. */
    @Test
    fun places() {
        fun scene(tree: String) = Scene(context, File("."), JSONObject(tree), Now(context, true, LocalDateTime.of(2026, 10, 10, 10, 8))).apply { draw(1f) }
        val s = scene("""{"w":900,"h":440,"r":76,"back":"#000000","open":"app:a.b/a.b.C","meta":{"name":"Terminal"},"nodes":[{"k":"g","x":0,"y":280,"w":900,"h":160,"kids":[],"launch":"CALENDAR"}]}""")
        assertEquals("app:a.b/a.b.C", s.open)
        assertEquals("Terminal", s.name)
        assertEquals(listOf("CALENDAR" to listOf(0f, 280f, 900f, 440f)), s.taps.map { (r, a) -> a to listOf(r.left, r.top, r.right, r.bottom) })
        assertEquals("EDIT", scene("""{"w":450,"h":450,"back":"#000000","nodes":[]}""").open)
    }

    /** The alarm clock of the phone, set for the 10th of October 2026. */
    private fun alarm(day: Int, h: Int, m: Int) = context.getSystemService(android.app.AlarmManager::class.java).let { a ->
        val none = android.app.PendingIntent.getBroadcast(context, 7, android.content.Intent("wake"), android.app.PendingIntent.FLAG_IMMUTABLE)
        a.cancel(none)
        a.setAlarmClock(android.app.AlarmManager.AlarmClockInfo(LocalDateTime.of(2026, 10, day, h, m).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(), none), none)
    }

    @Test
    fun nextAlarm() {
        fun at(h: Int, m: Int) = Now(context, true, LocalDateTime.of(2026, 10, 10, h, m))
        assertEquals(listOf("--:--", "אין שעון מעורר", ""), listOf("time", "in", "day").map { at(22, 0).text("al:$it", true) })
        alarm(11, 6, 45)
        assertEquals(listOf("6:45", "בעוד 8:45 שעות", "מחר"), listOf("time", "in", "day").map { at(22, 0).text("al:$it", true) })
        assertEquals("In 5 min", Now(context, true, LocalDateTime.of(2026, 10, 11, 6, 40)).text("al:in", false))
        assertEquals(null, Now(context, true, LocalDateTime.of(2026, 10, 11, 7, 0)).wait)
    }

    /** Sunrise and sunset without a forecast, against the almanac: Tel Aviv on 10 October 2026 (summer time) and London on 21 June. */
    @Test
    fun daylight() {
        fun near(a: Pair<Int, Int>, rise: Int, set: Int) = assertTrue("$a", kotlin.math.abs(a.first - rise) <= 3 && kotlin.math.abs(a.second - set) <= 3)
        near(Now.sunAt(32.08f, 34.78f, 283, 180), 6 * 60 + 38, 18 * 60 + 14)
        near(Now.sunAt(51.51f, -.13f, 172, 60), 4 * 60 + 43, 21 * 60 + 21)
    }

    /** The phone of the studio's samples: a battery of 78, 63 of the storage and 48 of the memory taken. */
    private fun device() {
        shadowOf(context.getSystemService(BatteryManager::class.java)).apply { setIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY, 78); setIsCharging(false) }
        ShadowStatFs.registerStats(android.os.Environment.getDataDirectory().path, 100, 37, 37)
        shadowOf(context.getSystemService(ActivityManager::class.java)).setMemoryInfo(ActivityManager.MemoryInfo().apply { totalMem = 100; availMem = 52 })
    }

    /** The sums of the nodes, and the values they ask for. */
    @Test
    fun sums() {
        device()
        val now = Now(context, true, LocalDateTime.of(2026, 10, 10, 10, 8))
        val v = object : Values {
            override fun of(name: String) = if (name == "W") 900.0 else if (name == "i") 2.0 else now.num(name)
            override fun of(list: String, at: Int) = now.num(list, at)
        }
        fun near(want: Double, s: String) = assertEquals(s, want, Sums.of(s, v), 1e-6)
        near(302.0, "(W-88)/3+i*(3.5-2)*(1)+28.333333333333333-0")
        near(-1.0, "3-2-2")
        near(1.0, "mod(-3,4)")
        near(50.0, "pick(bat<=20,1,50)")
        near(1.0, "(bat>=78)*(chg==0)")
        near(5.0, "ceil((first+mlen)/7)") // October 2026 begins on a Thursday
        near(63.0, "round(store)"); near(48.0, "round(mem)")
        near(77.0, "floor(100*(yday-1+now/1440)/ylen)")
        near(.5, "sin(30)"); near(10.0, "clamp(-4,10,W)"); near(1.5, "mix(1,2,.5)")
    }

    @Test
    fun pictures() {
        calendar()
        device()
        alarm(10, 17, 45)
        val input = System.getProperty("widgetIn").orEmpty().ifEmpty { return }
        val out = File(System.getProperty("widgetOut")!!).apply { mkdirs() }
        val at0 = LocalDateTime.parse(System.getProperty("widgetAt").orEmpty().ifEmpty { "2026-10-10T13:47" })
        File(input).resolveSibling("sky.json").takeIf { it.exists() }?.let { context.getSharedPreferences("weather", Context.MODE_PRIVATE).edit().putString("sky", it.readText()).commit() }
        for (d in File(input).listFiles()!!.sorted()) {
            val tree = JSONObject(File(d, "tree.json").readText())
            val at = System.nanoTime()
            val b = Scene(context, d, tree, Now(context, true, at0), d.name.substringAfter('@', "0").toFloat()).draw(tree.getDouble("k").toFloat())
            println("${d.name} ${(System.nanoTime() - at) / 1_000_000} ms ${b.width}x${b.height}")
            File(out, d.name + ".png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }
}
