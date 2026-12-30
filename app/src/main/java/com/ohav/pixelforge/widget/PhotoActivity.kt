package com.ohav.pixelforge.widget

import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.os.Bundle
import android.view.GestureDetector
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.VelocityTracker
import android.view.View
import android.view.WindowManager
import android.view.animation.PathInterpolator
import org.json.JSONObject
import java.io.File
import java.util.concurrent.Executors
import kotlin.math.abs
import kotlin.math.min
import kotlin.math.roundToInt

/** The photographs of a widget over the whole screen. A swipe goes to the next one, two fingers look closer, a touch or a pull down closes. */
class PhotoActivity : Activity() {
    private val reader = Executors.newSingleThreadExecutor()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        com.ohav.pixelforge.wall.Wall.took(this)
        val home = Widgets.home(this, intent.getStringExtra("key").orEmpty())
        val photos = runCatching { Photos(this, home.name, JSONObject(File(home, "tree.json").readText()).getJSONObject("pics"), java.time.LocalDateTime.now()) }.getOrNull()
        if (photos == null) { finish(); return }
        window.setDecorFitsSystemWindows(false)
        window.attributes = window.attributes.apply { layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS }
        setContentView(Reel(photos).apply { alpha = 0f; animate().alpha(1f).setDuration(220).start() })
    }

    override fun onDestroy() { reader.shutdown(); super.onDestroy() }

    private fun leave(v: View) { v.animate().alpha(0f).setDuration(160).withEndAction { finish() }.start() }

    @SuppressLint("ViewConstructor")
    private inner class Reel(private val photos: Photos) : View(this@PhotoActivity) {
        private val count = photos.all.size
        /** Which one is on, and how far the row was moved: 1 is a whole picture. In Hebrew the next one stands on the left. */
        private var at = photos.on
        private var side = 0f
        private var down = 0f
        private var zoom = 1f
        private var zx = 0f
        private var zy = 0f
        private val ahead = if (photos.rtl) -1 else 1
        private val images = HashMap<Int, Bitmap?>()
        private val paint = Paint(Paint.FILTER_BITMAP_FLAG)
        private var run: ValueAnimator? = null
        private var speed: VelocityTracker? = null

        init { say() }

        private fun say() { contentDescription = (if (photos.rtl) "תמונה ${at + 1} מתוך $count" else "Photo ${at + 1} of $count") }

        private fun image(i: Int): Bitmap? {
            if (width > 0 && i !in images) {
                images[i] = null
                val p = photos.all[i]
                val k = min(width / p.w.toFloat(), height / p.h.toFloat())
                reader.execute { val b = Photos.read(context, p.id, (p.w * k).roundToInt(), (p.h * k).roundToInt()); post { images[i] = b; invalidate() } }
            }
            return images[i]
        }

        override fun onDraw(c: Canvas) {
            c.drawColor(Color.argb((255 * (1 - (abs(down) / height).coerceAtMost(.8f))).roundToInt(), 0, 0, 0))
            for (k in -1..1) {
                if (count == 1 && k != 0) continue
                val b = image(Math.floorMod(at + k, count)) ?: continue
                val p = photos.all[Math.floorMod(at + k, count)]
                val s = min(width / p.w.toFloat(), height / p.h.toFloat())
                val x = width / 2f + (k * ahead + side) * (width + 24 * resources.displayMetrics.density)
                if (x + width / 2f < 0 || x - width / 2f > width) continue
                c.save()
                c.translate(0f, down)
                if (k == 0) c.scale(zoom, zoom, zx, zy)
                c.drawBitmap(b, null, RectF(x - p.w * s / 2, height / 2f - p.h * s / 2, x + p.w * s / 2, height / 2f + p.h * s / 2), paint)
                c.restore()
            }
        }

        private fun glide(from: Float, to: Float, put: (Float) -> Unit, done: () -> Unit = {}) {
            run?.cancel()
            run = ValueAnimator.ofFloat(from, to).apply {
                duration = 260; interpolator = PathInterpolator(.2f, .8f, .2f, 1f)
                addUpdateListener { put(it.animatedValue as Float); invalidate(); if (it.animatedFraction == 1f) done() }
                start()
            }
        }

        private fun turn(by: Int) = glide(side, -by * ahead.toFloat(), { side = it }) { at = Math.floorMod(at + by, count); side = 0f; say(); invalidate() }

        private val pinch = ScaleGestureDetector(context, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
            override fun onScaleBegin(d: ScaleGestureDetector) = true.also { run?.end(); zx = d.focusX; zy = d.focusY; side = 0f; down = 0f }
            override fun onScale(d: ScaleGestureDetector) = true.also { zoom = (zoom * d.scaleFactor).coerceIn(1f, 5f); invalidate() }
        })
        private val tap = GestureDetector(context, object : GestureDetector.SimpleOnGestureListener() {
            override fun onSingleTapUp(e: MotionEvent) = performClick()
        })
        private var x0 = 0f
        private var y0 = 0f
        private var way = 0
        private var pinched = false

        override fun performClick(): Boolean { super.performClick(); leave(this); return true }

        @SuppressLint("ClickableViewAccessibility")
        override fun onTouchEvent(e: MotionEvent): Boolean {
            pinch.onTouchEvent(e)
            if (e.actionMasked == MotionEvent.ACTION_DOWN) { run?.end(); x0 = e.x; y0 = e.y; way = 0; pinched = false; speed = VelocityTracker.obtain() }
            if (e.pointerCount > 1) pinched = true
            if (!pinched) tap.onTouchEvent(e)
            speed?.addMovement(e)
            when (e.actionMasked) {
                MotionEvent.ACTION_MOVE -> if (!pinched) {
                    val dx = e.x - x0; val dy = e.y - y0; val slop = 10 * resources.displayMetrics.density
                    if (way == 0 && maxOf(abs(dx), abs(dy)) > slop) way = if (abs(dx) > abs(dy)) 1 else 2
                    if (way == 1) side = dx / width * if (count == 1) .25f else 1f
                    if (way == 2) down = dy
                    if (way != 0) invalidate()
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    val v = speed?.run { computeCurrentVelocity(1000); val r = if (way == 1) xVelocity else yVelocity; recycle(); r } ?: 0f
                    speed = null
                    val fling = 700 * resources.displayMetrics.density
                    if (zoom > 1f) glide(zoom, 1f, { zoom = it })
                    else if (way == 1) {
                        val go = e.actionMasked == MotionEvent.ACTION_UP && count > 1 && (abs(side) > .3f || abs(v) > fling && v * side > 0)
                        if (go) turn(if (side < 0) ahead else -ahead) else glide(side, 0f, { side = it })
                    } else if (way == 2) { if (e.actionMasked == MotionEvent.ACTION_UP && (abs(down) > height * .16f || abs(v) > fling)) leave(this) else glide(down, 0f, { down = it }) }
                }
            }
            return true
        }
    }
}
