package com.ohav.pixelforge.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.RectF
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.AlarmClock
import android.provider.CalendarContract
import android.util.Log
import android.util.SizeF
import android.widget.RemoteViews
import com.ohav.pixelforge.BuildConfig
import com.ohav.pixelforge.MainActivity
import com.ohav.pixelforge.R
import com.ohav.pixelforge.update.UpdateNews
import com.ohav.pixelforge.wall.Wall
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.io.File
import kotlin.math.min
import java.time.LocalDateTime

/** One provider per shape, so the launcher gives each its natural size. */
abstract class StudioWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = Widgets.updateAsync(this, context)
    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) = Widgets.updateAsync(this, context)
    override fun onDeleted(context: Context, ids: IntArray) = Widgets.forget(context, ids)
}

class WideWidget : StudioWidget()
class SquareWidget : StudioWidget()
class RoundWidget : StudioWidget()
class StripWidget : StudioWidget()
class MiniWidget : StudioWidget()
class TallWidget : StudioWidget()
class BigWidget : StudioWidget()

/** Every minute, after a restart, an update or a clock change: draw all widgets again. */
class WidgetTick : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0)
        val key = intent.getStringExtra("key")
        if (id != 0 && key != null) Widgets.bind(context, id, key)
        // whatever has a name of its own here comes from a finger, and not from the clock or the phone
        if (intent.action == "NONE" || FINGER.any(intent::hasExtra)) Wall.took(context)
        if (intent.action == Intent.ACTION_MY_PACKAGE_REPLACED || intent.action == Intent.ACTION_BOOT_COMPLETED) UpdateNews.start(context) // an update that nobody opened yet looks for the next one too
        if (intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) UpdateNews.came(context)
        if (intent.action == null && key == null && FINGER.none(intent::hasExtra) && Widgets.sleeps(context)) return
        if (intent.hasExtra("flip")) return Widgets.updateAsync(this, context, Widgets.KEYS) { Keys.ring(context) }
        intent.getStringExtra("song")?.let { return Widgets.updateAsync(this, context, Widgets.SONG) { Music.press(context, it) } }
        // the first touch on a window of the landscape tells it where it stands; later ones pass through VistaActivity
        val stand = intent.getIntExtra("stand", 0)
        if (key != null && stand != 0) return Widgets.updateAsync(this, context, key) { Vista.learn(context, stand, intent.sourceBounds, Widgets.place(context, stand)) }
        if (key != null && intent.hasExtra("stood")) return Widgets.updateAsync(this, context, key)
        val line = intent.getStringExtra("tick")
        if (key != null && (line != null || intent.hasExtra("page") || intent.hasExtra("next"))) Widgets.updateAsync(this, context, key) {
            line?.let { Page.tick(context, Widgets.home(context, key), it) }
            if (intent.hasExtra("next")) Photos.push(context, Widgets.home(context, key))
        } else Widgets.updateAsync(this, context)
    }

    private companion object { val FINGER = listOf("flip", "song", "stand", "tick", "next") }
}

/** Designs on the home screen: files/widgets/<key>/ holds a design, preferences say which widget shows which. */
object Widgets {
    private val KINDS = mapOf("wide" to WideWidget::class.java, "square" to SquareWidget::class.java, "round" to RoundWidget::class.java, "strip" to StripWidget::class.java, "mini" to MiniWidget::class.java, "tall" to TallWidget::class.java, "big" to BigWidget::class.java)
    private fun prefs(c: Context) = c.getSharedPreferences("widgets", Context.MODE_PRIVATE)
    fun home(c: Context, key: String) = File(c.filesDir, "widgets/" + key.filter { it.isLetterOrDigit() || it == '-' })

    private fun ids(c: Context, kind: String) = AppWidgetManager.getInstance(c).getAppWidgetIds(ComponentName(c, KINDS.getValue(kind))).toList()
    private fun all(c: Context) = KINDS.keys.flatMap { k -> ids(c, k).map { it to k } }

    /** Design shown by a widget: its own, or the last one sent in that shape (a widget added from the launcher's list). */
    private fun keyOf(c: Context, id: Int, kind: String) = prefs(c).getString("w$id", null) ?: prefs(c).getString("last-$kind", null)?.also { bind(c, id, it) }

    fun bind(c: Context, id: Int, key: String) = prefs(c).edit().putString("w$id", key).apply()
    fun placedKeys(c: Context): List<String> = all(c).mapNotNull { (id, k) -> keyOf(c, id, k) }.distinct()

    /** What is on the home screen, with the design each one was made from, so that the studio can open it again; "shape" is the one it wears there now. */
    fun placed(c: Context): org.json.JSONArray = org.json.JSONArray().apply {
        for ((k, ids) in all(c).groupBy({ (id, kind) -> keyOf(c, id, kind) }, { it.first })) if (k != null) put(JSONObject().put("key", k).also { o -> runCatching {
            val tree = JSONObject(File(home(c, k), "tree.json").readText()); val meta = tree.optJSONObject("meta") ?: return@runCatching
            tree.optJSONObject("page")?.let { Page.kept(c, home(c, k).name, it) }?.let { meta.optJSONObject("face")?.put("page", it) }
            o.put("meta", meta).put("shape", shown(c, ids, tree) ?: meta.optString("shape"))
            // how large the first of them stands, in dp
            place(c, ids.first()).let { (w, h) -> if (w > 0 && h > 0) o.put("w", w).put("h", h) }
        } })
    }
    /** The shape that one design has on the home screen after it was made larger or smaller there. Null: as it was chosen, at least in one of its places. */
    private fun shown(c: Context, ids: List<Int>, tree: JSONObject): String? = ids.map { it to place(c, it) }.filter { (_, at) -> at.first > 0 && at.second > 0 }.map { (id, at) ->
        val stand = if (tree.has("view")) Vista.of(c, id, at)?.takeIf { !it.isEmpty } else null
        Room.shape(tree, stand?.width() ?: at.first.toFloat(), stand?.height() ?: at.second.toFloat()) ?: return null
    }.firstOrNull()

    /** The size the launcher gave it, in dp. */
    fun place(c: Context, id: Int): Pair<Int, Int> = AppWidgetManager.getInstance(c).getAppWidgetOptions(id).let { it.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH) to it.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT) }

    fun forget(c: Context, ids: IntArray) {
        prefs(c).edit().apply { ids.forEach { remove("w$it") } }.apply()
        Vista.forget(c, ids)
        tidy(c)
    }

    private fun tidy(c: Context) {
        val used = placedKeys(c) + KINDS.keys.mapNotNull { prefs(c).getString("last-$it", null) }
        used.map { home(c, it).name }.let { Folder.forget(c, it); Page.forget(c, it); Photos.forget(c, it) }
        File(c.filesDir, "widgets").listFiles()?.filter { it.name !in used.map { k -> home(c, k).name } }?.forEach { it.deleteRecursively() }
    }

    fun save(c: Context, key: String, tree: JSONObject, files: File) {
        val d = home(c, key)
        val next = File(d.path + ".new").apply { deleteRecursively(); mkdirs() }
        files.listFiles()?.forEach { it.copyTo(File(next, it.name), overwrite = true) }
        File(next, "tree.json").writeText(tree.toString())
        d.deleteRecursively()
        check(next.renameTo(d)) { "לא הצלחתי לשמור את הווידג׳ט" }
    }

    /** Asks the launcher to place a widget with this design. False when the launcher cannot. */
    fun pin(c: Context, key: String, shape: String): Boolean {
        val m = AppWidgetManager.getInstance(c)
        prefs(c).edit().putString("last-$shape", key).apply()
        tidy(c)
        if (!m.isRequestPinAppWidgetSupported) return false
        val done = PendingIntent.getBroadcast(c, key.hashCode(), Intent(c, WidgetTick::class.java).putExtra("key", key), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE)
        return m.requestPinAppWidget(ComponentName(c, KINDS.getValue(shape)), preview(c, key), done)
    }

    /** The design itself for the launcher's dialog, instead of the general picture of the shape. */
    private fun preview(c: Context, key: String): Bundle? = runCatching {
        val dir = home(c, key)
        val tree = JSONObject(File(dir, "tree.json").readText())
        val scene = Scene(c, dir, tree, Now(c, android.text.format.DateFormat.is24HourFormat(c)))
        val views = RemoteViews(c.packageName, R.layout.widget)
        views.setImageViewBitmap(R.id.face, scene.draw(min(tree.optDouble("k", 1.0).toFloat(), 480f / scene.width)))
        Bundle().apply { putParcelable(AppWidgetManager.EXTRA_APPWIDGET_PREVIEW, views) }
    }.getOrNull()

    /** Instead of the name of one design: all that hold a quick action, for some of them say what is on. */
    const val KEYS = "*keys"
    /** And all that show what plays. */
    const val SONG = "*song"
    private val MARKS = mapOf(KEYS to "\"act\"", SONG to "\"song\":")
    fun updateKeys(c: Context) = updateAll(c, KEYS)

    /** [only] the widgets of one design, when nothing else has changed; [first] what has to happen before they are drawn. */
    fun updateAsync(r: BroadcastReceiver, context: Context, only: String? = null, first: () -> Unit = {}) {
        val pending = r.goAsync()
        CoroutineScope(Dispatchers.Default).launch {
            try {
                first()
                updateAll(context, only)
                if (only == null && Weather.refresh(context)) updateAll(context)
            } finally { pending.finish() }
        }
    }

    @Synchronized
    fun updateAll(c: Context, only: String? = null) {
        val every = all(c)
        if (only == null) due(c).delete()
        schedule(c, every.isNotEmpty())
        val holds = HashMap<String, Boolean>()
        val list = if (only == null) every else every.filter { (id, k) -> val key = keyOf(c, id, k); val mark = MARKS[only]; if (mark == null) key == only else key != null && holds.getOrPut(key) { runCatching { mark in File(home(c, key), "tree.json").readText() }.getOrDefault(false) } }
        val h24 = android.text.format.DateFormat.is24HourFormat(c)
        val m = AppWidgetManager.getInstance(c)
        val now = Now(c, h24)
        val done = HashMap<String, Pair<Scene, android.graphics.Bitmap>>()
        val trees = HashMap<String, JSONObject>()
        val density = c.resources.displayMetrics.density
        for ((id, kind) in list) {
            val key = keyOf(c, id, kind)
            val dir = key?.let { home(c, it) }
            val views = RemoteViews(c.packageName, R.layout.widget)
            if (dir == null || !File(dir, "tree.json").exists()) { views.setOnClickPendingIntent(R.id.face, press(c, "EDIT", "")); m.updateAppWidget(id, views); continue }
            val place = place(c, id)
            val tree = trees.getOrPut(dir.name) { JSONObject(File(dir, "tree.json").readText()) }
            if (tree.has("song")) Music.wake(c)
            if (Build.VERSION.SDK_INT >= 31 && rows(c, m, id, dir, tree, place, now, key, density)) continue
            // a window of the landscape shows what lies behind its own place
            val window = tree.has("view")
            val stand = if (window) Vista.of(c, id, place) else null
            val known = stand != null || tree.has("glass") // a pane of glass asks for nothing: it learns its place on the way
            val told = place.first > 0 && place.second > 0
            /** The widget for a place of this size, or for nobody knows which. */
            fun face(views: RemoteViews, w: Float, h: Float): RemoteViews {
                val (scene, picture) = done.getOrPut("${dir.name} $w $h" + if (window) "$stand" else "") {
                    val t = Room.tree(tree, w, h)
                    val s = Scene(c, dir, t, now, if (told) w / h else 0f, stand, window)
                    // one that is all lines and letters is drawn at the very pixels of its place, and one of pictures never larger than they are
                    val fit = if (told) min(w / s.width, h / s.height) * density else 9f; val own = t.optDouble("k", 1.0).toFloat()
                    s to s.draw((if (t.optBoolean("flex") && told) fit else min(own, if (s.whole) 9f else fit)).coerceIn(.3f, 4f))
                }
                views.setImageViewBitmap(R.id.face, picture)
                (scene.folder?.aloud() ?: scene.page?.aloud() ?: scene.photos?.aloud() ?: scene.world?.aloud() ?: scene.song?.aloud() ?: name(tree)).takeIf { it.isNotEmpty() }?.let { views.setContentDescription(R.id.face, it) }
                // one that opens several apps is the one where a finger comes back right after the first
                val many = (scene.taps.map { it.second } + scene.open).map(scene::acts).filter(::leads).distinct().size > 1
                views.setOnClickPendingIntent(R.id.face, if (window) Vista.touch(c, id, key, scene.acts(scene.open), known) else press(c, scene.acts(scene.open), key, many) ?: press(c, "EDIT", key))
                areas(c, views, w to h, scene, key, !window || known, many)
                return views
            }
            // where it stands was learned from a touch, and with it how large it is
            val sizes = if (!told) emptyList() else if (stand != null && !stand.isEmpty) listOf(Room(0f to 0f, stand.width(), stand.height())) else Room.all(place.first.toFloat(), place.second.toFloat(), if (Build.VERSION.SDK_INT >= 31 && doubt && !tree.optBoolean("round")) (LIMIT / (place.first * place.second * density * density * 4)).toInt() else 1)
            m.updateAppWidget(id, if (sizes.size < 2) face(views, sizes.firstOrNull()?.w ?: 0f, sizes.firstOrNull()?.h ?: 0f) else sized(sizes.associate { SizeF(it.key.first, it.key.second) to face(RemoteViews(c.packageName, R.layout.widget), it.w, it.h) }))
            if (list.count { (i, k) -> keyOf(c, i, k) == key } < 2) done.clear()
        }
    }
    /** What each invisible folder showed when it was last sent, and when: one that has not changed is left alone, with the finger that may be on it. */
    private val SENT = HashMap<Int, Pair<String, Long>>()
    /** The invisible folder is a real list. False: this is another widget, or nobody knows yet how large it stands. */
    @androidx.annotation.RequiresApi(31) private fun rows(c: Context, m: AppWidgetManager, id: Int, dir: File, tree: JSONObject, place: Pair<Int, Int>, now: Now, key: String, density: Float): Boolean {
        val rows = Rows.of(tree) ?: return false
        val (w, h) = place.first.toFloat() to place.second.toFloat()
        if (w <= 0 || h <= 0) return false
        val fold = Folder(c, dir.name, tree.getJSONObject("fold"), now.hour) { Scene.face(c, it) }
        val says = "$place $density ${File(dir, "tree.json").lastModified()} ${fold.seen()}"; val at = android.os.SystemClock.elapsedRealtime()
        if (SENT[id]?.let { it.first == says && at - it.second < 1_800_000 } == true) return true
        val screen = c.resources.displayMetrics.let { it.widthPixels * it.heightPixels }
        // the rows fill it exactly, and a launcher may be wrong about how large it is
        val rooms = Room.all(w, h, if (doubt) (160 / (fold.items.size + 1)).coerceIn(1, 5) else 1)
        val l = rows.views(c, fold, rooms, density, screen, fold.ink, press(c, "FOLDER", key)!!)
        m.updateAppWidget(id, if (l.size < 2) l[0].second else sized(l.associate { (r, v) -> SizeF(r.key.first, r.key.second) to v }))
        SENT[id] = says to at
        return true
    }
    @androidx.annotation.RequiresApi(31) private fun sized(l: Map<SizeF, RemoteViews>) = RemoteViews(l)
    /** A launcher whose word about the size cannot be trusted. */
    private val doubt = Build.MANUFACTURER.equals("samsung", true) || BuildConfig.LAB
    /** All the drawings of one widget together, in bytes. The phone refuses at about one and a half screens. */
    private const val LIMIT = 7e6f
    private fun name(tree: JSONObject) = tree.optJSONObject("meta")?.optString("name").orEmpty()

    /** Lays invisible buttons over the parts that open other apps. The picture stands in the middle of the widget, so by the [shape] of the place it may leave a border. */
    private fun areas(c: Context, v: RemoteViews, shape: Pair<Float, Float>, scene: Scene, key: String, open: Boolean, many: Boolean) {
        val own = scene.width / scene.height.toFloat()
        val place = if (shape.first > 0 && shape.second > 0) shape.first / shape.second else own
        val (sw, sh) = if (place > own) own / place to 1f else 1f to place / own
        fun x(q: Float) = (1 - sw) / 2 + q / scene.width * sw
        // what reaches the edge of the picture above or below reaches the edge of the place too
        fun y(q: Float) = if (q <= .5f) 0f else if (q >= scene.height - .5f) 1f else (1 - sh) / 2 + q / scene.height * sh
        Spots.lay(v, if (open) scene.taps.mapNotNull { (r, a) -> press(c, scene.acts(a), key, many)?.let { RectF(x(r.left), y(r.top), x(r.right), y(r.bottom)) to it } }.takeLast(Spots.many) else emptyList())
    }

    /** Is it another app that this opens, and not something of ours or something that is done in its place. */
    private fun leads(a: String) = a == "SONG:OPEN" || a != "KEY:TORCH" && a != "KEY:SOUND" && (listOf("app:", "go:", "KEY:", "EVENT:").any(a::startsWith) || a in APPS)
    private val APPS = setOf("MUSIC_PLAYER", "MESSAGE", "PHONE", "ALARM", "CALENDAR", "EVENT", "PLACE", "WEATHER", "BATTERY_STATUS", "STORAGE", "SETTINGS")

    /** Null when nothing on this phone answers to the action. [many]: the widget opens other apps too, and this one is opened by way of Hop.kt. */
    internal fun press(c: Context, a: String, key: String, many: Boolean = false): PendingIntent? {
        val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        if (many && leads(a)) return runCatching { target(c, a) }.getOrNull()?.let {
            PendingIntent.getActivity(c, (a + key).hashCode(), Intent(c, HopActivity::class.java).setAction("$a@$key").putExtra("go", a).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION), flags)
        }
        // "nothing" still has to take the touch, or the picture under it would
        if (a == "NONE") return PendingIntent.getBroadcast(c, 0, Intent(c, WidgetTick::class.java).setAction("NONE"), flags)
        if (a.startsWith("TICK:")) return PendingIntent.getBroadcast(c, (a + key).hashCode(), Intent(c, WidgetTick::class.java).setAction("$a@$key").putExtra("key", key).putExtra("tick", a.substring(5)).addFlags(Intent.FLAG_RECEIVER_FOREGROUND), flags)
        // the next photograph takes its place at once, without opening anything
        if (a == "NEXT") return PendingIntent.getBroadcast(c, (a + key).hashCode(), Intent(c, WidgetTick::class.java).setAction("$a@$key").putExtra("key", key).putExtra("next", true).addFlags(Intent.FLAG_RECEIVER_FOREGROUND), flags)
        if (a.startsWith("KEY:")) return Keys.press(c, a.substring(4), flags)
        // the buttons of the player, the player itself, and how to let Rega see it
        if (a == "SONG:ASK") return PendingIntent.getActivity(c, a.hashCode(), Intent(c, MainActivity::class.java).putExtra("open", "song").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), flags)
        if (a == "SONG:OPEN") return PendingIntent.getActivity(c, a.hashCode(), Music.open(c) ?: return null, flags)
        if (a.startsWith("SONG:")) return PendingIntent.getBroadcast(c, a.hashCode(), Intent(c, WidgetTick::class.java).setAction(a).putExtra("song", a.substring(5)).addFlags(Intent.FLAG_RECEIVER_FOREGROUND), flags)
        if (a == "VIEW") return PendingIntent.getActivity(c, (a + key).hashCode(), Intent(c, PhotoActivity::class.java).putExtra("key", key).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), flags)
        if (a == "PAGE") return PendingIntent.getActivity(c, (a + key).hashCode(), Intent(c, PageActivity::class.java).putExtra("key", key).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE)
        if (a == "FOLDER" || a.startsWith("ITEM:")) {
            val i = Intent(c, FolderActivity::class.java).putExtra("key", key).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
            if (a != "FOLDER") i.putExtra(FolderActivity.ITEM, a.substring(5))
            // the launcher adds where the widget stands on the screen, so that the folder grows out of it
            return PendingIntent.getActivity(c, (a + key).hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE)
        }
        val i = if (a == "EDIT") studio(c, key) else runCatching { target(c, a) }.getOrNull() ?: return null
        return PendingIntent.getActivity(c, (a + key).hashCode(), i, flags)
    }

    /** The studio, with this widget open in it. */
    fun studio(c: Context, key: String): Intent = Intent(c, MainActivity::class.java).putExtra("open", "widget:$key").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    fun target(c: Context, a: String): Intent? {
        if (a.startsWith("KEY:")) return Keys.target(c, a.substring(4))
        if (a == "SONG:OPEN") return Music.open(c)
        fun app(category: String) = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, category)
        if (a.startsWith("app:")) {
            val part = ComponentName.unflattenFromString(a.substring(4)) ?: return null
            // an app that changed its first screen is opened by its name; one that was removed opens nothing
            val there = runCatching { c.packageManager.getActivityInfo(part, 0) }.isSuccess
            return if (there) Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setComponent(part).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
            else c.packageManager.getLaunchIntentForPackage(part.packageName)
        }
        if (a.startsWith("go:")) { // someone to call or write to, a site, a place on the map
            val to = android.net.Uri.parse(a.substring(3))
            return Intent(when (to.scheme) { "tel" -> Intent.ACTION_DIAL; "smsto" -> Intent.ACTION_SENDTO; else -> Intent.ACTION_VIEW }, to).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        // one of the list, by its place there when it was drawn
        if (a.startsWith("EVENT:")) return Event.coming(c, LocalDateTime.now()).getOrNull(a.substring(6).toInt())?.open() ?: target(c, "CALENDAR")
        val i = when (a) {
            "MUSIC_PLAYER" -> app(Intent.CATEGORY_APP_MUSIC)
            "MESSAGE" -> app(Intent.CATEGORY_APP_MESSAGING)
            "PHONE" -> Intent(Intent.ACTION_DIAL)
            "ALARM" -> Intent(AlarmClock.ACTION_SHOW_ALARMS)
            "CALENDAR" -> Intent(Intent.ACTION_VIEW, CalendarContract.CONTENT_URI.buildUpon().appendPath("time").appendPath("${System.currentTimeMillis()}").build())
            "EVENT" -> Event.next(c, LocalDateTime.now())?.open() ?: return target(c, "CALENDAR")
            "PLACE" -> Event.next(c, LocalDateTime.now())?.place?.takeIf { it.isNotBlank() }?.let { Intent(Intent.ACTION_VIEW, android.net.Uri.parse("geo:0,0?q=" + android.net.Uri.encode(it))) } ?: return target(c, "EVENT")
            "WEATHER" -> app("android.intent.category.APP_WEATHER").takeIf { c.packageManager.resolveActivity(it, 0) != null }
                ?: c.packageManager.getLaunchIntentForPackage("com.sec.android.daemonapp") // Samsung's own weather, which does not say it is one
                ?: return null
            "BATTERY_STATUS" -> Intent(Intent.ACTION_POWER_USAGE_SUMMARY)
            "STORAGE" -> Intent(android.provider.Settings.ACTION_INTERNAL_STORAGE_SETTINGS)
            "SETTINGS" -> Intent(android.provider.Settings.ACTION_SETTINGS)
            else -> return null
        }
        return i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    private fun due(c: Context) = File(c.filesDir, "wall/due")
    /**
     * A minute that goes by while the phone sleeps. A display that is always on wakes the phone every minute, and nobody sees a widget there: it is drawn when
     * the screen is lit, and the wallpaper tells when ([woke]). Without our wallpaper nobody would, and then it is drawn as ever.
     */
    fun sleeps(c: Context): Boolean {
        val lit = c.getSystemService(PowerManager::class.java).isInteractive; if (BuildConfig.LAB) Log.i("Rega", "widgets: a minute, lit $lit, our wallpaper ${Wall.on(c)}")
        if (lit || !Wall.on(c)) return false
        return runCatching { due(c).run { parentFile!!.mkdirs(); createNewFile(); exists() } }.getOrDefault(false).also { if (it) schedule(c, true) }
    }
    fun woke(c: Context) { if (due(c).exists()) c.sendBroadcast(Intent(c, WidgetTick::class.java).addFlags(Intent.FLAG_RECEIVER_FOREGROUND)) }

    /** The next redraw at the turn of the minute. It never wakes a sleeping phone; it runs when the screen comes on. */
    private fun schedule(c: Context, on: Boolean) {
        val m = c.getSystemService(AlarmManager::class.java)
        val p = PendingIntent.getBroadcast(c, 0, Intent(c, WidgetTick::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        if (!on) { m.cancel(p); return }
        val at = (System.currentTimeMillis() / 60_000 + 1) * 60_000
        if (Build.VERSION.SDK_INT < 31 || m.canScheduleExactAlarms()) m.setExact(AlarmManager.RTC, at, p) else m.setWindow(AlarmManager.RTC, at, 1000, p)
    }
}
