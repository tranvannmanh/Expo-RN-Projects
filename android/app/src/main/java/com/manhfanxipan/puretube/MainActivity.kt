package com.manhfanxipan.puretube
import expo.modules.splashscreen.SplashScreenManager

import android.app.PendingIntent
import android.app.PictureInPictureParams
import android.app.RemoteAction
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.Configuration
import android.graphics.Rect
import android.graphics.drawable.Icon
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.util.Rational
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

import expo.modules.ReactActivityDelegateWrapper

class MainActivity : ReactActivity() {
  private var lastSourceRect: Rect? = null
  private var isVideoPlaying: Boolean = true
  private var lastAutoEnter: Boolean? = null
  private var lastPlayingInParams: Boolean? = null
  private var isPipReceiverRegistered: Boolean = false

  private val pipActionReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) {
      if (intent?.action != ACTION_PIP_TOGGLE_PLAY) {
        return
      }
      isVideoPlaying = !isVideoPlaying
      Log.d("PipControl", "PiP toggle pressed -> isVideoPlaying=$isVideoPlaying")
      applyPipParams(autoEnterPipEnabled, force = true)
      controlWebViewPlayback(isVideoPlaying)
      PipModule.notifyPlayPauseToggle(isVideoPlaying)
    }
  }

  private fun findWebView(root: View?): WebView? {
    if (root == null) return null
    if (root is WebView) return root
    if (root is ViewGroup) {
      for (i in 0 until root.childCount) {
        val found = findWebView(root.getChildAt(i))
        if (found != null) return found
      }
    }
    return null
  }

  private fun controlWebViewPlayback(shouldPlay: Boolean) {
    val webView = findWebView(window?.decorView)
    if (webView == null) {
      Log.w("PipControl", "No WebView found in view hierarchy")
      return
    }
    val js = if (shouldPlay) {
      """
      (function() {
        var p = document.getElementById('movie_player');
        if (p && typeof p.playVideo === 'function') { try { p.playVideo(); } catch (e) {} }
        var vids = document.querySelectorAll('video');
        for (var i = 0; i < vids.length; i++) {
          try { vids[i].play(); } catch (e) {}
        }
        return 'played:' + vids.length;
      })();
      """.trimIndent()
    } else {
      """
      (function() {
        var p = document.getElementById('movie_player');
        if (p && typeof p.pauseVideo === 'function') { try { p.pauseVideo(); } catch (e) {} }
        var vids = document.querySelectorAll('video');
        for (var i = 0; i < vids.length; i++) {
          try { vids[i].pause(); } catch (e) {}
        }
        return 'paused:' + vids.length;
      })();
      """.trimIndent()
    }
    webView.post {
      webView.evaluateJavascript(js) { result ->
        Log.d("PipControl", "WebView playback result: $result")
      }
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    // @generated begin expo-splashscreen - expo prebuild (DO NOT MODIFY) sync-f3ff59a738c56c9a6119210cb55f0b613eb8b6af
    SplashScreenManager.registerOnActivity(this)
    // @generated end expo-splashscreen
    super.onCreate(null)
    registerPipReceiver()
  }

  override fun onDestroy() {
    if (isPipReceiverRegistered) {
      try {
        unregisterReceiver(pipActionReceiver)
      } catch (_: Exception) {
        // Ignore if already unregistered
      }
      isPipReceiverRegistered = false
    }
    super.onDestroy()
  }

  private fun registerPipReceiver() {
    if (isPipReceiverRegistered) {
      return
    }
    val filter = IntentFilter(ACTION_PIP_TOGGLE_PLAY)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      registerReceiver(pipActionReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      @Suppress("DEPRECATION")
      registerReceiver(pipActionReceiver, filter)
    }
    isPipReceiverRegistered = true
  }

  override fun getMainComponentName(): String = "main"

  override fun createReactActivityDelegate(): ReactActivityDelegate {
    return ReactActivityDelegateWrapper(
      this,
      BuildConfig.IS_NEW_ARCHITECTURE_ENABLED,
      object : DefaultReactActivityDelegate(
        this,
        mainComponentName,
        fabricEnabled
      ) {}
    )
  }

  private fun buildPipParams(autoEnter: Boolean): PictureInPictureParams {
    val builder = PictureInPictureParams.Builder()
      .setAspectRatio(Rational(16, 9))

    val toggleIntent = Intent(ACTION_PIP_TOGGLE_PLAY).setPackage(packageName)
    val pendingIntent = PendingIntent.getBroadcast(
      this,
      REQUEST_CODE_TOGGLE_PLAY,
      toggleIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val iconRes =
      if (isVideoPlaying) android.R.drawable.ic_media_pause
      else android.R.drawable.ic_media_play
    val label = if (isVideoPlaying) "Tạm dừng" else "Phát"
    val playPauseAction = RemoteAction(
      Icon.createWithResource(this, iconRes),
      label,
      label,
      pendingIntent
    )
    builder.setActions(listOf(playPauseAction))

    val rect = lastSourceRect
    if (rect != null && rect.width() > 0 && rect.height() > 0) {
      builder.setSourceRectHint(rect)
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      builder
        .setAutoEnterEnabled(autoEnter)
        .setSeamlessResizeEnabled(true)
    }
    return builder.build()
  }

  private fun applyPipParams(enabled: Boolean, force: Boolean = false) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      return
    }
    if (!force && lastAutoEnter == enabled && lastPlayingInParams == isVideoPlaying) {
      return
    }
    lastAutoEnter = enabled
    lastPlayingInParams = isVideoPlaying
    try {
      setPictureInPictureParams(buildPipParams(enabled))
    } catch (_: Exception) {
      // Ignore if device does not support PiP
    }
  }

  fun updatePipParams(
    enabled: Boolean,
    leftPx: Int,
    topPx: Int,
    rightPx: Int,
    bottomPx: Int
  ) {
    val nextRect =
      if (rightPx > leftPx && bottomPx > topPx) {
        Rect(leftPx, topPx, rightPx, bottomPx)
      } else {
        null
      }
    val rectChanged = lastSourceRect != nextRect
    lastSourceRect = nextRect
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S || isInPictureInPictureMode) {
      applyPipParams(enabled, force = rectChanged)
    }
  }

  fun updatePlayingState(playing: Boolean) {
    if (isVideoPlaying == playing) {
      return
    }
    isVideoPlaying = playing
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
      (autoEnterPipEnabled || isInPictureInPictureMode)
    ) {
      applyPipParams(autoEnterPipEnabled, force = true)
    }
  }

  fun enterPipNow() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      try {
        enterPictureInPictureMode(buildPipParams(autoEnterPipEnabled))
      } catch (_: Exception) {
        // Ignore if PiP is unavailable
      }
    }
  }

  override fun onUserLeaveHint() {
    super.onUserLeaveHint()
    if (
      autoEnterPipEnabled &&
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
      Build.VERSION.SDK_INT < Build.VERSION_CODES.S
    ) {
      enterPipNow()
    }
  }

  override fun onPictureInPictureModeChanged(
    isInPictureInPictureMode: Boolean,
    newConfig: Configuration
  ) {
    super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig)
    PipModule.notifyPipChanged(isInPictureInPictureMode)
  }

  override fun invokeDefaultOnBackPressed() {
    if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.R) {
      if (!moveTaskToBack(false)) {
        super.invokeDefaultOnBackPressed()
      }
      return
    }
    super.invokeDefaultOnBackPressed()
  }

  companion object {
    const val ACTION_PIP_TOGGLE_PLAY = "com.manhfanxipan.puretube.ACTION_PIP_TOGGLE_PLAY"
    private const val REQUEST_CODE_TOGGLE_PLAY = 1001

    @Volatile
    var autoEnterPipEnabled: Boolean = false
  }
}
