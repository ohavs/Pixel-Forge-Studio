package com.ohav.pixelforge

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.graphics.BitmapFactory
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.IBinder

/** A player for the lab, which has no other: three songs, no sound. adb shell am start-foreground-service -n com.ohav.pixelforge/.LabPlayer */
class LabPlayer : Service() {
    private lateinit var session: MediaSession
    private val songs = listOf(Triple("Night by the Sea", "Noa", "a1"), Triple("Before the Light", "Moonline", "a3"), Triple("After the Rain", "Northern Wood", "a5"))
    private var at = 0
    private var on = true

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("lab", "lab", NotificationManager.IMPORTANCE_LOW))
        session = MediaSession(this, "lab").apply {
            setCallback(object : MediaSession.Callback() {
                override fun onPlay() { on = true; tell() }
                override fun onPause() { on = false; tell() }
                override fun onSkipToNext() { at = (at + 1) % songs.size; tell() }
                override fun onSkipToPrevious() { at = (at + songs.size - 1) % songs.size; tell() }
            })
            isActive = true
        }
        tell()
        startForeground(77, Notification.Builder(this, "lab").setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("lab").setStyle(Notification.MediaStyle().setMediaSession(session.sessionToken)).build())
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int) = START_STICKY
    override fun onDestroy() { session.release(); super.onDestroy() }

    private fun tell() {
        val (title, artist, cover) = songs[at]
        session.setMetadata(MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, title).putString(MediaMetadata.METADATA_KEY_ARTIST, artist).putLong(MediaMetadata.METADATA_KEY_DURATION, 200_000).putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, assets.open("studio/photos/$cover.webp").use { BitmapFactory.decodeStream(it) }).build())
        session.setPlaybackState(PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS).setState(if (on) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED, 60_000, 1f).build())
    }
}
