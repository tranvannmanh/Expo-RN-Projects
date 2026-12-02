import { useEffect } from 'react';
import { useSharedValue } from 'react-native-reanimated';

import { BokehPanel } from '@/features/photo-editor';

import { useCameraStore } from '../store/camera.store';

/** Bokeh controls; the viewfinder shows the result once a slider is released. */
export function CameraBokehPicker() {
  const bokeh = useCameraStore((s) => s.bokeh);
  const setBokeh = useCameraStore((s) => s.setBokeh);
  const live = useSharedValue(bokeh);

  useEffect(() => {
    live.set(bokeh);
  }, [live, bokeh]);

  return (
    <BokehPanel
      settings={bokeh}
      live={live}
      onChange={setBokeh}
      hint="Chạm vào khung ngắm để lấy nét — vùng nét đi theo điểm chạm"
    />
  );
}
