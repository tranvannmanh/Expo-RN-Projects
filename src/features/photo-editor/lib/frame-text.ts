import { DEFAULT_FILM_ID } from '../constants/film-presets.constants';
import { FILM_EDGE_FALLBACK } from '../constants/frame.constants';
import type { FilmPreset, FrameText, PhotoMeta } from '../types/editor.types';

/** Edge print of the film-strip frame: the simulated film, or a generic stock. */
export const filmEdgeName = (film: FilmPreset) =>
  film.id === DEFAULT_FILM_ID ? FILM_EDGE_FALLBACK : film.name;

/** EXIF numbers come as decimals ("0.008") or rationals ("4710/1000"). */
function parseNumber(value: string | undefined): number | null {
  if (!value) return null;
  if (value.includes('/')) {
    const [n, d] = value.split('/').map(Number);
    return d ? n / d : null;
  }
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

const trimNumber = (n: number, decimals: number) => String(Number(n.toFixed(decimals)));

export function formatShutterSeconds(seconds: number): string {
  if (seconds >= 1) return `${trimNumber(seconds, 1)}s`;
  return `1/${Math.round(1 / seconds)}s`;
}

/** "YYYY:MM:DD HH:MM:SS" → { date: "YYYY.MM.DD", time: "HH:MM", short: "DD.MM.YYYY" }. */
function parseExifDate(value: string | undefined) {
  const match = value?.match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2})/);
  if (!match) return null;
  const [, y, m, d, hh, mm] = match;
  return { date: `${y}.${m}.${d}`, time: `${hh}:${mm}`, short: `${d}.${m}.${y}` };
}

/** "Sony" + "Sony XQ-DQ54" → "Sony XQ-DQ54" (no repeated brand). */
function cameraName(make: string | undefined, model: string | undefined): string {
  const brand = make?.trim() ?? '';
  const name = model?.trim() ?? '';
  if (!name) return brand;
  if (!brand || name.toLowerCase().startsWith(brand.toLowerCase())) return name;
  return `${brand} ${name}`;
}

/** Frame text lines derived from a photo's EXIF; lines without data are empty. */
export function buildAutoFrameText(meta: PhotoMeta): FrameText {
  const focal35 = parseNumber(meta.FocalLengthIn35mmFilm);
  const focal = parseNumber(meta.FocalLength);
  const aperture = parseNumber(meta.FNumber);
  const shutter = parseNumber(meta.ExposureTime);
  const iso = parseNumber(meta.PhotographicSensitivity);
  const taken = parseExifDate(meta.DateTimeOriginal ?? meta.DateTime);

  const params = [
    focal35 ? `${Math.round(focal35)}mm` : focal ? `${trimNumber(focal, 1)}mm` : null,
    aperture ? `f/${trimNumber(aperture, 1)}` : null,
    shutter ? formatShutterSeconds(shutter) : null,
    iso ? `ISO${Math.round(iso)}` : null,
  ].filter(Boolean);

  const lens = meta.LensModel?.trim();
  const subtitle = [lens, taken ? `${taken.date} ${taken.time}` : null].filter(Boolean);

  return {
    title: cameraName(meta.Make, meta.Model),
    subtitle: subtitle.join('  ·  '),
    params: params.join('  '),
    caption: taken?.short ?? '',
  };
}

/** EXIF text with the user's edits on top (an edited empty line stays hidden). */
export function resolveFrameText(auto: FrameText, edits: Partial<FrameText>): FrameText {
  return { ...auto, ...edits };
}

/** Keeps only the lines that differ from the EXIF text, so the rest keeps following it. */
export function diffFrameText(auto: FrameText, text: FrameText): Partial<FrameText> {
  const edits: Partial<FrameText> = {};
  for (const key of Object.keys(text) as (keyof FrameText)[]) {
    if (text[key] !== auto[key]) edits[key] = text[key];
  }
  return edits;
}

export const EMPTY_FRAME_TEXT: FrameText = { title: '', subtitle: '', params: '', caption: '' };
