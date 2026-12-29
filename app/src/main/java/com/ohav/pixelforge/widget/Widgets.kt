package com.ohav.pixelforge.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.provider.AlarmClock
import android.provider.CalendarContract
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import com.ohav.pixelforge.MainActivity
import com.ohav.pixelforge.R
import com.ohav.pixelforge.update.UpdateNews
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
        if (intent.action == Intent.ACTION_MY_PACKAGE_REPLACED || intent.action == Intent.ACTION_BOOT_COMPLETED) UpdateNews.start(context) // an update that nobody opened yet looks for the next one too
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
}

/** Designs on the home screen: files/widgets/<key>/ holds a design, preferences say which widget shows which. */
object Widgets {
    private val KINDS = mapOf("wide" to WideWidget::class.java, "square" to SquareWidget::class.java, "round" to RoundWidget::class.java, "strip" to StripWidget::class.java, "mini" to MiniWidget::class.java, "tall" to TallWidget::class.java, "big" to BigWidget::class.java)
    private val AREAS = intArrayOf(R.id.tap1, R.id.tap2, R.id.tap3, R.id.tap4, R.id.tap5, R.id.tap6, R.id.tap7, R.id.tap8, R.id.tap9, R.id.tap10, R.id.tap11, R.id.tap12, R.id.tap13, R.id.tap14, R.id.tap15, R.id.tap16, R.id.tap17, R.id.tap18, R.id.tap19, R.id.tap20)
    private fun prefs(c: Context) = c.getSharedPreferences("widgets", Context.MODE_PRIVATE)
    fun home(c: Context, key: String) = File(c.filesDir, "widgets/" + key.filter { it.isLetterOrDigit() || it == '-' })

    private fun ids(c: Context, kind: String) = AppWidgetManager.getInstance(c).getAppWidgetIds(ComponentName(c, KINDS.getValue(kind))).toList()
    private fun all(c: Context) = KINDS.keys.flatMap { k -> ids(c, k).map { it to k } }

    /** Design shown by a widget: its own, or the last one sent in that shape (a widget added from the launcher's list). */
    private fun keyOf(c: Context, id: Int, kind: String) = prefs(c).getString("w$id", null) ?: prefs(c).getString("last-$kind", null)?.also { bind(c, id, it) }

    fun bind(c: Context, id: Int, key: String) = prefs(c).edit().putString("w$id", key).apply()
    fun placedKeys(c: Context): List<String> = all(c).mapNotNull { (id, k) -> keyOf(c, id, k) }.distinct()

    /** What is on the home screen, with the design each one was made from, so that the studio can open it again. */
    fun placed(c: Context): org.json.JSONArray = org.json.JSONArray().apply {
        for (k in placedKeys(c)) put(JSONObject().put("key", k).put("meta", runCatching {
            val tree = JSONObject(File(home(c, k), "tree.json").readText())
            tree.optJSONObject("meta")?.also { m -> tree.optJSONObject("page")?.let { Page.kept(c, home(c, k).name, it) }?.let { m.optJSONObject("face")?.put("page", it) } }
        }.getOrNull()))
    }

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
            // a window of the landscape shows what lies behind its own place
            val window = tree.has("view")
            val stand = if (window) Vista.of(c, id, place) else null
            val known = stand != null || tree.has("glass") // a pane of glass asks for nothing: it learns its place on the way
            val (scene, picture) = done.getOrPut(dir.name + (if (tree.optBoolean("flex")) "$place" else "") + if (window) "$stand" else "") {
                val (a, b) = place
                val s = Scene(c, dir, tree, now, if (a > 0 && b > 0) a / b.toFloat() else 0f, stand, window)
                // one that is all lines and letters is drawn at the very pixels of its place
                val k = if (tree.optBoolean("flex") && a > 0 && b > 0) min(a / s.width.toFloat(), b / s.height.toFloat()) * density else tree.optDouble("k", 1.0).toFloat()
                s to s.draw(k.coerceIn(.3f, 4f))
            }
            views.setImageViewBitmap(R.id.face, picture)
            (scene.folder?.aloud() ?: scene.page?.aloud() ?: scene.photos?.aloud() ?: scene.world?.aloud() ?: scene.song?.aloud() ?: scene.name).takeIf { it.isNotEmpty() }?.let { views.setContentDescription(R.id.face, it) }
            views.setOnClickPendingIntent(R.id.face, if (window) Vista.touch(c, id, key, scene.acts(scene.open), known) else press(c, scene.acts(scene.open), key) ?: press(c, "EDIT", key))
            areas(c, views, m.getAppWidgetOptions(id), scene, picture, key, !window || known)
            m.updateAppWidget(id, views)
        }
    }

    /** Lays invisible buttons over the parts that open other apps. */
    private fun areas(c: Context, v: RemoteViews, o: Bundle, scene: Scene, p: android.graphics.Bitmap, key: String, open: Boolean) {
        val w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH).toFloat()
        val h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT).toFloat()
        val list = if (open && Build.VERSION.SDK_INT >= 31 && w > 0 && h > 0) scene.taps.mapNotNull { (r, a) -> press(c, scene.acts(a), key)?.let { r to it } } else emptyList()
        for ((i, area) in AREAS.withIndex()) {
            val t = list.getOrNull(i)
            v.setViewVisibility(area, if (t == null) View.GONE else View.VISIBLE)
            if (t == null || Build.VERSION.SDK_INT < 31) continue
            val (r, go) = t
            val k = min(w / p.width, h / p.height) * (p.width / scene.width)
            val x = (w - scene.width * k) / 2 + r.left * k
            val y = (h - scene.height * k) / 2 + r.top * k
            v.setViewLayoutMargin(area, RemoteViews.MARGIN_LEFT, x, TypedValue.COMPLEX_UNIT_DIP)
            v.setViewLayoutMargin(area, RemoteViews.MARGIN_TOP, y, TypedValue.COMPLEX_UNIT_DIP)
            v.setViewLayoutWidth(area, r.width() * k, TypedValue.COMPLEX_UNIT_DIP)
            v.setViewLayoutHeight(area, r.height() * k, TypedValue.COMPLEX_UNIT_DIP)
            v.setOnClickPendingIntent(area, go)
        }
    }

    /** Null when nothing on this phone answers to the action. */
    internal fun press(c: Context, a: String, key: String): PendingIntent? {
        val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        // "nothing" still has to take the touch, or the picture under it would
        if (a == "NONE") return PendingIntent.getBroadcast(c, 0, Intent(c, WidgetTick::class.java), flags)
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

    /** The next redraw at the turn of the minute. It never wakes a sleeping phone; it runs when the screen comes on. */
    private fun schedule(c: Context, on: Boolean) {
        val m = c.getSystemService(AlarmManager::class.java)
        val p = PendingIntent.getBroadcast(c, 0, Intent(c, WidgetTick::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        if (!on) { m.cancel(p); return }
        val at = (System.currentTimeMillis() / 60_000 + 1) * 60_000
        if (Build.VERSION.SDK_INT < 31 || m.canScheduleExactAlarms()) m.setExact(AlarmManager.RTC, at, p) else m.setWindow(AlarmManager.RTC, at, 1000, p)
    }
}
