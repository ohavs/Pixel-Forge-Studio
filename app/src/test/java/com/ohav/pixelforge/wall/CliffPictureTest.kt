package com.ohav.pixelforge.wall

import android.app.Application
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import java.io.File
import kotlin.math.abs

/** The live wallpaper, drawn by its own code. With widgetOut it also leaves pictures: wall-<minute of the day>.png, and the clock on its way up. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class CliffPictureTest {
    private fun draw(c: Cliff, w: Int, h: Int, now: Int, face: Cliff.Face?, pan: Float = 0f) = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).also { c.draw(Canvas(it), now.toFloat(), 390, 1010, pan, face) }
    private fun face(now: Int, at: (Int) -> Float = { 1f }) = Cliff.Face("%d:%02d".format(now / 60, now % 60), "יום שלישי, 29 בדצמבר", 1f, at)

    @Test fun mountainStandsBeforeTheClock() {
        val c = Cliff(RuntimeEnvironment.getApplication(), 720, 1560, hard = false)
        val bare = draw(c, 720, 1560, 642, null); val full = draw(c, 720, 1560, 642, face(642)); val low = draw(c, 720, 1560, 642, face(642) { 0f })
        fun changed(b: Bitmap, y: IntRange) = y.sumOf { r -> (0 until 720 step 3).count { b.getPixel(it, r) != bare.getPixel(it, r) } }
        assertTrue("the digits are seen in the sky", changed(full, 450..780) > 8000)
        assertEquals("and nowhere on the mountain", 0, changed(full, 1000..1559))
        assertTrue("its peak hides their feet", (300..420).count { full.getPixel(it, 880) != bare.getPixel(it, 880) } == 0 && changed(full, 850..880) > 0)
        assertEquals("before they rise only the date is there", 0, changed(low, 500..1559))
    }

    /** The picture reaches every side of any screen, at both ends of the pages. */
    @Test fun fillsTheScreen() {
        for ((w, h) in listOf(360 to 780, 540 to 1170, 780 to 360, 600 to 640)) for (pan in listOf(-1f, 1f)) {
            val b = draw(Cliff(RuntimeEnvironment.getApplication(), w, h, hard = false), w, h, 60, null, pan)
            for (x in listOf(0, w - 1)) for (y in listOf(0, h / 2, h - 1)) assertEquals("$w×$h", 255, Color.alpha(b.getPixel(x, y)))
            val sky = Cliff.light(60f, 390, 1010).sky[2]; for (x in 0 until w step 7) assertTrue("$w×$h, sky under the mountain at $x", b.getPixel(x, h - 1) != sky)
        }
    }

    /** From minute to minute nobody notices a change, and every part of the day has a sky of its own. */
    @Test fun dayPasses() {
        for ((r, s) in listOf(390 to 1010, 480 to 960, 330 to 1190, 600 to 700)) for (m in 0 until 1439) {
            val a = Cliff.light(m.toFloat(), r, s); val b = Cliff.light(m + 1f, r, s)
            for (i in 0..2) for (f in listOf(Color::red, Color::green, Color::blue)) assertTrue("$r-$s at $m", abs(f(a.sky[i]) - f(b.sky[i])) < 14)
        }
        fun sky(m: Int) = Cliff.light(m.toFloat(), 390, 1010).sky[1]
        assertTrue(Color.blue(sky(700)) > 200 && Color.red(sky(980)) > 200 && Color.blue(sky(60)) < 90)
        assertEquals(sky(0), sky(1439))
    }

    @Test fun pictures() {
        val out = File(System.getProperty("widgetOut")?.ifEmpty { null } ?: return).apply { mkdirs() }
        val c = Cliff(RuntimeEnvironment.getApplication(), 1440, 3120, hard = false)
        fun save(n: String, b: Bitmap) = File(out, "$n.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
        for (m in listOf(120, 385, 430, 642, 985, 1032)) save("wall-$m", draw(c, 1440, 3120, m, face(m)))
        save("wall-up", draw(c, 1440, 3120, 642, face(642) { .8f - it * .18f })); save("wall-bare", draw(c, 1440, 3120, 985, null))
        save("side", draw(Cliff(RuntimeEnvironment.getApplication(), 1560, 720, hard = false), 1560, 720, 985, face(985)))
    }
}
