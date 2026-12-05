package com.manhfanxipan.puretube
import expo.modules.splashscreen.SplashScreenManager

import android.app.PictureInPictureParams
import android.content.res.Configuration
import android.graphics.Rect
import android.os.Build
import android.os.Bundle
import android.util.Rational

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

import expo.modules.ReactActivityDelegateWrapper

class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // @generated begin expo-splashscreen - expo prebuild (DO NOT MODIFY) sync-f3ff59a738c56c9a6119210cb55f0b613eb8b6af
    SplashScreenManager.registerOnActivity(this)
    // @generated end expo-splashscreen
    super.onCreate(null)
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

  private var lastSourceRect: Rect? = null

  private fun buildPipParams(autoEnter: Boolean): PictureInPictureParams {
    val builder = PictureInPictureParams.Builder()
      .setAspectRatio(Rational(16, 9))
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

  fun updatePipParams(
    enabled: Boolean,
    leftPx: Int,
    topPx: Int,
    rightPx: Int,
    bottomPx: Int
  ) {
    lastSourceRect =
      if (rightPx > leftPx && bottomPx > topPx) {
        Rect(leftPx, topPx, rightPx, bottomPx)
      } else {
        null
      }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      try {
        setPictureInPictureParams(buildPipParams(enabled))
      } catch (_: Exception) {
        // Ignore if device does not support PiP
      }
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
    @Volatile
    var autoEnterPipEnabled: Boolean = false
  }
}
