import {
  BlurStyle,
  FontSlant,
  FontWeight,
  Skia,
  TileMode,
  type SkCanvas,
  type SkFont,
  type SkImage,
  type SkPaint,
} from '@shopify/react-native-skia';

import {
  FILM_FRAME_NUMBER,
  FRAME_CANVASES,
  FRAME_CANVAS_STYLES,
  FRAME_FONTS,
  FRAME_PALETTES,
  type FramePalette,
} from '../constants/frame.constants';
import type { FrameSettings, FrameText, Size } from '../types/editor.types';

export type Box = { x: number; y: number; width: number; height: number };

/** Geometry of a framed photo, in pixels of the photo it was computed for. */
export type FrameLayout = {
  /** Size of the whole framed image. */
  canvas: Size;
  /** Where the photo sits inside it. */
  photo: Box;
  /** Short edge of the photo: the unit of text sizes and spacing. */
  unit: number;
  /** Space under the photo that holds text (info bar, Polaroid chin…). */
  band: Box | null;
  /** Film: perforated strips run along y (portrait photo) instead of x. */
  vertical: boolean;
  /** Film: width of each perforated strip. */
  strip: number;
};

export type FrameDrawInput = {
  layout: FrameLayout;
  frame: FrameSettings;
  text: FrameText;
  /** Printed on the film edge. */
  filmName: string;
  /**
   * Source of the blurred background (blur style). Null when the caller draws
   * that background itself (the live preview renders it through the shader).
   */
  background: SkImage | null;
};

/** Frame around a photo of the given size; null when the frame is off. */
export function frameLayout(photo: Size, frame: FrameSettings): FrameLayout | null {
  'worklet';
  if (frame.style === 'none') return null;
  const { width, height } = photo;
  const unit = Math.min(width, height);
  const t = (frame.thickness / 100) * unit;
  let left = t;
  let top = t;
  let right = t;
  let bottom = t;
  let strip = 0;
  let vertical = false;
  let hasBand = false;

  switch (frame.style) {
    case 'info':
      hasBand = frame.showInfo;
      bottom = frame.showInfo ? Math.max(t, unit * 0.14) : t;
      break;
    case 'border':
      hasBand = frame.showInfo;
      bottom = frame.showInfo ? Math.max(t, unit * 0.09) : t;
      break;
    case 'polaroid': {
      const side = Math.max(t, unit * 0.05);
      left = side;
      right = side;
      top = side;
      bottom = side + unit * 0.22;
      hasBand = true;
      break;
    }
    case 'film': {
      strip = unit * 0.13 + t;
      const gap = unit * 0.03 + t * 0.5;
      vertical = height > width;
      left = vertical ? strip : gap;
      right = left;
      top = vertical ? gap : strip;
      bottom = top;
      break;
    }
    case 'blur': {
      const pad = Math.max(t, unit * 0.06);
      left = pad;
      right = pad;
      top = pad;
      bottom = pad + (frame.showInfo ? unit * 0.12 : 0);
      hasBand = frame.showInfo;
      break;
    }
  }

  left = Math.round(left);
  right = Math.round(right);
  top = Math.round(top);
  bottom = Math.round(bottom);
  let canvasWidth = left + width + right;
  let canvasHeight = top + height + bottom;
  let dx = 0;
  let dy = 0;

  // Fixed output shape: grow the short side and center the photo block.
  const ratio = FRAME_CANVAS_STYLES.includes(frame.style)
    ? (FRAME_CANVASES.find((c) => c.id === frame.canvas)?.ratio ?? null)
    : null;
  if (ratio) {
    if (canvasWidth / canvasHeight < ratio) {
      const grown = Math.round(canvasHeight * ratio);
      dx = Math.round((grown - canvasWidth) / 2);
      canvasWidth = grown;
    } else {
      const grown = Math.round(canvasWidth / ratio);
      dy = Math.round((grown - canvasHeight) / 2);
      canvasHeight = grown;
    }
  }

  return {
    canvas: { width: canvasWidth, height: canvasHeight },
    photo: { x: left + dx, y: top + dy, width, height },
    unit,
    band: hasBand
      ? { x: dx, y: top + height + dy, width: left + width + right, height: bottom }
      : null,
    vertical,
    strip,
  };
}

function paintOf(color: string): SkPaint {
  'worklet';
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  return paint;
}

/** No default for `weight`: worklets do not capture identifiers used in default parameters. */
function fontOf(family: string, size: number, weight: FontWeight): SkFont {
  'worklet';
  const typeface = Skia.FontMgr.System().matchFamilyStyle(family, {
    weight,
    slant: FontSlant.Upright,
  });
  return Skia.Font(typeface, size);
}

type Align = 'left' | 'center' | 'right';

/**
 * One line of text, vertically centered on `centerY`, with its left / center /
 * right edge at `x`. Long lines shrink to `maxWidth`. Returns the drawn width.
 */
function drawLine(
  canvas: SkCanvas,
  text: string,
  x: number,
  centerY: number,
  font: SkFont,
  paint: SkPaint,
  align: Align,
  maxWidth: number,
): number {
  'worklet';
  if (!text) return 0;
  const size = font.getSize();
  let width = font.measureText(text).width;
  if (maxWidth > 0 && width > maxWidth) {
    font.setSize((size * maxWidth) / width);
    width = maxWidth;
  }
  const start = align === 'left' ? x : align === 'center' ? x - width / 2 : x - width;
  // Cap height is about 0.7 em: this baseline centers it on centerY.
  canvas.drawText(text, start, centerY + font.getSize() * 0.36, paint, font);
  font.setSize(size);
  return width;
}

/** Camera on the left (with date / lens below), exposure on the right. */
function drawInfoBar(canvas: SkCanvas, input: FrameDrawInput, palette: FramePalette) {
  'worklet';
  const { layout, text } = input;
  const { band, unit, photo } = layout;
  if (!band) return;
  const left = Math.max(photo.x, band.x + unit * 0.04);
  const right = band.x + band.width - (left - band.x);
  const cy = band.y + band.height / 2;
  const span = right - left;

  const params = fontOf(FRAME_FONTS.sans, unit * 0.032, FontWeight.Medium);
  const paramsWidth = drawLine(canvas, text.params, right, cy, params, paintOf(palette.text), 'right', span * 0.48);

  const title = fontOf(FRAME_FONTS.sans, unit * 0.036, FontWeight.Bold);
  const subtitle = fontOf(FRAME_FONTS.sans, unit * 0.026, FontWeight.Normal);
  const titleWidth = span - paramsWidth - unit * 0.08;
  if (text.subtitle) {
    drawLine(canvas, text.title, left, cy - unit * 0.022, title, paintOf(palette.text), 'left', titleWidth);
    drawLine(canvas, text.subtitle, left, cy + unit * 0.026, subtitle, paintOf(palette.muted), 'left', titleWidth);
  } else {
    drawLine(canvas, text.title, left, cy, title, paintOf(palette.text), 'left', titleWidth);
  }

  if (text.params && (text.title || text.subtitle)) {
    const x = right - paramsWidth - unit * 0.03;
    const line = paintOf(palette.divider);
    line.setStrokeWidth(Math.max(1, unit * 0.003));
    canvas.drawLine(x, cy - unit * 0.03, x, cy + unit * 0.03, line);
  }
}

/** A single centered line (camera · exposure) under the photo. */
function drawBorderInfo(canvas: SkCanvas, input: FrameDrawInput, palette: FramePalette) {
  'worklet';
  const { layout, text } = input;
  const { band, unit, photo } = layout;
  if (!band) return;
  const line = [text.title, text.params].filter(Boolean).join('   ·   ');
  const font = fontOf(FRAME_FONTS.sans, unit * 0.026, FontWeight.Normal);
  drawLine(canvas, line, photo.x + photo.width / 2, band.y + band.height / 2, font, paintOf(palette.muted), 'center', photo.width * 0.92);
}

/** Handwritten note on the wide chin, exposure in small print below it. */
function drawPolaroid(canvas: SkCanvas, input: FrameDrawInput, palette: FramePalette) {
  'worklet';
  const { layout, text, frame } = input;
  const { band, unit, photo } = layout;
  if (!band) return;
  const cx = photo.x + photo.width / 2;
  const maxWidth = photo.width * 0.9;
  const params = frame.showInfo ? text.params : '';
  const hand = fontOf(FRAME_FONTS.hand, unit * 0.075, FontWeight.Normal);
  if (text.caption && params) {
    drawLine(canvas, text.caption, cx, band.y + band.height * 0.42, hand, paintOf(palette.text), 'center', maxWidth);
    const small = fontOf(FRAME_FONTS.sans, unit * 0.024, FontWeight.Normal);
    drawLine(canvas, params, cx, band.y + band.height * 0.76, small, paintOf(palette.muted), 'center', maxWidth);
  } else if (text.caption) {
    drawLine(canvas, text.caption, cx, band.y + band.height / 2, hand, paintOf(palette.text), 'center', maxWidth);
  } else if (params) {
    const small = fontOf(FRAME_FONTS.sans, unit * 0.03, FontWeight.Normal);
    drawLine(canvas, params, cx, band.y + band.height / 2, small, paintOf(palette.muted), 'center', maxWidth);
  }
}

/**
 * 35 mm strip: perforations along both long edges, edge print (film name,
 * frame number, exposure) between the holes and the picture. Drawn as a
 * horizontal strip; portrait photos rotate the canvas a quarter turn.
 */
function drawFilmStrip(canvas: SkCanvas, input: FrameDrawInput, palette: FramePalette) {
  'worklet';
  const { layout, text, frame } = input;
  const { canvas: size, strip: b, vertical } = layout;
  const length = vertical ? size.height : size.width;
  const across = vertical ? size.width : size.height;

  canvas.save();
  if (vertical) {
    canvas.translate(size.width, 0);
    canvas.rotate(90, 0, 0);
  }

  const pitch = b * 0.85;
  const holeLength = b * 0.28;
  const holeAcross = b * 0.4;
  const count = Math.max(1, Math.floor((length - holeLength) / pitch) + 1);
  const start = (length - ((count - 1) * pitch + holeLength)) / 2;
  const hole = paintOf(palette.filmHole);
  const radius = b * 0.06;
  for (let i = 0; i < count; i++) {
    const x = start + i * pitch;
    canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x, b * 0.2, holeLength, holeAcross), radius, radius), hole);
    canvas.drawRRect(
      Skia.RRectXY(Skia.XYWHRect(x, across - b * 0.2 - holeAcross, holeLength, holeAcross), radius, radius),
      hole,
    );
  }

  const ink = paintOf(palette.filmText);
  const font = fontOf(FRAME_FONTS.mono, b * 0.17, FontWeight.Bold);
  const edgeTop = b * 0.8;
  const edgeBottom = across - b * 0.8;
  const margin = length * 0.06;
  const third = length * 0.4;
  drawLine(canvas, input.filmName.toUpperCase(), margin, edgeTop, font, ink, 'left', third);
  // Frame marker "▸ 24": the arrow is drawn, monospace system fonts lack the glyph.
  const numberWidth = drawLine(canvas, FILM_FRAME_NUMBER, length / 2, edgeTop, font, ink, 'center', 0);
  const arrow = b * 0.12;
  const arrowX = length / 2 - numberWidth / 2 - arrow * 1.6;
  const marker = Skia.Path.Make();
  marker.moveTo(arrowX, edgeTop - arrow / 2);
  marker.lineTo(arrowX + arrow, edgeTop);
  marker.lineTo(arrowX, edgeTop + arrow / 2);
  marker.close();
  canvas.drawPath(marker, ink);
  drawLine(canvas, `${FILM_FRAME_NUMBER}A`, length - margin, edgeTop, font, ink, 'right', 0);
  if (frame.showInfo) {
    drawLine(canvas, text.params, margin, edgeBottom, font, ink, 'left', third);
    drawLine(canvas, text.title.toUpperCase(), length - margin, edgeBottom, font, ink, 'right', third);
  }
  canvas.restore();
}

/** Softened copy of the photo behind it, a light wash, a drop shadow and text. */
function drawBlurBackdrop(canvas: SkCanvas, input: FrameDrawInput, palette: FramePalette) {
  'worklet';
  const { layout, background } = input;
  const { canvas: size, photo, unit } = layout;
  if (background) {
    const iw = background.width();
    const ih = background.height();
    const scale = Math.max(size.width / iw, size.height / ih);
    const sw = size.width / scale;
    const sh = size.height / scale;
    const sigma = Math.max(size.width, size.height) * 0.035;
    const paint = Skia.Paint();
    paint.setImageFilter(Skia.ImageFilter.MakeBlur(sigma, sigma, TileMode.Clamp, null));
    canvas.drawImageRect(
      background,
      Skia.XYWHRect((iw - sw) / 2, (ih - sh) / 2, sw, sh),
      Skia.XYWHRect(0, 0, size.width, size.height),
      paint,
    );
  }
  canvas.drawRect(Skia.XYWHRect(0, 0, size.width, size.height), paintOf(palette.tint));
  const shadow = paintOf(palette.shadow);
  shadow.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, unit * 0.02, false));
  canvas.drawRect(Skia.XYWHRect(photo.x, photo.y + unit * 0.012, photo.width, photo.height), shadow);
}

function drawBlurInfo(canvas: SkCanvas, input: FrameDrawInput, palette: FramePalette) {
  'worklet';
  const { layout, text } = input;
  const { band, unit, photo } = layout;
  if (!band) return;
  const cx = photo.x + photo.width / 2;
  const top = photo.y + photo.height;
  const maxWidth = photo.width * 0.9;
  const title = fontOf(FRAME_FONTS.sans, unit * 0.034, FontWeight.Bold);
  const params = fontOf(FRAME_FONTS.sans, unit * 0.026, FontWeight.Normal);
  if (text.title) {
    drawLine(canvas, text.title, cx, top + unit * 0.055, title, paintOf(palette.text), 'center', maxWidth);
    drawLine(canvas, text.params, cx, top + unit * 0.095, params, paintOf(palette.text), 'center', maxWidth);
  } else {
    drawLine(canvas, text.params, cx, top + unit * 0.06, params, paintOf(palette.text), 'center', maxWidth);
  }
}

/**
 * Everything of the frame except the photo: background, text, perforations.
 * Draw the photo at `layout.photo` afterwards. Runs on any thread (export
 * worklet, camera, or recorded into a picture for the editor preview).
 */
export function drawFrame(canvas: SkCanvas, input: FrameDrawInput): void {
  'worklet';
  const { layout, frame } = input;
  const palette = FRAME_PALETTES[frame.tone];
  const { width, height } = layout.canvas;

  switch (frame.style) {
    case 'blur':
      drawBlurBackdrop(canvas, input, palette);
      if (frame.showInfo) drawBlurInfo(canvas, input, palette);
      return;
    case 'film':
      canvas.drawRect(Skia.XYWHRect(0, 0, width, height), paintOf(palette.film));
      drawFilmStrip(canvas, input, palette);
      return;
    default:
      canvas.drawRect(Skia.XYWHRect(0, 0, width, height), paintOf(palette.paper));
  }
  if (frame.style === 'info' && frame.showInfo) drawInfoBar(canvas, input, palette);
  if (frame.style === 'border' && frame.showInfo) drawBorderInfo(canvas, input, palette);
  if (frame.style === 'polaroid') drawPolaroid(canvas, input, palette);
}
