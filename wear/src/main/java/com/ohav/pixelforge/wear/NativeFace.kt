package com.ohav.pixelforge.wear

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.util.Log
import android.view.SurfaceHolder
import androidx.wear.watchface.CanvasType
import androidx.wear.watchface.ComplicationSlot
import androidx.wear.watchface.ComplicationSlotsManager
import androidx.wear.watchface.DrawMode
import androidx.wear.watchface.Renderer
import androidx.wear.watchface.TapEvent
import androidx.wear.watchface.TapType
import androidx.wear.watchface.WatchFace
import androidx.wear.watchface.WatchFaceService
import androidx.wear.watchface.WatchFaceType
import androidx.wear.watchface.WatchState
import androidx.wear.watchface.style.CurrentUserStyleRepository
import java.time.ZonedDateTime
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * A face drawn by an engine of our own. The system's engine draws fifteen times a second and no faster; this one follows the screen.
 * For now it answers one question: does the watch let such a face run, and how smoothly. The answer is written on it.
 */
class NativeFace : WatchFaceService() {
    override suspend fun createWatchFace(surfaceHolder: SurfaceHolder, watchState: WatchState, complicationSlotsManager: ComplicationSlotsManager, currentUserStyleRepository: CurrentUserStyleRepository): WatchFace {
        val r = Face(surfaceHolder, watchState, currentUserStyleRepository)
        return WatchFace(WatchFaceType.DIGITAL, r).setTapListener(object : WatchFace.TapListener {
            override fun onTapEvent(tapType: Int, tapEvent: TapEvent, complicationSlot: ComplicationSlot?) { if (tapType == TapType.DOWN) r.touch(tapEvent.xPos, tapEvent.yPos) }
        })
    }

    private class Assets : Renderer.SharedAssets { override fun onDestroy() = Unit }

    private class Face(holder: SurfaceHolder, state: WatchState, repo: CurrentUserStyleRepository) :
        Renderer.CanvasRenderer2<Assets>(holder, repo, state, CanvasType.HARDWARE, 16L, false) {
        private val from = LongArray(4) { Long.MIN_VALUE / 2 }; private val wake = LongArray(4) { Long.MIN_VALUE / 2 }
        private var asleep = true; private var count = 0; private var mark = 0L; private var rate = 0; private var w = 450; private var h = 450
        private val ink = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER; typeface = android.graphics.Typeface.create("sans-serif", android.graphics.Typeface.BOLD) }
        private val small = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER; color = Color.argb(150, 255, 255, 255) }

        fun touch(x: Int, y: Int) { from[(if (y > h / 2) 2 else 0) + (if (x > w / 2) 1 else 0)] = System.nanoTime() }

        /** From 0 to 1 with a spring that goes a little too far. */
        private fun spring(t: Float, f: Float, z: Float): Float {
            if (t <= 0) return 0f
            val o = (2 * PI * f).toFloat(); val q = sqrt(1 - z * z)
            return 1 - exp(-z * o * t) * (cos(o * q * t) + z / q * sin(o * q * t))
        }

        override suspend fun createSharedAssets() = Assets()

        override fun render(canvas: Canvas, bounds: Rect, zonedDateTime: ZonedDateTime, sharedAssets: Assets) {
            val now = System.nanoTime(); val night = renderParameters.drawMode == DrawMode.AMBIENT; w = bounds.width(); h = bounds.height()
            if (asleep && !night) for (i in 0..3) wake[i] = now + i * 70_000_000L
            asleep = night; count++
            if (now - mark > 1_000_000_000) { rate = if (mark == 0L) 0 else (count * 1e9 / (now - mark)).toInt(); Log.i("RegaLab", "native: $rate frames a second, ${renderParameters.drawMode}"); count = 0; mark = now }
            canvas.drawColor(Color.BLACK)
            val s = "%02d%02d".format(zonedDateTime.hour, zonedDateTime.minute); ink.textSize = h * .5f
            for (i in 0..3) {
                val x = w * (if (i % 2 == 0) .335f else .665f); val y = h * (if (i < 2) .46f else .86f)
                val up = if (night) 1f else spring((now - wake[i]) / 1e9f, 1.7f, .5f); val turn = if (night) 0f else spring((now - from[i]) / 1e9f, 1.1f, .4f) * 360
                ink.color = when { night -> Color.rgb(120, 120, 126); i < 2 -> Color.rgb(255, 90, 42); else -> Color.WHITE }
                canvas.save(); canvas.translate(x, y - h * .18f + (1 - up) * h * .5f); if (now - from[i] < 5_000_000_000) canvas.rotate(turn)
                canvas.drawText(s, i, i + 1, 0f, h * .18f, ink); canvas.restore()
            }
            if (!night) { small.textSize = h * .055f; canvas.drawText("$rate", w * .5f, h * .965f, small) }
        }

        override fun renderHighlightLayer(canvas: Canvas, bounds: Rect, zonedDateTime: ZonedDateTime, sharedAssets: Assets) = Unit
    }
}
