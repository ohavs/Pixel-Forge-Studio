package com.ohav.pixelforge.wall

import android.Manifest
import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.SystemClock
import android.widget.Toast
import com.ohav.pixelforge.widget.Widgets

/**
 * A touch on the lock screen passes here: a recording begins at once, and what opens an app asks for the face, the finger or the code at once, and then opens it.
 * It stands over the lock screen for that moment, clear and still: the phone wants to see who asks, for the microphone as well.
 */
class Door : Activity() {
    /** The microphone is asked for as soon as this stands in front. */
    private var tape = false
    /** So is the finger, the face or the code: a phone answers at once only to what it sees, and to anything else not before somebody opens it by himself. */
    private var ask: (() -> Unit)? = null
    private var tries = 0
    /** When it was asked, how many times once more, and when this window stood in its place. */
    private var at = 0L
    private var again = 0
    private var stood = 0L
    override fun onEnterAnimationComplete() { super.onEnterAnimationComplete(); stood = SystemClock.uptimeMillis() }
    override fun onCreate(b: Bundle?) { if (intent.getStringExtra(WHAT) != "mic") setShowWhenLocked(true); super.onCreate(b); if (b == null) go(intent) else finish() }
    override fun onResume() { super.onResume(); hear(); ask?.invoke() }
    private fun hear() { if (tape) { tape = false; Tape.begin(this, true); window.decorView.postDelayed({ finish(); Finger.again() }, 700) } }
    override fun onRequestPermissionsResult(code: Int, names: Array<out String>, said: IntArray) { super.onRequestPermissionsResult(code, names, said)
        if (Tape.may(this)) { tape = true; if (hasWindowFocus()) hear() } else { Toast.makeText(this, "בלי הרשאה למיקרופון Rega לא יכולה להקליט", Toast.LENGTH_LONG).show(); finish() } }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); go(i) }

    private fun go(i: Intent) {
        val k = i.getStringExtra(WHAT).orEmpty(); val t0 = i.getLongExtra(AT, 0); val guard = getSystemService(KeyguardManager::class.java); val shut = guard.isKeyguardLocked
        fun note(s: String) = Wall.Notes.add(this, "door, $k${if (shut) ", locked" else ""}: $s")
        if (k == "mic") { note(Recorder.start(this)); return finish() }
        if (k == TAPE && Tape.may(this)) { tape = true; return }
        if (k == UP && !shut) return finish()
        fun open() { if (k == UP) return finish(); if (k == TAPE) return requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), 1); note(if (Widgets.target(this, i.getStringExtra(APP) ?: if (k == "alarm") "ALARM" else if (k == "sky") "WEATHER" else "CALENDAR")?.let { t -> runCatching { startActivity(t.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess } == true) "opened" else "nothing to open"); finish() }
        if (!shut) return open()
        tries = 0; again = 0
        fun unlock() { at = SystemClock.uptimeMillis(); guard.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() {
            override fun onDismissSucceeded() = open()
            // the moment this window comes to stand over the lock screen, the phone puts away a code that was already asked for. It is asked for again
            override fun onDismissCancelled() { val t = SystemClock.uptimeMillis(); val early = t - at < 900 || stood > at && t - stood < 900 || stood == 0L && t - at < 4000
                if (early && again++ < 3 && !isFinishing) { if (k != UP) note("the code was put away after ${t - at} ms (stood ${stood - at}), asked again"); window.decorView.postDelayed({ if (!isFinishing) unlock() }, 150); return }
                if (k != UP) note("stayed locked, after ${t - at} ms"); finish(); Finger.again() }
            // too early for this phone: once more, and only then is it opened behind the lock
            override fun onDismissError() { if (tries++ < 4 && !isFinishing) window.decorView.postDelayed({ unlock() }, 150L * tries) else { note("the phone did not ask"); open() } }
        }) }
        ask = { ask = null; if (k != UP) note("asked to unlock after ${SystemClock.uptimeMillis() - t0} ms"); unlock() }
    }

    companion object {
        private const val WHAT = "what"; private const val AT = "at"; private const val APP = "app"
        /** Nothing to open: only what a swipe up does on a lock screen. */
        const val UP = "up"
        /** A recording of our own. */
        const val TAPE = "tape"
        fun open(c: Context, k: String, app: String? = null) = runCatching { c.startActivity(Intent(c, Door::class.java).putExtra(WHAT, k).putExtra(APP, app).putExtra(AT, SystemClock.uptimeMillis()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)) }
    }
}
