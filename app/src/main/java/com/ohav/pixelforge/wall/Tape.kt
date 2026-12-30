package com.ohav.pixelforge.wall

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.ClipData
import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.media.MediaRecorder
import android.net.Uri
import android.os.Build
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.provider.MediaStore
import com.ohav.pixelforge.R
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale

/**
 * Records by itself, with one touch on the lock screen and without opening the phone: the recorder of the phone lets no other app ask that of it. Another touch,
 * or the button of the notification, ends it. The lock screen has the microphone itself, so no notification comes up there. The file goes to the folder of that recorder. It lives in the process of the wallpaper, which draws the time.
 *
 * Android lets a service hear only when it was started by somebody the person sees, and refuses by throwing. A wallpaper or a finger service in sight is usually
 * enough; when it is not, [Door] stands over the lock screen for a moment and starts it from there. So a recording that began is never one of silence.
 */
class Tape : Service() {
    private var rec: MediaRecorder? = null
    private var file: Uri? = null
    private var fd: ParcelFileDescriptor? = null

    override fun onBind(i: Intent?) = null

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        if (i?.action == STOP) { end(); return START_NOT_STICKY }
        // the notification was swept away: the microphone is the way to end it, so it hears again at once
        if (i?.action == SWEPT) { if (rec == null) stopSelf() else { Wall.Notes.add(this, "the notification was swept away"); Finger.again() }; return START_NOT_STICKY }
        if (rec != null) return START_NOT_STICKY
        val seen = i?.getBooleanExtra(SEEN, false) == true
        runCatching { if (Build.VERSION.SDK_INT >= 34) startForeground(NOTE, note(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE) else startForeground(NOTE, note()); begin() }.onSuccess {
            me = this; since = SystemClock.elapsedRealtime(); Wall.Notes.add(this, "it records${if (seen) ", from the door" else ""}")
        }.onFailure { e ->
            Wall.Notes.add(this, "it cannot record${if (seen) ", also from the door" else ""}: $e"); drop(); stopForeground(STOP_FOREGROUND_REMOVE); stopSelf()
            if (!seen) Door.open(this, Door.TAPE)
        }
        tell(); return START_NOT_STICKY
    }

    private fun begin() {
        val name = "Rega ${LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH.mm.ss", Locale.ROOT))}.m4a"
        val u = contentResolver.insert(ALL, ContentValues().apply { put(MediaStore.Audio.Media.DISPLAY_NAME, name); put(MediaStore.Audio.Media.MIME_TYPE, "audio/mp4"); put(MediaStore.Audio.Media.RELATIVE_PATH, if (Build.VERSION.SDK_INT >= 31) FOLDER else "Music/Rega/"); put(MediaStore.Audio.Media.IS_PENDING, 1) })!!
        file = u; val f = contentResolver.openFileDescriptor(u, "rw")!!; fd = f
        @Suppress("DEPRECATION") val r = if (Build.VERSION.SDK_INT >= 31) MediaRecorder(this) else MediaRecorder(); rec = r
        r.setAudioSource(MediaRecorder.AudioSource.MIC); r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4); r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC); r.setAudioChannels(1); r.setAudioSamplingRate(48_000); r.setAudioEncodingBitRate(128_000)
        r.setOutputFile(f.fileDescriptor); r.setOnErrorListener { _, what, _ -> Wall.Notes.add(this, "the recording broke: $what"); end() }; r.prepare(); r.start()
    }
    /** Lets go of everything, and of a file nobody will hear. */
    private fun drop() { runCatching { rec?.release() }; rec = null; runCatching { fd?.close() }; fd = null; file?.let { u -> runCatching { contentResolver.delete(u, null, null) } }; file = null }

    private fun end() {
        val r = rec; val u = file; since.takeIf { it > 0 }?.let { from -> val long = SystemClock.elapsedRealtime() - from
            // a recording without a single sound in it cannot be closed, and throws
            if (r != null && u != null && runCatching { r.stop() }.isSuccess) { r.release(); rec = null; runCatching { fd?.close() }; fd = null; file = null
                contentResolver.update(u, ContentValues().apply { put(MediaStore.Audio.Media.IS_PENDING, 0) }, null, null); keptAt = SystemClock.uptimeMillis(); Wall.Notes.add(this, "recorded ${long / 1000} s"); kept(u, long) } }
        drop(); since = 0; me = null; stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); tell()
    }
    override fun onDestroy() { if (rec != null) end(); super.onDestroy() }

    private val notes get() = getSystemService(NotificationManager::class.java).apply { createNotificationChannel(NotificationChannel(CHANNEL, "הקלטה", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) }) }
    private fun paper() = Notification.Builder(this, CHANNEL.also { notes }).setSmallIcon(R.drawable.rega_note).setVisibility(Notification.VISIBILITY_SECRET)
    private fun note(): Notification {
        val off = PendingIntent.getService(this, 0, Intent(this, Tape::class.java).setAction(STOP), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val swept = PendingIntent.getService(this, 3, Intent(this, Tape::class.java).setAction(SWEPT), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        return paper().setContentTitle("מקליט").setContentText("נגיעה עוצרת ושומרת").setContentIntent(off).setDeleteIntent(swept).setOngoing(true).setCategory(Notification.CATEGORY_SERVICE).setWhen(System.currentTimeMillis()).setShowWhen(true).setUsesChronometer(true)
            .addAction(Notification.Action.Builder(null, "עצירה ושמירה", off).build()).also { if (Build.VERSION.SDK_INT >= 31) it.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_DEFERRED) }.build()
    }
    private fun kept(u: Uri, long: Long) = notes.notify(NOTE + 1, paper().setContentTitle("ההקלטה נשמרה, ${time(long)}").setContentText("נגיעה פותחת אותה").setAutoCancel(true).setContentIntent(PendingIntent.getActivity(this, 1, play(u), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        .addAction(Notification.Action.Builder(null, "שיתוף", PendingIntent.getActivity(this, 2, share(u), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)).build()).build())

    companion object {
        private const val STOP = "stop"
        private const val SWEPT = "swept"
        private const val SEEN = "seen"
        private const val CHANNEL = "tape"
        private const val NOTE = 54
        private const val FOLDER = "Recordings/Voice Recorder/"
        private val ALL = MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
        private var me: Tape? = null
        /** When the recording began, on the clock that never stands still; 0 when there is none. Known only in the process of the wallpaper. */
        var since = 0L
            private set
        /** When the last one was kept, for the sign that says so. */
        var keptAt = -99_999L
            private set
        /** The wallpapers that draw it. */
        val asks = LinkedHashSet<() -> Unit>()
        private fun tell() = asks.toList().forEach { it() }
        fun time(ms: Long) = (ms / 1000).let { s -> if (s < 3600) "%d:%02d".format(Locale.ROOT, s / 60, s % 60) else "%d:%02d:%02d".format(Locale.ROOT, s / 3600, s / 60 % 60, s % 60) }

        fun may(c: Context) = c.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
        /** A touch: begins, or ends the one that runs. Without the permission the phone is opened first, and asks for it. */
        fun press(c: Context) { me?.let { return it.end() }; if (!may(c)) { Finger.clear(); Door.open(c, Door.TAPE) } else begin(c, false) }
        /** seen: from an activity that stands in front. There is no other way after that one. */
        fun begin(c: Context, seen: Boolean) { runCatching { c.startService(Intent(c, Tape::class.java).putExtra(SEEN, seen)) }.onFailure { Wall.Notes.add(c, "the recording did not start: $it"); if (!seen) Door.open(c, Door.TAPE) } }

        fun play(u: Uri): Intent = Intent(Intent.ACTION_VIEW).setDataAndType(u, "audio/mp4").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        fun share(u: Uri): Intent = Intent.createChooser(Intent(Intent.ACTION_SEND).setType("audio/mp4").putExtra(Intent.EXTRA_STREAM, u).apply { clipData = ClipData.newRawUri("", u) }.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        fun of(id: Long): Uri = ContentUris.withAppendedId(ALL, id)
        /** What was recorded here, the last one first. Without a permission for the whole library the phone shows an app only what is its own. */
        fun list(c: Context) = JSONArray().also { l -> c.contentResolver.query(ALL, arrayOf("_id", MediaStore.Audio.Media.DATE_ADDED, MediaStore.Audio.Media.DURATION), "${MediaStore.Audio.Media.DISPLAY_NAME} LIKE 'Rega %.m4a' AND ${MediaStore.Audio.Media.OWNER_PACKAGE_NAME} = ?", arrayOf(c.packageName), "${MediaStore.Audio.Media.DATE_ADDED} DESC")?.use { q ->
            while (q.moveToNext() && l.length() < 200) l.put(JSONObject().put("id", q.getLong(0)).put("t", q.getLong(1) * 1000).put("ms", q.getLong(2))) } }
    }
}
