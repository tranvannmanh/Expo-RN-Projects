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

  companion object {
    @Volatile
    private var activeContext: ReactApplicationContext? = null

    fun notifyPipChanged(isInPipMode: Boolean) {
      val context = activeContext ?: return
      if (!context.hasActiveReactInstance()) {
        return
      }
      try {
        context
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("onPipModeChanged", isInPipMode)
      } catch (_: Exception) {
        // Ignore if JS bridge is not ready
      }
    }

    fun notifyPlayPauseToggle(shouldPlay: Boolean) {
      val context = activeContext ?: return
      if (!context.hasActiveReactInstance()) {
        return
      }
      try {
        context
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("onPipPlayPauseToggle", shouldPlay)
      } catch (_: Exception) {
        // Ignore if JS bridge is not ready
      }
    }
  }
}

class PipPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(PipModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
