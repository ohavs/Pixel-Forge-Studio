package com.ohav.pixelforge.wall

import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.os.Bundle
import com.ohav.pixelforge.widget.Widgets

/** A touch on the lock screen passes here: a recording begins at once, and what opens an app asks for the finger or the code first, and then opens it. */
class Door : Activity() {
    override fun onCreate(b: Bundle?) { super.onCreate(b); if (b == null) go(intent) else finish() }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); go(i) }

    private fun go(i: Intent) {
        val k = i.getStringExtra(WHAT).orEmpty(); val guard = getSystemService(KeyguardManager::class.java); val shut = guard.isKeyguardLocked
        fun note(s: String) = Wall.Notes.add(this, "door, $k${if (shut) ", locked" else ""}: $s")
        if (k == "mic") { note(Recorder.start(this)); return finish() }
        if (k == UP && !shut) return finish()
        fun open() { if (k == UP) return finish(); note(if (Widgets.target(this, if (k == "alarm") "ALARM" else "CALENDAR")?.let { t -> runCatching { startActivity(t.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess } == true) "opened" else "nothing to open"); finish() }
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
        fun open(c: Context, k: String) = runCatching { c.startActivity(Intent(c, Door::class.java).putExtra(WHAT, k).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)) }
    }
}
