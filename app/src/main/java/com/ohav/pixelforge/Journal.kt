package com.ohav.pixelforge

import android.content.Context
import android.os.Build
import java.io.File
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

/**
 * What went wrong lately, in the words of the code. The person sees a plain sentence instead; this stays on the phone
 * and leaves it only when they press "copy the log".
 */
object Journal {
    private const val KEEP = 60_000

    private fun file(c: Context) = File(c.noBackupFilesDir, "journal.txt")

    @Synchronized
    fun add(c: Context, where: String, what: String) = runCatching {
        val f = file(c)
        val old = if (f.exists()) f.readText() else ""
        f.writeText((old + "\n— ${LocalDateTime.now().format(DateTimeFormatter.ofPattern("MM-dd HH:mm:ss"))} · ${BuildConfig.VERSION_NAME} · $where\n${what.take(6000).trim()}\n").takeLast(KEEP))
    }

    fun add(c: Context, where: String, e: Throwable) = add(c, where, e.stackTraceToString())

    @Synchronized
    fun text(c: Context, watch: String): String {
        val f = file(c)
        return "Rega ${BuildConfig.VERSION_NAME} · ${Build.MANUFACTURER} ${Build.MODEL} · Android ${Build.VERSION.RELEASE} (${Build.VERSION.SDK_INT})\n${icon(c)}\n$watch\n" +
            (if (f.exists()) f.readText().takeLast(KEEP) else "\nאין תקלות\n") + com.ohav.pixelforge.widget.Hop.tales(c).let { if (it.isEmpty()) "" else "\n— from a widget to an app\n$it\n" } + com.ohav.pixelforge.wall.Wall.Notes.text(c).let { if (it.isEmpty()) "" else "\n— wallpaper\n$it" }
    }

    /** The icon as packed in the app beside the one the phone shows for it. Two different colours mean the phone puts a picture of its own. */
    private fun icon(c: Context) = runCatching {
        fun tone(d: android.graphics.drawable.Drawable): String {
            val b = android.graphics.Bitmap.createBitmap(48, 48, android.graphics.Bitmap.Config.ARGB_8888); d.setBounds(0, 0, 48, 48); d.draw(android.graphics.Canvas(b))
            return "%08X".format(android.graphics.Bitmap.createScaledBitmap(b, 1, 1, true).getPixel(0, 0)) + " %08X".format(b.getPixel(31, 14))
        }
        val home = c.packageManager.resolveActivity(android.content.Intent(android.content.Intent.ACTION_MAIN).addCategory(android.content.Intent.CATEGORY_HOME), 0)?.activityInfo?.packageName
        val pm = c.packageManager; val me = pm.getLaunchIntentForPackage(c.packageName)?.component
        // Samsung's icon themes put pictures of their own; the settings tell whether one is on
        val themes = listOf("current_sec_appicon_theme_package", "current_sec_active_themepackage", "current_theme_package", "themed_icons_enabled", "colortheme_app_icon")
            .mapNotNull { k -> runCatching { android.provider.Settings.System.getString(c.contentResolver, k) }.getOrNull()?.takeIf { it.isNotEmpty() }?.let { "$k=$it" } }
        "icon packed ${tone(c.getDrawable(R.mipmap.rega)!!)} · shown ${tone(pm.getApplicationIcon(c.packageName))} · launcher ${me?.shortClassName} ${me?.let { tone(pm.getActivityIcon(it)) }} · raw ${tone(pm.getResourcesForApplication(c.packageName).getDrawable(c.applicationInfo.icon, null))} · home $home · ${themes.ifEmpty { listOf("no icon theme seen") }.joinToString()}"
    }.getOrDefault("icon ?")

    /** A crash is written down too, and then goes on as usual. */
    fun watch(c: Context) {
        val before = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { t, e -> add(c, "crash", e); before?.uncaughtException(t, e) }
    }
}
