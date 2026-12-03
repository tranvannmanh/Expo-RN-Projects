import { FilterMode, MipmapMode, Skia, TileMode, type SkImage } from '@shopify/react-native-skia';
import type { Frame } from 'react-native-vision-camera';
import type { SkiaOnFrameState } from 'react-native-vision-camera-skia';
import { createSynchronizable } from 'react-native-worklets';

import {
  DEFAULT_ADJUSTMENTS,
  buildUniforms,
  flattenUniforms,
  photoEffect,
  type BokehSettings,
  type EffectSelection,
  type FilmPreset,
} from '@/features/photo-editor';

import { PERF_TOOLS_ENABLED, PREVIEW_MIN_FRAME_MS } from '../constants/camera.constants';
import type { ColorShift } from './white-balance';

/**
 * Viewfinder counters written on the camera thread and read (then reset) by the
 * performance HUD: frames rendered and total time spent rendering them.
 */
export const frameStats = createSynchronizable({ frames: 0, renderMs: 0 });

/** Exposure gain (stops) added to viewfinder frames only, set by S / M exposure simulation. */
export const previewGainEv = createSynchronizable(0);

/**
 * Bokeh focus point (normalized frame coordinates). Read every frame, so a tap
 * moves it without rebuilding the frame renderer.
 */
export const bokehFocusPoint = createSynchronizable({ x: 0.5, y: 0.5 });

/** Timestamp (ms) of the last shaded viewfinder frame, used to throttle preview FPS. */
const lastPreviewRenderMs = createSynchronizable(0);

export type FrameRenderer = (
  frame: Frame,
  render: (onDraw: (state: SkiaOnFrameState) => void) => void,
) => void;

/**
 * Builds the camera-thread worklet that draws each frame through the same
 * SkSL film pipeline used by the editor and export, so the live preview
 * matches the saved photo.
 */
export function createFilmFrameRenderer(
  film: FilmPreset,
  lut: SkImage,
  effects: EffectSelection,
  colorShift: ColorShift,
  bokeh: BokehSettings,
): FrameRenderer {
  const base = buildUniforms({ ...DEFAULT_ADJUSTMENTS, ...colorShift }, {
    film,
    outSize: { width: 1, height: 1 },
    bypass: false,
    detailScale: 1,
    hasUserCurve: false,
    effects,
    bokeh,
  });
  const baseFlat = flattenUniforms(base);
  const baseExposure = base.exposure;
  const bokehCenterIndex = baseFlat.length - 5;
  const hasBokeh = bokeh.enabled;

  return (frame, render) => {
    'worklet';
    const now = performance.now();
    if (now - lastPreviewRenderMs.getBlocking() < PREVIEW_MIN_FRAME_MS) {
      frame.dispose();
      return;
    }
    lastPreviewRenderMs.setBlocking(now);

    const startedAt = PERF_TOOLS_ENABLED ? now : 0;
    render(({ canvas, frameTexture }) => {
      const width = frameTexture.width();
      const height = frameTexture.height();
      const image = frameTexture.makeShaderOptions(
        TileMode.Clamp,
        TileMode.Clamp,
        FilterMode.Linear,
        MipmapMode.None,
      );
      const curves = lut.makeShaderOptions(
        TileMode.Clamp,
        TileMode.Clamp,
        FilterMode.Linear,
        MipmapMode.None,
      );
      const uniforms = baseFlat.slice();
      uniforms[0] = width;
      uniforms[1] = height;
      uniforms[3] = baseExposure + previewGainEv.getBlocking();
      if (hasBokeh) {
        const focus = bokehFocusPoint.getBlocking();
        uniforms[bokehCenterIndex] = focus.x;
        uniforms[bokehCenterIndex + 1] = focus.y;
      }
      const shader = photoEffect.makeShaderWithChildren(uniforms, [image, curves]);
      const paint = Skia.Paint();
      paint.setShader(shader);
      canvas.drawRect(Skia.XYWHRect(0, 0, width, height), paint);
      // Free the native objects now: the camera runtime's GC runs too rarely to
      // keep up with 24+ allocations a second, so memory (and heat) would build up.
      paint.dispose();
      shader.dispose();
      curves.dispose();
      image.dispose();
    });
    if (PERF_TOOLS_ENABLED) {
      const elapsed = performance.now() - startedAt;
      frameStats.setBlocking((s) => ({ frames: s.frames + 1, renderMs: s.renderMs + elapsed }));
    }
    frame.dispose();
  };
}
