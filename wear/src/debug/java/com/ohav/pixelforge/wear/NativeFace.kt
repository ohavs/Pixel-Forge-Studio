package com.ohav.pixelforge.wear

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.util.Log
import android.view.SurfaceHolder
import androidx.wear.watchface.CanvasType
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
import kotlin.math.abs
import kotlin.math.sin

/** Lab only: may a face with an engine of its own run on this watch, and how often is it drawn? Every second it writes the answer to the log. */
class NativeFace : WatchFaceService() {
    override suspend fun createWatchFace(surfaceHolder: SurfaceHolder, watchState: WatchState, complicationSlotsManager: ComplicationSlotsManager, currentUserStyleRepository: CurrentUserStyleRepository): WatchFace {
        val r = Face(surfaceHolder, watchState, currentUserStyleRepository)
        return WatchFace(WatchFaceType.DIGITAL, r).setTapListener(object : WatchFace.TapListener {
            override fun onTapEvent(tapType: Int, tapEvent: TapEvent, complicationSlot: androidx.wear.watchface.ComplicationSlot?) { if (tapType == TapType.UP) { r.tapped = System.nanoTime(); Log.i("RegaLab", "native: tap at ${tapEvent.xPos},${tapEvent.yPos}") } }
        })
    }

    private class Assets : Renderer.SharedAssets { override fun onDestroy() = Unit }

    private class Face(holder: SurfaceHolder, private val state: WatchState, repo: CurrentUserStyleRepository) :
        Renderer.CanvasRenderer2<Assets>(holder, repo, state, CanvasType.HARDWARE, 16L, false) {
        var tapped = 0L; private var n = 0; private var from = 0L
        private val big = Paint(Paint.ANTI_ALIAS_FLAG).apply { textSize = 190f; textAlign = Paint.Align.CENTER; color = Color.rgb(255, 90, 42); isFakeBoldText = true }
        override suspend fun createSharedAssets() = Assets()
        override fun render(canvas: Canvas, bounds: Rect, zonedDateTime: ZonedDateTime, sharedAssets: Assets) {
            val now = System.nanoTime(); n++
            if (now - from > 1_000_000_000) { Log.i("RegaLab", "native: $n frames a second, ${renderParameters.drawMode}, hardware ${canvas.isHardwareAccelerated}"); n = 0; from = now }
            canvas.drawColor(Color.BLACK); val still = renderParameters.drawMode == DrawMode.AMBIENT
            val t = (now - tapped) / 1e9f; val y = if (still || t > 1.4f) 0f else -70 * abs(sin(t * 6)) * (1.4f - t)
            big.color = if (still) Color.GRAY else Color.rgb(255, 90, 42)
            canvas.drawText("%02d".format(zonedDateTime.hour), bounds.exactCenterX(), bounds.exactCenterY() - 10 + y, big)
            canvas.drawText("%02d".format(zonedDateTime.minute), bounds.exactCenterX(), bounds.exactCenterY() + 150, big)
        }
        override fun renderHighlightLayer(canvas: Canvas, bounds: Rect, zonedDateTime: ZonedDateTime, sharedAssets: Assets) = Unit
    }
}
