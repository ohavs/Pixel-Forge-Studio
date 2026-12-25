package com.ohav.pixelforge.wear

import android.content.Context
import android.os.ParcelFileDescriptor
import androidx.wear.watchfacepush.WatchFacePushManager
import androidx.wear.watchfacepush.WatchFacePushManagerFactory
import kotlinx.coroutines.withTimeout
import java.io.File

/**
 * Puts a watch face APK in this app's place on the watch through Watch Face Push and tries to make it active.
 * The system gives one place, and fills it with the bundled face when the app is installed, so a new face replaces
 * whatever is there. Replacing also keeps the face active, without spending one of the few attempts to activate.
 */
object FacePusher {
    suspend fun install(caller: Context, apk: File, token: String): String {
        val context = caller.applicationContext // the service connection must outlive a closing screen
        val said = put(context, apk, token)
        if (said.startsWith("הותקן")) runCatching { val (a, t) = kept(context); if (a != apk) apk.copyTo(a, overwrite = true); t.writeText(token) }
        return said
    }

    /** The last face, kept for the day this app is replaced by a newer one and the watch forgets what stood in our place. */
    private fun kept(context: Context) = File(context.filesDir, "last.apk") to File(context.filesDir, "last.token")

    suspend fun restore(caller: Context): String {
        val context = caller.applicationContext; val (apk, token) = kept(context)
        if (!apk.exists() || !token.exists()) return "nothing to restore"
        val info = context.packageManager.getPackageArchiveInfo(apk.path, 0) ?: return "unreadable"
        val there = WatchFacePushManagerFactory.createWatchFacePushManager(context).listWatchFaces().installedWatchFaceDetails.map { it.packageName }
        return if (info.packageName in there) "still there" else "was $there: " + put(context, apk, token.readText())
    }

    private suspend fun put(context: Context, apk: File, token: String): String {
        val manager = WatchFacePushManagerFactory.createWatchFacePushManager(context)
        val pkg = context.packageManager.getPackageArchiveInfo(apk.path, 0)?.packageName ?: return "קובץ פני שעון לא תקין"
        val placed = manager.listWatchFaces().installedWatchFaceDetails
        val old = placed.firstOrNull { it.packageName == pkg } ?: placed.firstOrNull()
        // Asked before the swap: right after it the watch has not settled yet and answers no for a face that is on.
        var active = old != null && runCatching { withTimeout(SOON) { manager.isWatchFaceActive(old.packageName) } }.getOrDefault(false)
        val slot = if (old == null) {
            open(apk) { manager.addWatchFace(it, token) }.slotId
        } else try {
            open(apk) { withTimeout(LONG) { manager.updateWatchFace(old.slotId, it, token) } }.slotId
        } catch (e: WatchFacePushManager.UpdateWatchFaceException) {
            // A face the watch refuses for itself would be refused again, and the place would stay empty.
            if (e.errorCode in REFUSED) throw e
            // Different signing key or version: empty the place first.
            manager.removeWatchFace(old.slotId)
            active = false
            open(apk) { manager.addWatchFace(it, token) }.slotId
        }
        return try {
            if (!active) withTimeout(SOON) { manager.setWatchFaceAsActive(slot) } // the face is on the watch already: the phone is not kept waiting for this
            "הותקן והופעל ✓"
        } catch (e: Exception) {
            "הותקן ✓ (להפעלה: לחיצה ארוכה על השעון ובחירה)"
        }
    }

    /** The same face was sent once more: it only has to be on. Null when it is no longer on the watch. */
    suspend fun again(caller: Context): String? = runCatching {
        val manager = WatchFacePushManagerFactory.createWatchFacePushManager(caller.applicationContext)
        val face = manager.listWatchFaces().installedWatchFaceDetails.firstOrNull() ?: return null
        withTimeout(2 * SOON) { if (!manager.isWatchFaceActive(face.packageName)) manager.setWatchFaceAsActive(face.slotId) }
        "הותקן והופעל ✓"
    }.getOrNull()

    private const val SOON = 8000L
    private const val LONG = 90_000L // a system that never answers must not keep the next face out

    private val REFUSED = listOf(
        WatchFacePushManager.UpdateWatchFaceException.ERROR_INVALID_VALIDATION_TOKEN,
        WatchFacePushManager.UpdateWatchFaceException.ERROR_MALFORMED_WATCHFACE_APK,
        WatchFacePushManager.UpdateWatchFaceException.ERROR_INVALID_PACKAGE_NAME,
    )

    suspend fun list(context: Context): List<String> =
        WatchFacePushManagerFactory.createWatchFacePushManager(context.applicationContext).listWatchFaces().installedWatchFaceDetails.map { it.packageName.substringAfterLast('.') }

    private inline fun <T> open(apk: File, block: (ParcelFileDescriptor) -> T): T =
        ParcelFileDescriptor.open(apk, ParcelFileDescriptor.MODE_READ_ONLY).use(block)
}
