import { useMemo } from 'react';

import { getFilmPreset, useCurveLut, type BokehSettings, type EffectSelection } from '@/features/photo-editor';

import { createFilmFrameRenderer } from '../lib/film-frame';
import type { ColorShift } from '../lib/white-balance';

/**
 * Frame worklet for the selected film, effects, colour shift and bokeh; rebuilt
 * only when they change. The bokeh focus point is not a dependency: it moves
 * through `bokehFocusPoint` without rebuilding.
 */
export function useFilmFrameRenderer(
  filmId: string,
  effects: EffectSelection,
  colorShift: ColorShift,
  bokeh: BokehSettings,
) {
  const film = getFilmPreset(filmId);
  const { lut } = useCurveLut(film);
  const { temperature, tint } = colorShift;
  const { enabled, shape, blur, focus, highlights } = bokeh;
  return useMemo(
    () =>
      lut
        ? createFilmFrameRenderer(
            film,
            lut,
            effects,
            { temperature, tint },
            { enabled, shape, blur, focus, highlights, x: 0.5, y: 0.5 },
          )
        : null,
    [film, lut, effects, temperature, tint, enabled, shape, blur, focus, highlights],
  );
}
