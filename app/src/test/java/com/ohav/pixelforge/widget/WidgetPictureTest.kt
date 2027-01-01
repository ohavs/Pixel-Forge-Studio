package com.ohav.pixelforge.widget

import android.Manifest
import android.app.ActivityManager
import android.app.Application
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.database.Cursor
import android.database.MatrixCursor
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.RectF
import android.net.Uri
import android.os.BatteryManager
import android.view.View
import android.provider.CalendarContract
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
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

    /** Glass takes the hues of the wallpaper, and invents the ones it lacks. */
    @Test fun glass() {
        val c = Color.valueOf(Color.rgb(20, 90, 220)); val o = Color.valueOf(Color.rgb(240, 120, 30)); val g = Color.valueOf(Color.rgb(120, 120, 122))
        fun tone(w: Glass, k: Int) = w.tone(org.json.JSONArray(listOf(.6, .16, k)))
        Glass.of(android.app.WallpaperColors(c, o, g)).let { w ->
            tone(w, 0).let { assertTrue(Color.blue(it) > Color.red(it) + 60) }
            tone(w, 1).let { assertTrue(Color.red(it) > Color.blue(it) + 60) }
            tone(w, 2).let { assertTrue(maxOf(Color.red(it), Color.green(it), Color.blue(it)) - minOf(Color.red(it), Color.green(it), Color.blue(it)) < 40) } // grey stays grey
            assertEquals(0.0, w.num("wlt")!!, 0.0); assertEquals(3, w.json().getJSONArray("h").length())
        }
        Glass.of(android.app.WallpaperColors(c, null, null)).let { w -> assertTrue(tone(w, 0) != tone(w, 1) && tone(w, 1) != tone(w, 2)) }
        assertTrue(tone(Glass.of(null as android.app.WallpaperColors?), 0) != tone(Glass.of(null as android.app.WallpaperColors?), 1))
    }

    /** A widget that was given another place shows the shape that is right there, and fills it to the edges. */
    @Test fun rooms() {
        fun tree(w: Int, h: Int) = """"w":$w,"h":$h,"r":0,"flex":true,"back":"#ffffff""""
        val shapes = mapOf("wide" to (900 to 440), "strip" to (900 to 210), "square" to (450 to 450), "mini" to (210 to 210), "tall" to (450 to 920), "big" to (900 to 900))
        fun of(own: String, vararg more: String) = JSONObject("{${shapes.getValue(own).let { (a, b) -> tree(a, b) }},\"nodes\":[],\"alts\":{${more.joinToString(",") { m -> "\"$m\":{${shapes.getValue(m).let { (a, b) -> tree(a, b) }},\"nodes\":[]}" }}}}")
        fun pick(t: JSONObject, w: Int, h: Int) = Room.tree(t, w.toFloat(), h.toFloat()).let { q -> shapes.entries.first { it.value == q.getInt("w") to q.getInt("h") }.key }
        val all = of("wide", "strip", "square", "mini", "tall", "big")
        assertEquals("wide", pick(all, 368, 180)); assertEquals("strip", pick(all, 368, 83)); assertEquals("strip", pick(all, 383, 107)); assertEquals("big", pick(all, 368, 380)); assertEquals("square", pick(all, 368, 280)); assertEquals("tall", pick(all, 180, 380)); assertEquals("square", pick(all, 180, 180)); assertEquals("mini", pick(all, 83, 83))
        assertEquals("strip", Room.shape(of("square", "wide", "strip"), 383f, 90f)); assertEquals("what was chosen has no other name", null, Room.shape(all, 368f, 180f)); assertEquals(null, Room.shape(of("square"), 368f, 83f))
        assertEquals("wide", pick(of("wide", "square"), 368, 83)) // nothing better: it is stretched
        assertEquals("square", pick(of("square", "mini", "big"), 368, 380)) // the one that was chosen, only larger
        assertEquals("wide", pick(of("strip", "wide"), 368, 180)); assertEquals("strip", pick(of("strip", "wide"), 0, 0))
        fun look(j: String, w: Float, h: Float) = Scene(context, context.filesDir, JSONObject(j), Now(context, true, LocalDateTime.of(2026, 10, 10, 10, 8)), w / h)
        look("{${tree(900, 440)},\"nodes\":[]}", 368f, 83f).let { assertEquals(368f / 83, it.width / it.height.toFloat(), .01f); assertTrue(it.whole) }
        // pictures stay as they are in the middle, and their edges go on; a touch goes with them
        File(context.filesDir, "p").outputStream().use { o -> Bitmap.createBitmap(100, 50, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.WHITE); for (x in 0 until 100) for (y in 0 until 25) setPixel(x, y, Color.RED) }.compress(Bitmap.CompressFormat.PNG, 100, o) }
        look("""{"w":100,"h":50,"r":0,"back":"#0000ff","nodes":[{"k":"img","r":"p","x":0,"y":0,"w":100,"h":50},{"k":"g","x":0,"y":0,"w":50,"h":50,"kids":[],"launch":"ALARM"},{"k":"g","x":50,"y":0,"w":40,"h":50,"kids":[],"launch":"CALENDAR"}]}""", 400f, 100f).let { s -> val b = s.draw(1f)
            assertEquals(200 to 50, b.width to b.height); assertEquals(Color.RED, b.getPixel(2, 5)); assertEquals(Color.RED, b.getPixel(197, 5)); assertEquals(Color.WHITE, b.getPixel(2, 45))
            assertEquals(RectF(0f, 0f, 100f, 50f) to "ALARM", s.taps[0]); assertEquals(RectF(100f, 0f, 140f, 50f) to "CALENDAR", s.taps[1]) }
        // one that is told larger than it is: a few sizes, each a little lower than the one before
        Room.all(383f, 107f, 9).let { l -> assertEquals(5, l.size); assertEquals(107f, l[0].h, 0f); assertTrue(l.zipWithNext().all { (a, b) -> b.h < a.h && b.key.second < a.key.second && b.key.first == a.key.first }) }
        assertEquals(1, Room.all(383f, 107f, 1).size); assertTrue(Room.all(180f, 380f, 9).let { l -> l.size > 2 && l.last().w < 160 && l.last().key.second < 300 })
    }

    /** A window of the landscape shows the part of it that lies where the widget stands, and asks for a touch until it knows. */
    @Test fun windows() {
        val context = RuntimeEnvironment.getApplication()
        // one red square in the landscape, at 100,200 and 50 wide
        val tree = JSONObject("""{"w":300,"h":100,"flex":true,"back":"#ffffff","open":"ALARM","view":{"x":100,"y":200,"w":100},"nodes":[{"k":"vg","x":"-sx*sz","y":"-sy*sz","z":"sz","kids":[{"k":"vr","x":100,"y":200,"w":50,"h":50,"r":0,"f":"#ff0000"}]},{"k":"vi","q":"aln==0","kids":[{"k":"vr","x":205,"y":0,"w":10,"h":10,"r":0,"f":"#0000ff"}]}]}""")
        fun look(stand: RectF?, asks: Boolean = true) = Scene(context, File("."), tree, Now(context, true, LocalDateTime.of(2026, 10, 10, 10, 8)), 0f, stand, asks).draw(1f)
        fun red(b: android.graphics.Bitmap, x: Int, y: Int) = b.getPixel(x, y) == android.graphics.Color.RED
        look(null).let { assertTrue(red(it, 145, 50) && !red(it, 155, 50)); assertEquals(android.graphics.Color.BLUE, it.getPixel(210, 5)) } // not touched yet
        assertEquals(android.graphics.Color.WHITE, look(null, false).getPixel(210, 5)) // a picture of it asks for nothing
        assertEquals(android.graphics.Color.WHITE, look(RectF()).getPixel(210, 5)) // a launcher that does not say where: nothing more to ask
        // 150 units of the landscape wide: two of its own for one; higher than the picture needs, so it hangs in the middle
        look(RectF(50f, 190f, 200f, 260f)).let { assertTrue(red(it, 101, 5) && red(it, 199, 85) && !red(it, 98, 5) && !red(it, 201, 5)); assertEquals(android.graphics.Color.WHITE, it.getPixel(210, 5)) }
        // learned from a touch, kept, and stretched with its place
        context.resources.displayMetrics.widthPixels = 824
        assertEquals(null, Vista.of(context, 7, 200 to 100))
        assertTrue(Vista.learn(context, 7, android.graphics.Rect(20, 40, 420, 240), 200 to 100))
        assertFalse(Vista.learn(context, 7, android.graphics.Rect(20, 40, 420, 240), 200 to 100))
        assertEquals(RectF(10f, 20f, 210f, 120f), Vista.of(context, 7, 200 to 100))
        assertEquals(RectF(10f, 20f, 310f, 70f), Vista.of(context, 7, 300 to 50))
        assertFalse(Vista.learn(context, 7, null, 200 to 100)) // a touch without a place changes nothing
        assertTrue(Vista.learn(context, 8, null, 200 to 100)); assertTrue(Vista.of(context, 8, 200 to 100)!!.isEmpty)
        Vista.forget(context, intArrayOf(7)); assertEquals(null, Vista.of(context, 7, 200 to 100))
    }

    /** A sign that is drawn four times as large has a line four times as wide, as the studio shows it. */
    @Test
    fun signs() {
        val tree = JSONObject("""{"w":100,"h":100,"back":"#ffffff","nodes":[{"k":"vp","d":"M-10 0H10","x":50,"y":50,"z":4,"s":"#ff0000","sw":3}]}""")
        val b = Scene(context, File("."), tree, Now(context, true, LocalDateTime.of(2026, 10, 10, 10, 8))).draw(1f)
        assertEquals(12, (0 until 100).count { b.getPixel(50, it) == Color.RED })
    }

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

    /** The hour elsewhere, at the same moments as in tools/studio/checks/world.cjs. */
    @Test
    fun worldClock() {
        val home = java.util.TimeZone.getDefault()
        java.util.TimeZone.setDefault(java.util.TimeZone.getTimeZone("Asia/Jerusalem"))
        try {
            val all = listOf("New York|America/New_York|40.7|-74", "London|Europe/London|51.5|-.1", "Tokyo|Asia/Tokyo|35.7|139.7", "Mumbai|Asia/Kolkata|19.1|72.9", "Los Angeles|America/Los_Angeles|34|-118.2", "Sydney|Australia/Sydney|-33.9|151.2", "Jerusalem|Asia/Jerusalem|31.8|35.2", "Nowhere|Moon/Sea|0|0")
            fun world(at: LocalDateTime, h24: Boolean, vararg names: String) = World(JSONObject(names.joinToString(",", "{\"l\":[", "]}") { n -> all.first { it.startsWith(n) }.split('|').let { (e, z, a, o) -> """{"n":"$e!","e":"$e","z":"$z","a":${a.toDouble()},"o":${o.toDouble()},"m":300}""" } }), Now(context, h24, at))
            fun said(at: LocalDateTime, vararg names: String) = world(at, true, *names).let { w -> names.indices.map { "${w.text("zt:$it", true)}|${w.text("zg:$it", true)}|${w.num("zk", it)!!.toInt()}" } }
            assertEquals(listOf("3:08|7 שעות אחורה|1", "8:08|שעתיים אחורה|0", "16:08|6 שעות קדימה|0", "12:38|2:30 שעות קדימה|0"), said(LocalDateTime.of(2026, 10, 10, 10, 8), "New York", "London", "Tokyo", "Mumbai"))
            assertEquals(listOf("6:30|מחר, 7 שעות קדימה|1", "13:30|10 שעות אחורה|0", "8:30|מחר, 9 שעות קדימה|0"), said(LocalDateTime.of(2026, 12, 31, 23, 30), "Tokyo", "Los Angeles", "Sydney"))
            assertEquals(listOf("22:00|אתמול, 9 שעות אחורה|1", "7:00|כמו כאן|0"), said(LocalDateTime.of(2026, 3, 20, 7, 0), "Los Angeles", "Jerusalem"))
            // a zone this phone does not know keeps the hours that came with the widget
            assertEquals(listOf("12:08|שעתיים קדימה|0"), said(LocalDateTime.of(2026, 10, 10, 10, 8), "Nowhere"))
            val w = world(LocalDateTime.of(2026, 10, 10, 23, 58), false, "New York", "London")
            assertEquals(listOf("4:58", "New York", "Here", "11:58", "", null), listOf("zt:0", "zc:0", "zc:-1", "zt:-1", "zc:5", "time").map { w.text(it, false) })
            assertEquals("Good for all from 3:00", w.text("zb:2", false))
            assertEquals("New York! 4:58, London! 9:58", w.aloud())
        } finally { java.util.TimeZone.setDefault(home) }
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

    /** A phone that has an answer to every quick action, and a light that is on. */
    private fun answers() {
        val pm = shadowOf(context.packageManager)
        pm.setSystemFeature(android.content.pm.PackageManager.FEATURE_CAMERA_FLASH, true)
        val lamp = org.robolectric.shadows.ShadowCameraCharacteristics.newCameraCharacteristics()
        shadowOf(lamp).set(android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE, true)
        shadowOf(lamp).set(android.hardware.camera2.CameraCharacteristics.LENS_FACING, android.hardware.camera2.CameraCharacteristics.LENS_FACING_BACK)
        shadowOf(context.getSystemService(android.hardware.camera2.CameraManager::class.java)).addCamera("0", lamp)
        val any = android.content.pm.ResolveInfo().apply { activityInfo = android.content.pm.ActivityInfo().apply { packageName = "any"; name = "any.One" } }
        for (v in Keys.ALL + "TIMER:5") for (i in Keys.ways(v)) @Suppress("DEPRECATION") pm.addResolveInfoForIntent(i, any)
    }

    /** People and quick actions: what a touch does, what is on, and what the phone cannot do is left out. */
    @Test
    fun peopleAndKeys() {
        val dir = File(context.filesDir, "photos").apply { mkdirs() }
        File(dir, "phaaaaaaaaaa").outputStream().use { Bitmap.createBitmap(40, 40, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.RED) }.compress(Bitmap.CompressFormat.PNG, 100, it) }
        fun scene(kind: String, l: String, nodes: String) = Scene(context, File("w3"), JSONObject("""{"w":300,"h":100,"back":"#ffffff","open":"FOLDER","fold":{"kind":"$kind","name":"n","l":[$l],"how":{"tel":"M0 0H24V24H0Z"}},"nodes":[$nodes]}"""), Now(context, true, LocalDateTime.of(2026, 10, 10, 10, 8)))
        val people = """{"t":"wa","v":"+97250","n":"Noa","p":{"i":"phaaaaaaaaaa","w":40,"h":40}},{"t":"tel","v":"1","n":"Dan"}"""
        val s = scene("people", people, """{"k":"vf","n":"cnt","kids":[{"k":"vk","i":"i","x":"50+100*i","y":50,"z":80,"as":"face","c":"#000000","f":"#00ff00"},{"k":"vq","i":"i","x":"100*i","y":0,"w":100,"h":"40+len(i)"}]},{"k":"vq","i":0,"t":"sms","x":200,"y":0,"w":50,"h":50},{"k":"vi","q":"pho(0)*(1-pho(1))","kids":[{"k":"vr","x":250,"y":0,"w":50,"h":50,"r":0,"f":"#0000ff"}]}""")
        val b = s.draw(1f)
        assertEquals(listOf(Color.RED, Color.GREEN, Color.BLUE), listOf(b.getPixel(50, 20), b.getPixel(150, 16), b.getPixel(275, 25)))
        assertEquals(listOf("go:https://wa.me/97250", "go:tel:1", "go:smsto:+97250"), s.taps.map { it.second })
        assertEquals("Noa, Dan", s.folder!!.aloud())
        // before the phone has a light there is no torch
        val keys = """{"t":"act","v":"TORCH","n":"Torch","d":"M0 0H24V24H0Z","off":"M0 0H4V4H0Z","w":["On","Off"]},{"t":"act","v":"SOUND","n":"Ringer","d":"M0 0H24V24H0Z","off":"M0 0H4V4H0Z","w":["Ring","Vibrate"]},{"t":"act","v":"TIMER:5","n":"5"}"""
        fun folder() = scene("keys", keys, "").folder!!
        assertEquals("Ringer", folder().items.joinToString { it.name })
        answers()
        assertEquals("Torch Off, Ringer Ring, 5 null", folder().items.joinToString { "${it.name} ${it.says}" })
        assertEquals(listOf(0.0, 1.0, 0.0), (0..2).map { folder().num("lit", it) })
        Keys.ring(context)
        assertEquals("Vibrate", folder().items[1].says)
        Keys.ring(context)
        Torch.burns = true
        assertEquals("On", folder().items[0].says)
        Torch.burns = false
        assertEquals("KEY:TIMER:5", folder().action(2))
        val timer = Widgets.target(context, "KEY:TIMER:5")!!
        assertEquals(300, timer.getIntExtra(android.provider.AlarmClock.EXTRA_LENGTH, 0))
        assertTrue(Keys.ALL.all { Keys.there(context, it) })
    }

    /** The light goes on with one touch and out with the next, and the service ends with it. */
    @Test
    fun torch() {
        answers()
        Torch.burns = false
        val light = shadowOf(context.getSystemService(android.hardware.camera2.CameraManager::class.java))
        val s = Robolectric.buildService(Torch::class.java, Intent(context, Torch::class.java)).create().startCommand(0, 1).get()
        assertTrue(light.getTorchMode("0") && shadowOf(s).lastForegroundNotification != null)
        Torch.burns = true // the phone tells the service so
        s.onStartCommand(Intent(context, Torch::class.java), 0, 2)
        assertTrue(!light.getTorchMode("0") && shadowOf(s).isStoppedBySelf && !Torch.burns)
    }

    /** Two photographs that change places: by the hour, by a touch, and from the first again when the studio wrote another list. */
    @Test
    fun photographs() {
        val dir = File(context.filesDir, "photos").apply { mkdirs() }
        fun put(id: String, c: Int, w: Int = 60, h: Int = 40) = File(dir, id).outputStream().use { Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).apply { eraseColor(c) }.compress(Bitmap.CompressFormat.JPEG, 95, it) }
        val a = "ph0123456789"; val b = "phabcdefghij"; val lost = "phzzzzzzzzzz"
        put(a, Color.RED); put(b, Color.BLUE); put("$a.s", Color.RED); put(lost, Color.GREEN)
        val home = Widgets.home(context, "m1").apply { mkdirs() }
        val turn = java.time.LocalDate.of(2026, 10, 10).toEpochDay() * 24 + 10
        fun tree(v: Int, s: Long = turn, l: String = """{"i":"$a","w":60,"h":40},{"i":"$b","w":60,"h":40}""") = """{"w":90,"h":60,"r":0,"back":"#000000","open":"NEXT","pics":{"v":$v,"e":60,"s":$s,"t":"","bg":"#00ff00","l":[$l]},
            "nodes":[{"k":"vr","x":0,"y":0,"w":"W","h":"H","r":0,"f":{"pic":0,"x":0,"y":0,"w":"W","h":"H"}},{"k":"vi","q":"pix==1","kids":[{"k":"vr","x":0,"y":0,"w":10,"h":10,"r":0,"f":"#ffffff"}]}]}""".also { File(home, "tree.json").writeText(it) }
        fun look(tree: String, h: Int = 10): Pair<Scene, List<Int>> = Scene(context, home, JSONObject(tree), Now(context, true, LocalDateTime.of(2026, 10, 10, h, 8))).let { s -> s to s.draw(2f).let { i -> listOf(i.getPixel(100, 60), i.getPixel(5, 5)) } }
        fun near(want: Int, got: Int) = assertTrue("$want $got", listOf<(Int) -> Int>(Color::red, Color::green, Color::blue).all { kotlin.math.abs(it(want) - it(got)) < 9 })
        look(tree(1)).let { (s, p) -> near(Color.RED, p[0]); near(Color.RED, p[1]); assertEquals("NEXT", s.acts(s.open)); assertEquals("CALENDAR", s.acts("CALENDAR")) }
        look(tree(1), 11).second.let { near(Color.BLUE, it[0]); near(Color.WHITE, it[1]) }
        Photos.push(context, home)
        near(Color.BLUE, look(tree(1)).second[0]); near(Color.RED, look(tree(1), 11).second[0])
        near(Color.RED, look(tree(2)).second[0]) // another list begins from its first
        val one = look(tree(3, l = """{"i":"$b","w":60,"h":40}""")).first
        assertEquals("VIEW", one.acts("NEXT"))
        assertEquals("EDIT", look(tree(4, l = """{"i":"s1","w":1201,"h":900}""")).first.acts("NEXT"))
        near(Color.GREEN, look(tree(5, l = """{"i":"phnotthere00","w":60,"h":40}""")).second[0]) // the colour of the ground, when the file is gone
        // words of one's own, or the day
        val at = Now(context, true, LocalDateTime.of(2026, 10, 10, 10, 8))
        fun words(t: String) = Photos(context, "m1", JSONObject("""{"e":0,"t":"$t","l":[{"i":"$a","w":60,"h":40}]}"""), at.at).text("cap:wd", true, at)
        assertEquals(listOf("קיץ", at.text("wd", true)), listOf(words("קיץ"), words("")))
        // what no design holds goes away, a day later
        tree(1); for (f in dir.listFiles()!!) f.setLastModified(System.currentTimeMillis() - 48 * 3600_000L)
        Photos.keep(context, emptySet())
        assertEquals(setOf(a, "$a.s", b), dir.list()!!.toSet())
        assertEquals(null, Photos.open(context, "../shared_prefs/widgets.xml"))
    }

    /** The player of the samples in studio/music.js. */
    private val songs = listOf(listOf("לילה בחוף", "נועה והים", 214, .62), listOf("פריחה", "שלושה צבעים", 187, .36), listOf("השעה הכחולה", "קו הירח", 252, .48), listOf("קו ועיגול", "רביעיית הנייר", 165, .7), listOf("אחרי הגשם", "יער צפוני", 238, .3))
    private fun sample(n: Int): Bitmap = Photos.stream(context, "a$n")!!.use { android.graphics.BitmapFactory.decodeStream(it) }
    private fun hear(on: Boolean = true) = shadowOf(context.getSystemService(android.app.NotificationManager::class.java)).setNotificationListenerAccessGranted(android.content.ComponentName(context, MusicEar::class.java), on)
    private fun play(n: Int, at: Long = System.currentTimeMillis()) = songs[n - 1].let { (t, a, l, p) -> Music.put(context, Track(t as String, a as String, "any", true, ((l as Int) * 1000 * (p as Double)).toLong(), l * 1000L, at, 1f, "a$n", 600, 600, Tones.see(sample(n)))) }

    /** The colours of a cover are the same as in the studio, and what is written in them can always be read. */
    @Test
    fun tones() {
        val want = listOf(listOf(-.424, .437, .95), listOf(.495, -.391, 1.0), listOf(-1.725, -.825, 1.0), listOf(.626, 1.526, 1.0), listOf(2.761, 3.661, .77))
        want.forEachIndexed { i, w -> Tones.see(sample(i + 1)).let { t -> listOf(t.first, t.second, t.strength).zip(w).forEach { (a, b) -> assertTrue("a${i + 1} $a $b", kotlin.math.abs(Math.IEEEremainder(a - b, 2 * Math.PI)) < .09) } } }
        val grey = Tones.see(Bitmap.createBitmap(50, 50, Bitmap.Config.ARGB_8888).apply { eraseColor(0xff777777.toInt()) })
        for (t in listOf(grey, Tones.PLAIN) + (1..5).map { Tones.see(sample(it)) }) assertTrue(androidx.core.graphics.ColorUtils.calculateContrast(t.of(.965, .012, 0), t.of(.25, .055, 0)) > 11)
        assertEquals(0x80, Color.alpha(grey.of(.5, .1, 1, .5)))
    }

    /** What a widget of music says and does: before Rega may see the player, before anything was played, and with a song. */
    @Test
    fun music() {
        val pics = HashMap<Scene, Bitmap>()
        fun scene() = Scene(context, File("s1"), JSONObject("""{"w":300,"h":100,"back":"#ffffff","open":"SONG","song":1,"nodes":[{"k":"vr","x":0,"y":0,"w":"300*mat","h":50,"r":0,"f":{"tone":[0.5,0.1,0,1]}},{"k":"vi","q":"mco","kids":[{"k":"vr","x":200,"y":50,"w":100,"h":50,"r":0,"f":{"pic":0,"song":1,"x":200,"y":50,"w":100,"h":50}}]},{"k":"vm","t":"PLAY","x":0,"y":0,"w":100,"h":100},{"k":"vm","t":"NEXT","x":100,"y":0,"w":100,"h":100}]}"""), Now(context, true, LocalDateTime.of(2026, 10, 10, 10, 8))).also { pics[it] = it.draw(1f) }
        fun words(s: Scene) = listOf("mt", "ma", "ml").map { s.song!!.text(it, true) }
        Music.put(context, null)
        scene().let { s -> assertEquals("SONG:ASK", s.acts(s.open)); assertEquals("הנגן לא מחובר", s.song!!.aloud()); assertEquals("song", Intent.parseUri(shadowOf(Widgets.press(context, s.acts(s.open), "s1")).savedIntent.getStringExtra("to"), 0).getStringExtra("open")); assertEquals(Color.WHITE, pics[s]!!.getPixel(250, 75)) }
        hear()
        scene().let { s -> assertEquals(listOf("שקט עכשיו", "נגיעה פותחת את הנגן", ""), words(s)); assertEquals("MUSIC_PLAYER", s.acts(s.open))
            // a button presses the player also when no song is known yet; it never opens the app
            for ((_, a) in s.taps) { assertEquals(a, s.acts(a)); assertTrue(shadowOf(Widgets.press(context, s.acts(a), "s1")).isBroadcast) } }
        play(1)
        scene().let { s ->
            assertEquals(listOf("לילה בחוף", "נועה והים", "3:34"), words(s))
            assertEquals("SONG:OPEN", s.acts(s.open)); assertEquals("לילה בחוף, נועה והים", s.song!!.aloud())
            assertEquals(listOf("SONG:PLAY" to 0f, "SONG:NEXT" to 100f), s.taps.map { (r, a) -> a to r.left })
            assertTrue(pics[s]!!.getPixel(180, 25) != Color.WHITE && pics[s]!!.getPixel(192, 25) == Color.WHITE && pics[s]!!.getPixel(250, 75) != Color.WHITE)
            assertEquals("PLAY", shadowOf(Widgets.press(context, "SONG:PLAY", "s1")).savedIntent.getStringExtra("song"))
        }
        // ten seconds more have passed, and it never goes beyond the end
        val t = Music.now(context)!!
        assertEquals((214 * .62 + 10) / 214, t.passed(t.since + 10_000), 1e-3); assertEquals(1.0, t.passed(t.since + 900_000), 0.0)
        assertEquals(t.title to t.at, Track.of(t.json()).let { it.title to it.at })
        play(5); Music.put(context, Music.now(context)!!.copy(length = 0)); assertEquals(0.0 to "", scene().song!!.let { it.num("mat") to it.text("ml", true) })
    }

    /** An area lies over the places of the design and under its small buttons, and a button can be given something else to do. */
    @Test
    fun areasOfTheirOwn() {
        hear(); play(1)
        val s = Scene(context, File("s2"), JSONObject("""{"w":900,"h":440,"back":"#ffffff","open":"SONG","song":1,"swap":{"SONG:NEXT":"KEY:TORCH"},"nodes":[{"k":"vm","t":"PLAY","x":0,"y":0,"w":100,"h":100},{"k":"vm","t":"NEXT","x":100,"y":0,"w":100,"h":100},
            {"k":"g","x":0,"y":0,"w":"W/2","h":"H","kids":[],"launch":"CALENDAR"},{"k":"g","x":"W*0.5","y":"H*0.25","w":"W*0.5","h":"H*0.5","kids":[],"launch":"ALARM","floor":2}]}"""), Now(context, true)).also { it.draw(1f) }
        assertEquals(listOf("CALENDAR", "ALARM", "SONG:PLAY", "KEY:TORCH"), s.taps.map { it.second })
        assertEquals(RectF(450f, 110f, 900f, 330f), s.taps[1].first)
    }

    /** A button takes more of the height than what is drawn, never of the width: all of it in a strip, and about half of its own height elsewhere. */
    @Test
    fun aFingerBesideAButton() {
        hear(); play(1)
        fun taps(h: Int, y: Int, more: String = "") = Scene(context, File("s3"), JSONObject("""{"w":900,"h":$h,"back":"#ffffff","open":"SONG","song":1,"nodes":[{"k":"vm","t":"PLAY","x":30,"y":$y,"w":100,"h":100},{"k":"vm","t":"NEXT","x":128,"y":${y + 10},"w":80,"h":80}$more]}"""), Now(context, true)).also { it.draw(1f) }.taps.map { it.first }
        assertEquals(listOf(RectF(30f, 0f, 130f, 210f), RectF(128f, 0f, 208f, 210f)), taps(210, 55))
        assertEquals(listOf(RectF(30f, 145f, 130f, 355f), RectF(128f, 166f, 208f, 334f)), taps(500, 200))
        // near the edge it reaches it
        assertEquals(500f, taps(500, 380)[0].bottom, 0f)
        // and never into the button above it
        val l = taps(500, 300, """,{"k":"vm","t":"PREV","x":30,"y":160,"w":100,"h":100}""")
        assertEquals(280f, l[0].top, 0f); assertEquals(280f, l[2].bottom, 0f)
    }

    /** Where the areas really are on a widget of any size, whatever its launcher says about it. */
    @Test
    fun areasStandWhereTheyShould() {
        val go = { i: Int -> Widgets.press(context, "KEY:TORCH", "a$i") ?: Widgets.press(context, "NONE", "a$i")!! }
        val want = listOf(RectF(0f, 0f, 1f, 1f), RectF(.25f, .5f, .75f, 1f), RectF(.9f, .1f, 1f, .2f), RectF(0f, 0f, .1f, .9f), RectF(.333f, .333f, .667f, .667f))
        val box = android.widget.FrameLayout(context)
        fun lay(l: List<RectF>, w: Int, h: Int): List<RectF> {
            val v = android.widget.RemoteViews(context.packageName, com.ohav.pixelforge.R.layout.widget).also { Spots.lay(it, l.mapIndexed { i, r -> r to go(i) }) }
            if (box.childCount == 0) box.addView(v.apply(context, box)) else v.reapply(context, box.getChildAt(0))
            box.measure(android.view.View.MeasureSpec.makeMeasureSpec(w, android.view.View.MeasureSpec.EXACTLY), android.view.View.MeasureSpec.makeMeasureSpec(h, android.view.View.MeasureSpec.EXACTLY)); box.layout(0, 0, w, h)
            val out = ArrayList<RectF>()
            fun walk(q: android.view.View, x: Int, y: Int) {
                if (q.visibility != android.view.View.VISIBLE) return
                val a = x + q.left; val b = y + q.top
                if (q is android.widget.ImageView && q.id != com.ohav.pixelforge.R.id.face) { assertTrue(q.hasOnClickListeners()); out += RectF(a.toFloat() / w, b.toFloat() / h, (a + q.width).toFloat() / w, (b + q.height).toFloat() / h) }
                else if (q is android.view.ViewGroup) for (i in 0 until q.childCount) walk(q.getChildAt(i), a, b)
            }
            walk(box, 0, 0); return out
        }
        // the first time, the same widget at another size, and other areas on it at the size it has
        for ((l, w, h) in listOf(Triple(want, 1000, 500), Triple(want, 700, 900), Triple(want.reversed(), 700, 900), Triple(want.take(2), 333, 171))) {
            val got = lay(l, w, h); assertEquals(l.size, got.size)
            l.zip(got).forEach { (a, b) -> assertTrue("$a $b", kotlin.math.abs(a.left - b.left) < .008f && kotlin.math.abs(a.top - b.top) < .008f && kotlin.math.abs(a.right - b.right) < .008f && kotlin.math.abs(a.bottom - b.bottom) < .008f) }
        }
    }

    /** Which player is heard, what is taken from it, and what a button does to it. */
    @Test
    fun players() {
        hear(); Music.put(context, null)
        fun player(app: String, title: String?, on: Boolean, art: Bitmap? = null) = android.media.session.MediaController(context, android.media.session.MediaSession(context, app).sessionToken).also { m ->
            shadowOf(m).setPackageName(app)
            title?.let { shadowOf(m).setMetadata(android.media.MediaMetadata.Builder().putString(android.media.MediaMetadata.METADATA_KEY_TITLE, it).putString(android.media.MediaMetadata.METADATA_KEY_ARTIST, "$app sings").putLong(android.media.MediaMetadata.METADATA_KEY_DURATION, 200_000).apply { art?.let { a -> putBitmap(android.media.MediaMetadata.METADATA_KEY_ALBUM_ART, a) } }.build()) }
            shadowOf(m).setPlaybackState(android.media.session.PlaybackState.Builder().setState(if (on) android.media.session.PlaybackState.STATE_PLAYING else android.media.session.PlaybackState.STATE_PAUSED, 50_000, 1f).build())
        }
        val quiet = player("a.quiet", "One", false); val loud = player("b.loud", "Two", true, sample(3)); val bare = player("c.bare", null, true)
        assertEquals("b.loud", Music.choose(listOf(quiet, bare, loud), "a.quiet")!!.packageName)
        assertEquals("a.quiet", Music.choose(listOf(bare, quiet), null)!!.packageName)
        assertEquals(null, Music.choose(listOf(bare), null))
        shadowOf(context.packageManager).installPackage(android.content.pm.PackageInfo().apply { packageName = "b.loud"; applicationInfo = android.content.pm.ApplicationInfo().apply { packageName = "b.loud"; nonLocalizedLabel = "Loud" } })
        val all = shadowOf(context.getSystemService(android.media.session.MediaSessionManager::class.java))
        all.addController(quiet); all.addController(loud)
        val ear = Robolectric.buildService(MusicEar::class.java).create().get()
        ear.onListenerConnected()
        fun rest() { for (i in 1..20) { org.robolectric.shadows.ShadowLooper.idleMainLooper(100, java.util.concurrent.TimeUnit.MILLISECONDS); Thread.sleep(30) } }
        rest()
        val t = Music.now(context)!!
        assertEquals(listOf("Two", "b.loud sings", "b.loud", true, 200_000L, 600), listOf(t.title, t.artist, t.app, t.playing, t.length, t.w))
        assertTrue("${t.at}", t.at in 49_000..51_000 && kotlin.math.abs(t.tones.first + 1.725) < .09)
        assertTrue(t.cover!!.matches(Regex("so[a-z0-9]{10}")) && Photos.stream(context, t.cover!!) != null)
        // the button turns over before the player answers
        Music.press(context, "PLAY"); assertEquals(false, Music.now(context)!!.playing)
        // the cover before this one stays for a widget that is being drawn, an older one goes
        shadowOf(loud).setMetadata(android.media.MediaMetadata.Builder().putString(android.media.MediaMetadata.METADATA_KEY_TITLE, "Three").putBitmap(android.media.MediaMetadata.METADATA_KEY_ART, sample(4)).build())
        shadowOf(loud).executeOnMetadataChanged(loud.metadata!!); rest()
        val u = Music.now(context)!!
        assertEquals("Three", u.title); assertTrue(u.cover != t.cover); assertEquals(setOf(t.cover, u.cover), Music.dir(context).list()!!.toSet())
        assertEquals("Loud", u.artist) // no name of a singer: the name of the app
        // a song without a cover, after a moment in which one may still come
        shadowOf(loud).setMetadata(android.media.MediaMetadata.Builder().putString(android.media.MediaMetadata.METADATA_KEY_TITLE, "Four").build())
        shadowOf(loud).executeOnMetadataChanged(loud.metadata!!); rest()
        assertEquals("Four" to null, Music.now(context)!!.let { it.title to it.cover })
        ear.onDestroy()
    }

    /** The whole screen: the one that is on comes first, a swipe brings the next, a touch closes. */
    @Test
    fun lookingCloser() {
        val home = Widgets.home(context, "m2").apply { mkdirs() }
        File(home, "tree.json").writeText("""{"pics":{"v":1,"e":0,"s":0,"rtl":true,"l":[{"i":"s1","w":1201,"h":900},{"i":"s2","w":1152,"h":900},{"i":"s3","w":1350,"h":900}]}}""")
        val a = Robolectric.buildActivity(PhotoActivity::class.java, Intent(context, PhotoActivity::class.java).putExtra("key", "m2")).setup().get()
        fun rest() = org.robolectric.shadows.ShadowLooper.idleMainLooper(1, java.util.concurrent.TimeUnit.SECONDS)
        rest()
        val v = a.findViewById<android.view.ViewGroup>(android.R.id.content).getChildAt(0)
        fun drag(dx: Float) {
            val t = android.os.SystemClock.uptimeMillis(); val y = v.height / 2f; val x = v.width / 2f
            fun send(what: Int, at: Float, ms: Long) = android.view.MotionEvent.obtain(t, t + ms, what, at, y, 0).let { v.dispatchTouchEvent(it); it.recycle() }
            send(0, x, 0); for (i in 1..5) send(2, x + dx * i / 5, i * 16L); send(1, x + dx, 96)
            rest()
        }
        assertEquals("תמונה 1 מתוך 3", v.contentDescription)
        drag(v.width * .4f); assertEquals("תמונה 2 מתוך 3", v.contentDescription) // the next one stands on the left
        drag(v.width * -.4f); drag(v.width * -.4f); assertEquals("תמונה 3 מתוך 3", v.contentDescription)
        v.draw(android.graphics.Canvas(Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)))
        assertTrue(!a.isFinishing)
        v.performClick(); rest(); assertTrue(a.isFinishing)
        // a design that is gone closes at once
        assertTrue(Robolectric.buildActivity(PhotoActivity::class.java, Intent(context, PhotoActivity::class.java).putExtra("key", "gone")).setup().get().isFinishing)
    }

    /** A picture comes in no larger than a screen needs, with a small copy for the studio. */
    @Test
    fun choosing() {
        val f = File(context.cacheDir, "big.jpg").apply { outputStream().use { Bitmap.createBitmap(3000, 1000, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.CYAN) }.compress(Bitmap.CompressFormat.JPEG, 80, it) } }
        val p = Photos.take(context, Uri.fromFile(f))!!
        assertEquals(listOf(2400, 800, .5, .5), listOf(p.getInt("w"), p.getInt("h"), p.getDouble("x"), p.getDouble("y")))
        fun wide(n: String) = Photos.open(context, n)!!.use { android.graphics.BitmapFactory.decodeStream(it).width }
        assertEquals(2400 to 480, wide(p.getString("i")) to wide(p.getString("i") + ".s"))
        assertEquals(null, Photos.take(context, Uri.fromFile(File(context.cacheDir, "none.jpg"))))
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

    /** A folder: another content by the hour, what is opened most first, and what a touch does. */
    @Test
    fun folders() {
        fun item(t: String, v: String, n: String) = """{"t":"$t","v":"$v","n":"$n"}"""
        fun folder(more: String, hour: Int = 10) = Folder(context, "w1", JSONObject("""{"l":[${item("tel", "+97250", "Noa")},${item("url", "https://a.b/", "Site")},${item("geo", "הרצל 10", "Home")}]$more}"""), hour) { android.graphics.Typeface.DEFAULT }
        fun names(f: Folder) = f.items.joinToString("") { it.name.take(1) }
        val parts = ""","hours":[{"h":18,"l":[${item("wa", "+972 50-1", "Eve")}]},{"h":6,"l":[]}]"""
        assertEquals(listOf("NSH", "NSH", "E", "E"), listOf(folder(""), folder(parts, 7), folder(parts, 20), folder(parts, 2)).map(::names))
        val f = folder("")
        assertEquals(listOf("go:tel:+97250", "go:https://a.b/", "go:geo:0,0?q=" + Uri.encode("הרצל 10"), null), (0..3).map(f::action))
        assertEquals("go:https://wa.me/972501", folder(parts, 20).action(0))
        assertEquals("כל יום", f.text("fold", true))
        // two weeks later an old habit weighs half
        val day = 86_400_000L
        f.opened("geo:הרצל 10", 0); f.opened("geo:הרצל 10", 0); f.opened("url:https://a.b/", System.currentTimeMillis()); f.opened("tel:+97250", System.currentTimeMillis() - 20 * day)
        val learned = folder(""","learn":1""")
        assertEquals("SNH", names(learned))
        assertEquals("ITEM:url:https://a.b/", learned.action(0))
        val shut = folder(""","lock":1""")
        assertTrue(shut.action(0) == null && shut.text("it:0", true) == "" && shut.num("more") == 0.0)
        Folder.forget(context, listOf("other"))
        assertEquals("NSH", names(folder(""","learn":1""")))
        // on the widget every place opens its own thing, and the rest of it the whole folder
        val tree = """{"w":400,"h":200,"back":"#ffffff","open":"FOLDER","fold":{"l":[${item("tel", "1", "A")},${item("tel", "2", "B")}]},"nodes":[{"k":"vf","n":"4","kids":[{"k":"vi","q":"i<cnt","kids":[{"k":"vk","i":"i","x":"50+100*i","y":100,"z":80,"as":"ink","c":"#000000","tw":"100","th":200}]}]}]}"""
        val s = Scene(context, File("w2"), JSONObject(tree), Now(context, true, LocalDateTime.of(2026, 10, 10, 10, 8))).apply { draw(1f) }
        assertEquals("FOLDER", s.open)
        assertEquals(listOf("go:tel:1" to 0f, "go:tel:2" to 100f), s.taps.map { (r, a) -> a to r.left })
        assertEquals(Intent.ACTION_DIAL, Widgets.target(context, s.taps[0].second)!!.action)
    }

    /** The invisible folder is a real list, that goes down or sideways under the finger: what stands where, what a touch opens, and what a drag does. */
    @Test
    fun invisibleFolder() {
        fun tree(grid: String, n: Int = 14, more: String = "") = JSONObject("""{"fold":{"ink":"#ffffff","bg":"#16181e","key":"M6 10H18V20H6Z","l":[${(1..n).joinToString(",") { """{"t":"tel","v":"$it","n":"איש $it","c":"#${"%02x".format(it * 16)}66cc"}""" }}],"grid":{"i":0.9,"a":1,"t":1,"as":"full","all":1,$grid}$more}}""")
        // how far the home screen saw the finger go before the list took it
        var saw = 0f
        fun view(t: JSONObject, w: Int, h: Int): android.widget.FrameLayout {
            val f = Folder(context, "v1", t.getJSONObject("fold"), 10) { android.graphics.Typeface.DEFAULT }
            val v = Rows.of(t)!!.views(context, f, listOf(Room(0f to 0f, w.toFloat(), h.toFloat())), 1f, 400 * 900, f.ink, Widgets.press(context, "FOLDER", "v1")!!, Way.list(context, "v1", false)).single().second
            // as the phone gets it, after it went from one process to another
            val far = android.os.Parcel.obtain().run { v.writeToParcel(this, 0); setDataPosition(0); android.widget.RemoteViews.CREATOR.createFromParcel(this) }
            val box = object : android.appwidget.AppWidgetHostView(context) { var x0 = 0f; override fun onInterceptTouchEvent(e: android.view.MotionEvent): Boolean { if (e.action == 0) { x0 = e.x; saw = 0f } else saw = maxOf(saw, kotlin.math.abs(e.x - x0)); return false } }; box.addView(far.apply(context, box))
            fun exactly(n: Int) = View.MeasureSpec.makeMeasureSpec(n, View.MeasureSpec.EXACTLY)
            // a list takes a finger only while it is in a window
            Robolectric.buildActivity(android.app.Activity::class.java).setup().get().setContentView(box, android.view.ViewGroup.LayoutParams(w, h)); org.robolectric.shadows.ShadowLooper.idleMainLooper()
            box.measure(exactly(w), exactly(h)); box.layout(0, 0, w, h); return box
        }
        /** The things that are seen, by name: the middle and the size of each on the screen. */
        fun seen(box: android.widget.FrameLayout): Map<String, RectF> {
            val out = LinkedHashMap<String, RectF>()
            fun walk(q: View, m: android.graphics.Matrix) {
                val k = android.graphics.Matrix(q.matrix).apply { postTranslate(q.left.toFloat(), q.top.toFloat()); postConcat(m) }
                if (q.visibility != View.VISIBLE) return
                if (q is android.widget.ImageView && q.foreground != null) out[q.contentDescription.toString()] = RectF(0f, 0f, q.width.toFloat(), q.height.toFloat()).also { k.mapRect(it) }
                else if (q is android.view.ViewGroup) for (i in 0 until q.childCount) walk(q.getChildAt(i), k)
            }
            walk(box, android.graphics.Matrix()); return out
        }
        fun near(what: String, x: Float, y: Float, r: RectF?) = assertTrue("$what $r", r != null && kotlin.math.abs(r.centerX() - x) < 1.5f && kotlin.math.abs(r.centerY() - y) < 1.5f)
        fun finger(box: View, x: Float, y: Float, dx: Float, dy: Float) { val t = android.os.SystemClock.uptimeMillis(); for (i in 0..11) android.view.MotionEvent.obtain(t, t + i * 16, if (i == 0) 0 else if (i == 11) 1 else 2, x + dx * minOf(i, 10) / 10, y + dy * minOf(i, 10) / 10, 0).let { box.dispatchTouchEvent(it); it.recycle() } }
        fun look(box: View, name: String) { System.getenv("widgetOut")?.let { o -> File(o).mkdirs(); Bitmap.createBitmap(box.width, box.height, Bitmap.Config.ARGB_8888).also { b -> android.graphics.Canvas(b).let { c -> c.drawColor(0xff4a5a8a.toInt()); box.draw(c) }; File(o, "void-$name.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) } } } }
        /** What the last touch opened, on its way through Way. */
        fun opened(): Intent? = shadowOf(RuntimeEnvironment.getApplication()).run { broadcastIntents.lastOrNull { it.component?.className == Way::class.java.name }?.let { Way().onReceive(context, it) }; clearBroadcastIntents(); nextStartedActivity }
        val down = view(tree(""""dir":"y","c":4"""), 368, 180); look(down, "down")
        // two rows of 90, four cells of 92
        seen(down).let { near("the first at the right", 322f, 45f, it["איש 1"]); near("the fourth at the left", 46f, 45f, it["איש 4"]); near("and then the next line", 322f, 135f, it["איש 5"]); assertEquals(8, it.size) }
        finger(down, 180f, 150f, 0f, -120f); seen(down).let { assertTrue("$it", it.size in 8..12 && "איש 12" in it && it.getValue("איש 5").centerY() < 60) }
        // as many rows as were asked for
        seen(view(tree(""""dir":"y","c":4,"r":3"""), 368, 255)).let { assertEquals(12, it.size); near("the third of three", 322f, 212.5f, it["איש 9"]) }
        // sideways in the same order, a screen after a screen: the finger goes right and what is further left comes
        val side = view(tree(""""dir":"x","c":4,"r":2"""), 368, 200); look(side, "side")
        seen(side).let { near("the first", 322f, 50f, it["איש 1"]); near("beside it the second", 230f, 50f, it["איש 2"]); near("under it the fifth", 322f, 150f, it["איש 5"]); assertEquals(8, it.size); assertTrue("upright", it.getValue("איש 1").let { r -> r.height() > r.width() }) }
        finger(side, 60f, 100f, 200f, 0f); look(side, "side2"); seen(side).let { assertTrue("$it", "איש 9" in it && "איש 13" in it && it.getValue("איש 3").centerX() > 240) }
        // however large the list itself is, the same is seen
        for (k in listOf(".75", ".95", "2", "4")) seen(view(tree(""""dir":"x","c":4,"r":2,"h":1,"k":$k"""), 368, 200)).let { near("the first of a larger list", 322f, 50f, it["איש 1"]); near("and the fifth", 322f, 150f, it["איש 5"]) }
        // another hold on the list that stands there already: the home screen dresses it again, and nothing of the one before is left
        fun sent(k: String) = tree(""""dir":"x","c":4,"r":2,"h":1,"k":$k""").let { t -> Rows.of(t)!!.views(context, Folder(context, "v1", t.getJSONObject("fold"), 10) { android.graphics.Typeface.DEFAULT }, listOf(Room(0f to 0f, 368f, 200f)), 1f, 400 * 900, -1, Widgets.press(context, "FOLDER", "v1")!!, Way.list(context, "v1", false)).single().second }
        for ((a, b) in listOf("4" to "3", "1.3" to ".95")) { val box = view(tree(""""dir":"x","c":4,"r":2,"h":1,"k":$a"""), 368, 200); sent(b).reapply(context, box.getChildAt(0)); org.robolectric.shadows.ShadowLooper.idleMainLooper()
            box.measure(View.MeasureSpec.makeMeasureSpec(368, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(200, View.MeasureSpec.EXACTLY)); box.layout(0, 0, 368, 200); seen(box).let { near("from $a to $b", 322f, 50f, it["איש 1"]); assertEquals(91.4f, it.getValue("איש 1").height(), 4f) } }
        // and one that is not larger waits until the home screen saw the finger go 8 dp
        fun soft(dx: Float) = view(tree(""""dir":"x","c":4,"r":2,"h":2,"k":0.95"""), 368, 200).also { finger(it, 60f, 100f, dx, 0f) }.let { seen(it).getValue("איש 1").centerX() }
        assertEquals("a finger that rests", 322f, soft(7.5f), 1f); assertTrue("one that goes", soft(30f) > 330f); assertTrue("$saw", saw > 8)
        finger(view(tree(""""dir":"x","c":4,"r":2,"h":5,"k":3"""), 368, 200), 60f, 100f, 30f, 0f); assertTrue("$saw", saw < 8)
        // three in two rows in a small place, 167 x 83 dp: always six of them, larger without names, and brought together in the middle
        for (d in listOf("x", "y")) {
            fun small(more: String) = view(tree(""""dir":"$d","c":3,"r":2,$more"""), 167, 83).also { look(it, "small-$d-${more.filter(Char::isLetterOrDigit)}") }.let { seen(it) }
            small(""""i":1""").let { assertEquals(6, it.size); assertEquals(28.9f + 10.8f + 4, it.getValue("איש 1").height(), 1.5f); near("the first", 139.2f, 20.75f, it["איש 1"]); near("the fourth", 139.2f, 62.25f, it["איש 4"]) }
            small(""""i":1,"t":0""").let { assertEquals(6, it.size); assertEquals(38.2f + 4, it.getValue("איש 1").height(), 1.5f) }
            small(""""i":0.7,"t":0,"a":0""").let { assertTrue("the next ones begin where the list ends $it", it.filterKeys { n -> n.substring(4).toInt() > 6 }.values.all { r -> r.centerX() < 83.5f - 48 || r.centerY() > 41.5f + 32 }); near("near the middle", 83.5f + 29.4f, 41.5f - 14.3f, it["איש 1"]); near("on the other side of it", 83.5f - 29.4f, 41.5f + 14.3f, it["איש 6"]) }
        }
        val ltr = view(tree(""""dir":"x","c":4,"r":2""", more = ""","rtl":false"""), 368, 200); look(ltr, "ltr")
        seen(ltr).let { near("from the left", 46f, 50f, it["איש 1"]); near("the fifth under it", 46f, 150f, it["איש 5"]) }
        finger(ltr, 300f, 100f, -200f, 0f); assertTrue("איש 9" in seen(ltr))
        // the side it begins on is that of the phone, whatever language it is written in
        seen(view(tree(""""dir":"x","c":4,"r":2,"rtl":false"""), 368, 200)).let { near("the first at the left", 46f, 50f, it["איש 1"]) }; seen(view(tree(""""dir":"y","c":4,"r":2,"rtl":false"""), 368, 200)).let { near("the second beside it", 138f, 50f, it["איש 2"]) }
        // however many there are, the first screen has no hole in it while there is something further on
        for (c in 1..5) for (r in 1..4) for (n in 1..40) for (d in listOf("x", "y")) Rows(JSONObject("""{"dir":"$d","c":$c,"r":$r}""")).lines(n).let { l ->
            assertEquals((0 until n).toList(), l.flatten().filter { it >= 0 }.sorted())
            if (n >= c * r) assertEquals("$d $c $r $n", (0 until c * r).toList(), l.take(if (d == "x") c else r).flatten().sorted())
        }
        // a touch on a thing goes to it, and one beside it opens the whole folder
        while (opened() != null); val still = view(tree(""""dir":"y","c":4"""), 368, 180); val (x, y) = seen(still).getValue("איש 6").let { it.centerX() to it.centerY() }
        finger(still, x, y, 0f, 0f); org.robolectric.shadows.ShadowLooper.idleMainLooper(); assertEquals("tel:6", opened()?.dataString)
        finger(side, 1f, 100f, 0f, 0f); org.robolectric.shadows.ShadowLooper.idleMainLooper(); opened()!!.let { assertTrue(it.component!!.className.endsWith("FolderActivity")) }
        // little inside: it stands in the middle of a strip, a lock hides what is inside, and an empty one has a plus
        near("a strip", 322f, 50f, seen(view(tree(""""dir":"y","c":4,"r":1""", 3), 368, 100))["איש 1"])
        assertEquals(1, seen(view(tree(""""dir":"y","c":4""", more = ""","lock":1"""), 368, 180)).size); assertEquals(1, seen(view(tree(""""dir":"x","c":4""", 0), 368, 180)).size)
        look(view(tree(""""dir":"y","c":5,"as":"ink""""), 368, 180), "ink")
    }

    /** The list of the invisible folder fills its widget, or the middle of it, also where a dp is more than one pixel. */
    @Test
    @Config(qualifiers = "w412dp-h915dp-xhdpi")
    fun invisibleFolderOnADenseScreen() {
        fun list(grid: String): Pair<View, View> {
            val t = JSONObject("""{"fold":{"ink":"#ffffff","bg":"#16181e","key":"M6 10H18V20H6Z","l":[${(1..8).joinToString(",") { """{"t":"tel","v":"$it","n":"איש $it","c":"#3366cc"}""" }}],"grid":{"c":3,"r":2,"t":1,"as":"full","all":1,$grid}}}""")
            val v = Rows.of(t)!!.views(context, Folder(context, "v1", t.getJSONObject("fold"), 10) { android.graphics.Typeface.DEFAULT }, listOf(Room(0f to 0f, 167f, 83f)), 2f, 800 * 1800, -1, Widgets.press(context, "FOLDER", "v1")!!, Way.list(context, "v1", false)).single().second
            val box = android.appwidget.AppWidgetHostView(context); box.addView(v.apply(context, box))
            Robolectric.buildActivity(android.app.Activity::class.java).setup().get().setContentView(box, android.view.ViewGroup.LayoutParams(334, 166)); org.robolectric.shadows.ShadowLooper.idleMainLooper()
            val list: View = box.findViewById(com.ohav.pixelforge.R.id.list)
            repeat(2) { list.requestLayout(); box.measure(View.MeasureSpec.makeMeasureSpec(334, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(166, View.MeasureSpec.EXACTLY)); box.layout(0, 0, 334, 166); org.robolectric.shadows.ShadowLooper.idleMainLooper() }
            return box to list
        }
        list(""""dir":"y","i":1,"a":1""").second.let { assertEquals(334 to 166, it.width to it.height); assertEquals(83f, (it as android.view.ViewGroup).getChildAt(0).height.toFloat(), 1f) }
        list(""""dir":"y","i":0.6,"a":0""").second.let { assertTrue("${it.width} ${it.height}", it.width in 200..300 && it.height in 90..150 && kotlin.math.abs(it.left * 2 + it.width - 334) < 3) }
        list(""""dir":"x","i":1,"a":1,"h":5,"k":3""").second.let { assertEquals(166f * 3, it.width.toFloat(), 3f); assertEquals(334f * 3, it.height.toFloat(), 3f) }
    }

    /** What a person wrote: ticks, days in a row, countdowns, and who wins when both the studio and the home screen changed it. */
    @Test
    fun pages() {
        val day = java.time.LocalDate.of(2026, 10, 10); val t = day.toEpochDay().toInt()
        fun page(j: String) = Page(context, "p1", JSONObject("{$j}"), day)
        fun shown(p: Page) = p.shown.joinToString(",") { it.id + if (it.done) "1" else "0" }
        val l = """"kind":"todo","l":[{"i":"a","t":"A","d":${t - 1}},{"i":"b","t":"B","d":$t},{"i":"c","t":"C"}]"""
        assertEquals(listOf("c0,a1,b1", "c0,b1", "a0,c0,b1"), listOf("", "clear", "daily").map { shown(page(l + ""","after":"$it"""")) })
        val h = page(""""kind":"habit","l":[{"i":"h","t":"H","on":[${t - 1},${t - 2},${t - 4}]}]""")
        assertEquals(listOf(2.0, 3.0, 0.0, 1.0, 0.0), listOf(h.num("run", 0), h.num("wk", 0), h.num("dn", 0), h.num("hit", 1), h.num("hit", 3)))
        fun left(more: String) = page(""""kind":"count"$more""").let { it.num("left")!!.toInt() to it.text("cs", true) }
        assertEquals(listOf(83 to "עוד 83 ימים", 1 to "מחר", 0 to "היום", -3 to "לפני 3 ימים"), listOf(left(""), left(""","to":${t + 1}"""), left(""","to":$t"""), left(""","to":${t - 3}""")))
        assertEquals(362, left(""","to":${t - 3},"y":1""").first)
        assertEquals("28 בפברואר", page(""""kind":"count","y":1,"to":${java.time.LocalDate.of(2024, 2, 29).toEpochDay()}""").text("cdt", true))
        // the home screen ticks and writes; the studio sees it, and wins again once it is the later one
        val dir = Widgets.home(context, "p1").apply { mkdirs() }
        fun tree(v: Long) = JSONObject("""{"w":400,"h":200,"back":"#ffffff","open":"PAGE","page":{"v":$v,"kind":"todo","l":[{"i":"a","t":"A"},{"i":"b","t":"B"}]},"nodes":[{"k":"vf","n":"pn","kids":[{"k":"vz","x":0,"y":"50*i","w":"W","h":50,"i":"i"}]}]}""").also { File(dir, "tree.json").writeText(it.toString()) }
        fun scene(j: JSONObject) = Scene(context, dir, j, Now(context, true, day.atTime(10, 8))).apply { draw(1f) }
        assertEquals(listOf("TICK:a" to 0f, "TICK:b" to 50f), scene(tree(5)).taps.map { (r, a) -> a to r.top })
        Page.tick(context, dir, "a", t)
        assertEquals("b0,a1", shown(scene(tree(5)).page!!))
        assertEquals(listOf("TICK:b", "TICK:a"), scene(tree(5)).taps.map { it.second })
        Page.edit(context, dir, t) { j -> Page.line(j, "b")!!.put("t", "Bread") }
        val kept = Page.kept(context, "p1", tree(5).getJSONObject("page"))!!
        assertTrue(!kept.has("kind") && kept.getJSONArray("l").getJSONObject(1).getString("t") == "Bread" && kept.getLong("v") > 5)
        assertEquals("a0,b0", shown(scene(tree(Long.MAX_VALUE)).page!!))
        Page.tick(context, dir, "a", t)
        Page.forget(context, listOf("other"))
        assertEquals(null, Page.kept(context, "p1", tree(5).getJSONObject("page")))
    }

    /** The open page over the home screen, once for every design that was baked, with a line written into it: widgetOut/open-<name>.png. */
    @Test
    @Config(qualifiers = "w412dp-h915dp-xhdpi")
    fun openPages() {
        val input = System.getProperty("widgetIn").orEmpty().ifEmpty { return }
        val out = File(System.getProperty("widgetOut")!!).apply { mkdirs() }
        for (d in File(input).listFiles()!!.filter { it.name.startsWith("square") && !it.name.contains('@') }.sorted()) {
            if (JSONObject(File(d, "tree.json").readText()).optJSONObject("page")?.optString("kind") in listOf(null, "count")) continue
            val key = d.name.filter { it.isLetter() }
            d.copyRecursively(Widgets.home(context, key).apply { mkdirs() }, overwrite = true)
            val go = Intent(context, PageActivity::class.java).putExtra("key", key)
            go.sourceBounds = android.graphics.Rect(60, 900, 400, 1240)
            val a = Robolectric.buildActivity(PageActivity::class.java, go).setup().get()
            org.robolectric.shadows.ShadowLooper.idleMainLooper(2, java.util.concurrent.TimeUnit.SECONDS)
            val v = a.window.decorView
            val add = all(v).filterIsInstance<android.widget.EditText>().firstOrNull { it.hint?.contains("חדש") == true }
            all(v).firstOrNull { it.contentDescription == "לשלוח את הטפסים" }?.performClick()
            add?.let { it.setText("לקנות מתנה"); it.onEditorAction(android.view.inputmethod.EditorInfo.IME_ACTION_NEXT) }
            org.robolectric.shadows.ShadowLooper.idleMainLooper(2, java.util.concurrent.TimeUnit.SECONDS)
            val b = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)
            android.graphics.Canvas(b).apply { drawColor(0xff6a7f9c.toInt()) }.let { v.draw(it) }
            File(out, "open-${d.name}.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
            if (add != null) assertTrue(d.name, Page.kept(context, key, JSONObject(File(d, "tree.json").readText()).getJSONObject("page"))!!.toString().contains("לקנות מתנה") && add.text.isEmpty())
            // words that were typed and never confirmed are kept too, whichever way the person leaves
            if (add != null) { add.setText("בלי אנטר"); (a as android.app.Activity).onBackPressed(); org.robolectric.shadows.ShadowLooper.idleMainLooper(2, java.util.concurrent.TimeUnit.SECONDS); assertTrue(d.name, Page.kept(context, key, JSONObject(File(d, "tree.json").readText()).getJSONObject("page"))!!.toString().contains("בלי אנטר")) }
        }
    }
    private fun all(v: View): List<View> = listOf(v) + if (v is android.view.ViewGroup) (0 until v.childCount).flatMap { all(v.getChildAt(it)) } else emptyList()

    /** The open folder over the home screen, once for every folder that was baked: widgetOut/open-<name>.png. */
    @Test
    @Config(qualifiers = "w412dp-h915dp-xhdpi")
    fun openFolders() {
        val input = System.getProperty("widgetIn").orEmpty().ifEmpty { return }
        answers()
        val out = File(System.getProperty("widgetOut")!!).apply { mkdirs() }
        for (d in File(input).listFiles()!!.filter { it.name.startsWith("square") && !it.name.contains('@') }.sorted()) {
            val fold = JSONObject(File(d, "tree.json").readText())
            if (!fold.has("fold")) continue
            d.copyRecursively(Widgets.home(context, d.name.filter { it.isLetter() }).apply { mkdirs() }, overwrite = true)
            val go = Intent(context, FolderActivity::class.java).putExtra("key", d.name.filter { it.isLetter() })
            go.sourceBounds = android.graphics.Rect(60, 900, 400, 1240)
            val a = Robolectric.buildActivity(FolderActivity::class.java, go).setup().get()
            org.robolectric.shadows.ShadowLooper.idleMainLooper(2, java.util.concurrent.TimeUnit.SECONDS)
            val v = a.window.decorView
            val b = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)
            android.graphics.Canvas(b).apply { drawColor(0xff6a7f9c.toInt()) }.let { v.draw(it) }
            File(out, "open-${d.name}.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
            a.finish()
        }
    }

    /** A finger on a widget that lies over the clock of the wallpaper is told to it, and the turn of the minute is not. */
    @Test fun aFingerOnAWidgetIsKnown() {
        val f = File(context.filesDir, "wall/took"); f.parentFile!!.mkdirs(); f.delete()
        WidgetTick().onReceive(context, Intent(context, WidgetTick::class.java)); assertTrue(!f.exists() && !com.ohav.pixelforge.wall.Wall.taken(context, 1100))
        for (i in listOf(Intent("NONE"), Intent("SOUND").putExtra("flip", true), Intent("x").putExtra("key", "a").putExtra("tick", "0"))) { f.delete(); WidgetTick().onReceive(context, i); assertTrue("$i", com.ohav.pixelforge.wall.Wall.taken(context, 1100)) }
        f.setLastModified(System.currentTimeMillis() - 5000); assertTrue(!com.ohav.pixelforge.wall.Wall.taken(context, 1100))
    }

    /** What stands out of a wall throws its shadow away from the sun, a hole in it shows the wall, and a finger finds it once although it is drawn twice. */
    @Test fun matter() {
        val rise = 360.0; val set = 1080.0; val dawn = Matter.Sun.at(380.0, rise, set); val noon = Matter.Sun.at(720.0, rise, set); val dusk = Matter.Sun.at(1060.0, rise, set); val night = Matter.Sun.at(1300.0, rise, set)
        assertTrue(dawn.dx > .9f && dusk.dx < -.9f && kotlin.math.abs(noon.dx) < .05f); assertTrue(noon.len < dawn.len / 2); assertEquals(1f, night.moon, 0f); assertEquals(0f, noon.moon, 0f); assertEquals(dawn, Matter.Sun.at(389.0, rise, set))
        fun scene(h: Int) = Scene(context, File("m1"), JSONObject("""{"w":300,"h":200,"back":"#ffffff","open":"FOLDER","fold":{"kind":"keys","name":"n","l":[{"t":"act","v":"TORCH","n":"a"}],"how":{}},"nodes":[
            {"k":"vx","m":"shade","c":["#d98f6c","#7c3a3a"],"v":[0.8],"kids":[{"k":"vr","x":120,"y":60,"w":60,"h":60,"r":0,"f":"#000000"},{"k":"vo","x":150,"y":90,"r":12,"f":"#000000","cut":1},{"k":"vq","i":0,"t":"act","x":0,"y":0,"w":50,"h":50}]},{"k":"vq","i":0,"t":"act","x":0,"y":0,"w":50,"h":50}]}"""), Now(context, true, LocalDateTime.of(2026, 10, 10, h, 8)))
        fun light(p: Int) = Color.red(p) + Color.green(p) + Color.blue(p)
        val day = scene(12); val b = day.draw(1f); val wall = light(b.getPixel(20, 180)); val top = light(b.getPixel(130, 70)); val under = light(b.getPixel(150, 126)); assertTrue("$top $wall $under", top > wall + 60 && under < wall - 60)
        assertTrue("the hole", light(b.getPixel(150, 96)) < top - 60); assertTrue("one place for one finger: ${day.taps}", day.taps.size <= 1)
        val m = scene(7).draw(1f); val e = scene(17).draw(1f); assertTrue("in the morning it falls to the right", light(m.getPixel(186, 100)) < light(e.getPixel(186, 100)) - 60 && light(e.getPixel(114, 100)) < light(m.getPixel(114, 100)) - 60)
        assertTrue("the same moment looks the same", scene(12).draw(1f).sameAs(b))
    }

    @Test
    fun pictures() {
        calendar()
        device()
        answers()
        Torch.burns = true
        alarm(10, 17, 45)
        hear()
        val input = System.getProperty("widgetIn").orEmpty().ifEmpty { return }
        val out = File(System.getProperty("widgetOut")!!).apply { mkdirs() }
        val at0 = LocalDateTime.parse(System.getProperty("widgetAt").orEmpty().ifEmpty { "2026-10-10T13:47" })
        File(input).resolveSibling("sky.json").takeIf { it.exists() }?.let { context.getSharedPreferences("weather", Context.MODE_PRIVATE).edit().putString("sky", it.readText()).commit() }
        for (d in File(input).listFiles()!!.sorted()) {
            val tree = JSONObject(File(d, "tree.json").readText())
            if (tree.has("song")) play(tree.getInt("song"))
            val at = System.nanoTime()
            val b = Scene(context, d, tree, Now(context, true, at0), d.name.substringAfter('@', "0").toFloat()).draw(tree.getDouble("k").toFloat())
            println("${d.name} ${(System.nanoTime() - at) / 1_000_000} ms ${b.width}x${b.height}")
            File(out, d.name + ".png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }
}
