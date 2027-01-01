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
 * The way from a widget to another app through a screen of ours, of which nothing is seen. For half a second after someone went home Android lets only the home
 * screen open anything (ActivityTaskManagerService.stopAppSwitches). Whoever else asks is refused without a word, and if [a] left then, the app that was left a moment
 * ago would come back. So it stays, and asks again until something stands in front of it. What the home screen can open by itself never comes here (Folder.straight).
 */
class Hop private constructor(private val a: Activity, private val to: Intent) : Application.ActivityLifecycleCallbacks {
    private val hand = Handler(Looper.getMainLooper())
    private val born = SystemClock.uptimeMillis()
    private val tale = StringBuilder("${LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss.SSS"))} ${to.component?.packageName ?: to.action}")
    private var asked = 0
    private var over = false
    private val again = object : Runnable { override fun run() { if (ask()) hand.postDelayed(this, EACH) else end("refused") } }
    private val late = Runnable { end("nothing came") }

    private fun note(what: String) { tale.append(" · ${SystemClock.uptimeMillis() - born} $what") }

    private fun ask(): Boolean { asked++; return runCatching { a.startActivity(Intent(to)) }.onFailure { note(it.javaClass.simpleName) }.isSuccess }

    private fun begin(): Boolean {
        if (!ask()) return false
        // whoever touches the home screen again before the app came touches the home screen
        a.window.addFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE)
        a.registerActivityLifecycleCallbacks(this)
        hand.postDelayed(late, 3000)
        return true
    }

    override fun onActivityResumed(x: Activity) { note("in front"); hand.removeCallbacks(again); hand.postDelayed(again, EACH) }
    override fun onActivityPaused(x: Activity) = end("gone")
    override fun onActivityStopped(x: Activity) = end("gone")
    override fun onActivityDestroyed(x: Activity) { if (!over) drop() }
    override fun onActivityCreated(x: Activity, state: Bundle?) {}
    override fun onActivityStarted(x: Activity) {}
    override fun onActivitySaveInstanceState(x: Activity, state: Bundle) {}

    private fun end(how: String) {
        if (over) return
        note("$how, asked $asked"); drop(); a.finish()
        val line = tale.toString(); val c = a.applicationContext
        if (com.ohav.pixelforge.BuildConfig.LAB) android.util.Log.i("Rega", "hop: $line")
        Thread { write(c, line) }.start()
    }

    private fun drop() {
        over = true; hand.removeCallbacksAndMessages(null)
        a.unregisterActivityLifecycleCallbacks(this); a.window.clearFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE)
        if (last === this) last = null
    }

    companion object {
        /** An app that was let in stands in front long before that. */
        private const val EACH = 200L
        private var last: Hop? = null

        /** False when nothing answers, and then [a] is as it was. Otherwise it leaves by itself. */
        fun to(a: Activity, i: Intent): Boolean { leave(a); val h = Hop(a, i); return h.begin().also { if (it) last = h } }

        /** [a] is needed for something else now. */
        fun leave(a: Activity) { last?.takeIf { it.a === a }?.drop() }

        private fun file(c: Context) = File(c.noBackupFilesDir, "hops.txt")
        @Synchronized private fun write(c: Context, line: String) { runCatching { file(c).let { f -> f.writeText(((if (f.exists()) f.readLines() else emptyList()) + line).takeLast(24).joinToString("\n")) } } }
        /** The last touches that went this way, for the journal. */
        fun tales(c: Context): String = runCatching { file(c).readText() }.getOrDefault("")
    }
}
