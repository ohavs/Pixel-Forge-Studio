package com.ohav.pixelforge.wall

import android.accessibilityservice.AccessibilityService
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.AudioPlaybackConfiguration
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import java.io.File
import kotlin.math.abs
import kotlin.math.hypot

/**
 * Hears a finger on the pieces of the lock screen. Android gives no wallpaper the touches of a locked screen, and only a service of this kind may stand above it.
 * It asks for no events and cannot read the screen: all it has is a clear window over each piece, from the moment the lock screen is seen until a finger comes
 * down anywhere else. Whatever comes after that, the pad for the code among it, is never covered. Only while Rega records does the window of the microphone come
 * back once the fingers rest, so that a recording can always be ended ([aside]). It lives in the process of the wallpaper.
 */
class Finger : AccessibilityService() {
    private val main = Handler(Looper.getMainLooper())
    private val pads = ArrayList<View>()
    private val leave = Runnable { aside() }
    /** The microphone, while it waits for quiet with its window taken away, and what a touch on it does. */
    private var mic: Bits.Spot? = null
    private var then: ((String) -> Unit)? = null
    /** Touches elsewhere since the windows were laid: with every one of them the quiet has to be longer, up to eight seconds. So nobody who types a code meets it. */
    private var times = 0
    private val back = Runnable { val q = mic; val p = then; val n = times; if (Tape.since > 0 && q != null && p != null) { put(listOf(q), p); times = n } else off() }
    // a call or an alarm that rings over the lock screen has buttons of its own there, and nothing may stand before them
    private val sound by lazy { getSystemService(AudioManager::class.java) }
    private fun rings(l: List<AudioPlaybackConfiguration>) = sound.mode != AudioManager.MODE_NORMAL || l.any { it.audioAttributes.usage == AudioAttributes.USAGE_ALARM || it.audioAttributes.usage == AudioAttributes.USAGE_NOTIFICATION_RINGTONE }
    private val ear = object : AudioManager.AudioPlaybackCallback() { override fun onPlaybackConfigChanged(l: List<AudioPlaybackConfiguration>) { if (rings(l)) off() } }

    override fun onServiceConnected() { super.onServiceConnected(); me = this; Wall.Notes.add(this, "the finger is on"); asks.toList().forEach { it() } }
    override fun onUnbind(intent: Intent?): Boolean { off(); if (me === this) me = null; return super.onUnbind(intent) }
    override fun onDestroy() { off(); if (me === this) me = null; super.onDestroy() }
    override fun onAccessibilityEvent(e: AccessibilityEvent?) = Unit
    override fun onInterrupt() = Unit

    private fun put(l: List<Bits.Spot>, press: (String) -> Unit) {
        off(); if (rings(sound.activePlaybackConfigurations)) return; val m = getSystemService(WindowManager::class.java)
        for (q in l) { val k = q.k; val r = q.at
            val p = WindowManager.LayoutParams(r.width().toInt(), r.height().toInt(), r.left.toInt(), r.top.toInt(), WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.TRANSPARENT)
            p.gravity = Gravity.TOP or Gravity.LEFT; p.fitInsetsTypes = 0; p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS; p.title = "Rega $k"
            val v = Pad(k, press); v.contentDescription = q.said; runCatching { m.addView(v, p); pads += v }.onFailure { Wall.Notes.add(this, "no window for $k: $it") }
        }
        mic = l.firstOrNull { it.k == "mic" }; then = press
        if (pads.isNotEmpty()) sound.registerAudioPlaybackCallback(ear, main)
        if (told != pads.size) { told = pads.size; Wall.Notes.add(this, "windows for a finger: $told") }
    }
    /** Out of the way of a finger. While Rega records, a point of a window that takes no touch stays to be told of the next ones. */
    private fun aside() {
        val q = mic; val p = then; val n = times + 1; off(); if (Tape.since == 0L || q == null || p == null) return
        val m = getSystemService(WindowManager::class.java); val v = object : View(this) { override fun onTouchEvent(e: MotionEvent): Boolean { if (e.actionMasked == MotionEvent.ACTION_OUTSIDE) { times++; rest() }; return false } }
        runCatching { m.addView(v, WindowManager.LayoutParams(1, 1, WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH, PixelFormat.TRANSPARENT).apply { gravity = Gravity.TOP or Gravity.LEFT; title = "RegaWaits" }); pads += v }
        if (pads.isNotEmpty()) { sound.registerAudioPlaybackCallback(ear, main); mic = q; then = p; times = n; rest() }
    }
    private fun rest() { main.removeCallbacks(back); main.postDelayed(back, minOf(8000L, 1500L * (times + 1))) }
    private fun off() { main.removeCallbacks(leave); main.removeCallbacks(back); mic = null; then = null; times = 0; if (pads.isEmpty()) return; val m = getSystemService(WindowManager::class.java); for (v in pads) runCatching { m.removeViewImmediate(v) }; pads.clear(); sound.unregisterAudioPlaybackCallback(ear) }

    /** One piece. A short touch presses it; a swipe that began on it does what it does anywhere on a lock screen. */
    private inner class Pad(val k: String, val press: (String) -> Unit) : View(this@Finger) {
        private var x0 = 0f; private var y0 = 0f
        override fun onTouchEvent(e: MotionEvent): Boolean {
            when (e.actionMasked) {
                // told also of a touch on another of the pieces, which then takes it back
                MotionEvent.ACTION_OUTSIDE -> { main.removeCallbacks(leave); main.postDelayed(leave, 90) }
                MotionEvent.ACTION_DOWN -> { main.post { main.removeCallbacks(leave) }; x0 = e.rawX; y0 = e.rawY }
                MotionEvent.ACTION_UP -> { val dx = e.rawX - x0; val dy = e.rawY - y0
                    if (hypot(dx, dy) < ViewConfiguration.get(context).scaledTouchSlop * 2) { if (e.eventTime - e.downTime < 600) { performClick(); if (k in GO) off(); press(k) } }
                    else if (abs(dy) > abs(dx)) { off(); if (dy < 0) Door.open(context, Door.UP) else performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS) } }
            }
            return true
        }
        override fun performClick(): Boolean = super.performClick()
    }

    companion object {
        /** Those that lead out of the lock screen. */
        private val GO = setOf("alarm", "day")
        private var me: Finger? = null
        private var told = -1
        /** The wallpapers that want to know when a finger can be heard, or can be heard again. */
        val asks = LinkedHashSet<() -> Unit>()
        fun again() = asks.toList().forEach { it() }
        fun lay(l: List<Bits.Spot>, press: (String) -> Unit) { me?.put(l, press) }
        fun clear() { me?.off() }

        private fun name(c: Context) = ComponentName(c, Finger::class.java)
        private fun mark(c: Context) = File(c.filesDir, "wall/passes")
        /** This phone does give its wallpaper the touches of the lock screen. */
        fun passes(c: Context) = runCatching { mark(c).apply { parentFile!!.mkdirs() }.createNewFile() }.getOrDefault(false)
        /** Whether a touch is answered: the person allowed it, or this phone does not need it. */
        fun on(c: Context) = mark(c).exists() || Settings.Secure.getString(c.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES).orEmpty().split(':').any { ComponentName.unflattenFromString(it) == name(c) }
        /** The page of the phone where it is allowed, with ours marked where the phone knows how to. */
        fun ask(c: Context): Boolean { val n = name(c).flattenToString(); return runCatching { c.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).putExtra(":settings:fragment_args_key", n).putExtra(":settings:show_fragment_args", Bundle().apply { putString(":settings:fragment_args_key", n) }).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess }
    }
}
