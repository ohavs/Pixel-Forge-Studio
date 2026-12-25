package com.ohav.pixelforge.wear

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.PowerManager
import android.util.Base64
import android.util.Log
import com.ohav.pixelforge.wire.Plan
import com.ohav.pixelforge.wire.Receiver
import com.ohav.pixelforge.wire.Road
import com.ohav.pixelforge.wire.Shelf
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import java.io.File
import java.net.InetSocketAddress
import kotlin.concurrent.thread

/**
 * A face on its way in. While the phone is still making it, the watch opens two roads back to the phone: a Bluetooth
 * channel, and the Wi-Fi that a watch keeps switched off while its phone is near.
 */
object Arrival {
    /** How the last trips ended, by their number; null while one is still on its way. */
    private val ends = object : LinkedHashMap<Long, String?>() { override fun removeEldestEntry(e: MutableMap.MutableEntry<Long, String?>) = size > 8 }

    /** What the phone hears when it asks about a trip whose last word it missed. Without "text" the face is still being put on, "none": nothing is known here of such a trip. */
    fun tell(context: Context, trip: Long, key: String): JSONObject = JSONObject().put("trip", trip).apply {
        synchronized(ends) {
            if (trip in ends) ends[trip]?.let { put("text", it) }
            // this app was started anew in the middle: what is written down still tells
            else if (key.isNotEmpty() && File(context.filesDir, "now").run { exists() && readText().startsWith("$key ") }) put("text", "הותקן והופעל ✓")
            else put("none", true)
        }
    }

    /** Runs until the face is on, called off or lost. [said] hears how it went. */
    fun take(context: Context, hello: JSONObject, said: (Long) -> Unit = {}, bluetooth: (() -> Road)?): Boolean {
        val trip = hello.optLong("trip"); synchronized(ends) { ends[trip] = null }
        try { return carry(context, hello, { synchronized(ends) { ends[trip] = it }; said(trip) }, bluetooth) } finally { synchronized(ends) { if (ends[trip] == null) ends.remove(trip) } }
    }

    private fun carry(context: Context, hello: JSONObject, said: (String) -> Unit, bluetooth: (() -> Road)?): Boolean {
        val app = hello.optInt("app"); var start: (() -> Unit)? = null // not a face but a new version of this app
        val now = File(context.filesDir, "now") // the face that was put on last
        fun tag(p: Plan) = p.key + " " + context.packageManager.getPackageInfo(context.packageName, 0).longVersionCode // an update of this app may empty the watch's place for faces
        val receiver = Receiver(Shelf(File(context.filesDir, "pieces")), File(context.cacheDir, "push.apk"),
            same = { p -> if (app == 0 && now.exists() && now.readText() == tag(p)) runBlocking { FacePusher.again(context) } else null },
            install = { p, apk ->
                if (app != 0) runCatching { start = Renewal.prepare(context, apk); "מוכן" }.getOrElse { "שגיאה: ${it.javaClass.simpleName} ${it.message ?: ""}" }
                else { runCatching { now.delete() }; try { runBlocking { FacePusher.install(context, apk, p.token) }.also { if (it.startsWith("הותקן")) now.writeText(tag(p)) } } catch (e: Exception) { "שגיאה: ${e.javaClass.simpleName} ${e.message ?: ""}" } }
            }, said = said)
        val awake = context.getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "rega:face").apply { acquire(250_000) }
        val net = context.getSystemService(ConnectivityManager::class.java)
        val wifi = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) { thread(isDaemon = true) { runCatching { reach(network, hello, receiver) } } }
        }
        try {
            runCatching {
                net.requestNetwork(NetworkRequest.Builder().addTransportType(NetworkCapabilities.TRANSPORT_WIFI).addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).build(), wifi)
            }.onFailure { Log.w("Rega", "no Wi-Fi", it) }
            bluetooth?.let { open -> thread(isDaemon = true) { runCatching { receiver.add(open()) }.onFailure { Log.w("Rega", "no channel", it) } } }
            return receiver.run().also { if (it) start?.invoke() }
        } finally {
            runCatching { net.unregisterNetworkCallback(wifi) }
            runCatching { awake.release() }
        }
    }

    /** The phone waits at one of its addresses; the first that answers wins. */
    private fun reach(network: Network, q: JSONObject, receiver: Receiver) {
        val at = q.getJSONArray("at"); val key = Base64.decode(q.getString("key"), Base64.NO_WRAP)
        repeat(3) {
            for (i in 0 until at.length()) runCatching {
                val s = network.socketFactory.createSocket()
                try { s.connect(InetSocketAddress(at.getString(i), q.getInt("port")), 2500); s.tcpNoDelay = true; s.getOutputStream().apply { write(key); flush() } } catch (e: Exception) { s.close(); throw e }
                receiver.add(Road("wifi", s.getInputStream(), s.getOutputStream()) { s.close() }); return
            }.onFailure { Log.w("Rega", "not at ${at.getString(i)}: ${it.message}") }
            Thread.sleep(700)
        }
    }
}
