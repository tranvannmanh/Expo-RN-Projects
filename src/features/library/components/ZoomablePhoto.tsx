import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type ZoomablePhotoProps = {
  uri: string;
  /** Natural photo dimensions for accurate pan clamping inside `contentFit="contain"`. */
  photoWidth: number;
  photoHeight: number;
  /** Page width inside the horizontal FlatList. */
  pageWidth: number;
  /** Whether this page is the currently visible item; resets zoom when swiped away. */
  isActive: boolean;
  /** Notifies the parent pager to disable horizontal scrolling while zoomed in. */
  onZoomChange: (zoomed: boolean) => void;
};

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const ZOOM_THRESHOLD = 1.02;
const RESET_DURATION_MS = 200;
const DOUBLE_TAP_DURATION_MS = 220;

const clamp = (value: number, min: number, max: number) => {
  'worklet';
  return Math.min(max, Math.max(min, value));
};

/**
 * Pinch-to-zoom (2 fingers), double-tap zoom, and 1-finger pan when zoomed in.
 * Disables its pan gesture at 1x so a parent horizontal `FlatList` handles
 * paging swipes with zero conflict.
 */
export function ZoomablePhoto({
  uri,
  photoWidth,
  photoHeight,
  pageWidth,
  isActive,
  onZoomChange,
}: ZoomablePhotoProps) {
  const [zoomed, setZoomed] = useState(false);
  const boxW = useSharedValue(pageWidth);
  const boxH = useSharedValue(0);

  const scale = useSharedValue(MIN_SCALE);
  const savedScale = useSharedValue(MIN_SCALE);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);
  const focalX = useSharedValue(0);
  const focalY = useSharedValue(0);
  const zoomedSV = useSharedValue(false);

  const reportZoom = (next: boolean) => {
    setZoomed(next);
    onZoomChange(next);
  };

  const setZoomState = (next: boolean) => {
    'worklet';
    if (zoomedSV.get() === next) return;
    zoomedSV.set(next);
    scheduleOnRN(reportZoom, next);
  };

  /** Computes max pan offset so zoomed image stays flush with viewport edges. */
  const maxOffsets = (s: number) => {
    'worklet';
    const bw = boxW.get();
    const bh = boxH.get();
    if (bw <= 0 || bh <= 0) return { maxX: 0, maxY: 0 };
    if (photoWidth > 0 && photoHeight > 0) {
      const fit = Math.min(bw / photoWidth, bh / photoHeight);
      const drawnW = photoWidth * fit;
      const drawnH = photoHeight * fit;
      return {
        maxX: Math.max(0, (drawnW * s - bw) / 2),
        maxY: Math.max(0, (drawnH * s - bh) / 2),
      };
    }
    return {
      maxX: Math.max(0, (bw * (s - 1)) / 2),
      maxY: Math.max(0, (bh * (s - 1)) / 2),
    };
  };

  // Reset zoom cleanly when user swipes away from this photo.
  useEffect(() => {
    if (isActive) return;
    scale.set(MIN_SCALE);
    savedScale.set(MIN_SCALE);
    translateX.set(0);
    translateY.set(0);
    savedX.set(0);
    savedY.set(0);
    zoomedSV.set(false);
    setZoomed(false);
  }, [isActive, scale, savedScale, translateX, translateY, savedX, savedY, zoomedSV]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    boxW.set(width);
    boxH.set(height);
  };

  const pinch = Gesture.Pinch()
    .onStart((e) => {
      savedScale.set(scale.get());
      savedX.set(translateX.get());
      savedY.set(translateY.get());
      focalX.set(e.focalX - boxW.get() / 2);
      focalY.set(e.focalY - boxH.get() / 2);
    })
    .onUpdate((e) => {
      const startScale = savedScale.get();
      const nextScale = clamp(startScale * e.scale, MIN_SCALE, MAX_SCALE);
      const ratio = nextScale / startScale;
      const { maxX, maxY } = maxOffsets(nextScale);
      const nextX = clamp(savedX.get() + focalX.get() * (1 - ratio), -maxX, maxX);
      const nextY = clamp(savedY.get() + focalY.get() * (1 - ratio), -maxY, maxY);
      scale.set(nextScale);
      translateX.set(nextX);
      translateY.set(nextY);
      setZoomState(nextScale > ZOOM_THRESHOLD);
    })
    .onEnd(() => {
      if (scale.get() < 1.05) {
        scale.set(withTiming(MIN_SCALE, { duration: RESET_DURATION_MS }));
        translateX.set(withTiming(0, { duration: RESET_DURATION_MS }));
        translateY.set(withTiming(0, { duration: RESET_DURATION_MS }));
        setZoomState(false);
      } else {
        const { maxX, maxY } = maxOffsets(scale.get());
        translateX.set(withTiming(clamp(translateX.get(), -maxX, maxX), { duration: RESET_DURATION_MS }));
        translateY.set(withTiming(clamp(translateY.get(), -maxY, maxY), { duration: RESET_DURATION_MS }));
      }
    });

  const pan = Gesture.Pan()
    .enabled(zoomed)
    .maxPointers(1)
    .onStart(() => {
      savedX.set(translateX.get());
      savedY.set(translateY.get());
    })
    .onUpdate((e) => {
      const { maxX, maxY } = maxOffsets(scale.get());
      translateX.set(clamp(savedX.get() + e.translationX, -maxX, maxX));
      translateY.set(clamp(savedY.get() + e.translationY, -maxY, maxY));
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .maxDuration(250)
    .onEnd((e, success) => {
      if (!success) return;
      if (scale.get() > 1.05) {
        scale.set(withTiming(MIN_SCALE, { duration: DOUBLE_TAP_DURATION_MS }));
        translateX.set(withTiming(0, { duration: DOUBLE_TAP_DURATION_MS }));
        translateY.set(withTiming(0, { duration: DOUBLE_TAP_DURATION_MS }));
        setZoomState(false);
        return;
      }
      const { maxX, maxY } = maxOffsets(DOUBLE_TAP_SCALE);
      const targetX = clamp((boxW.get() / 2 - e.x) * (DOUBLE_TAP_SCALE - 1), -maxX, maxX);
      const targetY = clamp((boxH.get() / 2 - e.y) * (DOUBLE_TAP_SCALE - 1), -maxY, maxY);
      scale.set(withTiming(DOUBLE_TAP_SCALE, { duration: DOUBLE_TAP_DURATION_MS }));
      translateX.set(withTiming(targetX, { duration: DOUBLE_TAP_DURATION_MS }));
      translateY.set(withTiming(targetY, { duration: DOUBLE_TAP_DURATION_MS }));
      setZoomState(true);
    });

  const gesture = Gesture.Simultaneous(pinch, pan, doubleTap);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.get() },
      { translateY: translateY.get() },
      { scale: scale.get() },
    ],
  }));

  return (
    <View style={[styles.page, { width: pageWidth }]} onLayout={onLayout}>
      <GestureDetector gesture={gesture}>
        <Animated.View style={[styles.imageWrap, animatedStyle]}>
          <Image source={{ uri }} style={styles.image} contentFit="contain" />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    overflow: 'hidden',
  },
  imageWrap: {
    flex: 1,
  },
  image: {
    flex: 1,
  },
});
