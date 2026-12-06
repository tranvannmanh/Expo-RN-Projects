package com.manhfanxipan.puretube

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.drawable.Icon
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.util.Log
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class BackgroundPlaybackService : Service() {
  private var mediaSession: MediaSession? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private val bitmapExecutor = Executors.newSingleThreadExecutor()

  private var currentTitle: String = "Đang phát"
  private var currentArtist: String = "Play Things"
  private var currentThumbnailUrl: String = ""
  private var currentArtwork: Bitmap? = null
  private var currentPlaying: Boolean = true
  private var isForegroundStarted: Boolean = false

  override fun onCreate() {
    super.onCreate()
    createNotificationChannel()
    initMediaSession()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val action = intent?.action
    when (action) {
      ACTION_STOP_SERVICE -> {
        stopPlaybackService()
        return START_NOT_STICKY
      }
      ACTION_TOGGLE_PLAY -> {
        currentPlaying = !currentPlaying
        updateWakeLock(currentPlaying)
        updateMediaSessionState()
        postNotification()
        sendControlBroadcast(MainActivity.ACTION_MEDIA_SET_PLAY, currentPlaying)
        return START_STICKY
      }
      ACTION_NEXT -> {
        sendControlBroadcast(MainActivity.ACTION_MEDIA_NEXT)
        return START_STICKY
      }
      ACTION_CLOSE -> {
        sendControlBroadcast(MainActivity.ACTION_MEDIA_CLOSE)
        stopPlaybackService()
        return START_NOT_STICKY
      }
      ACTION_UPDATE, null -> {
        val nextTitle = intent?.getStringExtra(EXTRA_TITLE)?.takeIf { it.isNotBlank() }
        val nextArtist = intent?.getStringExtra(EXTRA_ARTIST)?.takeIf { it.isNotBlank() }
        val nextThumb = intent?.getStringExtra(EXTRA_THUMBNAIL_URL) ?: ""
        val nextPlaying = intent?.getBooleanExtra(EXTRA_IS_PLAYING, currentPlaying) ?: currentPlaying

        if (nextTitle != null) currentTitle = nextTitle
        if (nextArtist != null) currentArtist = nextArtist
        currentPlaying = nextPlaying

        updateWakeLock(currentPlaying)
        updateMediaSessionState()
        postNotification()

        if (nextThumb.isNotBlank() && nextThumb != currentThumbnailUrl) {
          currentThumbnailUrl = nextThumb
          currentArtwork = null
          fetchThumbnailAsync(nextThumb)
        }
        return START_STICKY
      }
      else -> return START_STICKY
    }
  }

  override fun onDestroy() {
    releaseWakeLock()
    try {
      mediaSession?.isActive = false
      mediaSession?.release()
    } catch (_: Exception) {
      // Ignore release errors
    }
    mediaSession = null
    bitmapExecutor.shutdownNow()
    super.onDestroy()
  }

  override fun onTaskRemoved(rootIntent: Intent?) {
    if (!currentPlaying) {
      stopPlaybackService()
    }
    super.onTaskRemoved(rootIntent)
  }

  private fun initMediaSession() {
    val session = MediaSession(this, "PlayThingsMediaSession")
    session.setCallback(object : MediaSession.Callback() {
      override fun onPlay() {
        currentPlaying = true
        updateWakeLock(true)
        updateMediaSessionState()
        postNotification()
        sendControlBroadcast(MainActivity.ACTION_MEDIA_SET_PLAY, true)
      }

      override fun onPause() {
        currentPlaying = false
        updateWakeLock(false)
        updateMediaSessionState()
        postNotification()
        sendControlBroadcast(MainActivity.ACTION_MEDIA_SET_PLAY, false)
      }

      override fun onSkipToNext() {
        sendControlBroadcast(MainActivity.ACTION_MEDIA_NEXT)
      }

      override fun onStop() {
        sendControlBroadcast(MainActivity.ACTION_MEDIA_CLOSE)
        stopPlaybackService()
      }
    })
    session.isActive = true
    mediaSession = session
  }

  private fun updateMediaSessionState() {
    val session = mediaSession ?: return
    val metadataBuilder = MediaMetadata.Builder()
      .putString(MediaMetadata.METADATA_KEY_TITLE, currentTitle)
      .putString(MediaMetadata.METADATA_KEY_ARTIST, currentArtist)

    val art = currentArtwork
    if (art != null) {
      metadataBuilder.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, art)
    }
    session.setMetadata(metadataBuilder.build())

    val state =
      if (currentPlaying) PlaybackState.STATE_PLAYING
      else PlaybackState.STATE_PAUSED
    val actions =
      PlaybackState.ACTION_PLAY or
      PlaybackState.ACTION_PAUSE or
      PlaybackState.ACTION_PLAY_PAUSE or
      PlaybackState.ACTION_SKIP_TO_NEXT or
      PlaybackState.ACTION_STOP

    val playbackState = PlaybackState.Builder()
      .setActions(actions)
      .setState(state, PlaybackState.PLAYBACK_POSITION_UNKNOWN, if (currentPlaying) 1f else 0f)
      .build()
    session.setPlaybackState(playbackState)
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      return
    }
    val manager = getSystemService(NotificationManager::class.java) ?: return
    val channel = NotificationChannel(
      CHANNEL_ID,
      "Phát nhạc nền",
      NotificationManager.IMPORTANCE_LOW
    ).apply {
      description = "Điều khiển phát/dừng video khi chạy nền hoặc khóa màn hình"
      setShowBadge(false)
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    }
    manager.createNotificationChannel(channel)
  }

  private fun buildNotification(): Notification {
    val openIntent = Intent(this, MainActivity::class.java).apply {
      flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    val contentPendingIntent = PendingIntent.getActivity(
      this,
      REQ_OPEN_APP,
      openIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val toggleIntent = Intent(this, BackgroundPlaybackService::class.java).apply {
      action = ACTION_TOGGLE_PLAY
    }
    val togglePendingIntent = PendingIntent.getService(
      this,
      REQ_TOGGLE_PLAY,
      toggleIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val nextIntent = Intent(this, BackgroundPlaybackService::class.java).apply {
      action = ACTION_NEXT
    }
    val nextPendingIntent = PendingIntent.getService(
      this,
      REQ_NEXT,
      nextIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val closeIntent = Intent(this, BackgroundPlaybackService::class.java).apply {
      action = ACTION_CLOSE
    }
    val closePendingIntent = PendingIntent.getService(
      this,
      REQ_CLOSE,
      closeIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val playPauseIcon =
      if (currentPlaying) android.R.drawable.ic_media_pause
      else android.R.drawable.ic_media_play
    val playPauseLabel = if (currentPlaying) "Tạm dừng" else "Phát tiếp"

    val playPauseAction = Notification.Action.Builder(
      Icon.createWithResource(this, playPauseIcon),
      playPauseLabel,
      togglePendingIntent
    ).build()

    val nextAction = Notification.Action.Builder(
      Icon.createWithResource(this, android.R.drawable.ic_media_next),
      "Bài tiếp",
      nextPendingIntent
    ).build()

    val closeAction = Notification.Action.Builder(
      Icon.createWithResource(this, android.R.drawable.ic_menu_close_clear_cancel),
      "Đóng",
      closePendingIntent
    ).build()

    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }

    val mediaStyle = Notification.MediaStyle()
      .setShowActionsInCompactView(0, 1, 2)
    mediaSession?.sessionToken?.let { token ->
      mediaStyle.setMediaSession(token)
    }

    builder
      .setSmallIcon(android.R.drawable.ic_media_play)
      .setContentTitle(currentTitle)
      .setContentText(currentArtist)
      .setContentIntent(contentPendingIntent)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setOngoing(currentPlaying)
      .setOnlyAlertOnce(true)
      .addAction(playPauseAction)
      .addAction(nextAction)
      .addAction(closeAction)
      .setStyle(mediaStyle)

    currentArtwork?.let { bitmap ->
      builder.setLargeIcon(bitmap)
    }

    return builder.build()
  }

  private fun postNotification() {
    val notification = buildNotification()
    if (!isForegroundStarted) {
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
          startForeground(
            NOTIFICATION_ID,
            notification,
            ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
          )
        } else {
          startForeground(NOTIFICATION_ID, notification)
        }
        isForegroundStarted = true
      } catch (e: Exception) {
        Log.w("BgPlayback", "Unable to start foreground service: ${e.message}")
      }
    } else {
      val manager = getSystemService(NotificationManager::class.java)
      manager?.notify(NOTIFICATION_ID, notification)
    }
  }

  private fun fetchThumbnailAsync(urlString: String) {
    bitmapExecutor.execute {
      try {
        val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
          connectTimeout = 5000
          readTimeout = 5000
          doInput = true
        }
        conn.connect()
        val bitmap = conn.inputStream.use { stream ->
          BitmapFactory.decodeStream(stream)
        }
        conn.disconnect()
        if (bitmap != null && urlString == currentThumbnailUrl) {
          currentArtwork = bitmap
          updateMediaSessionState()
          postNotification()
        }
      } catch (_: Exception) {
        // Ignore thumbnail fetch failures
      }
    }
  }

  private fun updateWakeLock(shouldHold: Boolean) {
    if (shouldHold) {
      if (wakeLock == null) {
        val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return
        wakeLock = pm.newWakeLock(
          PowerManager.PARTIAL_WAKE_LOCK,
          "PlayThings::BackgroundAudioWakeLock"
        ).apply {
          setReferenceCounted(false)
        }
      }
      try {
        if (wakeLock?.isHeld == false) {
          wakeLock?.acquire(4 * 60 * 60 * 1000L)
        }
      } catch (_: Exception) {
        // Ignore wake lock errors
      }
    } else {
      releaseWakeLock()
    }
  }

  private fun releaseWakeLock() {
    try {
      if (wakeLock?.isHeld == true) {
        wakeLock?.release()
      }
    } catch (_: Exception) {
      // Ignore wake lock release errors
    }
  }

  private fun sendControlBroadcast(action: String, shouldPlay: Boolean? = null) {
    val intent = Intent(action).setPackage(packageName)
    if (shouldPlay != null) {
      intent.putExtra(MainActivity.EXTRA_SHOULD_PLAY, shouldPlay)
    }
    sendBroadcast(intent)
  }

  private fun stopPlaybackService() {
    releaseWakeLock()
    isForegroundStarted = false
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      stopForeground(STOP_FOREGROUND_REMOVE)
    } else {
      @Suppress("DEPRECATION")
      stopForeground(true)
    }
    stopSelf()
  }

  companion object {
    const val CHANNEL_ID = "play_things_media_playback"
    const val NOTIFICATION_ID = 2001

    const val ACTION_UPDATE = "com.manhfanxipan.puretube.BG_UPDATE"
    const val ACTION_TOGGLE_PLAY = "com.manhfanxipan.puretube.BG_TOGGLE_PLAY"
    const val ACTION_NEXT = "com.manhfanxipan.puretube.BG_NEXT"
    const val ACTION_CLOSE = "com.manhfanxipan.puretube.BG_CLOSE"
    const val ACTION_STOP_SERVICE = "com.manhfanxipan.puretube.BG_STOP_SERVICE"

    const val EXTRA_TITLE = "extra_title"
    const val EXTRA_ARTIST = "extra_artist"
    const val EXTRA_THUMBNAIL_URL = "extra_thumbnail_url"
    const val EXTRA_IS_PLAYING = "extra_is_playing"

    private const val REQ_OPEN_APP = 2010
    private const val REQ_TOGGLE_PLAY = 2011
    private const val REQ_NEXT = 2012
    private const val REQ_CLOSE = 2013
  }
}
