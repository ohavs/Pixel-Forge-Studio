package com.ohav.pixelforge.wall

import android.content.Context
import com.google.android.gms.tasks.Tasks
import com.google.android.gms.wearable.CapabilityClient
import com.google.android.gms.wearable.MessageClient
import com.google.android.gms.wearable.Wearable
import org.json.JSONObject
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.concurrent.thread

/** The battery of the watch. The watch is asked only when somebody looks at the lock screen, and not more than once in a few minutes; its Rega answers. */
object Wrist {
    private const val MARK = "rega_watch4"
    private const val FRESH = 4 * 60_000L
    private const val OLD = 6 * 3600_000L
    private val busy = AtomicBoolean()

    private fun file(c: Context) = File(c.filesDir, "wall/wrist.json")
    private fun read(c: Context) = runCatching { JSONObject(file(c).readText()) }.getOrNull()
    private fun age(c: Context) = read(c)?.let { System.currentTimeMillis() - it.optLong("at") }?.takeIf { it >= 0 } ?: Long.MAX_VALUE
    /** The last word of the watch, or null when it is too old to be true. */
    fun kept(c: Context): Int? = if (age(c) > OLD) null else read(c)?.optInt("b", -1)?.takeIf { it in 0..100 }
    fun due(c: Context) = age(c) > FRESH

    /** Asks, not on the thread of the caller; [then] comes on a thread of its own, and only with an answer. */
    fun ask(c: Context, then: (Int) -> Unit = {}) { if (busy.compareAndSet(false, true)) thread(name = "wrist") { try { now(c)?.let(then) } finally { busy.set(false) } } }

    /** Asks and waits. Null: no watch is near, or its Rega does not know this question yet. */
    fun now(c: Context): Int? = runCatching {
        val app = c.applicationContext; val messages = Wearable.getMessageClient(app); val told = CountDownLatch(1); var b = -1
        val node = Tasks.await(Wearable.getCapabilityClient(app).getCapability(MARK, CapabilityClient.FILTER_REACHABLE), 5, TimeUnit.SECONDS).nodes.firstOrNull()?.id ?: return null
        val ear = MessageClient.OnMessageReceivedListener { e -> if (e.path == "/wf2/level") { b = runCatching { JSONObject(String(e.data)).getInt("b") }.getOrDefault(-1); told.countDown() } }
        Tasks.await(messages.addListener(ear), 5, TimeUnit.SECONDS)
        try { Tasks.await(messages.sendMessage(node, "/wf2/battery", ByteArray(0)), 5, TimeUnit.SECONDS); told.await(8, TimeUnit.SECONDS) } finally { messages.removeListener(ear) }
        b.takeIf { it in 0..100 }?.also { v -> val f = file(c); f.parentFile!!.mkdirs(); val t = File(f.path + ".new" + android.os.Process.myPid()); t.writeText(JSONObject().put("b", v).put("at", System.currentTimeMillis()).toString()); t.renameTo(f) }
    }.getOrNull()
}
