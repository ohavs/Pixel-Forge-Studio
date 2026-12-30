package com.ohav.pixelforge.wall

import android.app.Application
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import java.io.File
import kotlin.math.abs

/** The wallpapers, drawn by the code of the phone. With widgetOut it also leaves pictures: wall-<minute of the day>.png, the clock on its way up, and everything that specs.json there asks for. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class PaperPictureTest {
    private val app = RuntimeEnvironment.getApplication()
    private fun spec(vararg more: Pair<String, Any>) = JSONObject(Paper.FIRST).apply { more.forEach { put(it.first, it.second) } }
    private fun paper(q: JSONObject, w: Int, h: Int) = Paper(app, q, w, h, hard = false)
    private fun draw(p: Paper, w: Int, h: Int, now: Int, face: Paper.Face?, pan: Float = 0f, out: Paper.Out? = null, dip: Float = 0f) = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).also { p.draw(Canvas(it), now.toFloat(), 390, 1010, pan, face, o = out, dip = dip) }
    private fun face(now: Int, two: Boolean = false, at: (Int) -> Float = { 1f }) = Paper.Face((if (two) "%02d\n%02d" else "%d:%02d").format(now / 60, now % 60), "יום שלישי, 29 בדצמבר", 1f, at = at)

    @Test fun mountainStandsBeforeTheClock() {
        val p = paper(spec(), 720, 1560)
        val bare = draw(p, 720, 1560, 642, null); val full = draw(p, 720, 1560, 642, face(642)); val low = draw(p, 720, 1560, 642, face(642) { 0f })
        fun changed(b: Bitmap, y: IntRange) = y.sumOf { r -> (0 until 720 step 3).count { b.getPixel(it, r) != bare.getPixel(it, r) } }
        assertTrue("the digits are seen in the sky", changed(full, 640..800) > 5000)
        assertEquals("and nowhere on the mountain", 0, changed(full, 1015..1559))
        assertEquals("before they rise only the date is there", 0, changed(low, 660..1559))
        val front = draw(paper(spec("z" to 1), 720, 1560), 720, 1560, 642, face(642)); assertTrue("in front of it nothing is hidden", changed(front, 640..900) > changed(full, 640..900))
        assertEquals("without a clock there is nothing to draw", 0, changed(draw(paper(spec("clock" to 0), 720, 1560), 720, 1560, 642, face(642)), 0..1559))
    }

    /** Digits are never stretched: they are as wide for their height as their font made them, on one line and on two. */
    @Test fun digitsKeepTheirShape() {
        for (two in listOf(false, true)) {
            val q = spec("z" to 1, "date" to 0, "c" to "#ff00ff", "day" to 0, "l" to if (two) 2 else 1, "s" to if (two) .5 else .87, "y" to .4)
            val b = draw(paper(q, 720, 1560), 720, 1560, 0, Paper.Face(if (two) "00\n00" else "0:00", "", 1f) { 1f })
            fun pink(x: Int, y: Int) = b.getPixel(x, y).let { Color.red(it) > 200 && Color.green(it) < 60 && Color.blue(it) > 200 }
            val ys = (0 until 1560).filter { y -> (0 until 720).any { pink(it, y) } }; val xs = (0 until 720).filter { x -> ys.any { pink(x, it) } }
            val last = xs.last(); val first = xs.last { it < last && !xs.contains(it - 1) }; val high = if (two) ys.last { !ys.contains(it - 1) }.let { ys.last() - it + 1 } else ys.size
            val zero = android.graphics.Rect(); android.graphics.Paint().apply { typeface = com.ohav.pixelforge.widget.Scene.face(app, "heebo9"); textSize = 1000f }.getTextBounds("0", 0, 1, zero)
            assertEquals("$two", zero.width() / zero.height().toFloat(), (last - first + 1) / high.toFloat(), .02f)
        }
    }

    /** The phone opens: the clock of the lock screen turns into that of the home screen, without a jump at either end. */
    /** A touch finds what is drawn there: where the picture changes when the clock is on, there is the clock. */
    @Test fun aTouchFindsTheClock() {
        for ((w, h) in listOf(720 to 1560, 720 to 1280, 1200 to 700)) for (two in listOf(false, true)) for (y in listOf(.35, .5)) {
            val p = paper(spec("day" to 0, "z" to 1, "shade" to 0, "y" to y, "s" to .6, "l" to if (two) 2 else 1, "date" to 1), w, h); val text = if (two) "10\n42" else "10:42"
            val bare = draw(p, w, h, 642, null, .5f); val b = draw(p, w, h, 642, Paper.Face(text, "יום שלישי, 30 בדצמבר", 1f) { 1f }, .5f)
            val l = (0 until h step 3).flatMap { r -> (0 until w step 3).filter { b.getPixel(it, r) != bare.getPixel(it, r) }.map { it to r } }
            val said = l.groupBy { (x, r) -> p.part(x.toFloat(), r.toFloat(), text, "יום שלישי, 30 בדצמבר", .5f) }
            assertEquals("$w×$h two $two at $y: ${said.mapValues { it.value.size }}", setOf("time", "day"), said.keys); assertTrue(said.getValue("day").maxOf { it.second } < said.getValue("time").minOf { it.second })
            assertEquals(null, p.part(w * .5f, h * .97f, text, "", .5f)); assertEquals(null, p.part(w * .02f, l.maxOf { it.second }.toFloat(), text, "", .5f))
        }
        assertTrue(paper(spec(), 90, 195).hears); assertFalse(paper(spec("deaf" to 1), 90, 195).hears); assertFalse(paper(spec("clock" to 0), 90, 195).hears)
    }

    @Test fun oneClockTurnsIntoTheOther() {
        val home = paper(spec("day" to 0), 360, 780); val lock = paper(spec("day" to 0, "y" to .2, "s" to .6, "c" to "#ffd23c"), 360, 780); val near = paper(spec("day" to 0, "y" to .49, "c" to "#ffd23c"), 360, 780)
        assertEquals(Paper.Way.WAVE, home.after(paper(spec("day" to 0), 360, 780))); assertEquals(Paper.Way.WAVE, home.after(near)); assertEquals(Paper.Way.GO, home.after(lock))
        for (o in listOf(null, paper(spec("day" to 0, "f" to "geist6"), 360, 780), paper(spec("day" to 0, "l" to 2), 360, 780), paper(spec("day" to 0, "clock" to 0), 360, 780), paper(spec("day" to 0, "warm" to .5), 360, 780))) assertEquals(Paper.Way.FADE, home.after(o))
        fun on(from: Paper?, come: Float, at: Float = 1f) = draw(home, 360, 780, 642, Paper.Face("10:42", "יום שלישי", 1f, from, { come }) { at })
        fun far(a: Bitmap, b: Bitmap) = (0 until 360 step 2).sumOf { x -> (0 until 780 step 2).count { y -> listOf(Color::red, Color::green, Color::blue).sumOf { abs(it(a.getPixel(x, y)) - it(b.getPixel(x, y))) } > 90 } }
        val start = draw(lock, 360, 780, 642, Paper.Face("10:42", "יום שלישי", 1f) { 1f }); val end = on(null, 1f)
        far(on(lock, 0f), start).let { assertTrue("it leaves from where it stood: $it", it < 60) }; assertTrue("comes to its own place", far(on(lock, 1f), end) < 20)
        val half = on(lock, .5f); (far(half, start) to far(half, end)).let { assertTrue("and on the way it is in neither: $it", it.first > 1500 && it.second > 1500) }; assertTrue(far(on(near, 0f), draw(near, 360, 780, 642, Paper.Face("10:42", "יום שלישי", 1f) { 1f })) < 60)
        assertTrue("deep behind the landscape nothing is seen of it", far(on(near, 1f, .001f), draw(home, 360, 780, 642, Paper.Face("10:42", "יום שלישי", 1f) { 0f })) < 20)
    }

    /** The pieces of the lock screen: each is drawn where it was put and nowhere else, and is found there by a finger. */
    @Test fun piecesStandWhereTheyWerePut() {
        val sign = "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0 -20Z"; val say = Bits.Say("7:30", "ד׳", "30", "יום רביעי, 30 בדצמבר", 82); val w = 720; val h = 1560
        fun bit(k: String, x: Double, y: Double, vararg more: Pair<String, Any>) = JSONObject().put("k", k).put("x", x).put("y", y).put("s", 1).put("p", 2).put("d", sign).put("t", "הקלטה").put("r", 1).apply { more.forEach { put(it.first, it.second) } }
        fun drawn(p: Paper, q: Bits.Shown?) = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).also { p.draw(Canvas(it), 642f, 390, 1010, 0f, null, q) }
        fun where(p: Paper): IntArray { val a = drawn(p, null); val b = drawn(p, Bits.Shown(say)); val l = (0 until h step 2).flatMap { y -> (0 until w step 2).filter { a.getPixel(it, y) != b.getPixel(it, y) }.map { it to y } }; return intArrayOf(l.minOf { it.first }, l.minOf { it.second }, l.maxOf { it.first }, l.maxOf { it.second }) }
        for (k in listOf("mic", "alarm", "day", "watch")) for (wide in 0..1) for ((x, y) in listOf(.5 to .7, .2 to .3)) {
            val p = paper(spec("day" to 0, "bits" to JSONArray().put(bit(k, x, y, "w" to wide))), w, h); val r = where(p); val cx = (r[0] + r[2]) / 2f; val cy = (r[1] + r[3]) / 2f
            assertTrue("$k $wide at $x, $y: ${r.toList()}", abs(cx - x * w) < 4 && abs(cy - y * h) < 4); assertTrue("$k $wide: ${r.toList()}", if (wide == 1) r[2] - r[0] > (r[3] - r[1]) * 1.3 else abs((r[2] - r[0]) - (r[3] - r[1])) <= 4)
            assertEquals(k, p.bit(cx, cy, say)); assertEquals(k, p.bit(r[0] + 2f, cy, say)); assertEquals("not above it", null, p.bit(cx, cy - 90, say)); assertEquals("not beside it", null, p.bit(cx, h - 40f, say))
        }
        val row = paper(spec("bits" to JSONArray().put(bit("mic", .8, .7)).put(bit("alarm", .5, .3, "w" to 1))), w, h).spots(say); assertEquals(listOf("mic", "alarm"), row.map { it.k }); assertTrue("a window for a finger stands over its piece", row.all { q -> val (x, y) = if (q.k == "mic") .8f to .7f else .5f to .3f; abs(q.at.centerX() - x * w) < 2 && abs(q.at.centerY() - y * h) < 2 && q.at.width() >= 88 * w / 720f - 1 }); assertEquals(listOf("הקלטה", "הקלטה, 7:30"), row.map { it.said })
        val two = paper(spec("bits" to JSONArray().put(bit("mic", .4, .7)).put(bit("alarm", .52, .7))), w, h); assertEquals("of two that touch, the nearer", "mic", two.bit(.45f * w, .7f * h, say)); assertEquals("alarm", two.bit(.48f * w, .7f * h, say))
        assertEquals("without them nothing is there", null, paper(spec(), w, h).bit(360f, 1000f, say)); assertEquals("a broken one takes nothing with it", "mic", paper(spec("bits" to JSONArray().put(JSONObject()).put(bit("mic", .5, .7))), w, h).bit(360f, .7f * h, say))
    }

    /** As the studio sends them (pieces.json is what BITS.spec() gave): signs of two families, a calendar with the number of the day, a light, the weather, and an app in three ways. */
    @Test fun piecesOfTheStudio() {
        val all = JSONObject(javaClass.getResource("/pieces.json")!!.readText()); val w = 720; val h = 1560; val sheet = Bitmap.createBitmap(w * 4, 900, Bitmap.Config.ARGB_8888)
        fun say(lit: Boolean = false, sky: Bits.Air? = Bits.Air("rain", 14, 17, 9), alarm: String = "7:00") = Bits.Say(alarm, "ד׳", "30", "", 64, week = "יום רביעי", lit = lit, sky = sky)
        fun wide(l: JSONArray) = JSONArray(l.toString()).also { for (i in 0 until it.length()) it.getJSONObject(i).put("w", 1).put("s", 1).put("x", .5).put("y", .22 + i * .055) }
        fun drawn(l: JSONArray?, s: Bits.Say) = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).also { val p = paper(if (l == null) spec("day" to 0) else spec("day" to 0, "bits" to l), w, h); p.draw(Canvas(it), 642f, 390, 1010, 0f, null, Bits.Shown(s)) }
        val l = all.getJSONArray("l"); val d = all.getJSONArray("d"); val pics = listOf(drawn(l, say()), drawn(d, say(lit = true, sky = null)), drawn(wide(l), say()), drawn(wide(d), say(alarm = "")))
        for ((i, b) in pics.withIndex()) Canvas(sheet).drawBitmap(Bitmap.createBitmap(b, 0, 300, w, 900), w * i.toFloat(), 0f, null)
        File("build/pictures").apply { mkdirs() }.resolve("pieces.png").outputStream().use { sheet.compress(Bitmap.CompressFormat.PNG, 100, it) }
        val bare = drawn(null, say())
        for (i in 0 until l.length()) { val q = l.getJSONObject(i); val x = ((.1 * 0 + q.getDouble("x")) * w).toInt(); val y = (q.getDouble("y") * h).toInt()
            val n = (-30..30 step 2).sumOf { dx -> (-30..30 step 2).count { dy -> val a = pics[0].getPixel(x + dx, y + dy); val b = bare.getPixel(x + dx, y + dy); abs(Color.red(a) - Color.red(b)) > 60 } }; assertTrue("${q.getString("k")} shows something: $n", n > 40) }
        val t = l.getJSONObject(4); val yellow = pics[1].getPixel((t.getDouble("x") * w).toInt() + 50, (t.getDouble("y") * h).toInt()); assertTrue("a light that burns is yellow: ${Integer.toHexString(yellow)}", Color.red(yellow) > 240 && Color.blue(yellow) < 120)
        val p = paper(spec("bits" to l), w, h); assertEquals("no alarm, no clock", l.length() - 1, p.bits.spots(say(alarm = "")).size); assertEquals("app:com.ohav.pixelforge/.MainActivity", p.bits.app("app2")); assertTrue(p.bits.has("sky"))
    }

    /** The earphones come before the watch: their sign, their number and their ring, in every family of signs, round and wide. */
    @Test fun theEarphonesComeBeforeTheWatch() {
        val w = 720; val h = 1560; val l = JSONArray(javaClass.getResource("/ears.json")!!.readText()); val sheet = Bitmap.createBitmap(w, 900, Bitmap.Config.ARGB_8888)
        fun drawn(ears: Int?, wrist: Int?, wide: Boolean = false) = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).also { b ->
            val q = JSONArray(l.toString()).also { if (wide) for (i in 0 until it.length()) it.getJSONObject(i).put("w", 1).put("x", if (i % 2 == 0) .3 else .7).put("y", .26 + i / 2 * .055) }
            paper(spec("day" to 0, "bits" to q), w, h).draw(Canvas(b), 642f, 390, 1010, 0f, null, Bits.Shown(Bits.Say("", "ד׳", "30", "", wrist, ears = ears))) }
        val watch = drawn(null, 64); val both = drawn(37, 64); val wide = drawn(37, 64, true)
        listOf(watch to 390, both to 390, wide to 370).forEachIndexed { i, (b, y) -> Canvas(sheet).drawBitmap(Bitmap.createBitmap(b, 0, y, w, 300), 0f, i * 300f, null) }
        File("build/pictures").apply { mkdirs() }.resolve("ears.png").outputStream().use { sheet.compress(Bitmap.CompressFormat.PNG, 100, it) }
        assertTrue("they change it", !both.sameAs(watch)); assertTrue("the watch does not matter as long as they are there", both.sameAs(drawn(37, null))); assertTrue("the watch is back", drawn(null, 64).sameAs(watch))
    }

    /** The alarm clock tells the hour of the next alarm, large and inside its circle; the day of a far one; and that there is none. */
    @Test fun theAlarmTellsItsHour() {
        val sign = "M12 22a9 9 0 1 1 0-18 9 9 0 0 1 0 18m0-9V8"; val w = 720; val h = 1560; val all = Bitmap.createBitmap(w * 5, 400, Bitmap.Config.ARGB_8888); val widths = ArrayList<Int>()
        val say = listOf("7:00" to "", "22:45" to "", "7:00" to "ו׳", "12:45" to "Wed", "" to "")
        for (plate in 0..1) for ((n, q) in say.withIndex()) {
            val l = JSONArray(); for ((i, wide) in listOf(0, 1).withIndex()) l.put(JSONObject().put("k", "alarm").put("x", .3 + i * .4).put("y", .7).put("s", 1).put("p", plate).put("w", wide).put("d", sign).put("t", "שעון מעורר").put("r", if (n == 3) 0 else 1))
            fun drawn(s: Bits.Say) = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).also { paper(spec("day" to 0, "bits" to l), w, h).draw(Canvas(it), 642f, 390, 1010, 0f, null, Bits.Shown(s)) }
            val b = drawn(Bits.Say(q.first, "ד׳", "30", "", null, far = q.second)); Canvas(all).drawBitmap(Bitmap.createBitmap(b, 0, (h * .7f).toInt() - 100, w, 200), w * n.toFloat(), 200f * plate, null)
            if (plate == 1) continue
            // without a plate all that changes is the sign and the words
            val bare = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).also { paper(spec("day" to 0), w, h).draw(Canvas(it), 642f, 390, 1010, 0f, null) }
            val at = (0 until w / 2).filter { x -> ((.7 * h).toInt() - 10 until (.7 * h).toInt() + 20).any { y -> b.getPixel(x, y) != bare.getPixel(x, y) } }; widths += if (at.isEmpty()) 0 else at.last() - at.first()
        }
        File("build/pictures").apply { mkdirs() }.resolve("alarm.png").outputStream().use { all.compress(Bitmap.CompressFormat.PNG, 100, it) }
        val d = Bits.SIZE * w / 1440f; assertTrue("the hour is large, and inside: $widths of $d", widths.take(4).all { it > d * .6 && it < d * .96 })
    }

    /** A microphone that records is red and counts the time, whatever it looks like at rest; afterwards it says that it was kept. */
    @Test fun aMicrophoneTellsThatItRecords() {
        val sign = "M9.88 13.13Q9 12.25 9 11V5q0-1.25 0.88-2.13T12 2t2.13 0.88T15 5v6q0 1.25-0.88 2.13T12 14t-2.13-0.88M11 20v-2.08q-2.3-0.32-3.94-1.95t-1.98-3.95q-0.05-0.42 0.22-0.72T6 11t0.71 0.29T7.1 12q0.35 1.75 1.74 2.88T12 16q1.8 0 3.17-1.14T16.9 12q0.1-0.42 0.39-0.71T18 11t0.7 0.3 0.23 0.72q-0.35 2.28-1.98 3.93T13 17.93V20q0 0.42-0.29 0.71T12 21t-0.71-0.29T11 20"
        fun say(tape: String?, kept: Boolean = false) = Bits.Say("", "ד׳", "30", "", null, tape, kept)
        val w = 720; val h = 1560; val all = Bitmap.createBitmap(w * 4, 400, Bitmap.Config.ARGB_8888); var n = 0
        for (plate in 0..1) for (s in listOf(say(null), say("0:07"), say("1:02:33"), say(null, true))) {
            val l = JSONArray(); for ((i, wide) in listOf(0, 1).withIndex()) l.put(JSONObject().put("k", "mic").put("x", .3 + i * .4).put("y", .7).put("s", 1).put("p", plate).put("w", wide).put("d", sign).put("t", "הקלטה").put("r", 1))
            val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            paper(spec("day" to 0, "bits" to l), w, h).draw(Canvas(b), 642f, 390, 1010, 0f, null, Bits.Shown(s)); Canvas(all).drawBitmap(Bitmap.createBitmap(b, 0, (h * .7f).toInt() - 100, w, 200), w * (n % 4f), 200f * (n / 4), null); n++
            fun red(x: Double) = b.getPixel((x * w).toInt() - 34, (.7 * h).toInt()).let { Color.red(it) > 200 && Color.green(it) < 80 }
            assertEquals("red only while it records, plate $plate", s.tape != null, red(.3)); assertEquals(s.tape != null, red(.7))
        }
        File("build/pictures").apply { mkdirs() }.resolve("tape.png").outputStream().use { all.compress(Bitmap.CompressFormat.PNG, 100, it) }
        val far = paper(spec("bits" to JSONArray().put(JSONObject().put("k", "mic").put("x", .5).put("y", .5).put("o", 1))), w, h); assertTrue(far.bits.more("mic")); assertTrue(!paper(spec("bits" to JSONArray().put(JSONObject().put("k", "mic").put("x", .5).put("y", .5))), w, h).bits.more("mic"))
    }

    /** The picture reaches every side of any screen, at both ends of the pages. */
    @Test fun fillsTheScreen() {
        val hills = spec("id" to "hills", "key" to "hills_hDawn", "sun" to 0, "day" to 0, "at" to JSONArray("[0,0,1,1]"))
        for (q in listOf(spec(), hills)) for ((w, h) in listOf(360 to 780, 540 to 1170, 780 to 360, 600 to 640)) for (pan in listOf(-1f, 1f)) {
            val b = draw(paper(q, w, h), w, h, 60, null, pan)
            for (x in listOf(0, w - 1)) for (y in listOf(0, h / 2, h - 1)) assertEquals("$w×$h", 255, Color.alpha(b.getPixel(x, y)))
        }
    }

    /** From minute to minute nobody notices a change, and every part of the day has a sky of its own. */
    @Test fun dayPasses() {
        for ((r, s) in listOf(390 to 1010, 480 to 960, 330 to 1190, 600 to 700)) for (m in 0 until 1439) {
            val a = Paper.light(m.toFloat(), r, s); val b = Paper.light(m + 1f, r, s)
            for (i in 0..2) for (f in listOf(Color::red, Color::green, Color::blue)) assertTrue("$r-$s at $m", abs(f(a.sky[i]) - f(b.sky[i])) < 14)
        }
        fun sky(m: Int) = Paper.light(m.toFloat(), 390, 1010).sky[1]
        assertTrue(Color.blue(sky(700)) > 200 && Color.red(sky(980)) > 200 && Color.blue(sky(60)) < 90)
        assertEquals(sky(0), sky(1439))
    }

    @Test fun pictures() {
        val out = File(System.getProperty("widgetOut")?.ifEmpty { null } ?: return).apply { mkdirs() }
        fun save(n: String, b: Bitmap) = File(out, "$n.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
        val asked = File(out, "specs.json"); if (asked.exists()) { JSONArray(asked.readText()).let { l -> for (i in 0 until l.length()) { val q = l.getJSONObject(i); save("p-${i}-${q.getString("key")}", paper(q, 412, 893).let { p -> val m = q.optInt("m", 642); val o = p.kind(q.optString("out"))?.let { k -> Paper.Out(k, q.optDouble("sec", 4.0).toFloat(), 1f) }; val t = System.nanoTime(); draw(p, 412, 893, m, face(m, q.optInt("l") == 2), q.optDouble("pan", 0.0).toFloat(), o, q.optDouble("dip", 0.0).toFloat()).also { if (o != null) println("${o.kind} ${(System.nanoTime() - t) / 1000000} ms") } }) } }; return }
        val go = paper(spec("y" to .2, "s" to .6), 270, 585); val at = paper(spec(), 270, 585)
        for (i in 0..5) save("go-$i", draw(at, 270, 585, 642, Paper.Face("10:42", "יום שלישי", 1f, go, { n -> (i * .2f - n * .06f).coerceIn(0f, 1f) }) { 1f }))
        val bits = File(out, "bits.json"); if (bits.exists()) save("bits", Bitmap.createBitmap(824, 1786, Bitmap.Config.ARGB_8888).also { b -> val q = JSONObject(bits.readText()); paper(q, 824, 1786).draw(Canvas(b), 642f, 390, 1010, 0f, face(642), Bits.Shown(q.getJSONObject("say").let { Bits.Say(it.getString("alarm"), it.getString("day"), it.getString("number"), it.getString("date"), it.optInt("watch")) })) })
        val p = paper(spec(), 1080, 2340)
        for (m in listOf(120, 385, 430, 642, 985, 1032)) save("wall-$m", draw(p, 1080, 2340, m, face(m)))
        save("wall-up", draw(p, 1080, 2340, 642, face(642) { .8f - it * .18f })); save("wall-bare", draw(p, 1080, 2340, 985, null))
        save("side", draw(paper(spec(), 1560, 720), 1560, 720, 985, face(985)))
    }
}
