package com.ohav.pixelforge.press

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.Message
import android.os.Messenger
import com.ohav.pixelforge.wire.Stopped
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeout
import org.json.JSONObject
import java.io.File

/** The room is not there: it did not open, or it closed in the middle. The page then draws by itself, as it did before there was a room. */
class RoomGone(what: String) : Exception(what)

/** The app's side of [BakeService]. All of it runs on the main thread. */
class BakeRoom(private val c: Context, private val scope: CoroutineScope) {
    private var line: ServiceConnection? = null
    private var haste: ServiceConnection? = null
    private var mouth = CompletableDeferred<Messenger>()
    private var leaving: Job? = null
    private var count = 0
    private var now: String? = null
    private var told: CompletableDeferred<String>? = null
    private var step: (Float) -> Unit = {}

    /** The pictures of the last job, and its tree when it was a widget. */
    var at = File(c.cacheDir, "bake/none"); private set

    private val ear = Messenger(object : Handler(Looper.getMainLooper()) {
        override fun handleMessage(m: Message) {
            if (m.data.getString("id") != now) return
            when (m.what) {
                BakeService.STEP -> step(m.data.getFloat("p"))
                BakeService.DONE -> told?.complete(m.data.getString("log") ?: "")
                BakeService.FAIL -> told?.completeExceptionally(RoomGone(m.data.getString("what") ?: ""))
            }
        }
    })

    private inner class Line : ServiceConnection {
        override fun onServiceConnected(n: ComponentName, b: IBinder) { if (line === this) mouth.complete(Messenger(b)) }
        override fun onServiceDisconnected(n: ComponentName) { if (line === this) { told?.completeExceptionally(RoomGone("the room closed")); shut() } }
    }

    private object Hurry : ServiceConnection {
        override fun onServiceConnected(n: ComponentName, b: IBinder) {}
        override fun onServiceDisconnected(n: ComponentName) {}
    }

    private val door get() = Intent(c, BakeService::class.java)

    /** With no hurry the room works where the phone keeps its background work, away from what draws the screen. */
    private fun hurry(on: Boolean) {
        if (on == (haste != null)) return
        if (on) { if (c.bindService(door, Hurry, Context.BIND_AUTO_CREATE)) haste = Hurry } else { runCatching { c.unbindService(Hurry) }; haste = null }
    }

    /**
     * Draws a design. [q]: "face" and "o" as bake.html wants them, and "key" when it is to be built into a watch face, which then waits in FaceBuilder.kept.
     * [gentle]: nobody waits for it. Returns how long everything took, for the journal.
     */
    suspend fun run(q: JSONObject, gentle: Boolean, onStep: (Float) -> Unit): String {
        leaving?.cancel()
        val id = "j${System.currentTimeMillis().toString(36)}${count++}"
        val done = CompletableDeferred<String>(); told = done; step = onStep; now = id
        try {
            if (line == null) {
                mouth = CompletableDeferred()
                val l = Line(); line = l
                if (!c.bindService(door, l, Context.BIND_AUTO_CREATE or Context.BIND_NOT_FOREGROUND)) { shut(); throw RoomGone("the room does not open") }
            }
            hurry(!gentle)
            val to = withTimeout(15_000) { mouth.await() }
            if (done.isCompleted) return done.await() // called off while the room was opening
            at = File(c.cacheDir, "bake/$id")
            to.send(Message.obtain(null, BakeService.RUN).apply { replyTo = ear; data = Bundle().apply { putString("id", id); putString("q", q.toString()); putString("at", at.path) } })
            return withTimeout(if (gentle) 180_000 else 90_000) { done.await() }
        } catch (e: TimeoutCancellationException) {
            shut(); throw RoomGone("the room does not answer")
        } finally {
            if (!done.isCompleted) stop()
            if (now == id) { now = null; told = null }
            hurry(false)
            leaving = scope.launch { delay(60_000); shut() } // a face is often followed by another; after a minute the memory goes back to the phone
        }
    }

    /** Somebody waits after all for what was begun without hurry. */
    fun haste() { if (now != null) hurry(true) }

    /** The job that runs now is no longer needed. */
    fun stop() {
        val id = now ?: return
        if (mouth.isCompleted) runCatching { mouth.getCompleted().send(Message.obtain(null, BakeService.STOP).apply { data = Bundle().apply { putString("id", id) } }) }
        told?.completeExceptionally(Stopped())
    }

    fun shut() { hurry(false); line?.let { l -> runCatching { c.unbindService(l) } }; line = null }
}
