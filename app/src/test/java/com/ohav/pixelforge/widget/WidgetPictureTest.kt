package com.ohav.pixelforge.widget

import android.app.Application
import android.content.Context
import android.graphics.Bitmap
import org.json.JSONObject
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import java.io.File
import java.time.LocalDateTime

/**
 * Draws baked widgets with the phone's own code. Without folders to draw it only checks the clock rules.
 * tools/studio/widgets.cjs writes the folders: widgetIn=<baked> widgetOut=<pictures> [widgetAt=2026-10-10T22:10] ./gradlew :app:testDebugUnitTest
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

    @Test
    fun pictures() {
        val input = System.getProperty("widgetIn").orEmpty().ifEmpty { return }
        val out = File(System.getProperty("widgetOut")!!).apply { mkdirs() }
        val at0 = LocalDateTime.parse(System.getProperty("widgetAt").orEmpty().ifEmpty { "2026-10-10T13:47" })
        File(input).resolveSibling("sky.json").takeIf { it.exists() }?.let { context.getSharedPreferences("weather", Context.MODE_PRIVATE).edit().putString("sky", it.readText()).commit() }
        for (d in File(input).listFiles()!!.sorted()) {
            val tree = JSONObject(File(d, "tree.json").readText())
            val at = System.nanoTime()
            val b = Scene(context, d, tree, Now(context, true, at0)).draw(tree.getDouble("k").toFloat())
            println("${d.name} ${(System.nanoTime() - at) / 1_000_000} ms ${b.width}x${b.height}")
            File(out, d.name + ".png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }
}
