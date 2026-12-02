import { Gesture } from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { BokehSettings } from '../types/editor.types';

type BokehGestureInput = {
  bokeh: SharedValue<BokehSettings>;
  /** Canvas point → normalized photo point (worklet). */
  toPhotoPoint: (x: number, y: number) => { x: number; y: number };
  /** Called once the finger lifts, with the final focus point. */
  onCommit: (point: { x: number; y: number }) => void;
};

/** Tap or drag on the photo to place the bokeh focus point (live while dragging). */
export function useBokehGesture({ bokeh, toPhotoPoint, onCommit }: BokehGestureInput) {
  const move = (x: number, y: number) => {
    'worklet';
    bokeh.set({ ...bokeh.get(), ...toPhotoPoint(x, y) });
  };

  return Gesture.Pan()
    .minDistance(0)
    .maxPointers(1)
    .onBegin((e) => move(e.x, e.y))
    .onUpdate((e) => move(e.x, e.y))
    .onFinalize(() => {
      const { x, y } = bokeh.get();
      scheduleOnRN(onCommit, { x, y });
    });
}
