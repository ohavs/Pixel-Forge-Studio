package com.ohav.pixelforge.wall

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import com.ohav.pixelforge.BuildConfig
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** Who is worn now, and how full each one is. Phones tell of one pair in several ways at once (music, calls), and of the two sides of a new kind of pair one by one. */
class Worn {
    private val on = LinkedHashMap<String, MutableSet<Int>>()
    private val full = HashMap<String, Int>()
    @Synchronized fun way(who: String, way: Int, yes: Boolean) { if (yes) on.getOrPut(who) { HashSet() } += way else on[who]?.let { it -= way; if (it.isEmpty()) gone(who) } }
    /** All of those that are there in this way; whoever is not among them has left it. */
    @Synchronized fun all(way: Int, who: Collection<String>) { on.keys.filter { it !in who }.forEach { way(it, way, false) }; who.forEach { way(it, way, true) } }
    /** What is known of the battery goes with the pair: next time it is another number. */
    @Synchronized fun gone(who: String) { on -= who; full -= who }
    @Synchronized fun none() { on.clear(); full.clear() }
    @Synchronized fun level(who: String, b: Int) { if (b in 0..100) full[who] = b }
    /** The emptier side, or null: nobody is worn, or the phone does not know how full. */
    val now: Int? @Synchronized get() = on.keys.mapNotNull(full::get).minOrNull()
    val any @Synchronized get() = on.isNotEmpty()

    companion object {
        /** Not a car, a speaker or a watch: those have sound too, and nobody wears them on the ears. */
        fun ears(kind: Int?, le: Boolean) = when (kind) {
            BluetoothClass.Device.AUDIO_VIDEO_WEARABLE_HEADSET, BluetoothClass.Device.AUDIO_VIDEO_HEADPHONES, BluetoothClass.Device.AUDIO_VIDEO_UNCATEGORIZED -> true
            null, BluetoothClass.Device.Major.UNCATEGORIZED, BluetoothClass.Device.Major.MISC -> le
            else -> false
        }
    }
}

/**
 * The battery of the earphones that are connected now. Nothing is asked of them: the phone hears it from them and passes it on, and it tells at once when they come and when they go.
 * There is no open way to read the number a phone already has, so it is read by its name in the phone (as other apps do), and where that is shut the next word of the phone brings it.
 */
@SuppressLint("MissingPermission")
class Ears(context: Context, private val told: () -> Unit) {
    private val c = context.applicationContext
    private val adapter: BluetoothAdapter? = c.getSystemService(BluetoothManager::class.java)?.adapter
    private val worn = Worn()
    private val ways = HashMap<Int, BluetoothProfile>()
    /** One for every way in which a pair may be connected; down to nothing when all of them have answered. */
    private val met = CountDownLatch(WAYS.size)
    @Volatile private var live = true

    val now: Int? get() = trial(c) ?: worn.now
    val any get() = worn.any

    private val proxies = object : BluetoothProfile.ServiceListener {
        override fun onServiceConnected(way: Int, p: BluetoothProfile) { if (!live) { runCatching { adapter?.closeProfileProxy(way, p) }; return }; synchronized(ways) { ways[way] = p }; look(way, p); met.countDown(); told() }
        override fun onServiceDisconnected(way: Int) { synchronized(ways) { ways -= way }; worn.all(way, emptyList()); told() }
    }
    private val hears = object : BroadcastReceiver() {
        override fun onReceive(x: Context, i: Intent) { runCatching {
            val d = if (Build.VERSION.SDK_INT >= 33) i.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE, BluetoothDevice::class.java) else @Suppress("DEPRECATION") i.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE)
            when (val a = i.action) {
                BluetoothAdapter.ACTION_STATE_CHANGED -> if (i.getIntExtra(BluetoothAdapter.EXTRA_STATE, 0).let { it == BluetoothAdapter.STATE_OFF || it == BluetoothAdapter.STATE_TURNING_OFF }) worn.none() else return
                BluetoothDevice.ACTION_ACL_DISCONNECTED -> worn.gone(d!!.address)
                LEVEL -> worn.level(d!!.address, i.getIntExtra(LEVEL_IS, -1))
                else -> { val way = WAYS.entries.first { it.value == a }.key; val s = i.getIntExtra(BluetoothProfile.EXTRA_STATE, -1)
                    if (s == BluetoothProfile.STATE_CONNECTED && fits(d!!, way)) { worn.way(d.address, way, true); level(d) } else if (s == BluetoothProfile.STATE_DISCONNECTED || s == BluetoothProfile.STATE_DISCONNECTING) worn.way(d!!.address, way, false) else return }
            }
            told()
        } }
    }

    init {
        val f = IntentFilter(LEVEL).apply { WAYS.values.forEach(::addAction); addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED); addAction(BluetoothAdapter.ACTION_STATE_CHANGED) }
        // these come from the bluetooth of the phone, which is not the system itself: a receiver that is not exported never hears them. Nobody else may send them
        if (Build.VERSION.SDK_INT >= 33) c.registerReceiver(hears, f, Context.RECEIVER_EXPORTED) else c.registerReceiver(hears, f)
        for (way in WAYS.keys) if (!runCatching { adapter?.getProfileProxy(c, proxies, way) == true }.getOrDefault(false)) met.countDown()
    }

    private fun fits(d: BluetoothDevice, way: Int) = Worn.ears(d.bluetoothClass?.deviceClass, way == LE)
    private fun level(d: BluetoothDevice) { runCatching { (READS?.invoke(d) as? Int)?.let { worn.level(d.address, it) } } }
    private fun look(way: Int, p: BluetoothProfile) { runCatching { val l = p.connectedDevices.filter { fits(it, way) }; worn.all(way, l.map { it.address }); l.forEach(::level) } }
    /** Looks again at all of them, should a word of the phone have been missed. */
    fun look() { synchronized(ways) { ways.toMap() }.forEach { (way, p) -> look(way, p) } }
    fun stop() { live = false; runCatching { c.unregisterReceiver(hears) }; synchronized(ways) { ways.toMap().also { ways.clear() } }.forEach { (way, p) -> runCatching { adapter?.closeProfileProxy(way, p) } } }

    companion object {
        private const val LE = 22 // BluetoothProfile.LE_AUDIO
        private const val LEVEL = "android.bluetooth.device.action.BATTERY_LEVEL_CHANGED"
        private const val LEVEL_IS = "android.bluetooth.device.extra.BATTERY_LEVEL"
        private val WAYS = buildMap {
            put(BluetoothProfile.A2DP, "android.bluetooth.a2dp.profile.action.CONNECTION_STATE_CHANGED"); put(BluetoothProfile.HEADSET, "android.bluetooth.headset.profile.action.CONNECTION_STATE_CHANGED")
            if (Build.VERSION.SDK_INT >= 33) put(LE, "android.bluetooth.action.LE_AUDIO_CONNECTION_STATE_CHANGED")
        }
        private val READS = runCatching { BluetoothDevice::class.java.getMethod("getBatteryLevel") }.getOrNull()
        val reads get() = READS != null
        fun may(c: Context) = Build.VERSION.SDK_INT < 31 || c.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED
        /** An emulator has no ears: a file with a number stands for them there. */
        private fun trial(c: Context) = if (BuildConfig.LAB) runCatching { File(c.filesDir, "wall/ears").readText().trim().toInt() }.getOrNull() else null
        /** Looks once, and waits for it. Not on the main thread, for the phone answers there. */
        fun once(c: Context): Int? { if (!may(c)) return null; val e = Ears(c) {}; return try { e.met.await(1200, TimeUnit.MILLISECONDS); e.now } finally { e.stop() } }
    }
}
