package com.ohav.pixelforge.wall

import android.app.Application
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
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
    private fun draw(p: Paper, w: Int, h: Int, now: Int, face: Paper.Face?, pan: Float = 0f) = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).also { p.draw(Canvas(it), now.toFloat(), 390, 1010, pan, face) }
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
        val asked = File(out, "specs.json"); if (asked.exists()) { JSONArray(asked.readText()).let { l -> for (i in 0 until l.length()) { val q = l.getJSONObject(i); save("p-${i}-${q.getString("key")}", draw(paper(q, 412, 893), 412, 893, q.optInt("m", 642), face(642, q.optInt("l") == 2))) } }; return }
        val go = paper(spec("y" to .2, "s" to .6), 270, 585); val at = paper(spec(), 270, 585)
        for (i in 0..5) save("go-$i", draw(at, 270, 585, 642, Paper.Face("10:42", "יום שלישי", 1f, go, { n -> (i * .2f - n * .06f).coerceIn(0f, 1f) }) { 1f }))
        val p = paper(spec(), 1080, 2340)
        for (m in listOf(120, 385, 430, 642, 985, 1032)) save("wall-$m", draw(p, 1080, 2340, m, face(m)))
        save("wall-up", draw(p, 1080, 2340, 642, face(642) { .8f - it * .18f })); save("wall-bare", draw(p, 1080, 2340, 985, null))
        save("side", draw(paper(spec(), 1560, 720), 1560, 720, 985, face(985)))
    }
}
