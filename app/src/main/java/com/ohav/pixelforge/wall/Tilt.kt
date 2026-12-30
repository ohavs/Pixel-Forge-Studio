package com.ohav.pixelforge.wall

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.util.Log
import com.ohav.pixelforge.BuildConfig
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.tanh

/**
 * How the hand holds the phone: [x] to the sides and [y] up and down, each from -1 to 1 around the way it was held in the last seconds. So it always comes
 * back to rest, however somebody sits or lies. [moved] is called only when there is something to draw again: a phone on a table, and a hand that merely
 * trembles, draw nothing.
 */
class Tilt(c: Context, private val moved: () -> Unit) : SensorEventListener {
    private val all = c.getSystemService(SensorManager::class.java)
    private val sensor = all?.getDefaultSensor(Sensor.TYPE_GRAVITY) ?: all?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
    var x = 0f; private set
    var y = 0f; private set
    private var on = false
    private val feel = Feel()

    fun start() { if (!on && sensor != null) { on = true; feel.fresh(); all.registerListener(this, sensor, SensorManager.SENSOR_DELAY_GAME); told() } }
    fun stop() { if (on) { on = false; all.unregisterListener(this); told() } }
    private fun told() { if (BuildConfig.LAB) Log.i("Rega", "wall: the hand is ${if (on) "felt" else "left alone"}") }
    override fun onAccuracyChanged(s: Sensor?, a: Int) {}
    override fun onSensorChanged(e: SensorEvent) { if (feel.push(e.values[0], e.values[1], e.values[2], e.timestamp)) { x = feel.x; y = feel.y; moved() } }

    /** The sums alone. */
    class Feel {
        var x = 0f; private set
        var y = 0f; private set
        private var last = 0L
        private val now = FloatArray(2); private val rest = FloatArray(2)
        private var goes = false
        fun fresh() { last = 0 }
        /** The pull of the earth, as the phone feels it, and when, in nanoseconds. True when it is to be drawn again. */
        fun push(gx: Float, gy: Float, gz: Float, at: Long): Boolean {
            val a = -atan2(gx, hypot(gy, gz)); val b = atan2(gz, hypot(gx, gy))
            if (last == 0L || at < last) { last = at; now[0] = a; now[1] = b; rest[0] = a; rest[1] = b; return false }
            val dt = ((at - last) / 1e9f).coerceAtMost(.2f); last = at; val quick = 1 - exp(-dt / SOFT); val slow = 1 - exp(-dt / BACK)
            now[0] += (a - now[0]) * quick; now[1] += (b - now[1]) * quick; for (i in 0..1) rest[i] += (now[i] - rest[i]) * slow
            val tx = tanh((now[0] - rest[0]) / FULL); val ty = tanh((now[1] - rest[1]) / FULL); val far = maxOf(abs(tx - x), abs(ty - y))
            if (goes) { if (far < .004f) { goes = false; return false } } else if (far < START) return false
            goes = true; val k = 1 - exp(-dt / FOLLOW); x += (tx - x) * k; y += (ty - y) * k; return true
        }
    }
    private companion object {
        /** Seconds until the trembling is smoothed away, until the way it is held is the rest, and until the picture is there. */
        const val SOFT = .06f
        const val BACK = 2.2f
        const val FOLLOW = .09f
        /** Radians that move it most of the way, and how far it has to go before it goes at all. */
        const val FULL = .24f
        const val START = .035f
    }
}
