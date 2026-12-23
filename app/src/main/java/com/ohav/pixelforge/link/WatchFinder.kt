package com.ohav.pixelforge.link

import android.content.Context
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.os.Build
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import java.net.Inet4Address
import java.net.InetAddress
import java.net.NetworkInterface
import java.util.concurrent.ConcurrentHashMap
import kotlin.coroutines.resume

data class Place(val host: String, val port: Int)

/** Watches the Wi-Fi for a watch with wireless debugging on ([link]) and for one that is showing a pairing code ([pair]). */
class WatchFinder(context: Context, private val scope: CoroutineScope, private val changed: () -> Unit) {
    private val nsd = context.getSystemService(NsdManager::class.java)
    private val found = ConcurrentHashMap<String, Pair<Boolean, Place>>()
    private val queue = Channel<Pair<Boolean, NsdServiceInfo>>(Channel.UNLIMITED)
    private val listeners = listOf(true to "_adb-tls-pairing._tcp", false to "_adb-tls-connect._tcp").map { (pairing, type) -> type to Listener(pairing) }
    private var job: Job? = null

    val pair: Place? get() = found.values.firstOrNull { it.first }?.second
    val link: Place? get() = found.values.filter { !it.first }.map { it.second }.let { l -> l.firstOrNull { it.host == pair?.host } ?: l.firstOrNull() }
    fun linkAt(host: String): Place? = found.values.firstOrNull { !it.first && it.second.host == host }?.second

    fun start() {
        job = scope.launch { // the system looks up one address at a time
            for ((pairing, s) in queue) resolve(s)?.let { found[s.serviceName + pairing] = pairing to it; changed() }
        }
        listeners.forEach { (type, l) -> runCatching { nsd.discoverServices(type, NsdManager.PROTOCOL_DNS_SD, l) } }
    }

    fun stop() {
        listeners.forEach { (_, l) -> runCatching { nsd.stopServiceDiscovery(l) } }
        job?.cancel()
    }

    @Suppress("DEPRECATION")
    private suspend fun resolve(s: NsdServiceInfo): Place? = withTimeoutOrNull(6000) {
        suspendCancellableCoroutine { c ->
            nsd.resolveService(s, object : NsdManager.ResolveListener {
                override fun onResolveFailed(i: NsdServiceInfo?, e: Int) { if (c.isActive) c.resume(null) }
                override fun onServiceResolved(i: NsdServiceInfo) {
                    val all = if (Build.VERSION.SDK_INT >= 34) i.hostAddresses else listOfNotNull(i.host)
                    val at = all.firstOrNull { it is Inet4Address } ?: all.firstOrNull()
                    if (c.isActive) c.resume(at?.takeIf { it !in own() }?.hostAddress?.let { Place(it, i.port) })
                }
            })
        }
    }

    /** This phone may have wireless debugging on too; it is not the watch. */
    private fun own(): List<InetAddress> = runCatching { NetworkInterface.getNetworkInterfaces().toList().flatMap { it.inetAddresses.toList() } }.getOrDefault(emptyList())

    private inner class Listener(private val pairing: Boolean) : NsdManager.DiscoveryListener {
        override fun onServiceFound(s: NsdServiceInfo) { queue.trySend(pairing to s) }
        override fun onServiceLost(s: NsdServiceInfo) { if (found.remove(s.serviceName + pairing) != null) changed() }
        override fun onDiscoveryStarted(t: String?) = Unit
        override fun onDiscoveryStopped(t: String?) = Unit
        override fun onStartDiscoveryFailed(t: String?, e: Int) = Unit
        override fun onStopDiscoveryFailed(t: String?, e: Int) = Unit
    }
}
