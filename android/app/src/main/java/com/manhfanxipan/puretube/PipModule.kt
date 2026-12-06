package com.manhfanxipan.puretube

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.uimanager.ViewManager

class PipModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  init {
    activeContext = reactContext
  }

  override fun getName(): String = "PipModule"

  @ReactMethod
  fun setAutoEnterEnabled(
    enabled: Boolean,
    leftPx: Int,
    topPx: Int,
    rightPx: Int,
    bottomPx: Int
  ) {
    MainActivity.autoEnterPipEnabled = enabled
    val activity = reactApplicationContext.currentActivity as? MainActivity ?: return
    activity.runOnUiThread {
      activity.updatePipParams(enabled, leftPx, topPx, rightPx, bottomPx)
    }
  }

  @ReactMethod
  fun setPlayingState(playing: Boolean) {
    val activity = reactApplicationContext.currentActivity as? MainActivity ?: return
    activity.runOnUiThread {
      activity.updatePlayingState(playing)
    }
  }

  @ReactMethod
  fun enterPipMode() {
    val activity = reactApplicationContext.currentActivity as? MainActivity ?: return
    activity.runOnUiThread {
      activity.enterPipNow()
    }
  }

  @ReactMethod
  fun updateMediaNotification(
    title: String,
    artist: String,
    thumbnailUrl: String,
    isPlaying: Boolean
  ) {
    val activity = reactApplicationContext.currentActivity as? MainActivity ?: return
    activity.runOnUiThread {
      activity.startOrUpdateMediaNotification(title, artist, thumbnailUrl, isPlaying)
    }
  }

  @ReactMethod
  fun stopMediaNotification() {
    val activity = reactApplicationContext.currentActivity as? MainActivity ?: return
    activity.runOnUiThread {
      activity.stopMediaNotification()
    }
  }

  companion object {
    @Volatile
    private var activeContext: ReactApplicationContext? = null

    private fun emitEvent(name: String, payload: Any?) {
      val context = activeContext ?: return
      if (!context.hasActiveReactInstance()) {
        return
      }
      try {
        context
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit(name, payload)
      } catch (_: Exception) {
        // Ignore if JS bridge is not ready
      }
    }

    fun notifyPipChanged(isInPipMode: Boolean) {
      emitEvent("onPipModeChanged", isInPipMode)
    }

    fun notifyPlayPauseToggle(shouldPlay: Boolean) {
      emitEvent("onPipPlayPauseToggle", shouldPlay)
    }

    fun notifyMediaNext() {
      emitEvent("onMediaNext", true)
    }

    fun notifyMediaClose() {
      emitEvent("onMediaClose", true)
    }
  }
}

class PipPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(PipModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
