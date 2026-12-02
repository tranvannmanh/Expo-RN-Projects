import type { SymbolViewProps } from 'expo-symbols';

export type AdjustmentKey =
  | 'exposure'
  | 'brightness'
  | 'contrast'
  | 'highlights'
  | 'shadows'
  | 'whites'
  | 'blacks'
  | 'temperature'
  | 'tint'
  | 'saturation'
  | 'vibrance'
  | 'sharpen'
  | 'clarity'
  | 'fade'
  | 'vignette'
  | 'grain'
  | 'grainSize'
  | 'filmStrength'
  | 'lensAmount'
  | 'filterAmount';

export type Adjustments = Record<AdjustmentKey, number>;

export type AdjustmentGroupId = 'light' | 'color' | 'detail' | 'effects';

export type AdjustmentDefinition = {
  key: AdjustmentKey;
  label: string;
  min: number;
  max: number;
  defaultValue: number;
  step: number;
  decimals: number;
};

export type AdjustmentGroup = {
  id: AdjustmentGroupId;
  label: string;
  items: AdjustmentDefinition[];
};

/** A control point of a tone curve, both axes normalized to 0..1. */
export type CurvePoint = { x: number; y: number };

export type CurveChannel = 'rgb' | 'r' | 'g' | 'b';

export type CurveSet = Record<CurveChannel, CurvePoint[]>;

export type Vec3 = [number, number, number];

export type FilmPreset = {
  id: string;
  name: string;
  /** Rows of a 3x3 channel mixer applied before the film tone curve. */
  matrix: [Vec3, Vec3, Vec3];
  curves: CurveSet;
  /** Additive color pushed into shadows / highlights (split toning). */
  shadowTint: Vec3;
  highlightTint: Vec3;
  /** 1 = unchanged, 0 = monochrome. */
  saturation: number;
};

/** Normalized crop rectangle in the oriented + straightened frame. */
export type CropRect = { x: number; y: number; width: number; height: number };

export type Rotation = 0 | 1 | 2 | 3;

export type Geometry = {
  /** Quarter turns clockwise. */
  rotation: Rotation;
  flipH: boolean;
  flipV: boolean;
  /** Fine rotation in degrees, -45..45. */
  straighten: number;
  crop: CropRect;
};

/** Optical lens simulations (distortion, blur, aberration). */
export type LensEffectId =
  | 'none'
  | 'fisheye'
  | 'circular'
  | 'tiltShift'
  | 'zoomBurst'
  | 'vintage'
  | 'toy'
  | 'anamorphic';

/** Light filters screwed in front of the lens (glow, flare, leaks). */
export type LightFilterId = 'none' | 'proMist' | 'halation' | 'prism' | 'lightLeak';

export type EffectSelection = {
  lens: LensEffectId;
  filter: LightFilterId;
};

export type EffectOption<T extends string> = {
  id: T;
  label: string;
  /** Effect index understood by the shader (0 = off). */
  mode: number;
};

/** Outline of the out-of-focus highlights (the lens aperture). */
export type BokehShape = 'circle' | 'hexagon';

/**
 * Shallow depth of field: everything outside a round focus area is blurred
 * like an out-of-focus lens, bright points turning into aperture-shaped discs.
 */
export type BokehSettings = {
  enabled: boolean;
  shape: BokehShape;
  /** Focus point, normalized to the output frame (0..1). */
  x: number;
  y: number;
  /** Blur strength, 0..100. */
  blur: number;
  /** Size of the sharp area, 0..100. */
  focus: number;
  /** How strongly highlights bloom into discs, 0..100. */
  highlights: number;
};

export type BokehAmountKey = 'blur' | 'focus' | 'highlights';

/** Border styles drawn around the exported photo. */
export type FrameStyle = 'none' | 'info' | 'border' | 'polaroid' | 'film' | 'blur';

export type FrameTone = 'white' | 'black';

/** Shape of the whole framed image; `fit` hugs the photo. */
export type FrameCanvas = 'fit' | '1:1' | '4:5' | '9:16';

/** Text lines a frame can show (camera, date / lens, exposure, handwritten note). */
export type FrameTextKey = 'title' | 'subtitle' | 'params' | 'caption';

export type FrameText = Record<FrameTextKey, string>;

export type FrameSettings = {
  style: FrameStyle;
  tone: FrameTone;
  /** Border width, percent of the photo's short edge. */
  thickness: number;
  /** Shows the camera / exposure lines. */
  showInfo: boolean;
  canvas: FrameCanvas;
  /** User edits of the text lines; a missing key follows the photo's EXIF. */
  text: Partial<FrameText>;
};

/** Selected EXIF tags of a photo (ExifInterface tag name → value). */
export type PhotoMeta = Record<string, string>;

export type EditRecipe = {
  adjustments: Adjustments;
  filmId: string;
  effects: EffectSelection;
  curves: CurveSet;
  geometry: Geometry;
  bokeh: BokehSettings;
  frame: FrameSettings;
};

export type SourcePhoto = {
  uri: string;
  width: number;
  height: number;
};

export type EditorTool = 'film' | 'effects' | 'bokeh' | 'adjust' | 'curve' | 'crop' | 'frame';

export type AspectRatioOption = {
  id: string;
  label: string;
  /** width / height; null = free. 0 = original aspect. */
  ratio: number | null;
};

export type ExportSize = 'original' | 'large' | 'medium';

export type ExportSettings = {
  size: ExportSize;
  quality: number;
};

export type Size = { width: number; height: number };

/** Uniform block consumed by the photo shader. Keys must match the SkSL source. */
export type PhotoUniforms = {
  outSize: [number, number];
  bypass: number;
  exposure: number;
  brightness: number;
  contrast: number;
  highlights: number;
  shadows: number;
  whites: number;
  blacks: number;
  temperature: number;
  tint: number;
  saturation: number;
  vibrance: number;
  sharpen: number;
  clarity: number;
  needLocal: number;
  detailScale: number;
  fade: number;
  vignette: number;
  grain: number;
  grainSize: number;
  filmR: Vec3;
  filmG: Vec3;
  filmB: Vec3;
  shadowTint: Vec3;
  highlightTint: Vec3;
  filmSat: number;
  filmStrength: number;
  userCurve: number;
  lensMode: number;
  lensAmount: number;
  filterMode: number;
  filterAmount: number;
  /** Largest blur radius, fraction of the long edge (0 = bokeh off). */
  bokehAmount: number;
  /** Focus point, normalized to the output frame. */
  bokehCenter: [number, number];
  /** Radius of the sharp area, fraction of the short edge. */
  bokehFocus: number;
  bokehHighlights: number;
  /** 0 = round, 1 = hexagonal aperture. */
  bokehShape: number;
};

/** Material Symbols name accepted by expo-symbols on Android. */
export type AndroidIcon = NonNullable<
  Extract<SymbolViewProps['name'], { android?: unknown }>['android']
>;
