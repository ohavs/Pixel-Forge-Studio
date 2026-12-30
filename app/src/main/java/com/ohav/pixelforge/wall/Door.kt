package com.ohav.pixelforge.wall

import android.Manifest
import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import com.ohav.pixelforge.widget.Widgets

/**
 * A touch on the lock screen passes here: a recording begins at once, and what opens an app asks for the finger or the code first, and then opens it.
 * For a recording of our own it stands over the lock screen for a moment, clear and still, when the phone wants to see who asks for the microphone.
 */
class Door : Activity() {
    /** The microphone is asked for as soon as this stands in front. */
    private var tape = false
    override fun onCreate(b: Bundle?) { if (intent.getStringExtra(WHAT) == TAPE && Tape.may(this)) setShowWhenLocked(true); super.onCreate(b); if (b == null) go(intent) else finish() }
    override fun onResume() { super.onResume(); hear() }
    private fun hear() { if (tape) { tape = false; Tape.begin(this, true); window.decorView.postDelayed({ finish(); Finger.again() }, 700) } }
    override fun onRequestPermissionsResult(code: Int, names: Array<out String>, said: IntArray) { super.onRequestPermissionsResult(code, names, said)
        if (Tape.may(this)) { tape = true; if (hasWindowFocus()) hear() } else { Toast.makeText(this, "בלי הרשאה למיקרופון Rega לא יכולה להקליט", Toast.LENGTH_LONG).show(); finish() } }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); go(i) }

    private fun go(i: Intent) {
        val k = i.getStringExtra(WHAT).orEmpty(); val guard = getSystemService(KeyguardManager::class.java); val shut = guard.isKeyguardLocked
        fun note(s: String) = Wall.Notes.add(this, "door, $k${if (shut) ", locked" else ""}: $s")
        if (k == "mic") { note(Recorder.start(this)); return finish() }
        if (k == TAPE && Tape.may(this)) { tape = true; return }
        if (k == UP && !shut) return finish()
        fun open() { if (k == UP) return finish(); if (k == TAPE) return requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), 1); note(if (Widgets.target(this, if (k == "alarm") "ALARM" else "CALENDAR")?.let { t -> runCatching { startActivity(t.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess } == true) "opened" else "nothing to open"); finish() }
        if (!shut) open() else guard.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() {
            override fun onDismissSucceeded() = open()
            override fun onDismissCancelled() { if (k != UP) note("stayed locked"); finish(); Finger.again() }
            override fun onDismissError() { note("the phone did not ask"); open() }
        })
    }

    companion object {
        private const val WHAT = "what"
        /** Nothing to open: only what a swipe up does on a lock screen. */
        const val UP = "up"
        /** A recording of our own. */
        const val TAPE = "tape"
        fun open(c: Context, k: String) = runCatching { c.startActivity(Intent(c, Door::class.java).putExtra(WHAT, k).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)) }
    }
}
