package com.ohav.pixelforge.widget

import android.animation.ValueAnimator
import android.app.Activity
import android.app.ActivityOptions
import android.content.Intent
import android.graphics.Color
import android.graphics.Rect
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.content.res.ColorStateList
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_WEAK
import android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowInsets
import android.view.WindowManager
import android.view.animation.PathInterpolator
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import org.json.JSONObject
import java.io.File
import java.time.LocalTime
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * A folder widget, opened: everything inside it over the home screen, growing out of the widget itself.
 * With [ITEM] it only counts what was touched and goes there, and nothing is seen of it.
 */
class FolderActivity : Activity() {
    private lateinit var root: FrameLayout
    private var card: View? = null
    private var key = ""
    private var leaving = false
    private val dp get() = resources.displayMetrics.density
    private fun Number.dp() = (toFloat() * dp).roundToInt()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        begin(intent)
    }

    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent); leaving = false; begin(intent) }

    private fun begin(intent: Intent) {
        key = intent.getStringExtra("key").orEmpty()
        val fold = runCatching { JSONObject(File(Widgets.home(this, key), "tree.json").readText()).getJSONObject("fold") }.getOrNull() ?: return finish()
        val folder = Folder(this, Widgets.home(this, key).name, fold, LocalTime.now().hour, ::face)
        intent.getStringExtra(ITEM)?.let { id ->
            go(folder, folder.items.firstOrNull { it.id == id } ?: Folder.Item(id.substringBefore(':'), id.substringAfter(':'), ""), null)
            return finish()
        }
        window.setDecorFitsSystemWindows(false)
        root = FrameLayout(this).apply { setOnClickListener { leave() }; importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }
        card = null
        setContentView(root)
        if (folder.shut) unlock(folder) else show(folder)
    }

    private fun unlock(folder: Folder) {
        val by = BIOMETRIC_WEAK or DEVICE_CREDENTIAL
        if (getSystemService(BiometricManager::class.java).canAuthenticate(by) != BiometricManager.BIOMETRIC_SUCCESS) {
            Toast.makeText(this, "אין נעילת מסך בטלפון. אפשר לבטל את נעילת התיקייה בעריכת הווידג׳ט", Toast.LENGTH_LONG).show()
            return finish()
        }
        BiometricPrompt.Builder(this).setTitle(folder.name()).setAllowedAuthenticators(by).build().authenticate(CancellationSignal(), mainExecutor, object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = show(Folder(this@FolderActivity, Widgets.home(this@FolderActivity, key).name, open(key), LocalTime.now().hour, ::face))
            override fun onAuthenticationError(code: Int, words: CharSequence) = finish()
        })
    }

    /** The folder as it is behind its lock. */
    private fun open(key: String) = JSONObject(File(Widgets.home(this, key), "tree.json").readText()).getJSONObject("fold").apply { remove("lock") }

    private fun show(folder: Folder) {
        val area = root.rootWindowInsets?.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
        val wide = min(resources.displayMetrics.widthPixels - 40.dp(), 400.dp())
        val each = (wide - 24.dp()) / 4
        val soft = Color.argb(38, Color.red(folder.ink), Color.green(folder.ink), Color.blue(folder.ink))
        fun ripple(r: Float) = RippleDrawable(ColorStateList.valueOf(soft), null, GradientDrawable().apply { cornerRadius = r; setColor(Color.WHITE) })
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutDirection = if (folder.rtl) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
            background = GradientDrawable().apply { cornerRadius = 34f * dp; setColor(folder.ground) }
            clipToOutline = true
            elevation = 12f * dp
            isClickable = true
            setPadding(12.dp(), 8.dp(), 12.dp(), 0)
        }
        col.addView(LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL
            addView(TextView(this@FolderActivity).apply { text = folder.name(); textSize = 22f; typeface = face("heebo7"); setTextColor(folder.ink); maxLines = 1; ellipsize = TextUtils.TruncateAt.END; setPadding(14.dp(), 0, 14.dp(), 0); isAccessibilityHeading = true }, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
            addView(ImageView(this@FolderActivity).apply {
                setImageBitmap(pen(folder.ink)); scaleType = ImageView.ScaleType.CENTER; contentDescription = "עריכת התיקייה"; background = ripple(24f * dp)
                setOnClickListener { startActivity(Widgets.studio(this@FolderActivity, key)); finish() }
            }, LinearLayout.LayoutParams(48.dp(), 48.dp()))
        }, LinearLayout.LayoutParams(MATCH_PARENT, 60.dp()))
        val rows = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(0, 4.dp(), 0, 16.dp()) }
        if (folder.items.isEmpty()) rows.addView(TextView(this).apply { text = "התיקייה ריקה. העיפרון למעלה פותח את העריכה"; textSize = 16f; typeface = face("heebo5"); setTextColor(folder.ink); gravity = Gravity.CENTER; setPadding(16.dp(), 20.dp(), 16.dp(), 28.dp()) })
        folder.items.indices.chunked(4).forEach { l ->
            rows.addView(LinearLayout(this).apply {
                for (i in l) addView(LinearLayout(this@FolderActivity).apply {
                    val it = folder.items[i]
                    orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL; background = ripple(20f * dp); contentDescription = it.name
                    setPadding(2.dp(), 10.dp(), 2.dp(), 8.dp())
                    addView(ImageView(context).apply { setImageBitmap(folder.place(i, 60.dp())) }, LinearLayout.LayoutParams(60.dp(), 60.dp()))
                    addView(TextView(context).apply { text = it.name; textSize = 13f; typeface = face("heebo5"); setTextColor(folder.ink); alpha = .86f; gravity = Gravity.CENTER; maxLines = 1; ellipsize = TextUtils.TruncateAt.END; setPadding(0, 6.dp(), 0, 0); importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
                    setOnClickListener { v -> go(folder, it, v); leave() }
                }, LinearLayout.LayoutParams(each, WRAP_CONTENT))
            })
        }
        col.addView(ScrollView(this).apply { isVerticalScrollBarEnabled = false; overScrollMode = View.OVER_SCROLL_IF_CONTENT_SCROLLS; addView(rows) }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT, 1f))
        val from = intent.sourceBounds
        root.addView(col, FrameLayout.LayoutParams(wide, WRAP_CONTENT, Gravity.TOP or Gravity.CENTER_HORIZONTAL))
        card = col
        col.visibility = View.INVISIBLE
        col.post {
            // it opens where the widget is, as far as the screen lets it
            val top = (area?.top ?: 0) + 12.dp(); val end = root.height - (area?.bottom ?: 0) - 12.dp()
            val most = ((end - top) * .78f).roundToInt()
            val high = min(col.height, most)
            val y = (if (from != null) from.exactCenterY() - high / 2f else (root.height - high) / 2f).coerceIn(top.toFloat(), (end - high).toFloat().coerceAtLeast(top.toFloat()))
            col.layoutParams = (col.layoutParams as FrameLayout.LayoutParams).apply { height = high }
            col.y = y
            col.visibility = View.VISIBLE
            turn(0f, 1f, 300) {}
        }
    }

    /** Between the widget (0) and the open folder (1). */
    private fun turn(a: Float, b: Float, ms: Long, done: () -> Unit) {
        val v = card ?: return done()
        val from: Rect? = intent.sourceBounds
        val high = v.layoutParams.height.toFloat()
        val k = if (from == null) .84f else min(1f, min(from.width() / v.width.toFloat(), 1f).coerceAtLeast(from.height() / high * .5f)).coerceIn(.3f, .92f)
        val dx = if (from == null) 0f else from.exactCenterX() - (v.left + v.width / 2f)
        val dy = if (from == null) 0f else from.exactCenterY() - (v.y + high / 2f)
        val home = v.translationY
        v.pivotX = v.width / 2f; v.pivotY = high / 2f
        ValueAnimator.ofFloat(a, b).apply {
            duration = if (ValueAnimator.areAnimatorsEnabled()) ms else 0
            interpolator = PathInterpolator(.2f, .9f, .25f, 1f)
            addUpdateListener {
                val t = it.animatedValue as Float
                v.scaleX = k + (1 - k) * t; v.scaleY = v.scaleX
                v.translationX = dx * (1 - t); v.translationY = home + dy * (1 - t)
                v.alpha = (t * 2.2f).coerceIn(0f, 1f)
                root.setBackgroundColor(Color.argb((t * 96).roundToInt(), 0, 0, 0))
                if (Build.VERSION.SDK_INT >= 31) window.attributes = window.attributes.apply { flags = flags or WindowManager.LayoutParams.FLAG_BLUR_BEHIND; blurBehindRadius = (t * 28 * dp).roundToInt() }
            }
            addListener(object : android.animation.AnimatorListenerAdapter() { override fun onAnimationEnd(x: android.animation.Animator) = done() })
            start()
        }
    }

    private fun leave() { if (leaving) return; leaving = true; turn(1f, 0f, 190) { finish(); quiet() } }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() = if (card == null) finish() else leave()

    /** Whoever goes somewhere else leaves it closed behind them, and locked if it was. While the lock itself asks, there is no card yet. */
    override fun onStop() { super.onStop(); if (card != null && !isChangingConfigurations) finish() }

    private fun quiet() { if (Build.VERSION.SDK_INT >= 34) overrideActivityTransition(OVERRIDE_TRANSITION_CLOSE, 0, 0) else @Suppress("DEPRECATION") overridePendingTransition(0, 0) }

    private fun go(folder: Folder, it: Folder.Item, v: View?) {
        folder.opened(it.id)
        val i = runCatching { Widgets.target(this, Folder.action(it)) }.getOrNull()
        val how = v?.let { ActivityOptions.makeClipRevealAnimation(it, 0, 0, it.width, it.height).toBundle() }
        if (i == null || runCatching { startActivity(i, how) }.isFailure) Toast.makeText(this, "אין בטלפון אפליקציה שפותחת את זה", Toast.LENGTH_SHORT).show()
        sendBroadcast(Intent(this, WidgetTick::class.java)) // the order may have changed
    }

    private fun face(name: String) = Scene.face(this, name)

    private fun pen(colour: Int) = android.graphics.Bitmap.createBitmap(24.dp(), 24.dp(), android.graphics.Bitmap.Config.ARGB_8888).also { b ->
        val c = android.graphics.Canvas(b); c.scale(dp, dp)
        c.drawPath(androidx.core.graphics.PathParser.createPathFromPathData("M5 19l1-4.200L15.800 5a2 2 0 0 1 2.900 0l.3.300a2 2 0 0 1 0 2.900L9.200 18 5 19z"), android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { style = android.graphics.Paint.Style.STROKE; strokeWidth = 2f; strokeJoin = android.graphics.Paint.Join.ROUND; color = colour })
    }

    companion object { const val ITEM = "item" }
}
