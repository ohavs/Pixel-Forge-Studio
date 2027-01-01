package com.ohav.pixelforge.widget

import android.app.Activity
import android.app.Application
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.WindowManager
import java.io.File
import java.time.LocalTime
import java.time.format.DateTimeFormatter

/**
 * The way from a widget to another app, when a finger may come right after leaving the one before. The phone is then still putting that one away, and the end
 * of it sets the home screen, or the old app, over whatever began meanwhile. So [a], of which nothing is seen, does not leave as soon as it asked for the app:
 * it stays under it until something covers it, and asks once more then. An app that stands in front already does not notice, as with a second touch on its icon.
 */
class Hop private constructor(private val a: Activity, private val to: Intent) : Application.ActivityLifecycleCallbacks {
    private val hand = Handler(Looper.getMainLooper())
    private val born = SystemClock.uptimeMillis()
    private val tale = StringBuilder("${LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss.SSS"))} ${to.component?.packageName ?: to.`package` ?: to.action}")
    private var asked = 0
    private var over = false
    /** Nothing came over it although it was asked for. */
    private val waits = Runnable { if (!over && asked < 3) ask("nothing came") }
    private val late = Runnable { end("late") }

    private fun note(what: String) { tale.append(" · ${SystemClock.uptimeMillis() - born} $what") }

    private fun ask(why: String): Boolean {
        asked++; note(why)
        return runCatching { a.startActivity(Intent(to)) }.onFailure { note("refused ${it.javaClass.simpleName}") }.isSuccess
    }

    private fun begin(): Boolean {
        if (!ask("asked")) return false
        // whoever touches the home screen again before the app came touches the home screen
        a.window.addFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE)
        a.registerActivityLifecycleCallbacks(this)
        hand.postDelayed(late, 4000)
        return true
    }

    override fun onActivityResumed(x: Activity) { note("in front"); hand.removeCallbacks(waits); hand.postDelayed(waits, 350) }
    override fun onActivityPaused(x: Activity) { note("left"); hand.removeCallbacks(waits) }
    override fun onActivityStopped(x: Activity) {
        if (over) return
        // a page or a number asked for twice would open twice; the first screen of an app only comes to the front
        if (to.action == Intent.ACTION_MAIN) ask("covered") else note("covered")
        end("")
    }

    private fun end(why: String) {
        if (over) return
        if (why.isNotEmpty()) note(why)
        drop(); a.finish()
        val line = tale.toString(); val c = a.applicationContext
        if (com.ohav.pixelforge.BuildConfig.LAB) android.util.Log.i("Rega", "hop: $line")
        Thread { write(c, line) }.start()
    }

    private fun drop() {
        over = true; hand.removeCallbacksAndMessages(null)
        a.unregisterActivityLifecycleCallbacks(this); a.window.clearFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE)
        if (last === this) last = null
    }

    override fun onActivityCreated(x: Activity, state: Bundle?) {}
    override fun onActivityStarted(x: Activity) {}
    override fun onActivitySaveInstanceState(x: Activity, state: Bundle) {}
    override fun onActivityDestroyed(x: Activity) { if (!over) drop() }

    companion object {
        private var last: Hop? = null

        /** False when nothing answers, and then [a] is as it was. */
        fun to(a: Activity, i: Intent): Boolean { leave(a); val h = Hop(a, i); return h.begin().also { if (it) last = h } }

        /** [a] is needed for something else now. */
        fun leave(a: Activity) { last?.takeIf { it.a === a }?.drop() }

        private fun file(c: Context) = File(c.noBackupFilesDir, "hops.txt")
        @Synchronized private fun write(c: Context, line: String) { runCatching { file(c).let { f -> f.writeText(((if (f.exists()) f.readLines() else emptyList()) + line).takeLast(24).joinToString("\n")) } } }
        /** The last touches that went this way, for the journal: one that is missing was never told to us by the home screen. */
        fun tales(c: Context): String = runCatching { file(c).readText() }.getOrDefault("")
    }
}

/** What a touch on one of the apps of a widget passes through. */
class HopActivity : Activity() {
    override fun onCreate(state: Bundle?) { super.onCreate(state); com.ohav.pixelforge.wall.Wall.took(this); begin() }
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent); com.ohav.pixelforge.wall.Wall.took(this); begin() }

    private fun begin() {
        val i = runCatching { Widgets.target(this, intent.getStringExtra("go").orEmpty()) }.getOrNull()
        if (i == null || !Hop.to(this, i)) finish()
    }
}
