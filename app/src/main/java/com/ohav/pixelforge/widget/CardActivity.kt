package com.ohav.pixelforge.widget

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ValueAnimator
import android.app.Activity
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.os.Bundle
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowInsets
import android.view.WindowManager
import android.view.animation.PathInterpolator
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.graphics.PathParser
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** A widget, opened: a card over the home screen that grows out of the widget itself and goes back into it. */
abstract class CardActivity : Activity() {
    protected lateinit var root: FrameLayout
    protected var card: View? = null
    protected var key = ""
    private var leaving = false
    /** Where the top of the card stands when nothing moves. */
    private var rest = 0f
    protected val dp get() = resources.displayMetrics.density
    protected fun Number.dp() = (toFloat() * dp).roundToInt()
    protected val wide get() = min(resources.displayMetrics.widthPixels - 40.dp(), 400.dp())

    abstract fun begin(intent: Intent)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        com.ohav.pixelforge.wall.Wall.took(this)
        key = intent.getStringExtra("key").orEmpty()
        begin(intent)
    }

    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent); leaving = false; key = intent.getStringExtra("key").orEmpty(); begin(intent) }

    /** An empty screen, through which the home screen is seen. A touch beside the card closes it. */
    protected fun clear() {
        window.setDecorFitsSystemWindows(false)
        root = FrameLayout(this).apply { setOnClickListener { leave() }; importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }
        root.setOnApplyWindowInsetsListener { _, i -> if (card?.visibility == View.VISIBLE) root.post { fit() }; i }
        card = null
        setContentView(root)
    }

    protected fun column(ground: Int, rtl: Boolean) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        layoutDirection = if (rtl) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
        background = GradientDrawable().apply { cornerRadius = 34f * dp; setColor(ground) }
        clipToOutline = true
        elevation = 12f * dp
        isClickable = true
        setPadding(12.dp(), 8.dp(), 12.dp(), 0)
    }

    protected fun ripple(ink: Int, r: Float) = RippleDrawable(ColorStateList.valueOf(soft(ink, 38)), null, GradientDrawable().apply { cornerRadius = r * dp; setColor(Color.WHITE) })
    protected fun soft(c: Int, a: Int) = Color.argb(a, Color.red(c), Color.green(c), Color.blue(c))

    /** The name, and a pen that leads to the studio. */
    protected fun head(name: String, ink: Int, edit: String) = LinearLayout(this).apply {
        gravity = Gravity.CENTER_VERTICAL
        addView(TextView(context).apply { text = name; textSize = 22f; typeface = face("heebo7"); setTextColor(ink); maxLines = 1; ellipsize = TextUtils.TruncateAt.END; textAlignment = View.TEXT_ALIGNMENT_VIEW_START; setPadding(14.dp(), 0, 14.dp(), 0); isAccessibilityHeading = true }, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
        addView(ImageView(context).apply {
            setImageBitmap(sign("M5 19l1-4.200L15.800 5a2 2 0 0 1 2.900 0l.3.300a2 2 0 0 1 0 2.900L9.200 18 5 19z", ink)); scaleType = ImageView.ScaleType.CENTER; contentDescription = edit; background = ripple(ink, 24f)
            setOnClickListener { startActivity(Widgets.studio(this@CardActivity, key)); finish() }
        }, LinearLayout.LayoutParams(48.dp(), 48.dp()))
    }

    protected fun sign(path: String, ink: Int): Bitmap = Bitmap.createBitmap(24.dp(), 24.dp(), Bitmap.Config.ARGB_8888).also { b ->
        val c = Canvas(b); c.scale(dp, dp)
        c.drawPath(PathParser.createPathFromPathData(path), Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 2f; strokeJoin = Paint.Join.ROUND; strokeCap = Paint.Cap.ROUND; color = ink })
    }

    protected fun face(name: String) = Scene.face(this, name)

    /** Shows the card, out of the widget. */
    protected fun grow(col: View, done: () -> Unit = {}) {
        root.addView(col, FrameLayout.LayoutParams(wide, WRAP_CONTENT, Gravity.TOP or Gravity.CENTER_HORIZONTAL))
        card = col
        col.visibility = View.INVISIBLE
        col.post { fit(); col.translationY = rest; col.visibility = View.VISIBLE; root.post { turn(0f, 1f, 300, done) } }
    }

    /** The card stands where the widget is, as far as the screen lets it, and above the keyboard. */
    protected fun fit() {
        val v = card ?: return
        if (leaving) return
        val i = root.rootWindowInsets
        val bars = i?.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
        val keys = i?.getInsets(WindowInsets.Type.ime())?.bottom ?: 0
        val top = (bars?.top ?: 0) + 12.dp(); val end = root.height - max(bars?.bottom ?: 0, keys) - 12.dp()
        v.measure(View.MeasureSpec.makeMeasureSpec(wide, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED))
        val high = min(v.measuredHeight, if (keys > 0) end - top else ((end - top) * .78f).roundToInt()).coerceAtLeast(1)
        rest = (intent.sourceBounds?.let { it.exactCenterY() - high / 2f } ?: ((top + end - high) / 2f)).coerceIn(top.toFloat(), max(top, end - high).toFloat())
        v.layoutParams = (v.layoutParams as FrameLayout.LayoutParams).apply { height = high }
        if (v.visibility == View.VISIBLE && v.scaleX == 1f) v.animate().translationY(rest).setDuration(if (ValueAnimator.areAnimatorsEnabled()) 200 else 0).setInterpolator(EASE).start()
    }

    /** Between the widget (0) and the open card (1). */
    private fun turn(a: Float, b: Float, ms: Long, done: () -> Unit) {
        val v = card ?: return done()
        val from: Rect? = intent.sourceBounds
        val high = v.layoutParams.height.toFloat()
        val k = if (from == null) .84f else min(1f, min(from.width() / v.width.toFloat(), 1f).coerceAtLeast(from.height() / high * .5f)).coerceIn(.3f, .92f)
        val dx = if (from == null) 0f else from.exactCenterX() - (v.left + v.width / 2f)
        val dy = if (from == null) 0f else from.exactCenterY() - (rest + high / 2f)
        v.animate().cancel()
        v.pivotX = v.width / 2f; v.pivotY = high / 2f
        ValueAnimator.ofFloat(a, b).apply {
            duration = if (ValueAnimator.areAnimatorsEnabled()) ms else 0
            interpolator = EASE
            addUpdateListener {
                val t = it.animatedValue as Float
                v.scaleX = k + (1 - k) * t; v.scaleY = v.scaleX
                v.translationX = dx * (1 - t); v.translationY = rest + dy * (1 - t)
                v.alpha = (t * 2.2f).coerceIn(0f, 1f)
                root.setBackgroundColor(Color.argb((t * 96).roundToInt(), 0, 0, 0))
                if (Build.VERSION.SDK_INT >= 31) window.attributes = window.attributes.apply { flags = flags or WindowManager.LayoutParams.FLAG_BLUR_BEHIND; blurBehindRadius = (t * 28 * dp).roundToInt() }
            }
            addListener(object : AnimatorListenerAdapter() { override fun onAnimationEnd(x: Animator) = done() })
            start()
        }
    }

    protected open fun leave() { if (leaving) return; leaving = true; turn(1f, 0f, 190) { finish(); quiet() } }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() = if (card == null) finish() else leave()

    /** Whoever goes somewhere else leaves it closed behind them, and locked if it was. While the lock itself asks, there is no card yet. */
    override fun onStop() { super.onStop(); if (card != null && !isChangingConfigurations) finish() }

    private fun quiet() { if (Build.VERSION.SDK_INT >= 34) overrideActivityTransition(OVERRIDE_TRANSITION_CLOSE, 0, 0) else @Suppress("DEPRECATION") overridePendingTransition(0, 0) }

    private companion object { val EASE = PathInterpolator(.2f, .9f, .25f, 1f) }
}
