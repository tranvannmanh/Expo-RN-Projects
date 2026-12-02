import type { BokehAmountKey, BokehSettings, BokehShape } from '../types/editor.types';

export const DEFAULT_BOKEH: BokehSettings = {
  enabled: false,
  shape: 'circle',
  x: 0.5,
  y: 0.5,
  blur: 50,
  focus: 30,
  highlights: 50,
};

export const BOKEH_SHAPES: { id: BokehShape; label: string }[] = [
  { id: 'circle', label: 'Tròn' },
  { id: 'hexagon', label: 'Lục giác' },
];

export const BOKEH_SLIDERS: { key: BokehAmountKey; label: string; defaultValue: number }[] = [
  { key: 'blur', label: 'Độ mờ', defaultValue: DEFAULT_BOKEH.blur },
  { key: 'focus', label: 'Vùng nét', defaultValue: DEFAULT_BOKEH.focus },
  { key: 'highlights', label: 'Đốm sáng', defaultValue: DEFAULT_BOKEH.highlights },
];

/** Blur radius at 100 %, as a fraction of the long edge (resolution independent). */
export const BOKEH_MAX_BLUR = 0.035;
/** Radius of the sharp area at 100 %, as a fraction of the short edge. */
export const BOKEH_MAX_FOCUS = 0.6;

/**
 * Width of the sharp → blurred transition, in pixels. Must match `bokehCoc`
 * in the photo shader (the editor draws the focus guide with it).
 */
export function bokehFeather(focusPx: number, longEdge: number): number {
  'worklet';
  return focusPx * 0.8 + 0.06 * longEdge;
}
