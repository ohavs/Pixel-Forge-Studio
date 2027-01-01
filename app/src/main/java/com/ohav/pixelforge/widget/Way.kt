package com.ohav.pixelforge.widget

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.widget.Toast
import com.ohav.pixelforge.BuildConfig
import com.ohav.pixelforge.wall.Wall
import java.io.File
import java.time.LocalTime
import java.time.format.DateTimeFormatter

/**
 * From a touch on a widget to the screen it opens. The home screen only says that it was touched, and what opens is opened from here, with no screen of ours in between:
 * one that stands there for a moment while an app is still on its way out brings that app back, and so does, on some phones, whatever the home screen opens then by itself.
 * A touch is allowed to open from here also in the half second after going home, when nobody but the home screen is.
 *
 * The phone may still put the app that was just left over the new one. It is not told to anybody, so a touch that came [SOON] after going home asks twice more: an app
 * that is there already does not notice. When the home screen came is known from our wallpaper. Without it a touch asks once more when it opens another app than the last one.
 */
open class Way : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        Wall.took(c)
        val key = i.getStringExtra("key").orEmpty(); val item = i.getStringExtra(ITEM)
        val to = when (val way = i.getStringExtra("way")) {
            "screen" -> runCatching { Intent.parseUri(i.getStringExtra("to"), Intent.URI_INTENT_SCHEME) }.getOrNull()
            "press" -> { runCatching { Widgets.press(c, i.getStringExtra("go").orEmpty(), key)?.send() }; null }
            else -> if (item == null) Widgets.screen(c, "FOLDER", key).takeIf { way == "list" } else Folder.Item(item.substringBefore(':'), item.substringAfter(':'), "").let {
                // what only turns something on or off opens nothing
                if (it.t == "act" && Keys.flip(c, it.v)) { c.sendBroadcast(Intent(c, WidgetTick::class.java)); return }
                runCatching { Widgets.target(c, Folder.action(it)) }.getOrNull() ?: return Toast.makeText(c, "אין בטלפון אפליקציה שפותחת את זה", Toast.LENGTH_SHORT).show()
            }
        }
        if (to != null) { if (to.component?.packageName == c.packageName) to.sourceBounds = i.sourceBounds; open(c.applicationContext, to) }
        // what is learned from the touch is written after it was answered, where the widgets are drawn
        val stand = i.getIntExtra("stand", 0); val learns = item != null && i.getBooleanExtra("learn", false)
        if (stand != 0 || learns) c.sendBroadcast(Intent(c, WidgetTick::class.java).putExtra("key", key).putExtra("passed", true).putExtra("stand", stand).apply { if (learns) putExtra(ITEM, item); sourceBounds = i.sourceBounds })
    }

    companion object {
        const val ITEM = "item"
        /** So long after going home the app that was left may still come back. */
        private const val SOON = 1200L
        private const val SETTLED = 1300L

        /** Our wallpaper lives for as long as the home screen does, so there a touch never waits for the app to wake up, and it is known since when the home screen is seen. */
        internal fun at(c: Context): Class<out Way> = if (Wall.on(c)) WallWay::class.java else Way::class.java

        private fun pending(c: Context, way: String, name: String, key: String, open: Boolean, more: Intent.() -> Unit) = PendingIntent.getBroadcast(c, name.hashCode(),
            Intent(c, at(c)).setAction(name).putExtra("way", way).putExtra("key", key).addFlags(Intent.FLAG_RECEIVER_FOREGROUND).apply(more), PendingIntent.FLAG_UPDATE_CURRENT or if (open) PendingIntent.FLAG_MUTABLE else PendingIntent.FLAG_IMMUTABLE)

        /** [a] is the action, and [to] the screen it opens. [place]: the home screen adds where the widget stands, for what grows out of it. */
        internal fun screen(c: Context, a: String, to: Intent, key: String, place: Boolean): PendingIntent = pending(c, "screen", "$a@$key", key, place) { putExtra("to", to.toUri(Intent.URI_INTENT_SCHEME)) }
        /** One thing of a folder that counts what is opened from it. */
        internal fun item(c: Context, id: String, key: String): PendingIntent = pending(c, "item", "ITEM:$id@$key", key, false) { putExtra(ITEM, id).putExtra("learn", true) }
        /** For all the lines of a list together: the touch brings along which thing it was, and without one it opens the folder. */
        internal fun list(c: Context, key: String, learns: Boolean): PendingIntent = pending(c, "list", "LIST@$key", key, true) { putExtra("learn", learns) }
        /** The whole of a widget that learns from every touch where it stands (Vista.kt). [to] is what it opens, and when it opens nothing, [go] is what it does. */
        internal fun stand(c: Context, id: Int, key: String, go: String, to: Intent?): PendingIntent = pending(c, if (to != null) "screen" else "press", "STAND:$id", key, true) { putExtra("stand", id); if (to != null) putExtra("to", to.toUri(Intent.URI_INTENT_SCHEME)) else putExtra("go", go) }

        /* ---- what happens after going home ---- */
        private val hand = Handler(Looper.getMainLooper())
        private val asks = Any()
        private val ends = Any()
        private var came = 0L
        private var touched = 0L
        private var last = ""
        private var zero = 0L
        private var tale: StringBuilder? = null
        private fun now() = SystemClock.uptimeMillis()
        private fun note(what: String, at: Long = now()) { tale?.append(" · ${at - zero} $what") }
        private fun begin(at: Long) { zero = at; tale = StringBuilder(LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss.SSS"))) }

        private fun open(c: Context, to: Intent) {
            hand.removeCallbacksAndMessages(asks); touched = now(); if (tale == null) begin(touched)
            val name = (to.component?.packageName ?: to.`package` ?: to.action).orEmpty().substringAfterLast('.'); note("touch $name")
            fun ask() = runCatching { c.startActivity(Intent(to).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.onFailure { note(it.javaClass.simpleName) }.isSuccess
            if (!ask()) Toast.makeText(c, "אין בטלפון אפליקציה שפותחת את זה", Toast.LENGTH_SHORT).show()
            else if (to.component?.packageName != c.packageName) {
                // the first screen of an app may be asked for at any time; a number to dial or a site only once more, when all is quiet
                val main = to.action == Intent.ACTION_MAIN; val quiet = maxOf(came + SETTLED, touched + 800)
                val more = if (came > 0) (if (touched - came >= SOON) emptyList() else if (main) listOf(touched + 400, quiet) else listOf(quiet)) else if (main && last.isNotEmpty() && last != name) listOf(touched + 700) else emptyList()
                for (at in more) hand.postAtTime({ note("again $name"); ask() }, asks, at)
                last = name
            }
            end(c, 3500)
        }

        /** Told by our wallpaper: the home screen is seen, or is covered. */
        fun home(c: Context, seen: Boolean) {
            if (!seen) return note("covered")
            // whoever went home again does not wait for it any more
            if (now() - touched > 500) hand.removeCallbacksAndMessages(asks)
            if (now() - came > 300) { write(c); came = now(); begin(came) }
            note("home")
        }
        /** And a finger that came down on the home screen, whatever it touched. */
        fun finger(c: Context, at: Long) { if (came > 0 && at - came in 0..SOON * 2) { note("finger", at); end(c, 3500) } }

        /** As when the app begins. */
        internal fun forget(c: Context) { hand.removeCallbacksAndMessages(null); came = 0; touched = 0; last = ""; tale = null; file(c).delete() }

        private fun end(c: Context, ms: Long) { hand.removeCallbacksAndMessages(ends); hand.postAtTime({ write(c) }, ends, now() + ms) }
        private fun write(c: Context) {
            hand.removeCallbacksAndMessages(ends); val line = tale?.toString() ?: return; tale = null
            if ("touch" !in line && "finger" !in line) return
            if (BuildConfig.LAB) Log.i("Rega", "way: $line")
            val f = file(c); Thread { synchronized(ends) { runCatching { f.writeText(((if (f.exists()) f.readLines() else emptyList()) + line).takeLast(40).joinToString("\n")) } } }.start()
        }
        private fun file(c: Context) = File(c.noBackupFilesDir, "ways.txt")
        /** The last times that somebody went home and touched something at once, for the journal: milliseconds since the home screen was seen. */
        fun tales(c: Context): String = runCatching { file(c).readText() }.getOrDefault("")
    }
}

/** The same, where the wallpaper lives. */
class WallWay : Way()
