import { useIsFocused, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';
import {
  VisionCamera,
  useOrientation,
  usePhotoOutput,
  type CameraController,
  type Point,
} from 'react-native-vision-camera';

import { useEditorStore } from '@/features/photo-editor';

import {
  DEFAULT_ASPECT_ID as ASPECT_FULL_FRAME,
  FLASH_BLOCKED_REASONS,
  ORIENTATION_UI_DEGREES,
  PHOTO_QUALITY,
  PHOTO_RESOLUTION,
  EDIT_MODE,
  getAspectOption,
  TAP_FOCUS_OPTIONS,
} from '../constants/camera.constants';
import { rotateFramePoint } from '../lib/bokeh-point';
import { activeParams } from '../lib/exposure';
import { bokehFocusPoint } from '../lib/film-frame';
import { colorShiftOf } from '../lib/white-balance';
import { useCameraStore } from '../store/camera.store';
import type { CameraPanel, ExposureParam } from '../types/camera.types';
import { useAppActive } from './useAppActive';
import { useCameraLenses } from './useCameraLenses';
import { useCapturePhoto } from './useCapturePhoto';
import { useExposureControl } from './useExposureControl';
import { useFilmFrameRenderer } from './useFilmFrameRenderer';
import { useFilmSample } from './useFilmSample';
import { useFnMenu } from './useFnMenu';
import { useHardwareShutter } from './useHardwareShutter';
import { useShutterFlash } from './useShutterFlash';
import { useSelfTimer } from './useSelfTimer';
import { useWhiteBalance } from './useWhiteBalance';

/** Wires lens, exposure mode, film rendering and capture for the camera screen. */
export function useFilmCamera() {
  const router = useRouter();
  const filmId = useCameraStore((s) => s.filmId);
  const effects = useCameraStore((s) => s.effects);
  const whiteBalance = useCameraStore((s) => s.whiteBalance);
  const colorShift = colorShiftOf(whiteBalance);
  const flashMode = useCameraStore((s) => s.flashMode);
  const facing = useCameraStore((s) => s.facing);
  const flipFacing = useCameraStore((s) => s.flipFacing);
  const lastShot = useCameraStore((s) => s.lastShot);
  const isSaving = useCameraStore((s) => s.isSaving);
  const aspect = getAspectOption(useCameraStore((s) => s.aspectId));
  const openPhoto = useEditorStore((s) => s.openPhoto);

  const [controller, setController] = useState<CameraController>();
  const [panel, setPanel] = useState<CameraPanel>('film');
  const lens = useCameraLenses(facing);
  const device = lens.selected?.device;
  const activeController = controller?.device.id === device?.id ? controller : undefined;
  const zoom = lens.selected?.zoom ?? 1;

  // Lens options on a logical multi-camera are zoom ratios (e.g. 0.5x = ultra-wide).
  useEffect(() => {
    activeController?.setZoom(zoom).catch(() => {
      // The session may restart while switching lenses; the next start re-applies zoom.
    });
  }, [activeController, zoom]);

  const photoOutput = usePhotoOutput({
    targetResolution: PHOTO_RESOLUTION,
    quality: PHOTO_QUALITY,
  });
  const outputs = useMemo(() => [photoOutput], [photoOutput]);
  const sample = useFilmSample();
  const bokeh = useCameraStore((s) => s.bokeh);
  const setBokeh = useCameraStore((s) => s.setBokeh);
  const onFrame = useFilmFrameRenderer(filmId, effects, colorShift, bokeh);
  const orientation = useOrientation('device') ?? 'up';

  // The viewfinder reads the focus point every frame (no renderer rebuild per tap).
  useEffect(() => {
    bokehFocusPoint.setBlocking({ x: bokeh.x, y: bokeh.y });
  }, [bokeh.x, bokeh.y]);

  /** Tap-to-focus also places the bokeh focus point. */
  const onFocusPoint = (point: Point) => setBokeh({ x: point.x, y: point.y });
  const exposure = useExposureControl(activeController);
  const whiteBalanceControl = useWhiteBalance(activeController);
  const capture = useCapturePhoto();
  const shutterFlash = useShutterFlash();
  const isFocused = useIsFocused();
  const app = useAppActive();
  // Release the camera when the screen is left or the app goes to the background.
  const isActive = isFocused && app.isActive;
  // Flash needs auto exposure; S / M drive the sensor manually.
  // Flash needs a flash unit on this lens and auto exposure (S / M drive the sensor manually).
  const flashBlockedReason = !device?.hasFlash
    ? FLASH_BLOCKED_REASONS.noFlashUnit
    : exposure.isManual
      ? FLASH_BLOCKED_REASONS.manualExposure
      : null;
  const hasFlash = flashBlockedReason === null;

  /** Manual shutter in S / M; otherwise the auto exposure currently metered. */
  const expectedExposureSeconds = () =>
    exposure.isManual
      ? exposure.exposure.shutter
      : (useCameraStore.getState().reading?.duration ?? 0);

  const expectedExposureIso = () => {
    const state = useCameraStore.getState();
    return (exposure.isManual ? state.manualExposure?.iso : state.reading?.iso) ?? 0;
  };

  const shoot = () => {
    if (capture.isPending) return;
    shutterFlash.fire();
    capture.mutate({
      output: photoOutput,
      filmId,
      effects,
      // The saved photo is upright for how the phone is held; turn the focus point with it.
      bokeh: { ...bokeh, ...rotateFramePoint(bokeh, ORIENTATION_UI_DEGREES[orientation]) },
      colorShift,
      flashMode: hasFlash ? flashMode : 'off',
      exposureSeconds: expectedExposureSeconds(),
      exposureIso: expectedExposureIso(),
      prepareExposure: exposure.prepareCapture,
      // 4:3 is the sensor frame itself; no crop needed.
      aspect: aspect.id === ASPECT_FULL_FRAME ? undefined : aspect.ratio,
    });
  };

  const selfTimer = useSelfTimer(shoot, isActive);

  /** Half-press: refocus and re-meter on the center, like a camera's AF-ON. */
  const focusCenter = () => {
    if (!activeController) return;
    Haptics.selectionAsync();
    setBokeh({ x: 0.5, y: 0.5 });
    const center = VisionCamera.createNormalizedMeteringPoint(0.5, 0.5);
    activeController.focusTo(center, TAP_FOCUS_OPTIONS).catch(() => {
      // Devices without focus metering reject the request.
    });
  };

  useHardwareShutter({
    enabled: isActive && Boolean(device),
    onHalfPress: focusCenter,
    onShutter: selfTimer.trigger,
  });

  const openLastShot = () => {
    if (!lastShot) return;
    openPhoto(lastShot.photo, {
      filmId: lastShot.filmId,
      effects: lastShot.effects,
      adjustments: lastShot.adjustments,
      geometry: lastShot.geometry,
      bokeh: lastShot.bokeh,
    });
    router.push('/editor');
  };

  /**
   * Tap on a shutter / ISO / EV value: opens its dial. When the current mode sets
   * that value automatically, switch to the mode that hands it over first
   * (SS → S, ISO → M); a lens without manual control can only offer the mode picker.
   */
  const editExposure = (param: ExposureParam) => {
    if (activeParams(exposure.mode, exposure.isManual).includes(param)) {
      setPanel(param);
    } else if (exposure.canManual) {
      exposure.setMode(EDIT_MODE[param]);
      setPanel(param);
    } else {
      setPanel('mode');
    }
  };

  // Fn toggles the function grid; from any picker it returns to the presets.
  const toggleFn = () => setPanel((current) => (current === 'film' ? 'fn' : 'film'));

  const fnItems = useFnMenu({
    mode: exposure.mode,
    exposure: exposure.exposure,
    aspect,
    isManual: exposure.isManual,
    remeter: exposure.remeter,
    openPanel: setPanel,
  });

  return {
    aspect,
    device,
    lenses: lens.lenses,
    lensId: lens.selected?.id ?? null,
    selectLens: lens.selectLens,
    outputs,
    onFrame,
    onController: setController,
    isActive,
    /** Changes on every return to the foreground: remount the viewfinder. */
    sessionKey: app.resumeCount,
    hasFlash,
    /** Why flash is unavailable right now, or null. */
    flashBlockedReason,
    sample,
    exposure,
    panel,
    setPanel,
    toggleFn,
    /** Fixed white balance by colour temperature is available on this lens. */
    canKelvin: whiteBalanceControl.canKelvin,
    editExposure,
    fnItems,
    /** Shutter press: shoots, or starts / cancels the self-timer countdown. */
    shoot: selfTimer.trigger,
    /** Seconds left on the self-timer, null when not counting. */
    timerRemaining: selfTimer.remaining,
    openLastShot,
    lastShot,
    /** The sensor is capturing (saving is reported separately). */
    isCapturing: capture.isPending && !isSaving,
    isSaving,
    error: capture.error?.message ?? exposure.error,
    shutterFlashStyle: shutterFlash.style,
    flipFacing,
    onFocusPoint,
  };
}
