package com.ohav.pixelforge.wall

import android.app.Activity
import android.app.AlarmManager
import android.app.KeyguardManager
import android.app.PendingIntent
import android.app.WallpaperColors
import android.app.WallpaperManager
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.hardware.camera2.CameraManager
import android.hardware.display.DisplayManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.Process
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.service.wallpaper.WallpaperService
import android.text.format.DateFormat
import android.util.Log
import android.view.Choreographer
import android.view.Display
import android.view.MotionEvent
import android.view.SurfaceHolder
import android.view.ViewConfiguration
import com.ohav.pixelforge.BuildConfig
import com.ohav.pixelforge.widget.Keys
import com.ohav.pixelforge.widget.Now
import com.ohav.pixelforge.widget.Way
import com.ohav.pixelforge.widget.Weather
import com.ohav.pixelforge.widget.Widgets
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import java.io.File
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.concurrent.thread
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/**
 * The live wallpaper: draws once a minute, and only while somebody sees it. The home screen and the lock screen each have a picture and a clock of
 * their own ([Paper.kept], [Paper.gate]), chosen in the studio and changed at once; when the phone opens, one turns into the other: the clock
 * rises from behind the landscape, goes down behind it and rises again, or travels to its other place ([Paper.after]). With nothing chosen for the lock screen the picture of the home screen stands there alone.
 * On the display that is always on it is one still picture a minute: nothing moves there, and no sensor is read ([Peak.doze]).
 * It lives in a process of its own, so that the studio is not kept in memory for its sake.
 */
class Wall : WallpaperService() {
    override fun onCreateEngine(): Engine = Peak()

    private inner class Peak : Engine() {
        private val main = Handler(Looper.getMainLooper())
        private val guard = getSystemService(KeyguardManager::class.java)
        private var paper: Paper? = null
        private var spec = ""
        /** That of the lock screen, when it has one of its own and is ours to draw. */
        private var gate: Paper? = null
        private var gated: String? = null
        private var w = 0
        private var h = 0
        private var seen = false
        /** Behind the landscape, or on its way up since [upAt]. */
        private var down = true
        private var upAt = 0L
        private var way = Paper.Way.FADE
        /** The phone was opened before anybody saw the wallpaper: the clock waits for the eyes. */
        private var owed = false
        private var toldAt = -9999L
        private var text = ""
        private var was = ""
        private var swapAt = 0L
        private var pan = 0f
        private var asked = false
        private var place = 25f to 0f
        private var phase = -1
        private var live = true
        private var met = false
        private var litAt = 0L
        private var polls = 0
        private var tones: Pair<String, WallpaperColors>? = null
        /** The piece of the lock screen that was touched last, and when. */
        private var hit: String? = null
        private var hitAt = -9999L
        private var from: Triple<Float, Float, String?>? = null
        /** The light of the camera: whoever lit it, the phone tells. */
        private val cameras = getSystemService(CameraManager::class.java)
        private val lamp by lazy { Keys.lamp(this@Wall) }
        private var lit = false
        private var flame = false
        private val burns = object : CameraManager.TorchCallback() { override fun onTorchModeChanged(id: String, on: Boolean) { if (live && id == lamp && on != lit) { lit = on; if (down || lone()) { if (seen) ask() else fresh() } } } }
        /** The weather as it was read last, and when it was looked for. */
        private var air: Bits.Air? = null
        private var airAt = 0L
        /** The weather in the picture: what was drawn last, and since when it falls. It rests after [Air.ALL] seconds, for a wallpaper that never stands still empties the battery. */
        private var out: String? = null
        private var fellAt = 0L
        private val hand by lazy { Tilt(this@Wall) { note("it moves with the hand", once = true); ask() } }
        /** The lab plays the weather it needs. */
        private fun outside() = (if (BuildConfig.LAB) runCatching { File(filesDir, "wall/out").readText().trim() }.getOrNull() else null) ?: air?.state

        /** The phone sleeps. What still stands on its display, when that is always on, is a still picture. */
        private var dozes = false
        private var shone = false
        private var dozedAt = 0L
        private var dims = 0
        private var late = 0L
        private val screens = getSystemService(DisplayManager::class.java)
        /** Heard only while the phone sleeps: its display comes on dimly and goes off again, and then the phone wakes. */
        private val display = object : DisplayManager.DisplayListener {
            override fun onDisplayAdded(id: Int) {}
            override fun onDisplayRemoved(id: Int) {}
            override fun onDisplayChanged(id: Int) { if (id == Display.DEFAULT_DISPLAY) doze() }
        }
        /** The lab plays a display that is always on and a phone that calls the wallpaper seen there. */
        private fun always() = BuildConfig.LAB && File(filesDir, "wall/aod").exists()
        private fun shines() = screens.getDisplay(Display.DEFAULT_DISPLAY)?.state.let { it != null && it != Display.STATE_OFF } || always()
        /**
         * Asks the phone whether it sleeps. A wallpaper is not told: on some phones it is "seen" all night on the display that is always on, and everything that
         * moves would go on moving there. The clock is then turned by an alarm, for the handler and the pictures of the screen both stand still when the phone sleeps.
         */
        private fun doze() {
            if (isPreview || !live) return; val now = !awake()
            if (now != dozes) {
                dozes = now; asked = false; Choreographer.getInstance().removeFrameCallback(frame); main.removeCallbacks(falls); main.removeCallbacks(minute); hold()
                if (now) { shone = false; armed = 0; dims = 0; late = 0; dozedAt = SystemClock.elapsedRealtime(); Cost.off(this@Wall); screens.registerDisplayListener(display, main); if (seen && counts()) main.post(minute) }
                else {
                    screens.unregisterDisplayListener(display); alarms.cancel(turn); val m = (SystemClock.elapsedRealtime() - dozedAt) / 60_000; if (m >= 10) note("slept for $m min, $dims pictures, the latest ${late / 1000} s late")
                    if (seen) Cost.on(); fellAt = SystemClock.uptimeMillis(); if (seen) tick(); Widgets.woke(this@Wall)
                }
            }
            if (!dozes) return; val on = shines(); if (on && !shone) note("on the display that is always on, seen $seen", once = true)
            // whatever comes by while it sleeps finds the clock right, also when the alarm is late
            if (on && lasts() > 0 && (!shone || lasts() == 1 && text != say(front(), now()))) dim()
            shone = on; arm()
        }
        private val alarms = getSystemService(AlarmManager::class.java)
        private val turn by lazy { PendingIntent.getBroadcast(this@Wall, System.identityHashCode(this), Intent(MINUTE).setPackage(packageName).addFlags(Intent.FLAG_RECEIVER_FOREGROUND), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE) }
        /** How many minutes a picture of the sleeping screen stays right. 0: nothing in it changes. */
        private fun lasts() = if (!down && !lone()) 0 else if (gate?.clock == true) 1 else if (gate?.bits?.any == true) 15 else 0
        /** The next turn of the clock. The phone wakes at that moment anyway, for the display is its own; with the display off nothing is asked for. */
        private fun arm() {
            val step = lasts() * 60_000L; if (!shone || step == 0L) { armed = 0; return alarms.cancel(turn) }
            val n = System.currentTimeMillis(); if (armed - n in 0 until step) return // asked for already, and asking again may only put it off
            val at = ((n + EARLY) / step + 1) * step - LEAD; armed = at
            if (at - n < 5000) main.postDelayed(dimmed, at - n) // nearer than an alarm can be, and the phone has only just gone to sleep
            if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, turn) else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, turn)
        }
        private var armed = 0L
        private val dimmed = Runnable { dim() }
        private val wake by lazy { getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "rega:minute").apply { setReferenceCounted(false) } }
        /** One picture of the sleeping screen, at once: a display that sleeps does not call for pictures. The phone stays awake until it is there. */
        private fun dim() {
            main.removeCallbacks(dimmed); if (!dozes || lasts() == 0 || !shines()) return
            runCatching { wake.acquire(300) }
            text = say(front(), now()); was = ""; air(); paint(); dims++; if (BuildConfig.LAB) note("asleep, shows ${text.replace('\n', ':')}")
        }
        /** The time to show. A picture of the sleeping screen is made a moment before its minute begins, to be there when the display is lit for it. */
        private fun now(): LocalDateTime = LocalDateTime.now().let { if (dozes) it.plusNanos(EARLY * 1_000_000) else it }

        private val minute = Runnable { tick() }
        private val opens = object : Runnable { override fun run() { if (seen && down && awake()) { if (guard.isKeyguardLocked) { if (++polls == 4 && !met) { met = true; Paper.met(this@Wall, true); note("it really is on the lock screen"); refit() }; main.postDelayed(this, 350) } else lift("poll") } } }
        /** As long as the lock screen is drawn before somebody's eyes, it is looked after: whatever the phone told, and in whatever order, it goes when the lock goes. */
        private fun watch() { main.removeCallbacks(opens); if (seen && down && !isPreview) main.postDelayed(opens, 350) }
        private fun awake() = getSystemService(PowerManager::class.java).isInteractive
        /** Which of the two screens is there now, asked of the phone itself: its words may come late, or not at all. */
        private fun truth(why: String) {
            if (isPreview || lone() || !awake()) return; val shut = guard.isKeyguardLocked
            if (shut && !down && SystemClock.uptimeMillis() - toldAt > 2000) { note("the lock screen is there, and nobody told: $why"); hide() } else if (!shut && down && seen) { note("the lock screen is gone, and nobody told: $why"); lift("late") }
            watch()
        }
        private val frame = Choreographer.FrameCallback { asked = false; if (seen) paint() }
        private val hears = object : BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) { if (i.action == MINUTE) armed = 0; doze(); when (i.action) {
                // the clock is right by now ([doze])
                MINUTE -> if (dozes) { late = max(late, (System.currentTimeMillis() + LEAD + 50) % 60_000 - 50); if (lasts() > 1) dim() }
                Intent.ACTION_USER_PRESENT -> lift("present")
                // a word that waited until the phone was in use again says nothing about now
                Intent.ACTION_SCREEN_OFF -> if (awake()) { note("a late word: the screen is lit", once = true); truth("the screen went off a while ago") } else { hide(); recolour() }
                // some phones do not tell a wallpaper that their lock screen is lit, or tell it late: the hour there is right all the same
                Intent.ACTION_SCREEN_ON -> { litAt = SystemClock.uptimeMillis(); polls = 0; truth("the screen is lit"); if (down) fresh(); wrist(); air(); pads() }
                Intent.ACTION_TIME_TICK -> { truth("a minute went by"); if (down && !seen && !dozes) fresh() }
                AlarmManager.ACTION_NEXT_ALARM_CLOCK_CHANGED -> if (gate?.bits?.has("alarm") == true) { if (dozes) fresh() else ask() }
                CHANGED -> change()
                else -> { where(); if (dozes) fresh() else if (seen) tick() }
            } }
        }

        override fun onCreate(holder: SurfaceHolder) {
            super.onCreate(holder); setOffsetNotificationsEnabled(true); where(); met = Paper.met(this@Wall); meet(true); Finger.asks += pads; Tape.asks += tape
            val l = IntentFilter(Intent.ACTION_USER_PRESENT).apply { addAction(Intent.ACTION_SCREEN_OFF); addAction(Intent.ACTION_SCREEN_ON); addAction(Intent.ACTION_TIME_TICK); addAction(Intent.ACTION_TIME_CHANGED); addAction(Intent.ACTION_TIMEZONE_CHANGED); addAction(AlarmManager.ACTION_NEXT_ALARM_CLOCK_CHANGED); addAction(CHANGED); addAction(MINUTE) }
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(hears, l, RECEIVER_NOT_EXPORTED) else registerReceiver(hears, l)
            note("made: preview $isPreview, for ${flags()}")
        }
        override fun onDestroy() { live = false; hand.stop(); if (dozes) screens.unregisterDisplayListener(display); if (!isPreview) alarms.cancel(turn); listen(); if (flame) runCatching { cameras.unregisterTorchCallback(burns) }; Finger.asks -= pads; Tape.asks -= tape; runCatching { unregisterReceiver(hears) }; main.removeCallbacksAndMessages(null); Choreographer.getInstance().removeFrameCallback(frame); note("gone"); super.onDestroy() }

        override fun onSurfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
            super.onSurfaceChanged(holder, format, width, height); val s = mine(); val g = theirs()
            if (width != w || height != h) { w = width; h = height; paper = null; gate = null }
            if (s != spec || paper == null) { spec = s; paper = make(s) }; if (g != gated || gate == null) { gated = g; gate = g?.let { make(it) } }; feel(); air(); hold()
            note("surface $width×$height", once = true); text = ""; doze(); paint()
        }
        private fun lone() = !isPreview && Build.VERSION.SDK_INT >= 34 && wallpaperFlags == WallpaperManager.FLAG_LOCK
        private fun mine() = if (isPreview && Paper.asks(this@Wall)) Paper.gate(this@Wall) ?: Paper.kept(this@Wall) else Paper.kept(this@Wall)
        /** What the lock screen shows, if this one is there at all: a wallpaper of the home screen alone has nothing to do with it. */
        private fun theirs() = if (isPreview || !met && if (Build.VERSION.SDK_INT >= 34) wallpaperFlags and WallpaperManager.FLAG_LOCK == 0 else locked(this@Wall) != 0) null else Paper.gate(this@Wall)
        override fun onWallpaperFlagsChanged(which: Int) { super.onWallpaperFlagsChanged(which); note("now for ${flags()}"); meet(false); refit() }
        /** The phone itself says for which screens this one is. Once it is written down, the studio knows too: it lives in another process. */
        private fun meet(first: Boolean) { if (isPreview || Build.VERSION.SDK_INT < 34) return; val yes = wallpaperFlags and WallpaperManager.FLAG_LOCK != 0; if (yes != met && (yes || !first)) { met = yes; Paper.met(this@Wall, yes) } }
        /** The one that stands in front now. */
        private fun front() = if (down || lone()) gate ?: paper else paper
        /** The one that was chosen, or the first of all when it cannot be drawn. */
        private fun make(s: String, w: Int = this.w, h: Int = this.h, hard: Boolean = true) = runCatching { Paper(this@Wall, JSONObject(s), w, h, hard) }.onFailure { note("cannot draw: $it") }.recoverCatching { Paper(this@Wall, JSONObject(Paper.FIRST), w, h, hard) }.getOrNull()
        /** Another one was chosen. It is made ready aside, and its clock comes up the next time it is seen. */
        private fun change() { refit(); val s = mine(); if (s == spec || w == 0) return; spec = s; thread(name = "paper") { val p = make(s); val c = tone(s, LocalDateTime.now()); main.post { if (live && s == spec && p != null) {
            paper = p; feel(); airAt = 0; air(); hold(); fellAt = SystemClock.uptimeMillis(); tones = s to c; text = ""; was = ""; if (!seen) down = !isPreview; tick(); paint(); notifyColorsChanged(); note("changed: ${JSONObject(s).optString("key")}")
        } } } }
        /** The same for the lock screen. */
        private fun refit() { val g = theirs(); if (g == gated || w == 0) return; gated = g; thread(name = "gate") { val p = g?.let { make(it) }; main.post { if (live && g == gated) {
            gate = p; feel(); wrist(); listen(); airAt = 0; air(); pads(); hold(); if (down || lone()) { text = ""; was = ""; tick(); paint() }; note("lock screen: ${if (g == null) "none of its own" else JSONObject(g).let { it.optString("key") + if (it.optInt("clock") == 1) ", with a clock" else "" }}")
        } } } }
        override fun onSurfaceRedrawNeeded(holder: SurfaceHolder) { super.onSurfaceRedrawNeeded(holder); paint() }

        override fun onVisibilityChanged(shown: Boolean) {
            val visible = shown || always(); if (!isPreview && !down) Way.home(this@Wall, shown); seen = visible; doze(); finger.seen(visible, SystemClock.uptimeMillis()); if (!visible) call(null); fellAt = SystemClock.uptimeMillis(); hold(); main.removeCallbacks(minute); main.removeCallbacks(opens)
            if (visible) {
                if (!dozes) Cost.on(); val shut = !isPreview && (dozes || guard.isKeyguardLocked && SystemClock.uptimeMillis() - toldAt > 2000) // the guard may still be on its way out
                polls = 0; if (shut) { down = true; note("seen on the lock screen, for ${flags()}", once = true); watch(); if (!dozes) wrist(); listen(); air(); pads() } else if (down) lift("seen") else if (owed) upAt = SystemClock.uptimeMillis()
                owed = false; tick()
            } else { Finger.clear(); Cost.off(this@Wall); recolour() }
        }

        override fun onOffsetsChanged(x: Float, y: Float, xStep: Float, yStep: Float, xPixels: Int, yPixels: Int) {
            if (xStep > 0f && xStep < 1f) note("pages move it, step $xStep", once = true)
            val p = if (xStep > 0f && xStep <= 1f || x != 0f) (.5f - x) * 2 else 0f
            if (p != pan) { pan = p; ask() }
        }

        /** What the system says to a wallpaper. "keyguardgoingaway" comes when the finger has opened the phone, before the home screen is there. */
        override fun onCommand(action: String?, x: Int, y: Int, z: Int, extras: Bundle?, resultRequested: Boolean): Bundle? {
            doze(); if (action != null && action != WallpaperManager.COMMAND_TAP) note("told $action", once = true)
            if (action != null && "tap" in action.lowercase() && locked()) gate?.bit(x.toFloat(), y.toFloat(), say())?.let { press(it, "a word of the phone") }
            if (action == WallpaperManager.COMMAND_TAP) poke(x.toFloat(), y.toFloat())
            when (action) { "android.wallpaper.keyguardgoingaway" -> { toldAt = SystemClock.uptimeMillis(); lift("told") }; "android.wallpaper.goingtosleep" -> hide(); "android.wallpaper.wakingup" -> watch() }
            return super.onCommand(action, x, y, z, extras, resultRequested)
        }

        /* ---- the clock of the home screen ---- */
        /** What was touched there, until it is known that no second touch follows: two of them put the phone to sleep. */
        private var poked: String? = null
        private val opened = Runnable {
            val k = poked; poked = null; if (k == null || !seen || !awake() || guard.isKeyguardLocked || raw && finger.back) return@Runnable
            if (raw && taken(this@Wall, finger.wait + 400)) { note("a widget of Rega took the touch", once = true); return@Runnable }
            finger.ours()
            runCatching { getSystemService(Vibrator::class.java).vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK)) }
            runCatching { startActivity(Widgets.target(this@Wall, if (k == "day") "CALENDAR" else "ALARM")!!.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.onSuccess { note("a touch on the ${if (k == "day") "date" else "clock"} opened its app${if (raw) ", after ${finger.wait} ms" else ""}", once = !BuildConfig.LAB) }.onFailure { note("a touch on the clock opened nothing: $it") }
        }
        /** The home screen tells of a touch where it has nothing of its own. It costs nothing until then. */
        private fun poke(x: Float, y: Float) {
            if (isPreview || down || lone() || mute()) return; note("the home screen passes a touch", once = true)
            if (!heard) { heard = true; speaks(this@Wall, true) }
            val again = poked != null && !raw; main.removeCallbacks(opened); poked = null; raw = false; val p = paper ?: return; if (again || !p.hears || guard.isKeyguardLocked) return
            poked = p.part(x, y, text, date(), pan) ?: return; main.postDelayed(opened, ViewConfiguration.getDoubleTapTimeout() + 60L)
        }
        /** Whether this home screen does tell. The one of Samsung does not, and then the fingers themselves are read ([Touch]). */
        private var heard = speaks(this@Wall)
        private val tells get() = heard && !mute()
        /** The lab has a home screen that tells, and plays one that does not. */
        private fun mute() = BuildConfig.LAB && File(filesDir, "wall/raw").exists()
        private var raw = false
        private val finger = Touch(ViewConfiguration.get(this@Wall).scaledTouchSlop.toFloat())
        private fun bare(e: MotionEvent) {
            val p = paper; if (isPreview || down || lone() || tells || p == null || !p.hears) return; val n = e.eventTime
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> finger.down(e.x, e.y, n)
                MotionEvent.ACTION_POINTER_DOWN -> { finger.more(n); call(null) }
                MotionEvent.ACTION_CANCEL -> { finger.cancel(h); call(null) }
                MotionEvent.ACTION_UP -> { note("the phone passes a touch of the home screen", once = true); call(finger.up(e.x, e.y, n) { x, y -> p.part(x, y, text, date(), pan) }) }
            }
        }
        /** Another touch of the same finger that cannot wait changes nothing; anything else calls it off. */
        private fun call(k: String?) { if (k == null) { main.removeCallbacks(opened); poked = null } else if (poked == null) { poked = k; raw = true; main.postDelayed(opened, finger.wait) } }
        override fun onZoomChanged(zoom: Float) { super.onZoomChanged(zoom); if (zoom > .02f && !down) note("the home screen steps back, $zoom", once = true); finger.back = zoom > .02f }

        /* ---- the pieces of the lock screen ---- */
        private fun locked() = !isPreview && (down || lone()) && guard.isKeyguardLocked
        /**
         * Fingers are listened to only while there is something to touch. Asking builds the window again, and asking while it is being built never ends:
         * so only when the answer changes, and later.
         */
        private fun feel() { light(); val on = !isPreview && (gate?.bits?.any == true || !tells && !lone() && paper?.hears == true); if (on != felt) { felt = on; main.post { if (live) runCatching { setTouchEventsEnabled(felt) } } } }
        private var felt = false
        private fun light() { val on = !isPreview && gate?.bits?.has("torch") == true; if (on != flame) { flame = on; lit = false; runCatching { if (on) cameras.registerTorchCallback(burns, main) else cameras.unregisterTorchCallback(burns) } } }
        /** Read once a minute at most, and twice an hour while the phone sleeps; an old one is fetched again, but only when somebody looks. */
        private fun air() { if (gate?.bits?.has("sky") != true && paper?.air != true && gate?.air != true) return; val n = SystemClock.elapsedRealtime(); if (airAt > 0 && n - airAt < if (dozes) 30 * 60_000 else 50_000) return; airAt = n
            thread(name = "air") { val c = applicationContext; fun read() { val s = Weather.saved(c); val a = s?.temp?.let { Bits.Air(s.state, it, s.high, s.low) }; main.post { if (live && (a?.state != air?.state || a?.now != air?.now || a?.high != air?.high)) { val was = air?.state; air = a; if (a?.state != was) note("the weather: ${a?.state}", once = true); if (seen) ask() else if (down || lone()) fresh() } } }
                read(); if (runCatching { runBlocking { Weather.refresh(c) } }.getOrDefault(false)) read() } }
        /** On most phones it is [Finger] that hears them. An app that stands over the lock screen, a call or an alarm, hides the wallpaper, and then nothing is laid over it. */
        private val pads: () -> Unit = { val g = gate; if (g != null && g.bits.any && seen && locked() && getSystemService(PowerManager::class.java).isInteractive) Finger.lay(g.spots(say())) { press(it, "a finger") } }
        /** A recording began or ended: the microphone tells it, and counts the seconds. */
        private val tape: () -> Unit = { main.post { if (live && gate?.bits?.has("mic") == true) { tick(); if (!seen) fresh(); if (Tape.since == 0L) main.postDelayed({ if (live) ask() }, KEPT + 30) } } }
        private fun wrist() { if (gate?.bits?.has("watch") == true && Wrist.due(this@Wall)) Wrist.ask(this@Wall) { main.post { if (live) { note("the watch answers", once = true); if (down || lone()) { if (seen) ask() else fresh() } } } } }
        /** The earphones, as long as the battery stands there and the phone lets us know. The sign and the number change the moment they come or go, also while somebody looks. */
        private var ears: Ears? = null
        private var worn: Int? = null
        private fun listen() {
            val want = live && gate?.bits?.has("watch") == true && Ears.may(this@Wall); val e = ears
            if (want && e == null) { note("listens to the earphones, reads a level: ${Ears.reads}", once = true); ears = Ears(this@Wall) { main.post { heardEars() } } } else if (!want && e != null) { ears = null; e.stop() } else if (e != null) thread(name = "ears") { e.look(); main.post { heardEars() } }
        }
        private fun heardEars() { val e = ears; val v = e?.now; if (!live || v == worn) return; worn = v; note("the earphones: ${v?.let { "$it%" } ?: if (e?.any == true) "connected, and how full is not known" else "gone"}"); if (down || lone()) { if (seen) ask() else fresh() } }
        private fun say(): Bits.Say {
            val t = now(); val l = Locale.getDefault(); val a = getSystemService(AlarmManager::class.java).nextAlarmClock?.let { Instant.ofEpochMilli(it.triggerTime).atZone(ZoneId.systemDefault()).toLocalDateTime() }
            return Bits.Say(a?.let(::hour).orEmpty(), t.format(DateTimeFormatter.ofPattern("EEE", l)), "${t.dayOfMonth}", date(), Wrist.kept(this@Wall), if (Tape.since > 0) Tape.time(SystemClock.elapsedRealtime() - Tape.since) else null, SystemClock.uptimeMillis() - Tape.keptAt < KEPT, a?.takeIf { it.isAfter(t.plusDays(1)) }?.format(DateTimeFormatter.ofPattern("EEE", l)).orEmpty(),
                t.format(DateTimeFormatter.ofPattern("EEEE", l)), lit, air, worn)
        }
        /** A short touch on one of them. Anything longer or farther belongs to the lock screen itself. */
        override fun onTouchEvent(e: MotionEvent) {
            if (!locked()) { from = null; if (e.actionMasked == MotionEvent.ACTION_DOWN && !isPreview) Way.finger(this@Wall, e.eventTime); return bare(e) }
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> { if (Finger.passes(this@Wall)) note("the lock screen passes a touch"); from = Triple(e.x, e.y, gate?.bit(e.x, e.y, say())) }
                MotionEvent.ACTION_UP -> { val f = from; from = null; val k = f?.third; if (k != null && e.eventTime - e.downTime < 450 && hypot(e.x - f.first, e.y - f.second) < ViewConfiguration.get(this@Wall).scaledTouchSlop * 2) press(k, "a touch it was given") }
                MotionEvent.ACTION_CANCEL, MotionEvent.ACTION_POINTER_DOWN -> { if (from?.third != null) note("a touch was taken back"); from = null }
            }
        }
        private fun press(k: String, by: String) {
            val n = SystemClock.uptimeMillis(); if (n - hitAt < 700) return; hit = k; hitAt = n; note("pressed $k, by $by"); ask()
            runCatching { getSystemService(Vibrator::class.java).vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK)) }
            if (k == "mic" && gate?.bits?.more(k) != true) Tape.press(this@Wall)
            // this process lives as long as the wallpaper does, and the light with it: nothing has to be opened, and the phone stays locked
            else if (k == "torch") runCatching { cameras.setTorchMode(lamp!!, !lit) }.onFailure { note("no light: $it") }
            else if (k == "watch") { listen(); Wrist.ask(this@Wall) { main.post { if (live) ask() } } } else Door.open(this@Wall, k, gate?.bits?.app(k)).onFailure { note("the door is shut: $it") }
        }

        override fun onComputeColors(): WallpaperColors {
            val now = LocalDateTime.now(); phase = if (dark()) 0 else 1; val s = gated?.takeIf { lone() } ?: spec.ifEmpty { mine() }
            return tones?.takeIf { it.first == s }?.second ?: tone(s, now).also { tones = s to it }
        }
        /** Taken from a small picture of it, without the clock. One that follows the hour has the colours of noon, or of the night. */
        private fun tone(s: String, now: LocalDateTime): WallpaperColors = runCatching {
            val (r, d) = sun(); val m = now.hour * 60 + now.minute; val night = m < r - 30 || m > d + 40; val b = Bitmap.createBitmap(90, 195, Bitmap.Config.ARGB_8888)
            make(s, 90, 195, hard = false)!!.draw(Canvas(b), if (night) 0f else (r + d) / 2f, r, d, 0f, null); WallpaperColors.fromBitmap(b)
        }.getOrElse { note("no colours: $it", once = true); WallpaperColors(Color.valueOf(0xff33415c.toInt()), null, null) }
        private fun dark() = LocalDateTime.now().let { it.hour * 60 + it.minute }.let { it < sun().first - 30 || it > sun().second + 40 }
        /** New colours reach every app of the phone at once, and may open them anew. So there are two sets, for the day and for the night, and they change only while the screen is dark. */
        private fun recolour() { val p = if (dark()) 0 else 1; if (phase < 0) phase = p else if (p != phase && !getSystemService(PowerManager::class.java).isInteractive) { phase = p; if (paper?.day == true) { tones = null; notifyColorsChanged() } } }

        private fun flags() = if (Build.VERSION.SDK_INT < 34) "?" else wallpaperFlags.let { f -> listOfNotNull("home".takeIf { f and WallpaperManager.FLAG_SYSTEM != 0 }, "lock".takeIf { f and WallpaperManager.FLAG_LOCK != 0 }).joinToString("+").ifEmpty { "nothing" } }
        private fun where() { place = Weather.place(this@Wall) ?: (25f to ZoneId.systemDefault().rules.getStandardOffset(java.time.Instant.now()).totalSeconds / 240f) }
        private fun sun() = LocalDateTime.now().let { Now.sunAt(place.first, place.second, it.dayOfYear, ZoneId.systemDefault().rules.getOffset(it).totalSeconds / 60) }

        private fun hide() { Finger.clear(); if (!isPreview) { down = true; doze(); hold(); text = ""; was = ""; if (seen || gate != null) paint(); watch() } }
        private fun lift(why: String) { if (down && (seen || why == "told")) {
            // the lock screen was lit for a while and showed something else
            if (met && !seen && litAt > 0 && SystemClock.uptimeMillis() - litAt > 2500 && polls == 0) { met = false; Paper.met(this@Wall, false); note("it is not on the lock screen") }
            Finger.clear(); down = false; owed = !seen; if (gate != null) { text = ""; was = "" }; way = paper?.after(gate) ?: Paper.Way.FADE; upAt = SystemClock.uptimeMillis(); note("rose: $why, ${way.name.lowercase()}", once = true); hold(); tick()
        } }
        /** Draws the lock screen as it is now, also when nobody said that it is seen. */
        private fun fresh() { if (dozes) { main.removeCallbacks(dimmed); main.post(dimmed) } else if ((gate?.clock == true || gate?.bits?.any == true) && guard.isKeyguardLocked && getSystemService(PowerManager::class.java).isInteractive) { tick(); if (!seen) paint() } }

        private fun say(p: Paper?, t: LocalDateTime) = (if (p?.two == true) "%02d\n%02d" else "%d:%02d").format(Locale.ROOT, if (DateFormat.is24HourFormat(this@Wall)) t.hour else (t.hour + 11) % 12 + 1, t.minute)
        private fun hour(t: LocalDateTime) = say(null, t)
        private fun tick() {
            val s = say(front(), now())
            if (s != text) { if (text.isNotEmpty() && seen && !dozes && standing() && s.length == text.length) { was = text; swapAt = SystemClock.uptimeMillis() }; text = s }
            air(); ask(); main.removeCallbacks(minute); if (seen && (counts() || !dozes)) main.postDelayed(minute, if (counts()) 1000 - (SystemClock.elapsedRealtime() - Tape.since) % 1000 + 15 else 60_000L - System.currentTimeMillis() % 60_000 + 20)
        }

        /** A recording goes on, and its seconds are on the screen. */
        private fun counts() = Tape.since > 0 && (down || lone()) && gate?.bits?.has("mic") == true

        /** Whether a clock is to be seen: that of the home screen, or that of a lock screen which has one. */
        private fun standing() = !down && !lone() || gate?.clock == true

        private val falls = Runnable { ask() }
        private fun ask() { if (dozes) { if (seen) fresh() } else if (!asked && seen) { asked = true; Choreographer.getInstance().postFrameCallback(frame) } }

        /** The hand is felt only while the screen is lit and somebody looks at a picture that moves with it, and never when the phone saves its battery. */
        private fun hold() { if (seen && !dozes && front()?.tilt == true && !saves()) hand.start() else hand.stop() }
        private fun saves() = getSystemService(PowerManager::class.java).isPowerSaveMode

        private fun paint() {
            val c = front() ?: return; val n = SystemClock.uptimeMillis(); val up = n - upAt; val swap = n - swapAt; val shut = down || lone()
            val rising = !shut && !dozes && up < UP + 5 * STEP + if (way == Paper.Way.WAVE) SINK else 0L; val swapping = !dozes && standing() && was.isNotEmpty() && swap < SWAP; if (!swapping) was = ""
            val leaves = if (rising && way == Paper.Way.FADE && up < FADE) gate else null // the lock screen on its way out
            if (text.isEmpty()) { if (dozes) text = say(c, now()) else tick() }
            val shown = if (swapping && swap < SWAP * TURN) was else text
            fun since(i: Int) = up - i * STEP
            val face = if (!standing()) null else Paper.Face(shown, date(), if (rising) ease((up - UP * .55f) / (UP * .5f)) else 1f, gate.takeIf { rising && way != Paper.Way.FADE }, { if (way == Paper.Way.WAVE) since(it) / SINK.toFloat() else glide(since(it) / UP.toFloat()) }) { i ->
                if (rising) when (way) {
                    Paper.Way.FADE -> ease(since(i) / UP.toFloat())
                    Paper.Way.WAVE -> if (since(i) < SINK) 1 - (since(i).coerceAtLeast(0) / SINK.toFloat()).pow(3) else ease((since(i) - SINK) / UP.toFloat())
                    Paper.Way.GO -> 1f
                }
                else if (swapping && was.getOrNull(i) != text.getOrNull(i)) { val p = swap / SWAP.toFloat(); if (p < TURN) 1 - (p / TURN).pow(3) else ease((p - TURN) / (1 - TURN)) } else 1f
            }
            val t = now(); val (r, s) = sun()
            val on = runCatching { surfaceHolder.lockHardwareCanvas() }.getOrNull() ?: return
            val m = t.hour * 60 + t.minute + t.second / 60f; val beat = if (dozes) BEAT else n - hitAt; val pieces = gate?.takeIf { it.bits.any && (shut || rising && up < GONE) }; val say = pieces?.let { say() }
            // the snow on the digits comes down once they stand
            val sky = outside(); val k = c.kind(sky); if (k != out) { out = k; fellAt = n; if (k != null) note("it shows $k", once = true) }
            val stood = max(if (shut) 0L else upAt + UP + 5 * STEP + if (way == Paper.Way.WAVE) SINK else 0L, if (swapAt > 0) swapAt + SWAP else 0L); val still = dozes || saves(); val since = if (still) Air.ALL else (n - fellAt) / 1000f
            val grow = if (rising || swapping) 0f else if (still || shut && swapAt == 0L) 1f else ((n - stood) / SETTLE).coerceIn(0f, 1f).let { 1 - (1 - it) * (1 - it) }
            fun weather(p: Paper) = p.kind(sky)?.let { Paper.Out(it, since, if (p === c) grow else 1f) }
            val x = ((if (shut) 0f else pan) + if (c.tilt) hand.x else 0f).coerceIn(-1.1f, 1.1f); val y = if (c.tilt) hand.y else 0f
            try {
                c.draw(on, m, r, s, x, face, if (shut && say != null && c === pieces) Bits.Shown(say, 1f, hit, beat / BEAT.toFloat()) else null, weather(c), y)
                if (leaves != null) { on.saveLayerAlpha(0f, 0f, w.toFloat(), h.toFloat(), (255 * (1 - ease(up / FADE.toFloat()))).toInt()); leaves.draw(on, m, r, s, if (leaves.tilt) hand.x else 0f, if (leaves.clock) Paper.Face(say(leaves, t), date(), 1f) { 1f } else null, null, weather(leaves), if (leaves.tilt) hand.y else 0f); on.restore() }
                if (!shut && pieces != null && say != null) pieces.bits(on, m, r, s, Bits.Shown(say, 1 - up / GONE.toFloat()), pieces.kind(sky))
            } finally { runCatching { surfaceHolder.unlockCanvasAndPost(on) } }
            Cost.frame(); if (dozes) return; if (rising || swapping || shut && beat < BEAT) ask() else if (k != null && seen && (since < Air.ALL || grow < 1)) { main.removeCallbacks(falls); main.postDelayed(falls, 12) } // half as often as a fast screen could
        }

        private fun date() = now().format(DateTimeFormatter.ofPattern(DateFormat.getBestDateTimePattern(Locale.getDefault(), "EEEEdMMMM"), Locale.getDefault()))
        private fun ease(p: Float) = 1 - (1 - p.coerceIn(0f, 1f)).pow(4)
        /** Leaves softly and arrives softly. */
        private fun glide(p: Float): Float { val t = p.coerceIn(0f, 1f); return 1 - (1 - t).pow(3) * (1 + 2.1f * t) }

        private val told = HashSet<String>()
        private fun note(s: String, once: Boolean = false) { if (!once || told.add(s)) Notes.add(this@Wall, s) }
    }

    /** How much the wallpaper asks of the phone. Written down now and then, and leaves the phone only with "copy the log". */
    private object Cost {
        private var frames = 0; private var sum = 0L; private var from = 0L; private var last = 0L
        fun on() { if (from == 0L) from = SystemClock.elapsedRealtime() }
        fun frame() { frames++ }
        fun off(c: Context) {
            val n = SystemClock.elapsedRealtime(); if (from > 0) sum += n - from; from = 0
            if (last == 0L) last = n else if (n - last > 30 * 60_000L) { last = n; Notes.add(c, "seen for ${sum / 1000} s, $frames pictures, ${Process.getElapsedCpuTime()} ms of work, alive for ${(n - Process.getStartElapsedRealtime()) / 60_000} min") }
        }
    }

    /** What happened to the wallpaper on this phone, in a file of its own: it lives in another process than the journal of the app. */
    object Notes {
        private fun file(c: Context) = File(c.noBackupFilesDir, "wall.txt")
        @Synchronized fun add(c: Context, s: String) { if (BuildConfig.LAB) Log.i("Rega", "wall: $s"); runCatching { val f = file(c); f.writeText(((if (f.exists()) f.readText() else "") + "${LocalDateTime.now().format(DateTimeFormatter.ofPattern("MM-dd HH:mm:ss"))} $s\n").takeLast(6000)) } }
        fun text(c: Context) = runCatching { file(c).readText() }.getOrDefault("")
    }

    companion object {
        private const val CHANGED = "com.ohav.pixelforge.WALL"
        private const val MINUTE = "com.ohav.pixelforge.WALL_MINUTE"
        /** How long before its minute a picture of the sleeping screen is made, and what is taken for the same minute already. */
        private const val LEAD = 350L
        private const val EARLY = 600L
        private const val UP = 900L
        private const val STEP = 55L
        /** How long the microphone says that a recording was kept. */
        private const val KEPT = 1800L
        /** How long a digit goes down before it comes up again. */
        private const val SINK = 260L
        private const val SWAP = 1300L
        private const val TURN = .4f
        private const val FADE = 420L
        /** How long the pieces of the lock screen take to go when the phone opens, and how long one answers a finger. */
        private const val GONE = 240L
        private const val BEAT = 360L
        /** How long the snow takes to settle on the digits. */
        private const val SETTLE = 3000f

        fun name(c: Context) = ComponentName(c, Wall::class.java)
        /** A widget of Rega was touched. One that lies over the clock, on another page of the home screen, does not open the clock as well. */
        fun took(c: Context) { runCatching { val f = File(c.filesDir, "wall/took"); if (f.parentFile!!.isDirectory && !f.createNewFile()) f.setLastModified(System.currentTimeMillis()) } }
        internal fun taken(c: Context, within: Long) = System.currentTimeMillis() - File(c.filesDir, "wall/took").lastModified() in 0..within
        /** The home screen that is known to tell a wallpaper of a touch, by its name: another may be chosen any day. */
        private fun home(c: Context) = c.packageManager.resolveActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0)?.activityInfo?.packageName.orEmpty()
        fun speaks(c: Context) = runCatching { File(c.filesDir, "wall/tells").readText() == home(c) }.getOrDefault(false)
        fun speaks(c: Context, yes: Boolean) { runCatching { File(c.filesDir, "wall/tells").apply { parentFile!!.mkdirs() }.writeText(if (yes) home(c) else "") } }
        /** Whether it is the wallpaper of the home screen now. */
        fun on(c: Context) = runCatching { WallpaperManager.getInstance(c).wallpaperInfo?.component == name(c) }.getOrDefault(false)
        /** Puts one on the home screen. When Rega is there already it changes at once; if not, the phone asks in a screen of its own. False: there is no such screen. */
        fun home(a: Activity, q: JSONObject): Boolean { Paper.keep(a, q); if (on(a)) { a.sendBroadcast(Intent(CHANGED).setPackage(a.packageName)); return true }; return offer(a, false) }
        /**
         * Puts one on the lock screen as it lives, with its own clock. The phone knows only one living wallpaper for both screens or for the home screen alone, so
         * the one of the home screen must be ours too. What stands alone on the lock screen is taken away; if the living one does not come up behind it,
         * the phone has to be asked ([ask]). True: it is there now.
         */
        fun gate(a: Activity, q: JSONObject): Boolean {
            Paper.gate(a, q); if (!on(a)) return false
            if (!both(a)) { runCatching { WallpaperManager.getInstance(a).clear(WallpaperManager.FLAG_LOCK) }.onFailure { Notes.add(a, "the lock screen was not cleared: $it") }; for (i in 0 until 20) { if (both(a)) break; Thread.sleep(150) } }
            return both(a).also { if (it) a.sendBroadcast(Intent(CHANGED).setPackage(a.packageName)); Notes.add(a, "for the lock screen, without asking: $it") }
        }
        /** Opens the screen of the phone where a person puts it on both. False: there is no such screen. */
        fun ask(a: Activity, q: JSONObject): Boolean { Paper.gate(a, q); if (!on(a)) Paper.keep(a, q); return offer(a, true) }
        /** Puts one on the lock screen as a picture, under the clock of the phone. Gives its number, by which it is known later. */
        fun lock(a: Activity, q: JSONObject): Int {
            val m = WallpaperManager.getInstance(a); if (!m.isWallpaperSupported || !m.isSetWallpaperAllowed) error("הטלפון הזה לא נותן לאפליקציות להחליף רקע")
            val (x, y) = screen(a); val b = Bitmap.createBitmap(min(x, y), max(x, y), Bitmap.Config.ARGB_8888); val p = Paper(a, q, b.width, b.height, hard = false)
            p.draw(Canvas(b), if (p.still < 0) 660f else p.still.toFloat(), 390, 1010, 0f, null); return m.setBitmap(b, null, true, WallpaperManager.FLAG_LOCK).also { b.recycle(); check(it != 0); Paper.gate(a, null); Paper.met(a, false) }
        }
        private fun screen(a: Activity) = a.windowManager.maximumWindowMetrics.bounds.let { it.width() to it.height() }
        /** The number of the picture on the lock screen, or 0 when it has none of its own and shows what the home screen shows. */
        fun locked(c: Context) = runCatching { WallpaperManager.getInstance(c).getWallpaperId(WallpaperManager.FLAG_LOCK) }.getOrDefault(0).coerceAtLeast(0)
        /** Whether this live one is on the lock screen too: a person can choose that in the screen of the phone. */
        fun both(c: Context) = on(c) && (Paper.met(c) && (locked(c) == 0 || Paper.gate(c) != null) || if (Build.VERSION.SDK_INT >= 34) runCatching { WallpaperManager.getInstance(c).getWallpaperInfo(WallpaperManager.FLAG_LOCK)?.component == name(c) }.getOrDefault(false) else locked(c) == 0)
        /** Opens the phone's own preview, where a person says yes and chooses for which screen. */
        fun offer(a: Activity, lock: Boolean) = Paper.asks(a, lock).let { listOf(
            Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, name(a)),
            Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER),
        ).any { runCatching { a.startActivity(it) }.isSuccess } }
    }
}
