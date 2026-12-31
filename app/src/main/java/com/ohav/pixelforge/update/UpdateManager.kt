package com.ohav.pixelforge.update

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.ohav.pixelforge.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/** [dmUrl]: the build's baseline profile as dex metadata, so the update is compiled ahead of time on install. */
data class Release(val versionName: String, val versionCode: Int, val apkUrl: String, val size: Long, val dmUrl: String?)

data class Download(val apk: File, val dm: File?)

/** GitHub wants a key, or a better one. */
class KeyException(message: String) : IllegalStateException(message)

/** Self-update from the latest GitHub Release of this repo (tag v1.0.<versionCode>). */
object UpdateManager {
    private val api = "https://api.github.com/repos/${BuildConfig.GITHUB_REPO}/releases/latest"

    private const val HOST = "api.github.com"

    /** When the repository is private: a read-only key the owner typed in the settings. It stays on this phone, outside backups. */
    private fun keyFile(c: Context) = File(c.noBackupFilesDir, "updates")
    fun key(c: Context): String = runCatching { keyFile(c).readText().trim() }.getOrDefault("")
    fun setKey(c: Context, k: String) { if (k.isBlank()) keyFile(c).delete() else keyFile(c).writeText(k.trim()) }

    /** Opens [url]. The key goes to GitHub's own API only, never to the storage a download is redirected to. */
    private fun open(c: Context, url: String, accept: String, read: Int): HttpURLConnection {
        var at = URL(url)
        repeat(6) {
            val conn = (at.openConnection() as HttpURLConnection).apply {
                instanceFollowRedirects = false
                setRequestProperty("Accept", accept)
                setRequestProperty("User-Agent", "Rega/${BuildConfig.VERSION_NAME}")
                val k = key(c)
                if (k.isNotEmpty() && at.protocol == "https" && at.host == HOST) setRequestProperty("Authorization", "Bearer $k")
                connectTimeout = 15_000
                readTimeout = read
            }
            val to = if (conn.responseCode in 300..399) conn.getHeaderField("Location") else null
            if (to == null) return conn
            conn.disconnect()
            at = URL(at, to)
        }
        error("ההורדה נכשלה. נסו שוב")
    }

    private fun refused(c: Context, code: Int, conn: HttpURLConnection): Nothing = when {
        code == 401 -> throw KeyException("מפתח העדכונים לא תקף או שפג תוקפו. צריך להדביק מפתח חדש")
        code == 404 -> throw KeyException(if (key(c).isEmpty()) "כדי לקבל עדכונים צריך להדביק כאן מפתח" else "למפתח העדכונים אין גישה לפרויקט")
        code == 429 || code == 403 && conn.getHeaderField("x-ratelimit-remaining") == "0" -> error("GitHub עמוס כרגע. נסו שוב בעוד כמה דקות")
        code == 403 -> throw KeyException("למפתח העדכונים אין גישה לפרויקט")
        else -> error("לא הצלחתי לבדוק עדכונים (GitHub $code)")
    }

    private const val OFFLINE = "אין חיבור לאינטרנט. בדקו את הרשת ונסו שוב"

    suspend fun latest(context: Context): Release = withContext(Dispatchers.IO) {
        try {
            val conn = open(context, api, "application/vnd.github+json", 15_000)
            if (conn.responseCode != 200) refused(context, conn.responseCode, conn)
            val json = JSONObject(conn.inputStream.bufferedReader().readText())
            val tag = json.getString("tag_name").removePrefix("v")
            val assets = json.getJSONArray("assets")
            val apk = (0 until assets.length()).map { assets.getJSONObject(it) }
                .let { list -> list.firstOrNull { it.getString("name") == "rega.apk" } ?: list.firstOrNull { it.getString("name").endsWith(".apk") && !it.getString("name").contains("wear") } } ?: error("אין קובץ התקנה בגרסה האחרונה")
            val dm = (0 until assets.length()).map { assets.getJSONObject(it) }.firstOrNull { it.getString("name").endsWith(".dm") }
            Release(
                versionName = tag,
                versionCode = tag.substringAfterLast('.').toIntOrNull() ?: 0,
                apkUrl = apk.getString("url"),
                size = apk.optLong("size"),
                dmUrl = dm?.getString("url"),
            )
        } catch (e: java.io.IOException) {
            error(OFFLINE)
        }
    }

    fun isNewer(r: Release) = r.versionCode > BuildConfig.VERSION_CODE

    fun canInstall(context: Context) = context.packageManager.canRequestPackageInstalls()

    /** Opens the "install unknown apps" switch for this app (falls back to security settings). */
    fun requestInstallPermission(context: Context) {
        val intents = listOf(
            Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}")),
            Intent(Settings.ACTION_SECURITY_SETTINGS),
            Intent(Settings.ACTION_SETTINGS),
        )
        for (i in intents) {
            try {
                context.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return
            } catch (_: Exception) {
            }
        }
    }

    suspend fun download(context: Context, r: Release, onProgress: (Int) -> Unit): Download = withContext(Dispatchers.IO) {
        val apk = fetch(context, r.apkUrl, File(context.cacheDir, "update.apk"), r.size, onProgress)
        // Without it the update runs uncompiled until the system's overnight compile: skip it rather than fail.
        val dm = r.dmUrl?.let { url -> runCatching { fetch(context, url, File(context.cacheDir, "update.dm"), 0) { } }.getOrNull() }
        Download(apk, dm)
    }

    private suspend fun fetch(context: Context, url: String, out: File, size: Long, onProgress: (Int) -> Unit): File {
        try {
            val conn = open(context, url, "application/octet-stream", 30_000)
            if (conn.responseCode !in 200..299) error("ההורדה נכשלה (${conn.responseCode}). נסו שוב")
            val total = conn.contentLengthLong.takeIf { it > 0 } ?: size
            conn.inputStream.use { input ->
                out.outputStream().use { output ->
                    val buf = ByteArray(64 * 1024)
                    var done = 0L
                    var last = -1
                    while (true) {
                        val n = input.read(buf)
                        if (n < 0) break
                        output.write(buf, 0, n)
                        done += n
                        val pct = if (total > 0) (done * 100 / total).toInt() else 0
                        if (pct != last) { last = pct; withContext(Dispatchers.Main) { onProgress(pct) } }
                    }
                }
            }
            return out
        } catch (e: java.io.IOException) {
            error(OFFLINE)
        }
    }

    fun install(context: Context, download: Download) {
        val (apk, dm) = download
        val installer = context.packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
            setAppPackageName(context.packageName)
            if (Build.VERSION.SDK_INT >= 31) setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        }
        val id = installer.createSession(params)
        installer.openSession(id).use { session ->
            session.openWrite("base.apk", 0, apk.length()).use { out ->
                apk.inputStream().use { it.copyTo(out) }
                session.fsync(out)
            }
            if (dm != null) session.openWrite("base.dm", 0, dm.length()).use { out ->
                dm.inputStream().use { it.copyTo(out) }
                session.fsync(out)
            }
            val pending = PendingIntent.getBroadcast(
                context, id,
                Intent(context, InstallResultReceiver::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE,
            )
            UpdateNews.going(context, true) // the phone closes the app for the new version
            session.commit(pending.intentSender)
        }
    }
}
