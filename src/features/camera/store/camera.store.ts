import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  DEFAULT_BOKEH,
  DEFAULT_FILM_ID,
  NO_EFFECTS,
  type BokehSettings,
  type EffectSelection,
} from '@/features/photo-editor';
import { zustandMMKVStorage } from '@/shared/services/storage.service';

import {
  DEFAULT_ASPECT_ID,
  DEFAULT_EXPOSURE,
  DEFAULT_WHITE_BALANCE,
  FLASH_ORDER,
  SELF_TIMER_ORDER,
} from '../constants/camera.constants';
import type {
  CameraFacing,
  CapturedShot,
  CaptureTimings,
  CaptureMode,
  ExposureReading,
  ExposureSettings,
  FlashMode,
  SelfTimer,
  WhiteBalanceSettings,
} from '../types/camera.types';

type CameraState = {
  filmId: string;
  /** Lens simulation / light filter shown live and rendered into captures. */
  effects: EffectSelection;
  /**
   * Shallow depth of field, live and in captures. Its focus point follows
   * tap-to-focus and is normalized to the full (uncropped) sensor frame.
   */
  bokeh: BokehSettings;
  flashMode: FlashMode;
  /** Delay between the shutter press and the capture (0 = off). */
  selfTimer: SelfTimer;
  whiteBalance: WhiteBalanceSettings;
  facing: CameraFacing;
  mode: CaptureMode;
  exposure: ExposureSettings;
  /** Rule-of-thirds overlay on the viewfinder. */
  showGrid: boolean;
  aspectId: string;
  /** Session only: selected lens option id (null = main lens). */
  lensId: string | null;
  /** Session only: live sensor values. */
  reading: ExposureReading | null;
  /** Session only: last auto-exposure reading, the reference for S / M metering. */
  metered: ExposureReading | null;
  /** Session only: exposure the next S / M capture will use (the viewfinder runs faster). */
  manualExposure: ExposureReading | null;
  /** Session only: the most recent capture (not persisted). */
  lastShot: CapturedShot | null;
  /** Session only: a long exposure is being captured by the sensor (busy overlay). */
  isLongCapture: boolean;
  /** Session only: the last capture is being processed / saved (thumbnail spinner). */
  isSaving: boolean;
  /** Performance HUD over the viewfinder (debugging aid). */
  showPerfHud: boolean;
  /** Session only: stage timings of the last capture. */
  lastTimings: CaptureTimings | null;
  setFilm: (filmId: string) => void;
  setEffects: (patch: Partial<EffectSelection>) => void;
  setBokeh: (patch: Partial<BokehSettings>) => void;
  cycleFlash: () => void;
  cycleSelfTimer: () => void;
  setWhiteBalance: (patch: Partial<WhiteBalanceSettings>) => void;
  flipFacing: () => void;
  setMode: (mode: CaptureMode) => void;
  toggleGrid: () => void;
  setAspect: (aspectId: string) => void;
  setExposure: (patch: Partial<ExposureSettings>) => void;
  setLens: (lensId: string | null) => void;
  setReading: (reading: ExposureReading) => void;
  setMetered: (reading: ExposureReading) => void;
  setManualExposure: (exposure: ExposureReading | null) => void;
  setLastShot: (shot: CapturedShot) => void;
  setLongCapture: (isLongCapture: boolean) => void;
  setSaving: (isSaving: boolean) => void;
  togglePerfHud: () => void;
  setLastTimings: (timings: CaptureTimings) => void;
};

export const useCameraStore = create<CameraState>()(
  persist(
    (set, get) => ({
      filmId: DEFAULT_FILM_ID,
      effects: NO_EFFECTS,
      bokeh: DEFAULT_BOKEH,
      flashMode: 'off',
      selfTimer: 0,
      whiteBalance: DEFAULT_WHITE_BALANCE,
      facing: 'back',
      mode: 'auto',
      exposure: DEFAULT_EXPOSURE,
      showGrid: false,
      aspectId: DEFAULT_ASPECT_ID,
      lensId: null,
      reading: null,
      metered: null,
      manualExposure: null,
      lastShot: null,
      isLongCapture: false,
      isSaving: false,
      showPerfHud: false,
      lastTimings: null,
      setFilm: (filmId) => set({ filmId }),
      setEffects: (patch) => set((s) => ({ effects: { ...s.effects, ...patch } })),
      setBokeh: (patch) => set((s) => ({ bokeh: { ...s.bokeh, ...patch } })),
      cycleFlash: () => {
        const index = FLASH_ORDER.indexOf(get().flashMode);
        set({ flashMode: FLASH_ORDER[(index + 1) % FLASH_ORDER.length] });
      },
      setWhiteBalance: (patch) => set((s) => ({ whiteBalance: { ...s.whiteBalance, ...patch } })),
      cycleSelfTimer: () => {
        const index = SELF_TIMER_ORDER.indexOf(get().selfTimer);
        set({ selfTimer: SELF_TIMER_ORDER[(index + 1) % SELF_TIMER_ORDER.length] });
      },
      flipFacing: () =>
        set((s) => ({ facing: s.facing === 'back' ? 'front' : 'back', lensId: null, metered: null })),
      setMode: (mode) => set({ mode }),
      toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
      setAspect: (aspectId) => set({ aspectId }),
      setExposure: (patch) => set((s) => ({ exposure: { ...s.exposure, ...patch } })),
      setLens: (lensId) => set({ lensId, metered: null }),
      setReading: (reading) => set({ reading }),
      setMetered: (metered) => set({ metered }),
      setManualExposure: (manualExposure) => set({ manualExposure }),
      setLongCapture: (isLongCapture) => set({ isLongCapture }),
      setSaving: (isSaving) => set({ isSaving }),
      togglePerfHud: () => set((s) => ({ showPerfHud: !s.showPerfHud })),
      setLastTimings: (lastTimings) => set({ lastTimings }),
      setLastShot: (shot) => {
        get().lastShot?.thumb?.dispose();
        set({ lastShot: shot });
      },
    }),
    {
      name: 'camera.settings',
      storage: createJSONStorage(() => zustandMMKVStorage),
      partialize: (s) => ({
        filmId: s.filmId,
        effects: s.effects,
        flashMode: s.flashMode,
        selfTimer: s.selfTimer,
        whiteBalance: s.whiteBalance,
        facing: s.facing,
        mode: s.mode,
        exposure: s.exposure,
        showGrid: s.showGrid,
        aspectId: s.aspectId,
        showPerfHud: s.showPerfHud,
        bokeh: s.bokeh,
      }),
    },
  ),
);
