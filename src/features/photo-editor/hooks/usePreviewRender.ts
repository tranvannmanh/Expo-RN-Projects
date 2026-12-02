import type { SkImage, SkSize } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { BOKEH_MAX_FOCUS, bokehFeather } from '../constants/bokeh.constants';
import { EditorLayout } from '../constants/layout.constants';
import type { FrameLayout } from '../lib/frame';
import { fitContain, imageMatrix, outputSize } from '../lib/geometry';
import { buildUniforms } from '../lib/uniforms';
import type { EffectSelection, FilmPreset } from '../types/editor.types';
import type { EditorSharedValues } from './useEditorSharedValues';
import type { Viewport } from './useViewportGestures';

type PreviewRenderInput = {
  image: SkImage;
  film: FilmPreset;
  effects: EffectSelection;
  hasUserCurve: boolean;
  cropMode: boolean;
  canvasSize: SharedValue<SkSize>;
  shared: EditorSharedValues;
  viewport: Viewport;
  /** Frame around the photo (preview pixels); null = none. */
  frameLayout: FrameLayout | null;
};

const NO_OFFSET = { x: 0, y: 0 };
/** Stroke of the bokeh focus guide, in screen points. */
const GUIDE_STROKE = 1.5;

/** All per-frame values of the preview canvas, computed on the UI thread. */
export function usePreviewRender({
  image,
  film,
  effects,
  hasUserCurve,
  cropMode,
  canvasSize,
  shared,
  viewport,
  frameLayout,
}: PreviewRenderInput) {
  const source = { width: image.width(), height: image.height() };
  // Crop handles work on the bare photo: no frame around it then.
  const layout = cropMode ? null : frameLayout;
  const photoOffset = layout ? { x: layout.photo.x, y: layout.photo.y } : NO_OFFSET;

  const outSize = useDerivedValue(() => outputSize(source, shared.geometry.get(), cropMode));
  const width = useDerivedValue(() => outSize.get().width);
  const height = useDerivedValue(() => outSize.get().height);

  const matrix = useDerivedValue(() => imageMatrix(source, shared.geometry.get(), cropMode));

  const uniforms = useDerivedValue(() =>
    buildUniforms(shared.adjustments.get(), {
      film,
      outSize: outSize.get(),
      bypass: shared.compare.get(),
      detailScale: 1,
      hasUserCurve,
      // Distortion would fight the crop handles, so effects are hidden while cropping.
      effects: cropMode ? undefined : effects,
      bokeh: cropMode ? undefined : shared.bokeh.get(),
    }),
  );

  /** What is fitted on screen: the framed image, or the bare photo. */
  const content = useDerivedValue(() => (layout ? layout.canvas : outSize.get()));

  const fit = useDerivedValue(() =>
    fitContain(content.get(), canvasSize.get(), EditorLayout.canvasPadding),
  );

  /** Display rect of the output frame inside the canvas (used by the crop overlay). */
  const frameRect = useDerivedValue(() => {
    const f = fit.get();
    const out = outSize.get();
    return {
      x: f.x + photoOffset.x * f.scale,
      y: f.y + photoOffset.y * f.scale,
      width: out.width * f.scale,
      height: out.height * f.scale,
    };
  });

  const transform = useDerivedValue(() => {
    const f = fit.get();
    const size = canvasSize.get();
    const cx = size.width / 2;
    const cy = size.height / 2;
    const zoom = viewport.zoom.get();
    return [
      { translateX: cx + viewport.panX.get() },
      { translateY: cy + viewport.panY.get() },
      { scale: zoom },
      { translateX: f.x - cx },
      { translateY: f.y - cy },
      { scale: f.scale },
    ];
  });

  /** Places the photo inside the frame (content coordinates). */
  const photoTransform = [{ translateX: photoOffset.x }, { translateY: photoOffset.y }];

  /** Blurred backdrop of the blur frame: the photo scaled to cover the framed image. */
  const backdropTransform = useDerivedValue(() => {
    const out = outSize.get();
    const canvas = layout ? layout.canvas : out;
    const scale = Math.max(canvas.width / out.width, canvas.height / out.height);
    return [
      { translateX: (canvas.width - out.width * scale) / 2 },
      { translateY: (canvas.height - out.height * scale) / 2 },
      { scale },
    ];
  });

  /** Canvas point (touch) → position on the photo, normalized 0..1. */
  const toPhotoPoint = (x: number, y: number) => {
    'worklet';
    const f = fit.get();
    const size = canvasSize.get();
    const out = outSize.get();
    const cx = size.width / 2;
    const cy = size.height / 2;
    const zoom = viewport.zoom.get();
    const contentX = ((x - cx - viewport.panX.get()) / zoom + cx - f.x) / f.scale;
    const contentY = ((y - cy - viewport.panY.get()) / zoom + cy - f.y) / f.scale;
    return {
      x: Math.min(1, Math.max(0, (contentX - photoOffset.x) / out.width)),
      y: Math.min(1, Math.max(0, (contentY - photoOffset.y) / out.height)),
    };
  };

  // Bokeh focus guide (photo coordinates): sharp area and where the blur is full.
  const focusX = useDerivedValue(() => shared.bokeh.get().x * outSize.get().width);
  const focusY = useDerivedValue(() => shared.bokeh.get().y * outSize.get().height);
  const focusRadius = useDerivedValue(() => {
    const out = outSize.get();
    return (shared.bokeh.get().focus / 100) * BOKEH_MAX_FOCUS * Math.min(out.width, out.height);
  });
  const blurRadius = useDerivedValue(() => {
    const out = outSize.get();
    const r = focusRadius.get();
    return r + bokehFeather(r, Math.max(out.width, out.height));
  });
  const guideStroke = useDerivedValue(() => GUIDE_STROKE / (fit.get().scale * viewport.zoom.get()));

  return {
    width,
    height,
    matrix,
    uniforms,
    transform,
    frameRect,
    photoTransform,
    backdropTransform,
    toPhotoPoint,
    focusGuide: { x: focusX, y: focusY, radius: focusRadius, blurRadius, stroke: guideStroke },
  };
}
