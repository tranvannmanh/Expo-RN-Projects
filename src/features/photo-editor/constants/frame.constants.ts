import type {
  FrameCanvas,
  FrameSettings,
  FrameStyle,
  FrameTextKey,
  FrameTone,
} from '../types/editor.types';

export const DEFAULT_FRAME: FrameSettings = {
  style: 'none',
  tone: 'white',
  thickness: 4,
  showInfo: true,
  canvas: 'fit',
  text: {},
};

export const FRAME_STYLES: { id: FrameStyle; label: string }[] = [
  { id: 'none', label: 'Không' },
  { id: 'info', label: 'Thông số' },
  { id: 'border', label: 'Viền' },
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'film', label: 'Phim' },
  { id: 'blur', label: 'Nền mờ' },
];

export const FRAME_TONES: { id: FrameTone; label: string }[] = [
  { id: 'white', label: 'Trắng' },
  { id: 'black', label: 'Đen' },
];

/** width / height of the framed image; null hugs the photo. */
export const FRAME_CANVASES: { id: FrameCanvas; label: string; ratio: number | null }[] = [
  { id: 'fit', label: 'Vừa ảnh', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
];

/** Styles whose framed image can take a fixed shape (others have their own proportions). */
export const FRAME_CANVAS_STYLES: FrameStyle[] = ['border', 'blur'];

/** Border width slider, percent of the photo's short edge. */
export const FRAME_THICKNESS = { min: 0, max: 20, step: 0.5, decimals: 1 } as const;

export const FRAME_TEXT_FIELDS: { key: FrameTextKey; label: string }[] = [
  { key: 'title', label: 'Máy ảnh' },
  { key: 'subtitle', label: 'Dòng phụ (ngày, ống kính)' },
  { key: 'params', label: 'Thông số' },
  { key: 'caption', label: 'Ghi chú (Polaroid)' },
];

export type FramePalette = {
  /** Border / paper colour. */
  paper: string;
  text: string;
  muted: string;
  divider: string;
  /** Film base, perforations and edge print. */
  film: string;
  filmHole: string;
  filmText: string;
  /** Wash over the blurred background (keeps the text readable). */
  tint: string;
  shadow: string;
};

export const FRAME_PALETTES: Record<FrameTone, FramePalette> = {
  white: {
    paper: '#FFFFFF',
    text: '#1C1C1E',
    muted: '#8E8E93',
    divider: '#D1D1D6',
    film: '#EEE7D8',
    filmHole: '#1C1C1E',
    filmText: '#B4561C',
    tint: 'rgba(255, 255, 255, 0.35)',
    shadow: 'rgba(0, 0, 0, 0.30)',
  },
  black: {
    paper: '#0E0E0F',
    text: '#F2F2F7',
    muted: '#98989F',
    divider: '#3A3A3C',
    film: '#151413',
    filmHole: '#ECECEC',
    filmText: '#F0A23C',
    tint: 'rgba(0, 0, 0, 0.40)',
    shadow: 'rgba(0, 0, 0, 0.55)',
  },
};

/** Android system font families used on frames. */
export const FRAME_FONTS = {
  sans: 'sans-serif',
  condensed: 'sans-serif-condensed',
  mono: 'monospace',
  hand: 'cursive',
} as const;

/** Frame number printed on the film edge. */
export const FILM_FRAME_NUMBER = '24';
/** Edge print when no film simulation is selected. */
export const FILM_EDGE_FALLBACK = 'FILM 400';
