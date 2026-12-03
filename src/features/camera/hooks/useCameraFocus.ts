import { useRef } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import type { Point } from 'react-native-vision-camera';

import { CameraLayout, CameraMotion } from '../constants/camera.constants';

const RING_OFFSET = CameraLayout.focusRingSize / 2;
const SCALE_IN_MS = 140;
const HOLD_MS = 900;
const IDLE_OPACITY = 0.45;

/**
 * Tap-to-focus gesture plus the animated 4-corner focus bracket shown at the
 * tap point. Tapping inside the active white bracket clears it and calls
 * `resetFocus` to return to whole-frame AF (green squares on shutter press).
 */
export function useCameraFocus(
  focusTo: (point: Point) => Promise<void> | undefined,
  resetFocus?: () => Promise<void> | undefined,
) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(1);
  const active = useRef(false);
  const center = useRef({ x: 0, y: 0 });

  const gesture = Gesture.Tap()
    .runOnJS(true)
    .onEnd((e) => {
      if (
        active.current &&
        Math.abs(e.x - center.current.x) <= RING_OFFSET &&
        Math.abs(e.y - center.current.y) <= RING_OFFSET
      ) {
        active.current = false;
        opacity.set(0);
        resetFocus?.()?.catch(() => {
          // Best-effort: devices without focus metering reject the request.
        });
        return;
      }

      active.current = true;
      center.current = { x: e.x, y: e.y };
      x.set(e.x - RING_OFFSET);
      y.set(e.y - RING_OFFSET);
      scale.set(
        withSequence(
          withTiming(1.22, { duration: 0 }),
          withTiming(1, { duration: SCALE_IN_MS }),
        ),
      );
      opacity.set(
        withSequence(
          withTiming(1, { duration: 0 }),
          withDelay(HOLD_MS, withTiming(IDLE_OPACITY, { duration: CameraMotion.focusRing })),
        ),
      );
      focusTo({ x: e.x, y: e.y })?.catch(() => {
        // Best-effort: devices without focus metering reject the request.
      });
    });

  const ringStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  return { gesture, ringStyle };
}
