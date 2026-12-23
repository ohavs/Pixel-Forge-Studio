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
    fun text(c: Context): String {
        val f = file(c)
        return "Rega ${BuildConfig.VERSION_NAME} · ${Build.MANUFACTURER} ${Build.MODEL} · Android ${Build.VERSION.RELEASE} (${Build.VERSION.SDK_INT})\n" +
            if (f.exists()) f.readText().takeLast(KEEP) else "\nאין תקלות\n"
    }

    /** A crash is written down too, and then goes on as usual. */
    fun watch(c: Context) {
        val before = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { t, e -> add(c, "crash", e); before?.uncaughtException(t, e) }
    }
}
