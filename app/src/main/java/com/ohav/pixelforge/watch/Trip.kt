package com.ohav.pixelforge.watch

import android.content.Context
import android.util.Base64
import com.google.android.gms.tasks.Tasks
import com.google.android.gms.wearable.ChannelClient
import com.google.android.gms.wearable.MessageClient
import com.google.android.gms.wearable.Wearable
import com.ohav.pixelforge.wire.Courier
import com.ohav.pixelforge.wire.Road
import org.json.JSONArray
import org.json.JSONObject
import java.io.DataInputStream
import java.net.Inet4Address
import java.net.NetworkInterface
import java.net.ServerSocket
import java.security.SecureRandom
import kotlin.concurrent.thread

/**
 * One journey of a face to the watch. It begins with a hello, sent while the face is still being made, and the watch
 * opens a Bluetooth channel and a Wi-Fi connection back to the phone. With a [version] it carries a new watch app instead.
 */
class Trip(context: Context, private val node: String, private val version: Int = 0, progress: (Float, Boolean) -> Unit) {
    val courier = Courier(progress)
    private val app = context.applicationContext
    private val key = ByteArray(16).also(SecureRandom()::nextBytes)
    private val id = SecureRandom().nextLong() ushr 1
    private val door = runCatching { ServerSocket(0) }.getOrNull()
    private val channels = Wearable.getChannelClient(app)
    private val opened = object : ChannelClient.ChannelCallback() {
        override fun onChannelOpened(ch: ChannelClient.Channel) {
            if (ch.path == "/wf2/$id") thread(isDaemon = true) {
                runCatching { courier.add(Road("bt", Tasks.await(channels.getInputStream(ch)), Tasks.await(channels.getOutputStream(ch))) { channels.close(ch) }) }
            }
        }
    }

    private val messages = Wearable.getMessageClient(app)
    // The word about how it went comes over the roads and also as a message. When neither came, the watch is asked.
    private val said = MessageClient.OnMessageReceivedListener { e ->
        if (e.path == "/wf2/said") runCatching { JSONObject(String(e.data)) }.getOrNull()?.takeIf { it.optLong("trip") == id }?.let { q -> if (q.optBoolean("none")) courier.lost() else courier.hear(q.optString("text").ifEmpty { null }) }
    }

    /** Must not run on the main thread. */
    fun begin() {
        Tasks.await(messages.addListener(said)); courier.ask = { messages.sendMessage(node, "/wf2/ask", JSONObject().put("trip", id).put("key", courier.key).toString().toByteArray()) }
        Tasks.await(channels.registerChannelCallback(opened))
        door?.let { d -> thread(isDaemon = true) { runCatching { while (true) greet(d) } } }
        val hello = JSONObject().put("trip", id).put("key", Base64.encodeToString(key, Base64.NO_WRAP)).put("port", door?.localPort ?: 0).put("at", JSONArray(addresses())).apply { if (version != 0) put("app", version) }
        Tasks.await(messages.sendMessage(node, "/wf2/hello", hello.toString().toByteArray()))
    }

    private fun greet(d: ServerSocket) {
        val s = d.accept()
        thread(isDaemon = true) {
            runCatching {
                s.soTimeout = 4000; val said = ByteArray(16).also(DataInputStream(s.getInputStream())::readFully)
                check(said.contentEquals(key)); s.soTimeout = 0; s.tcpNoDelay = true
                courier.add(Road("wifi", s.getInputStream(), s.getOutputStream()) { s.close() })
            }.onFailure { s.close() }
        }
    }

    private fun addresses() = runCatching {
        NetworkInterface.getNetworkInterfaces().toList().filter { it.isUp && !it.isLoopback }.flatMap { it.inetAddresses.toList() }
            .filter { it is Inet4Address && it.isSiteLocalAddress }.mapNotNull { it.hostAddress }.distinct().take(4)
    }.getOrDefault(emptyList())

    fun end() { courier.close(); messages.removeListener(said); runCatching { door?.close() }; channels.unregisterChannelCallback(opened) }
}
