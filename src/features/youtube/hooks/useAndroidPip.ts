import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DeviceEventEmitter,
  NativeModules,
  PixelRatio,
  Platform,
} from 'react-native';

import { useYoutubeStore } from '@/features/youtube/store/youtube.store';

interface PipNativeModule {
  setAutoEnterEnabled: (
    enabled: boolean,
    leftPx: number,
    topPx: number,
    rightPx: number,
    bottomPx: number
  ) => void;
  setPlayingState: (playing: boolean) => void;
  enterPipMode: () => void;
}

export interface PipSourceRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const nativePip = NativeModules.PipModule as PipNativeModule | undefined;

export function useAndroidPip(
  hasActiveVideo: boolean,
  sourceRect?: PipSourceRect,
  onPlayPauseToggle?: (shouldPlay: boolean) => void
) {
  const backgroundPlayback = useYoutubeStore(
    (state) => state.backgroundPlayback
  );
  const [isInPipMode, setIsInPipMode] = useState(false);
  const onToggleRef = useRef(onPlayPauseToggle);
  onToggleRef.current = onPlayPauseToggle;

  const leftPx = sourceRect
    ? PixelRatio.getPixelSizeForLayoutSize(sourceRect.left)
    : 0;
  const topPx = sourceRect
    ? PixelRatio.getPixelSizeForLayoutSize(sourceRect.top)
    : 0;
  const rightPx = sourceRect
    ? PixelRatio.getPixelSizeForLayoutSize(sourceRect.left + sourceRect.width)
    : 0;
  const bottomPx = sourceRect
    ? PixelRatio.getPixelSizeForLayoutSize(sourceRect.top + sourceRect.height)
    : 0;

  useEffect(() => {
    if (Platform.OS !== 'android' || !nativePip || isInPipMode) {
      return;
    }
    const shouldEnable = hasActiveVideo && backgroundPlayback;
    nativePip.setAutoEnterEnabled(
      shouldEnable,
      leftPx,
      topPx,
      rightPx,
      bottomPx
    );
  }, [
    hasActiveVideo,
    backgroundPlayback,
    isInPipMode,
    leftPx,
    topPx,
    rightPx,
    bottomPx,
  ]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !nativePip) {
      return;
    }
    return () => {
      nativePip.setAutoEnterEnabled(false, 0, 0, 0, 0);
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }
    const pipSub = DeviceEventEmitter.addListener(
      'onPipModeChanged',
      (inPip: unknown) => {
        setIsInPipMode(Boolean(inPip));
      }
    );
    const toggleSub = DeviceEventEmitter.addListener(
      'onPipPlayPauseToggle',
      (shouldPlay: unknown) => {
        onToggleRef.current?.(Boolean(shouldPlay));
      }
    );
    return () => {
      pipSub.remove();
      toggleSub.remove();
    };
  }, []);

  const setPlayingState = useCallback((playing: boolean) => {
    if (Platform.OS === 'android' && nativePip?.setPlayingState) {
      nativePip.setPlayingState(playing);
    }
  }, []);

  const enterPipMode = useCallback(() => {
    if (Platform.OS === 'android' && nativePip) {
      nativePip.enterPipMode();
    }
  }, []);

  return {
    isInPipMode,
    setPlayingState,
    enterPipMode,
  };
}
