import {
  FilterMode,
  ImageFormat,
  MipmapMode,
  Skia,
  TileMode,
  type SkData,
  type SkImage,
  type SkSurface,
} from '@shopify/react-native-skia';
import { createWorkletRuntime, type WorkletRuntime } from 'react-native-worklets';

import type { EditRecipe, FilmPreset, FrameText, Size } from '../types/editor.types';
import { drawFrame, frameLayout } from './frame';
import { centeredCrop, imageMatrix, outputSize } from './geometry';
import { photoEffect } from './photo.shader';
import { buildUniforms, flattenUniforms } from './uniforms';

/** The blurred frame background is drawn from a small copy (blur hides detail anyway). */
const FRAME_BACKGROUND_MAX_EDGE = 512;

export type ProcessJob = {
  recipe: EditRecipe;
  film: FilmPreset;
  /** 256x2 curve texture (built on the JS thread, a CPU image). */
  lut: SkImage;
  hasUserCurve: boolean;
  /** Long edge cap of the rendered photo. */
  maxEdge: number;
  /** Long edge of the editor preview; keeps sharpen / grain scale consistent. */
  previewMaxEdge: number;
  quality: number;
  /**
   * Long:short ratio for a centered crop that follows the photo's orientation.
   * The recipe's bokeh point then refers to the uncropped frame.
   */
  aspect?: number;
  thumbMaxEdge?: number;
  /** Text lines of the frame (EXIF with the user's edits applied). */
  frameText: FrameText;
  /** Printed on the film-strip frame. */
  filmName: string;
};

export type ProcessResult = {
  /**
   * Encoded JPEG as base64. Binary buffers do not survive the trip back from a
   * worklet runtime (they arrive as empty objects); strings always do.
   */
  jpegBase64: string;
  thumb: SkImage | null;
  recipe: EditRecipe;
  /** Pixel size of the encoded JPEG. */
  width: number;
  height: number;
};

/** Downscale with mipmaps; returns a CPU image (safe to hand across threads). */
function scaled(image: SkImage, maxEdge: number): SkImage {
  'worklet';
  const longEdge = Math.max(image.width(), image.height());
  if (longEdge <= maxEdge) return image;
  const k = maxEdge / longEdge;
  const width = Math.round(image.width() * k);
  const height = Math.round(image.height() * k);
  const surface = Skia.Surface.MakeOffscreen(width, height);
  if (!surface) throw new Error('Không đủ bộ nhớ GPU để thu nhỏ ảnh');
  surface
    .getCanvas()
    .drawImageRectOptions(
      image,
      Skia.XYWHRect(0, 0, image.width(), image.height()),
      Skia.XYWHRect(0, 0, width, height),
      FilterMode.Linear,
      MipmapMode.Linear,
    );
  const result = surface.makeImageSnapshot().makeNonTextureImage();
  surface.dispose();
  if (!result) throw new Error('Không thu nhỏ được ảnh');
  return result;
}

/**
 * Decode → aspect crop → downscale → film shader → frame → JPEG encode
 * (+ thumbnail). Declared before `processPhoto`: a worklet captures what it
 * calls when it is created, so a later declaration would be undefined.
 */
function renderPhoto(data: SkData, job: ProcessJob): ProcessResult {
  'worklet';
  const full = Skia.Image.MakeImageFromEncoded(data);
  if (!full) throw new Error('Không đọc được ảnh');
  const originalLongEdge = Math.max(full.width(), full.height());

  let recipe = job.recipe;
  if (job.aspect) {
    const frame: Size = { width: full.width(), height: full.height() };
    const ratio = frame.width >= frame.height ? job.aspect : 1 / job.aspect;
    const crop = centeredCrop(frame, ratio);
    // The bokeh point was chosen on the uncropped frame; keep it on the same spot.
    const bokeh = {
      ...recipe.bokeh,
      x: (recipe.bokeh.x - crop.x) / crop.width,
      y: (recipe.bokeh.y - crop.y) / crop.height,
    };
    recipe = { ...recipe, bokeh, geometry: { ...recipe.geometry, crop } };
  }

  const source = scaled(full, job.maxEdge);
  const size: Size = { width: source.width(), height: source.height() };
  const out = outputSize(size, recipe.geometry, false);
  const detailScale =
    Math.max(size.width, size.height) / Math.min(job.previewMaxEdge, originalLongEdge);

  const uniforms = buildUniforms(recipe.adjustments, {
    film: job.film,
    outSize: out,
    bypass: false,
    detailScale,
    hasUserCurve: job.hasUserCurve,
    effects: recipe.effects,
    bokeh: recipe.bokeh,
  });
  const image = source.makeShaderOptions(
    TileMode.Clamp,
    TileMode.Clamp,
    FilterMode.Linear,
    MipmapMode.None,
    imageMatrix(size, recipe.geometry, false),
  );
  const curves = job.lut.makeShaderOptions(
    TileMode.Clamp,
    TileMode.Clamp,
    FilterMode.Linear,
    MipmapMode.None,
  );

  const surface = Skia.Surface.MakeOffscreen(out.width, out.height);
  if (!surface) throw new Error('Ảnh quá lớn so với bộ nhớ GPU, hãy chọn kích thước nhỏ hơn');
  const shader = photoEffect.makeShaderWithChildren(flattenUniforms(uniforms), [image, curves]);
  const paint = Skia.Paint();
  paint.setShader(shader);
  surface.getCanvas().drawRect(Skia.XYWHRect(0, 0, out.width, out.height), paint);
  const rendered = surface.makeImageSnapshot();
  // The draw holds its own references; release ours so nothing waits for GC.
  paint.dispose();
  shader.dispose();
  curves.dispose();
  image.dispose();

  const framed = frameLayout(out, recipe.frame);
  let frameSurface: SkSurface | null = null;
  let result: SkImage = rendered;
  try {
    if (framed) {
      frameSurface = Skia.Surface.MakeOffscreen(framed.canvas.width, framed.canvas.height);
      if (!frameSurface) throw new Error('Ảnh có viền quá lớn so với bộ nhớ GPU, hãy chọn kích thước nhỏ hơn');
      const canvas = frameSurface.getCanvas();
      const background =
        recipe.frame.style === 'blur' ? scaled(rendered, FRAME_BACKGROUND_MAX_EDGE) : null;
      drawFrame(canvas, {
        layout: framed,
        frame: recipe.frame,
        text: job.frameText,
        filmName: job.filmName,
        background,
      });
      canvas.drawImage(rendered, framed.photo.x, framed.photo.y);
      result = frameSurface.makeImageSnapshot();
      // `scaled` hands back the photo itself when it is already small.
      if (background && background !== rendered) background.dispose();
    }
    const jpegBase64 = result.encodeToBase64(ImageFormat.JPEG, job.quality);
    const thumb = job.thumbMaxEdge ? scaled(result, job.thumbMaxEdge) : null;
    return { jpegBase64, thumb, recipe, width: result.width(), height: result.height() };
  } finally {
    if (result !== rendered) result.dispose();
    frameSurface?.dispose();
    rendered.dispose();
    surface.dispose();
    if (source !== full) source.dispose();
    full.dispose();
  }
}

/**
 * Runs on a background worklet runtime (see `renderPhoto`). Nothing here
 * touches the JS thread, so the UI stays responsive while a 12–50 MP photo is
 * processed.
 */
export function processPhoto(data: SkData, job: ProcessJob): ProcessResult {
  'worklet';
  try {
    return renderPhoto(data, job);
  } catch (e) {
    // Errors reach the JS thread as empty objects, so log the real one here.
    const detail = e instanceof Error ? e.message : String(e);
    console.warn(`[export] ${detail}`, e instanceof Error ? e.stack : '');
    throw new Error(`Lỗi xử lý ảnh: ${detail}`);
  }
}

let runtime: WorkletRuntime | null = null;

/** Single background runtime for photo processing (created on first use). */
export function getProcessingRuntime(): WorkletRuntime {
  runtime ??= createWorkletRuntime({ name: 'photo-processing' });
  return runtime;
}
