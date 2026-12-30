package com.ohav.pixelforge.widget

import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.media.AudioManager
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSession
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import android.view.KeyEvent
import android.widget.Toast
import com.ohav.pixelforge.BuildConfig
import com.ohav.pixelforge.R
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.concurrent.Executors
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** A song of any player on this phone, as it was at the moment [since]. Times are in milliseconds. */
data class Track(val title: String, val artist: String, val app: String, val playing: Boolean, val at: Long, val length: Long, val since: Long, val speed: Float, val cover: String?, val w: Int, val h: Int, val tones: Tones) {
    fun passed(now: Long): Double = if (length <= 0) 0.0 else ((at + if (playing) (now - since) * speed else 0f).toDouble() / length).coerceIn(0.0, 1.0)

    fun json(): JSONObject = JSONObject().put("t", title).put("a", artist).put("app", app).put("p", playing).put("at", at).put("l", length).put("s", since).put("v", speed.toDouble()).put("c", cover ?: "").put("w", w).put("h", h).put("n", JSONArray(listOf(tones.first, tones.second, tones.strength)))

    companion object {
        fun of(j: JSONObject) = Track(j.getString("t"), j.getString("a"), j.getString("app"), j.getBoolean("p"), j.getLong("at"), j.getLong("l"), j.getLong("s"), j.getDouble("v").toFloat(), j.getString("c").ifEmpty { null }, j.getInt("w"), j.getInt("h"), j.getJSONArray("n").let { Tones(it.getDouble(0), it.getDouble(1), it.getDouble(2)) })
    }
}

/** What plays now, or what played last, for the widgets of music. */
object Music {
    private fun me(c: Context) = ComponentName(c, MusicEar::class.java)
    private fun prefs(c: Context) = c.getSharedPreferences("music", Context.MODE_PRIVATE)
    fun dir(c: Context) = File(c.filesDir, "song")

    /** Android tells who plays only to those who were allowed to see notifications. */
    fun allowed(c: Context): Boolean = c.getSystemService(NotificationManager::class.java).isNotificationListenerAccessGranted(me(c))

    @Volatile private var held: Track? = null

    fun now(c: Context): Track? = held ?: prefs(c).getString("now", null)?.let { runCatching { Track.of(JSONObject(it)) }.getOrNull() }
        // the phone closed Rega since: whether it still plays is known only after a moment
        ?.let { if (it.playing && !c.getSystemService(AudioManager::class.java).isMusicActive) it.copy(playing = false, at = (it.passed(System.currentTimeMillis()) * it.length).toLong()) else it }?.also { held = it }

    fun put(c: Context, t: Track?) { held = t; prefs(c).edit().apply { if (t == null) remove("now") else putString("now", t.json().toString()) }.apply() }

    fun players(c: Context): List<MediaController> = runCatching { c.getSystemService(MediaSessionManager::class.java).getActiveSessions(me(c)) }.getOrDefault(emptyList())

    fun plays(m: MediaController) = m.playbackState?.state.let { it == PlaybackState.STATE_PLAYING || it == PlaybackState.STATE_BUFFERING || it == PlaybackState.STATE_CONNECTING }

    fun title(m: MediaController): String = m.metadata?.let { it.getText(MediaMetadata.METADATA_KEY_TITLE) ?: it.getText(MediaMetadata.METADATA_KEY_DISPLAY_TITLE) }?.toString()?.trim().orEmpty()

    /** The one that plays; else the one that was on the widget until now; else the last that was used. */
    fun choose(l: List<MediaController>, before: String?): MediaController? = l.filter { title(it).isNotEmpty() }.let { q -> q.firstOrNull(::plays) ?: q.firstOrNull { it.packageName == before } ?: q.firstOrNull() }

    /**
     * A button on the home screen. It never opens anything. A player that is closed is woken by the key of a headset, as the phone itself does;
     * when nobody answers to it either, the person is told where the player opens.
     */
    fun press(c: Context, what: String) {
        val t = now(c)
        val m = choose(players(c), t?.app)
        com.ohav.pixelforge.wall.Wall.Notes.add(c, "music: $what, allowed ${allowed(c)}, listens ${MusicEar.live}, players ${players(c).size}, ${if (m == null) "by the key of a headset" else "plays ${plays(m)}"}")
        if (m == null) {
            val key = when (what) { "NEXT" -> KeyEvent.KEYCODE_MEDIA_NEXT; "PREV" -> KeyEvent.KEYCODE_MEDIA_PREVIOUS; else -> KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE }
            val sound = c.getSystemService(AudioManager::class.java)
            val before = sound.isMusicActive
            sound.run { dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, key)); dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_UP, key)) }
            if (!before && what == "PLAY") hand.postDelayed({ if (!sound.isMusicActive && players(c).none(::plays)) runCatching { Toast.makeText(c, R.string.music_closed, Toast.LENGTH_LONG).show() } }, 3000)
            again(c)
            return
        }
        when (what) {
            "NEXT" -> m.transportControls.skipToNext()
            "PREV" -> m.transportControls.skipToPrevious()
            else -> {
                val on = plays(m)
                if (on) m.transportControls.pause() else m.transportControls.play()
                // the button turns over at once; the player will soon tell how it really is
                val at = System.currentTimeMillis()
                if (t != null) put(c, t.copy(playing = !on, at = (t.passed(at) * t.length).toLong(), since = at))
            }
        }
        again(c)
    }

    private val hand by lazy { Handler(Looper.getMainLooper()) }
    /** With nobody listening, what the player answered to a button is read a moment later. */
    private fun again(c: Context) {
        if (MusicEar.live || !allowed(c)) return
        hand.postDelayed({ Thread { runCatching { val was = now(c); hear(c, choose(players(c), was?.app), was); Widgets.updateAll(c, Widgets.SONG) } }.start() }, 1500)
    }

    /** The song of [m], and with nobody there the last one, silent. It is kept for the widgets. */
    @Synchronized
    fun hear(c: Context, m: MediaController?, was: Track?): Track? {
        val at = System.currentTimeMillis()
        val next = if (m == null) was?.takeIf { it.playing }?.let { it.copy(playing = false, at = (it.passed(at) * it.length).toLong(), since = at) } ?: was else {
            val d = m.metadata
            val artist = d?.let { q -> listOf(MediaMetadata.METADATA_KEY_ARTIST, MediaMetadata.METADATA_KEY_ALBUM_ARTIST, MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE).firstNotNullOfOrNull { k -> q.getText(k)?.toString()?.trim()?.takeIf { it.isNotEmpty() } } } ?: label(c, m.packageName)
            val s = m.playbackState
            val art = d?.let { art(c, it) }
            val q = if (art != null) keep(c, art, was) else if (same(m, was)) was?.let { Cover(it.cover, it.w, it.h, it.tones) } else null
            Track(title(m), artist, m.packageName, plays(m), max(0, s?.position ?: 0), max(0, d?.getLong(MediaMetadata.METADATA_KEY_DURATION) ?: 0),
                at - (s?.lastPositionUpdateTime?.takeIf { it > 0 }?.let { SystemClock.elapsedRealtime() - it } ?: 0), s?.playbackSpeed?.takeIf { it > 0 } ?: 1f, q?.id, q?.w ?: 1, q?.h ?: 1, q?.tones ?: Tones.PLAIN)
        }
        if (next != null) put(c, next)
        return next
    }
    fun same(m: MediaController, was: Track?) = was != null && was.title == title(m) && was.app == m.packageName

    @Volatile private var asked = 0L

    /** Before a widget of music is drawn: a phone that put the listener to sleep is asked for it again, and what plays is read without it. */
    fun wake(c: Context) {
        if (MusicEar.live || !allowed(c)) return
        val now = SystemClock.elapsedRealtime()
        if (asked != 0L && now - asked < 60_000) return
        asked = now
        runCatching { NotificationListenerService.requestRebind(me(c)) }
        runCatching { val was = now(c); choose(players(c), was?.app)?.let { hear(c, it, was) } }.onFailure { Log.w("Rega", "music: ${it.message}") }
    }

    private fun label(c: Context, app: String): String = runCatching { c.packageManager.getApplicationLabel(c.packageManager.getApplicationInfo(app, 0)).toString() }.getOrDefault("")

    fun art(c: Context, d: MediaMetadata): Bitmap? = listOf(MediaMetadata.METADATA_KEY_ALBUM_ART, MediaMetadata.METADATA_KEY_ART, MediaMetadata.METADATA_KEY_DISPLAY_ICON).firstNotNullOfOrNull { d.getBitmap(it) }
        // only what lies on the phone: a cover is never fetched from the network
        ?: listOf(MediaMetadata.METADATA_KEY_ALBUM_ART_URI, MediaMetadata.METADATA_KEY_ART_URI, MediaMetadata.METADATA_KEY_DISPLAY_ICON_URI).firstNotNullOfOrNull { k ->
            d.getString(k)?.takeIf { it.startsWith("content:") }?.let { u -> runCatching { c.contentResolver.openInputStream(Uri.parse(u))?.use { BitmapFactory.decodeStream(it) } }.getOrNull() }
        }

    private class Cover(val id: String?, val w: Int, val h: Int, val tones: Tones)

    /** The cover as a file, so that it is there also after the phone has closed Rega. It is known by what is seen on it. */
    private fun keep(c: Context, b: Bitmap, was: Track?): Cover {
        val k = min(1f, 900f / max(b.width, b.height))
        val w = max(1, (b.width * k).roundToInt()); val h = max(1, (b.height * k).roundToInt())
        val flat = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val soft = if (b.config == Bitmap.Config.HARDWARE) b.copy(Bitmap.Config.ARGB_8888, false) else b
        Canvas(flat).apply { drawColor(-1); drawBitmap(soft, null, android.graphics.Rect(0, 0, w, h), Paint(Paint.FILTER_BITMAP_FLAG)) }
        val px = IntArray(32 * 32).also { Bitmap.createScaledBitmap(flat, 32, 32, true).getPixels(it, 0, 32, 0, 0, 32, 32) }
        val id = "so" + (px.fold(w * 31L + h) { a, v -> a * 1099511628211L + v }.toULong().toString(36) + "0000000000").take(10)
        val dir = dir(c).apply { mkdirs() }
        if (id == was?.cover && File(dir, id).exists()) return Cover(id, w, h, was.tones)
        val next = File(dir, "$id.new")
        next.outputStream().use { flat.compress(Bitmap.CompressFormat.JPEG, 90, it) }
        next.renameTo(File(dir, id))
        // the one before may still be in the hands of a widget that is being drawn
        dir.listFiles()?.filter { it.name != id && it.name != was?.cover }?.forEach { it.delete() }
        return Cover(id, w, h, Tones.see(flat))
    }

    /** The player itself. */
    fun open(c: Context): Intent? = now(c)?.app?.let { c.packageManager.getLaunchIntentForPackage(it) } ?: Widgets.target(c, "MUSIC_PLAYER")

    /** The place in the settings of the phone where a person lets Rega see the player. */
    fun ask(c: Context) {
        fun go(i: Intent) = runCatching { c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess
        go(Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, me(c).flattenToString())) || go(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
    }

    fun about(c: Context) { runCatching { c.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", c.packageName, null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } }
}

/**
 * Hears which song plays. Android gives this only to one who may listen to notifications, but no notification ever comes here: the manifest gives
 * up every kind of them. Nothing of what plays leaves the phone.
 */
class MusicEar : NotificationListenerService() {
    private val hand = Handler(Looper.getMainLooper())
    private val work = Executors.newSingleThreadExecutor()
    private val heard = HashMap<MediaSession.Token, Pair<MediaController, MediaController.Callback>>()
    private val players = MediaSessionManager.OnActiveSessionsChangedListener { follow(it.orEmpty()) }
    private var bare = ""

    override fun onListenerConnected() {
        live = true
        runCatching { getSystemService(MediaSessionManager::class.java).addOnActiveSessionsChangedListener(players, ComponentName(this, MusicEar::class.java), hand) }.onFailure { Log.w("Rega", "music: ${it.message}") }
        follow(Music.players(this))
    }

    /** The person took the permission back, and the widgets say so. Android tells it only from within the end of the service, so that is the last thing done here. */
    override fun onListenerDisconnected() { still(); runCatching { val c = applicationContext; work.execute { Widgets.updateAll(c, Widgets.SONG) } } }
    override fun onDestroy() { super.onDestroy(); still(); work.shutdown() }
    // none is meant to come; the lab looks for this line
    override fun onNotificationPosted(n: StatusBarNotification?) { if (BuildConfig.LAB) Log.w("Rega", "music: a notification came") }
    override fun onNotificationRemoved(n: StatusBarNotification?) = Unit

    private fun still() {
        live = false
        hand.removeCallbacksAndMessages(null)
        runCatching { getSystemService(MediaSessionManager::class.java).removeOnActiveSessionsChangedListener(players) }
        heard.values.forEach { (m, b) -> runCatching { m.unregisterCallback(b) } }
        heard.clear()
    }

    private fun follow(l: List<MediaController>) {
        val now = l.associateBy { it.sessionToken }
        (heard.keys - now.keys).forEach { k -> heard.remove(k)?.let { (m, b) -> runCatching { m.unregisterCallback(b) } } }
        for ((k, m) in now) if (k !in heard) heard[k] = m to object : MediaController.Callback() {
            override fun onPlaybackStateChanged(state: PlaybackState?) = soon()
            override fun onMetadataChanged(metadata: MediaMetadata?) = soon()
            override fun onSessionDestroyed() = soon()
        }.also { runCatching { m.registerCallback(it, hand) } }
        soon()
    }

    /** Players tell the same thing several times in a row: the last word counts. */
    private fun soon(ms: Long = 200) { hand.removeCallbacks(look); hand.postDelayed(look, ms) }
    private val look = Runnable { runCatching { work.execute { runCatching { look() }.onFailure { Log.w("Rega", "music: ${it.message}") } } } }

    private fun look() {
        val was = Music.now(this)
        val m = Music.choose(Music.players(this), was?.app)
        // the name of a new song often comes a moment before its cover
        if (m != null && !Music.same(m, was) && bare != Music.title(m) && m.metadata?.let { Music.art(this, it) } == null) { bare = Music.title(m); hand.post { soon(800) }; return }
        val next = Music.hear(this, m, was)
        Widgets.updateAll(this, Widgets.SONG)
        hand.removeCallbacks(beat)
        if (next?.playing == true) hand.postDelayed(beat, BEAT)
    }
    /** While a song plays and somebody can see it, the line of what has passed moves on. */
    private val beat: Runnable = object : Runnable {
        override fun run() {
            if (Music.now(this@MusicEar)?.playing != true) return
            if (getSystemService(PowerManager::class.java).isInteractive) runCatching { work.execute { Widgets.updateAll(this@MusicEar, Widgets.SONG) } }
            hand.postDelayed(this, BEAT)
        }
    }

    companion object {
        private const val BEAT = 10_000L
        /** Whether it hears the players now. */
        @Volatile var live = false
            private set
    }
}

/** The song for a widget that shows one. studio/music.js names the same values and words. */
class Song(private val context: Context, private val scale: Float, private val at: Long = System.currentTimeMillis()) {
    private val track = Music.now(context)
    private val state = if (!Music.allowed(context)) 0 else if (track == null) 1 else 2
    private val t = track?.takeIf { state == 2 }
    private val tones = t?.tones ?: Tones.PLAIN

    fun num(name: String): Double? = when (name) { "mst" -> state.toDouble(); "mpl" -> if (t?.playing == true) 1.0 else 0.0; "mat" -> t?.passed(at) ?: 0.0; "mco" -> if (t?.cover != null) 1.0 else 0.0; else -> null }

    fun text(key: String, he: Boolean): String? = when (key) {
        "mt" -> t?.title ?: if (state == 0) (if (he) "הנגן לא מחובר" else "Player not connected") else if (he) "שקט עכשיו" else "Quiet now"
        "ma" -> t?.artist ?: if (state == 0) (if (he) "נגיעה כאן מחברת" else "Tap to connect") else if (he) "נגיעה פותחת את הנגן" else "Tap to open the player"
        "ml" -> t?.length?.takeIf { it > 0 }?.let { val s = (it / 1000.0).roundToInt(); if (s < 3600) "${s / 60}:${(s % 60).toString().padStart(2, '0')}" else "${s / 3600}:${(s / 60 % 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}" }.orEmpty()
        else -> null
    }

    fun tone(l: JSONArray): Int = tones.of(l.getDouble(0), l.getDouble(1), l.optInt(2), l.optDouble(3, 1.0))
    private val picture get() = t?.cover?.let { Photos.One(it, t.w, t.h, .5f, .5f, 1f) }
    fun ink(paint: Paint, x: Float, y: Float, w: Float, h: Float): Matrix? = picture?.let { Photos.dip(context, paint, it, x, y, w, h, scale, tones.of(.4, .06, 0)) }
    fun dots(c: Canvas, paint: Paint, x: Float, y: Float, w: Float, h: Float, cols: Int, neg: Boolean, own: Boolean) { picture?.let { Photos.grid(context, c, paint, it, x, y, w, h, cols, neg, own) } }

    fun action(a: String): String = if (a == "SONG") (when (state) { 0 -> "SONG:ASK"; 1 -> "MUSIC_PLAYER"; else -> "SONG:OPEN" }) else a

    fun aloud(): String = if (t == null) text("mt", true)!! else listOf(t.title, t.artist).filter { it.isNotEmpty() }.joinToString(", ")
}
