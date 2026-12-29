package com.ohav.pixelforge.widget

import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.ResolveInfo
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.provider.AlarmClock
import android.provider.MediaStore
import android.provider.Telephony
import android.util.Base64
import androidx.core.graphics.drawable.toBitmap
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.text.Collator

/** The apps on this phone, as its launcher shows them: what a place on a widget can open, and what a folder can hold. */
object Apps {
    /** [id] is package/activity, [kind] one of FKINDS in studio/fold.js, [since] the moment it was installed. */
    class App(val id: String, val name: String, val pkg: String, val kind: String?, val since: Long, val info: ResolveInfo)

    private var seen: List<App> = emptyList()
    private var stamp = -1

    /** Read again only after an app came, went or changed. */
    @Synchronized
    fun all(c: Context): List<App> {
        val m = c.packageManager
        val now = runCatching { m.getChangedPackages(0)?.sequenceNumber }.getOrNull() ?: 0
        if (stamp == now && seen.isNotEmpty()) return seen
        val names = Collator.getInstance()
        seen = m.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
            .filter { it.activityInfo.packageName != c.packageName }
            .map { r ->
                val a = r.activityInfo
                val since = runCatching { m.getPackageInfo(a.packageName, 0).firstInstallTime }.getOrDefault(0L)
                val own = a.applicationInfo.flags and (ApplicationInfo.FLAG_SYSTEM or ApplicationInfo.FLAG_UPDATED_SYSTEM_APP) != 0
                val name = r.loadLabel(m).toString()
                App(a.packageName + "/" + a.name, name, a.packageName, kind(a.applicationInfo, name), if (own) 0 else since, r)
            }
            .distinctBy { it.pkg + it.name }
            .sortedWith { a, b -> names.compare(a.name, b.name) }
        stamp = now
        return seen
    }

    /** Many apps do not say what they are; the known ones are recognised by their names. */
    private val KNOWN = listOf(
        "money" to Regex("bank|leumi|poalim|paybox|paypal|wallet|isracard|cardcom|maxit|\\.cal\\.|\\bbit\\b|revolut|wise|splitwise"),
        "way" to Regex("maps|waze|moovit|gett|uber|ravkav|rav\\.kav|\\.rail|busnearby|yango|pango|cello|elal|booking|airbnb|flight"),
        "shop" to Regex("amazon\\.m?shop|aliexpress|ebay|shein|ksp|wolt|tenbis|10bis|shufersal|yad2|temu|zap\\b|cibus|ikea"),
        "social" to Regex("whatsapp|telegram|facebook|instagram|musically|twitter|snapchat|linkedin|discord|reddit|pinterest|signal|viber|messag|dialer|contacts|\\.mms|threads|gmail|\\.email|outlook"),
        "media" to Regex("youtube|netflix|spotify|music|podcast|disney|twitch|soundcloud|shazam|\\.video|\\.tv\\b|deezer|radio"),
        "photo" to Regex("camera|gallery|photos|snapseed|lightroom|capcut|vsco|canva|picsart"),
        "news" to Regex("ynet|mako|haaretz|walla|israelhayom|kan\\.|n12|sport5|one\\.co|news"),
        "work" to Regex("calendar|\\.docs|\\.sheets|\\.slides|\\.drive|notion|slack|\\.teams|zoom|office|trello|monday|\\.keep|\\.notes|todoist|claude|chatgpt|calculator|\\.word|\\.excel"),
    )

    private fun kind(a: ApplicationInfo, name: String): String? {
        val s = (a.packageName + " " + name).lowercase()
        return KNOWN.firstOrNull { it.second.containsMatchIn(s) }?.first ?: when (a.category) {
            ApplicationInfo.CATEGORY_GAME -> "play"
            ApplicationInfo.CATEGORY_AUDIO, ApplicationInfo.CATEGORY_VIDEO -> "media"
            ApplicationInfo.CATEGORY_IMAGE -> "photo"
            ApplicationInfo.CATEGORY_SOCIAL -> "social"
            ApplicationInfo.CATEGORY_NEWS -> "news"
            ApplicationInfo.CATEGORY_MAPS -> "way"
            ApplicationInfo.CATEGORY_PRODUCTIVITY -> "work"
            else -> null
        }
    }

    /** What nearly everyone opens every day, whichever app this phone has for it: a folder that nobody filled yet. */
    fun basics(c: Context): List<App> {
        val m = c.packageManager
        fun of(i: Intent) = m.resolveActivity(i, 0)?.activityInfo?.packageName
        fun main(category: String) = of(Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, category))
        val by = all(c).groupBy { it.pkg }
        return listOf<() -> String?>(
            { of(Intent(Intent.ACTION_DIAL)) }, { Telephony.Sms.getDefaultSmsPackage(c) }, { "com.whatsapp" }, { of(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA)) },
            { of(Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com"))) }, { of(Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0"))) }, { main(Intent.CATEGORY_APP_GALLERY) },
            { main(Intent.CATEGORY_APP_MUSIC) }, { main(Intent.CATEGORY_APP_CALENDAR) }, { of(Intent(AlarmClock.ACTION_SHOW_ALARMS)) }, { main(Intent.CATEGORY_APP_EMAIL) }, { "com.google.android.youtube" },
            { main(Intent.CATEGORY_APP_CALCULATOR) }, { of(Intent(android.provider.Settings.ACTION_SETTINGS)) },
        ).mapNotNull { runCatching(it).getOrNull() }.distinct().mapNotNull { by[it]?.first() }.take(12)
    }

    fun list(c: Context): JSONArray {
        val first = basics(c).map { it.id }
        return JSONArray().apply {
            for (a in all(c)) {
                @Suppress("DEPRECATION")
                val icon = runCatching { "data:image/webp;base64," + pack(a.info.loadIcon(c.packageManager).toBitmap(96, 96), if (Build.VERSION.SDK_INT >= 30) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.WEBP, 82) }.getOrDefault("")
                put(JSONObject().put("p", a.id).put("n", a.name).put("i", icon).put("t", a.since).apply { a.kind?.let { put("k", it) }; first.indexOf(a.id).takeIf { it >= 0 }?.let { put("b", it) } })
            }
        }
    }

    /** For the studio: the whole square of an icon and its bare sign, just as a folder on the home screen draws them. */
    fun icons(c: Context, ids: JSONArray): JSONArray = JSONArray().apply {
        for (i in 0 until ids.length()) {
            val id = ids.getString(i)
            runCatching {
                put(JSONArray().put(id).put("data:image/webp;base64," + pack(Icons.full(c, id, 144), Bitmap.CompressFormat.WEBP_LOSSY, 88)).put("data:image/png;base64," + pack(Icons.sign(c, id) ?: return@runCatching put(JSONArray().put(id).put("").put("")), Bitmap.CompressFormat.PNG, 100)))
            }
        }
    }

    private fun pack(b: Bitmap, f: Bitmap.CompressFormat, q: Int) = ByteArrayOutputStream().also { b.compress(f, q, it) }.let { Base64.encodeToString(it.toByteArray(), Base64.NO_WRAP) }
}
