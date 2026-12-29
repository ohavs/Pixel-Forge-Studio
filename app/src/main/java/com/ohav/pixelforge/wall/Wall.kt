package com.ohav.pixelforge.wall

import android.app.Activity
import android.app.KeyguardManager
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
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.Process
import android.os.SystemClock
import android.service.wallpaper.WallpaperService
import android.text.format.DateFormat
import android.util.Log
import android.view.Choreographer
import android.view.SurfaceHolder
import com.ohav.pixelforge.BuildConfig
import com.ohav.pixelforge.widget.Now
import com.ohav.pixelforge.widget.Weather
import org.json.JSONObject
import java.io.File
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.concurrent.thread
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/**
 * The live wallpaper: draws once a minute, and only while somebody sees it. On the lock screen the picture stands alone, because the phone has a
 * clock of its own there; when it opens, the clock rises from behind the landscape. It lives in a process of its own, so that the studio is not kept
 * in memory for its sake. What it draws is chosen in the studio ([Paper.kept]), and changes under it at once.
 */
class Wall : WallpaperService() {
    override fun onCreateEngine(): Engine = Peak()

    private inner class Peak : Engine() {
        private val main = Handler(Looper.getMainLooper())
        private val guard = getSystemService(KeyguardManager::class.java)
        private var paper: Paper? = null
        private var spec = ""
        private var w = 0
        private var h = 0
        private var seen = false
        /** Behind the landscape, or on its way up since [upAt]. */
        private var down = true
        private var upAt = 0L
        private var toldAt = -9999L
        private var text = ""
        private var was = ""
        private var swapAt = 0L
        private var pan = 0f
        private var asked = false
        private var place = 25f to 0f
        private var phase = -1
        private var live = true
        private var tones: Pair<String, WallpaperColors>? = null

        private val minute = Runnable { tick() }
        private val opens = object : Runnable { override fun run() { if (seen && down) { if (guard.isKeyguardLocked) main.postDelayed(this, 350) else lift("poll") } } }
        private val frame = Choreographer.FrameCallback { asked = false; if (seen) paint() }
        private val hears = object : BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) { when (i.action) {
                Intent.ACTION_USER_PRESENT -> lift("present")
                Intent.ACTION_SCREEN_OFF -> { hide(); recolour() }
                CHANGED -> change()
                else -> { where(); if (seen) tick() }
            } }
        }

        override fun onCreate(holder: SurfaceHolder) {
            super.onCreate(holder); setOffsetNotificationsEnabled(true); where()
            val l = IntentFilter(Intent.ACTION_USER_PRESENT).apply { addAction(Intent.ACTION_SCREEN_OFF); addAction(Intent.ACTION_TIME_CHANGED); addAction(Intent.ACTION_TIMEZONE_CHANGED); addAction(CHANGED) }
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(hears, l, RECEIVER_NOT_EXPORTED) else registerReceiver(hears, l)
            note("made: preview $isPreview, for ${flags()}")
        }
        override fun onDestroy() { live = false; runCatching { unregisterReceiver(hears) }; main.removeCallbacksAndMessages(null); Choreographer.getInstance().removeFrameCallback(frame); note("gone"); super.onDestroy() }

        override fun onSurfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
            super.onSurfaceChanged(holder, format, width, height); val s = Paper.kept(this@Wall)
            if (width != w || height != h || s != spec || paper == null) { w = width; h = height; spec = s; paper = make(s) }; note("surface $width×$height", once = true); paint()
        }
        /** The one that was chosen, or the first of all when it cannot be drawn. */
        private fun make(s: String, w: Int = this.w, h: Int = this.h, hard: Boolean = true) = runCatching { Paper(this@Wall, JSONObject(s), w, h, hard) }.onFailure { note("cannot draw: $it") }.recoverCatching { Paper(this@Wall, JSONObject(Paper.FIRST), w, h, hard) }.getOrNull()
        /** Another one was chosen. It is made ready aside, and its clock comes up the next time it is seen. */
        private fun change() { val s = Paper.kept(this@Wall); if (s == spec || w == 0) return; spec = s; thread(name = "paper") { val p = make(s); val c = tone(s, LocalDateTime.now()); main.post { if (live && s == spec && p != null) {
            paper = p; tones = s to c; text = ""; was = ""; if (!seen) down = !isPreview; tick(); paint(); notifyColorsChanged(); note("changed: ${JSONObject(s).optString("key")}")
        } } } }
        override fun onSurfaceRedrawNeeded(holder: SurfaceHolder) { super.onSurfaceRedrawNeeded(holder); paint() }

        override fun onVisibilityChanged(visible: Boolean) {
            seen = visible; main.removeCallbacks(minute); main.removeCallbacks(opens)
            if (visible) {
                Cost.on(); val shut = !isPreview && guard.isKeyguardLocked && SystemClock.uptimeMillis() - toldAt > 2000 // the guard may still be on its way out
                if (shut) { down = true; note("seen on the lock screen, for ${flags()}", once = true); main.postDelayed(opens, 350) } else if (down) lift("seen")
                tick()
            } else { Cost.off(this@Wall); recolour() }
        }

        override fun onOffsetsChanged(x: Float, y: Float, xStep: Float, yStep: Float, xPixels: Int, yPixels: Int) {
            if (xStep > 0f && xStep < 1f) note("pages move it, step $xStep", once = true)
            val p = if (xStep > 0f && xStep <= 1f || x != 0f) (.5f - x) * 2 else 0f
            if (p != pan) { pan = p; ask() }
        }

        /** What the system says to a wallpaper. "keyguardgoingaway" comes when the finger has opened the phone, before the home screen is there. */
        override fun onCommand(action: String?, x: Int, y: Int, z: Int, extras: Bundle?, resultRequested: Boolean): Bundle? {
            if (action != null && action != WallpaperManager.COMMAND_TAP) note("told $action", once = true)
            when (action) { "android.wallpaper.keyguardgoingaway" -> { toldAt = SystemClock.uptimeMillis(); lift("told") }; "android.wallpaper.goingtosleep" -> hide() }
            return super.onCommand(action, x, y, z, extras, resultRequested)
        }

        override fun onComputeColors(): WallpaperColors {
            val now = LocalDateTime.now(); phase = if (dark()) 0 else 1; val s = spec.ifEmpty { Paper.kept(this@Wall) }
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

        private fun hide() { if (!isPreview) { down = true; if (seen) paint() } }
        private fun lift(why: String) { if (down && (seen || why == "told")) { down = false; upAt = SystemClock.uptimeMillis(); note("rose: $why", once = true); ask() } }

        private fun tick() {
            val t = LocalDateTime.now(); val h = if (DateFormat.is24HourFormat(this@Wall)) t.hour else (t.hour + 11) % 12 + 1; val s = (if (paper?.two == true) "%02d\n%02d" else "%d:%02d").format(Locale.ROOT, h, t.minute)
            if (s != text) { if (text.isNotEmpty() && seen && !down && s.length == text.length) { was = text; swapAt = SystemClock.uptimeMillis() }; text = s }
            ask(); main.removeCallbacks(minute); if (seen) main.postDelayed(minute, 60_000L - System.currentTimeMillis() % 60_000 + 20)
        }

        private fun ask() { if (!asked && seen) { asked = true; Choreographer.getInstance().postFrameCallback(frame) } }

        private fun paint() {
            val c = paper ?: return; val n = SystemClock.uptimeMillis(); val up = n - upAt; val swap = n - swapAt
            val rising = !down && up < UP + 5 * STEP; val swapping = !down && was.isNotEmpty() && swap < SWAP; if (!swapping) was = ""
            if (text.isEmpty()) tick()
            val shown = if (swapping && swap < SWAP * TURN) was else text
            val face = if (down) null else Paper.Face(shown, date(), if (rising) ease((up - UP * .55f) / (UP * .5f)) else 1f) { i ->
                if (rising) ease((up - i * STEP) / UP.toFloat())
                else if (swapping && was.getOrNull(i) != text.getOrNull(i)) { val p = swap / SWAP.toFloat(); if (p < TURN) 1 - (p / TURN).pow(3) else ease((p - TURN) / (1 - TURN)) } else 1f
            }
            val t = LocalDateTime.now(); val (r, s) = sun()
            val on = runCatching { surfaceHolder.lockHardwareCanvas() }.getOrNull() ?: return
            try { c.draw(on, t.hour * 60 + t.minute + t.second / 60f, r, s, pan, face) } finally { runCatching { surfaceHolder.unlockCanvasAndPost(on) } }
            Cost.frame(); if (rising || swapping) ask()
        }

        private fun date() = LocalDateTime.now().format(DateTimeFormatter.ofPattern(DateFormat.getBestDateTimePattern(Locale.getDefault(), "EEEEdMMMM"), Locale.getDefault()))
        private fun ease(p: Float) = 1 - (1 - p.coerceIn(0f, 1f)).pow(4)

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
        private const val UP = 900L
        private const val STEP = 55L
        private const val SWAP = 1300L
        private const val TURN = .4f

        fun name(c: Context) = ComponentName(c, Wall::class.java)
        /** Whether it is the wallpaper of the home screen now. */
        fun on(c: Context) = runCatching { WallpaperManager.getInstance(c).wallpaperInfo?.component == name(c) }.getOrDefault(false)
        /** Puts one on the home screen. When Rega is there already it changes at once; if not, the phone asks in a screen of its own. False: there is no such screen. */
        fun home(a: Activity, q: JSONObject): Boolean { Paper.keep(a, q); if (on(a)) { a.sendBroadcast(Intent(CHANGED).setPackage(a.packageName)); return true }; return offer(a) }
        /** Puts one on the lock screen: a picture, because the clock there is of the phone. Gives its number, by which it is known later. */
        fun lock(a: Activity, q: JSONObject): Int {
            val m = WallpaperManager.getInstance(a); if (!m.isWallpaperSupported || !m.isSetWallpaperAllowed) error("הטלפון הזה לא נותן לאפליקציות להחליף רקע")
            val (x, y) = screen(a); val b = Bitmap.createBitmap(min(x, y), max(x, y), Bitmap.Config.ARGB_8888); val p = Paper(a, q, b.width, b.height, hard = false)
            p.draw(Canvas(b), p.still.coerceAtLeast(0).toFloat(), 390, 1010, 0f, null); return m.setBitmap(b, null, true, WallpaperManager.FLAG_LOCK).also { b.recycle(); check(it != 0) }
        }
        private fun screen(a: Activity) = a.windowManager.maximumWindowMetrics.bounds.let { it.width() to it.height() }
        /** The number of the picture on the lock screen, or 0 when it has none of its own and shows what the home screen shows. */
        fun locked(c: Context) = runCatching { WallpaperManager.getInstance(c).getWallpaperId(WallpaperManager.FLAG_LOCK) }.getOrDefault(0).coerceAtLeast(0)
        /** Whether this live one is on the lock screen too: a person can choose that in the screen of the phone. */
        fun both(c: Context) = if (Build.VERSION.SDK_INT >= 34) runCatching { WallpaperManager.getInstance(c).getWallpaperInfo(WallpaperManager.FLAG_LOCK)?.component == name(c) }.getOrDefault(false) else on(c) && locked(c) == 0
        /** Opens the phone's own preview, where a person says yes and chooses for which screen. */
        fun offer(a: Activity) = listOf(
            Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, name(a)),
            Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER),
        ).any { runCatching { a.startActivity(it) }.isSuccess }
    }
}
