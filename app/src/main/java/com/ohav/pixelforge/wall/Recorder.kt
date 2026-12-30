package com.ohav.pixelforge.wall

import android.app.Activity
import android.appwidget.AppWidgetHost
import android.appwidget.AppWidgetHostView
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProviderInfo
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.provider.MediaStore
import android.view.View
import android.view.ViewGroup
import org.xmlpull.v1.XmlPullParser

/**
 * Begins a recording in the Voice Recorder of Samsung with one touch. The app has no public way for that, so two ways of its own are looked for: a shortcut
 * it gives to home screens, and the button of its widget. The widget is held here, never seen, and its button is pressed as a finger would press it; the
 * phone asks the person once whether Rega may hold it. When neither is there the app is only opened.
 */
object Recorder {
    const val APP = "com.sec.android.app.voicenote"
    private const val HOST = 7

    private fun there(c: Context) = runCatching { c.packageManager.getPackageInfo(APP, 0) }.isSuccess
    /** "now": a touch records at once; "ask": the phone has to be asked first, see [question]; "open": the app can only be opened; "none": this phone does not have it. */
    fun way(c: Context) = if (!there(c)) "none" else if (shortcut(c) != null || held(c) != null) "now" else if (widget(c) != null) "ask" else "open"

    /** Does it, and says how. */
    fun start(a: Activity): String {
        shortcut(a)?.let { i -> runCatching { a.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return "shortcut ${i.component?.shortClassName ?: i.action}" } }
        held(a)?.let { id -> runCatching { press(a, id)?.let { return "widget $it" } }.onFailure { Wall.Notes.add(a, "the widget of the recorder: $it") } }
        for (i in listOf(a.packageManager.getLaunchIntentForPackage(APP), Intent(MediaStore.Audio.Media.RECORD_SOUND_ACTION))) if (i != null && runCatching { a.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess) return "only opened"
        return "nothing"
    }

    /** A shortcut in the manifest of the app whose name speaks of recording, when anybody may open what it opens. */
    private fun shortcut(c: Context): Intent? = runCatching {
        val m = c.packageManager; val r = m.getResourcesForApplication(APP); var id = ""
        for (a in m.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setPackage(APP), PackageManager.GET_META_DATA)) a.activityInfo.loadXmlMetaData(m, "android.app.shortcuts")?.use { x ->
            var i: Intent? = null
            fun of(n: String): String? = x.getAttributeResourceValue(NS, n, 0).let { if (it != 0) runCatching { r.getString(it) }.getOrNull() else x.getAttributeValue(NS, n) }
            while (x.next() != XmlPullParser.END_DOCUMENT) {
                if (x.eventType == XmlPullParser.START_TAG) when (x.name) {
                    "shortcut" -> { id = of("shortcutId").orEmpty(); i = null }
                    "intent" -> i = Intent(of("action") ?: Intent.ACTION_VIEW).apply { of("data")?.let { setData(Uri.parse(it)) }; of("targetClass")?.let { setComponent(ComponentName(of("targetPackage") ?: APP, it)) } ?: setPackage(APP) }
                    "extra" -> i?.putExtra(of("name"), of("value"))
                } else if (x.eventType == XmlPullParser.END_TAG && x.name == "shortcut") {
                    val t = i?.let { m.resolveActivity(it, 0)?.activityInfo }
                    if (YES.containsMatchIn(id) && !NO.containsMatchIn(id) && t != null && t.exported && t.permission == null) return i
                }
            }
        }
        null
    }.getOrNull()

    private fun widget(c: Context): AppWidgetProviderInfo? = AppWidgetManager.getInstance(c).installedProviders.filter { it.provider.packageName == APP }.maxByOrNull { (if (it.widgetCategory and AppWidgetProviderInfo.WIDGET_CATEGORY_HOME_SCREEN != 0) 2 else 0) + if (it.configure == null) 1 else 0 }
    private fun held(c: Context): Int? = runCatching { AppWidgetHost(c.applicationContext, HOST).appWidgetIds.firstOrNull { AppWidgetManager.getInstance(c).getAppWidgetInfo(it)?.provider?.packageName == APP } }.getOrNull()

    /** The question of the phone, or null when it is not needed: the widget is held from now on, or there is none. */
    fun question(c: Context): Intent? {
        val w = widget(c) ?: return null; if (held(c) != null) return null
        val h = AppWidgetHost(c.applicationContext, HOST); h.appWidgetIds.forEach(h::deleteAppWidgetId); val id = h.allocateAppWidgetId()
        val size = Bundle().apply { putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 320); putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, 380); putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 90); putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 180) }
        if (AppWidgetManager.getInstance(c).bindAppWidgetIdIfAllowed(id, w.provider, size)) return null
        return Intent(AppWidgetManager.ACTION_APPWIDGET_BIND).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, w.provider).putExtra(AppWidgetManager.EXTRA_APPWIDGET_OPTIONS, size)
    }

    /** Presses the button that records, and gives its name; null when no button looks like it. What was there is written down either way. */
    private fun press(a: Activity, id: Int): String? {
        val info = AppWidgetManager.getInstance(a).getAppWidgetInfo(id) ?: return null; val host = AppWidgetHost(a.applicationContext, HOST); val v: AppWidgetHostView = host.createView(a, id, info)
        val l = ArrayList<Pair<View, String>>(); look(v, l)
        fun worth(n: String) = (if (YES.containsMatchIn(n)) 2 else 0) - if (NO.containsMatchIn(n)) 3 else 0
        val best = l.maxByOrNull { worth(it.second) }?.takeIf { worth(it.second) > 0 } ?: l.singleOrNull()
        Wall.Notes.add(a, "the widget ${info.provider.shortClassName} of the recorder: ${l.joinToString(" | ") { it.second }.take(600).ifEmpty { "no buttons" }}")
        return best?.takeIf { it.first.performClick() }?.second?.take(60)
    }
    /** Everything in it that answers a touch, by the names its app gave it and to all that is inside it. */
    private fun look(v: View, to: MutableList<Pair<View, String>>) { if (v.visibility != View.VISIBLE) return; if (v.hasOnClickListeners()) to += v to names(v); if (v is ViewGroup) for (i in 0 until v.childCount) look(v.getChildAt(i), to) }
    private fun names(v: View): String = listOfNotNull(runCatching { v.resources.getResourceEntryName(v.id) }.getOrNull(), v.contentDescription?.toString(), (v as? ViewGroup)?.let { g -> (0 until g.childCount).filter { !g.getChildAt(it).hasOnClickListeners() }.joinToString(" ") { names(g.getChildAt(it)) } }).filter { it.isNotBlank() }.joinToString(" ")

    private const val NS = "http://schemas.android.com/apk/res/android"
    private val YES = Regex("rec(?!ent|eiv|ycl|tang)|mic|start|הקלט", RegexOption.IGNORE_CASE)
    private val NO = Regex("stop|pause|save|cancel|list|play|setting|open_app|עצור|השה", RegexOption.IGNORE_CASE)
}
