import { AlphaType, ColorType, type SkImage } from '@shopify/react-native-skia';

export type AfPoint = {
  /** Normalized position (0..1) directly in the visible viewfinder box. */
  x: number;
  y: number;
};

/** Target short-edge width after integer box-averaging (suppresses 1px film grain). */
const TARGET_SHORT_EDGE = 300;
/**
 * Center-to-center spacing (dp) between adjacent AF grid squares.
 * With 12 dp squares, 15 dp pitch leaves a tight 3 dp Sony-style gap.
 */
const CELL_PITCH_DP = 15;
const MIN_COLS = 16;
const MAX_COLS = 28;
const MIN_ROWS = 10;
const MAX_ROWS = 36;
/** Keep squares clear of the viewfinder edges and bottom exposure strip. */
const MARGIN = 2;
const MARGIN_BOTTOM = 4;
const MAX_POINTS = 16;
/** Max grid radius from the sharpest cell so squares form one tight cluster. */
const CLUSTER_RADIUS = 3;
/** Neighboring cells scoring at least this fraction of the peak light up together. */
const PEAK_RATIO = 0.45;
/**
 * Per-pixel Modified Laplacian floor: rejects smooth bokeh ramps, soft background
 * textures, and residual film grain while passing crisp in-focus edges.
 */
const ML_THRESHOLD = 18;
/** Per-pixel 3×3 Sobel gradient floor: highlights coherent object contours over micro-texture. */
const SOBEL_THRESHOLD = 60;
/** Minimum cell RMS sharpness score to consider a region genuinely in focus. */
const MIN_SHARPNESS = 3.5;

const DX = [-1, 0, 1, -1, 1, -1, 0, 1];
const DY = [-1, -1, -1, 0, 0, 1, 1, 1];

/**
 * Finds the sharpest connected region on a CPU snapshot of the upright preview
 * (`skiaCamera.takeSnapshot()`), cropped to the exact `fit="cover"` region
 * currently visible in the viewfinder (`viewWidth × viewHeight`).
 *
 * Combines three signals on 2×2 box-averaged RGB/luma (~300px short edge):
 * 1. **Sharpness (RMS SML²)** — isolates truly in-focus pixels and rejects bokeh blur.
 * 2. **Object Contour Strength (3×3 Sobel)** — favors real object edges/corners/text
 *    over repetitive background micro-texture (e.g. wood grain, grass, carpet).
 * 3. **Foreground Object Saliency** — color/luma distinctness from the frame's outer
 *    border mean (dilated 1 cell so object boundaries inherit foreground saliency).
 */
export function detectSharpPoints(
  cpuSnapshot: SkImage,
  viewWidth: number,
  viewHeight: number,
): AfPoint[] {
  try {
    const imgW = cpuSnapshot.width();
    const imgH = cpuSnapshot.height();
    if (imgW <= 0 || imgH <= 0 || viewWidth <= 0 || viewHeight <= 0) return [];

    // Compute the exact source rectangle shown by `<Image fit="cover" />`.
    const coverScale = Math.max(viewWidth / imgW, viewHeight / imgH);
    const srcW = Math.min(imgW, Math.max(1, Math.round(viewWidth / coverScale)));
    const srcH = Math.min(imgH, Math.max(1, Math.round(viewHeight / coverScale)));
    const srcX = Math.max(0, Math.floor((imgW - srcW) / 2));
    const srcY = Math.max(0, Math.floor((imgH - srcH) / 2));

    const pixels = cpuSnapshot.readPixels(srcX, srcY, {
      width: srcW,
      height: srcH,
      colorType: ColorType.RGBA_8888,
      alphaType: AlphaType.Premul,
    });
    if (!pixels) return [];

    // Integer stride + 2×2 box average removes 1px film grain without aliasing blur.
    const step = Math.max(1, Math.floor(Math.min(srcW, srcH) / TARGET_SHORT_EDGE));
    const w = Math.floor(srcW / step);
    const h = Math.floor(srcH / step);
    if (w < MIN_COLS * 2 || h < MIN_ROWS * 2) return [];

    const size = w * h;
    const red = new Uint8Array(size);
    const green = new Uint8Array(size);
    const blue = new Uint8Array(size);
    const luma = new Uint8Array(size);
    const rowStride = srcW * 4;

    if (step >= 2) {
      for (let y = 0; y < h; y++) {
        const sy = y * step;
        const r0 = sy * rowStride;
        const r1 = (sy + 1) * rowStride;
        const outRow = y * w;
        for (let x = 0; x < w; x++) {
          const sx4 = x * step * 4;
          const p00 = r0 + sx4;
          const p01 = p00 + 4;
          const p10 = r1 + sx4;
          const p11 = p10 + 4;
          const rVal = (pixels[p00] + pixels[p01] + pixels[p10] + pixels[p11]) >> 2;
          const gVal = (pixels[p00 + 1] + pixels[p01 + 1] + pixels[p10 + 1] + pixels[p11 + 1]) >> 2;
          const bVal = (pixels[p00 + 2] + pixels[p01 + 2] + pixels[p10 + 2] + pixels[p11 + 2]) >> 2;
          const outIdx = outRow + x;
          red[outIdx] = rVal;
          green[outIdx] = gVal;
          blue[outIdx] = bVal;
          luma[outIdx] = (rVal + (gVal << 1) + bVal) >> 2;
        }
      }
    } else {
      for (let y = 0; y < h; y++) {
        const r0 = y * rowStride;
        const outRow = y * w;
        for (let x = 0; x < w; x++) {
          const p = r0 + (x << 2);
          const rVal = pixels[p];
          const gVal = pixels[p + 1];
          const bVal = pixels[p + 2];
          const outIdx = outRow + x;
          red[outIdx] = rVal;
          green[outIdx] = gVal;
          blue[outIdx] = bVal;
          luma[outIdx] = (rVal + (gVal << 1) + bVal) >> 2;
        }
      }
    }

    // Estimate background color from the outer ~8% border ring of the viewfinder.
    const borderX = Math.max(4, Math.floor(w / 12));
    const borderY = Math.max(4, Math.floor(h / 12));
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    let bgCount = 0;
    for (let y = 0; y < h; y++) {
      const isYBorder = y < borderY || y >= h - borderY;
      const rowOffset = y * w;
      if (isYBorder) {
        for (let x = 0; x < w; x++) {
          const idx = rowOffset + x;
          bgR += red[idx];
          bgG += green[idx];
          bgB += blue[idx];
          bgCount++;
        }
      } else {
        for (let x = 0; x < borderX; x++) {
          const idx = rowOffset + x;
          bgR += red[idx];
          bgG += green[idx];
          bgB += blue[idx];
          bgCount++;
        }
        for (let x = w - borderX; x < w; x++) {
          const idx = rowOffset + x;
          bgR += red[idx];
          bgG += green[idx];
          bgB += blue[idx];
          bgCount++;
        }
      }
    }
    if (bgCount > 0) {
      bgR /= bgCount;
      bgG /= bgCount;
      bgB /= bgCount;
    }

    const cols = Math.max(MIN_COLS, Math.min(MAX_COLS, Math.round(viewWidth / CELL_PITCH_DP)));
    const rows = Math.max(MIN_ROWS, Math.min(MAX_ROWS, Math.round(viewHeight / CELL_PITCH_DP)));
    const cellW = w / cols;
    const cellH = h / rows;
    const gridSize = cols * rows;
    const sharp = new Float32Array(gridSize);
    const edge = new Float32Array(gridSize);
    const sal = new Float32Array(gridSize);
    let maxEdge = 0;

    for (let row = MARGIN; row < rows - MARGIN_BOTTOM; row++) {
      const y0 = Math.max(1, Math.floor(row * cellH));
      const y1 = Math.min(h - 1, Math.floor((row + 1) * cellH));
      for (let col = MARGIN; col < cols - MARGIN; col++) {
        const x0 = Math.max(1, Math.floor(col * cellW));
        const x1 = Math.min(w - 1, Math.floor((col + 1) * cellW));
        let smlEnergy = 0;
        let sobelEnergy = 0;
        let salSum = 0;
        let count = 0;

        for (let y = y0; y < y1; y++) {
          const rowOffset = y * w;
          const prevRow = rowOffset - w;
          const nextRow = rowOffset + w;
          for (let x = x0; x < x1; x++) {
            const idx = rowOffset + x;
            const c = luma[idx];
            const c2 = c << 1;

            // 1. Sharpness (Modified Laplacian)
            let mlX = c2 - luma[idx - 1] - luma[idx + 1];
            if (mlX < 0) mlX = -mlX;
            let mlY = c2 - luma[prevRow + x] - luma[nextRow + x];
            if (mlY < 0) mlY = -mlY;
            const ml = mlX + mlY;
            if (ml > ML_THRESHOLD) {
              const excess = ml - ML_THRESHOLD;
              smlEnergy += excess * excess;
            }

            // 2. Coherent object edge (3×3 Sobel gradient magnitude)
            const tl = luma[prevRow + x - 1];
            const tc = luma[prevRow + x];
            const tr = luma[prevRow + x + 1];
            const mlPx = luma[idx - 1];
            const mrPx = luma[idx + 1];
            const bl = luma[nextRow + x - 1];
            const bc = luma[nextRow + x];
            const br = luma[nextRow + x + 1];
            let gx = tr + (mrPx << 1) + br - (tl + (mlPx << 1) + bl);
            if (gx < 0) gx = -gx;
            let gy = bl + (bc << 1) + br - (tl + (tc << 1) + tr);
            if (gy < 0) gy = -gy;
            const gmag = gx + gy;
            if (gmag > SOBEL_THRESHOLD) {
              sobelEnergy += gmag - SOBEL_THRESHOLD;
            }

            // 3. Foreground saliency (color distance from border background)
            let dr = red[idx] - bgR;
            if (dr < 0) dr = -dr;
            let dg = green[idx] - bgG;
            if (dg < 0) dg = -dg;
            let db = blue[idx] - bgB;
            if (db < 0) db = -db;
            salSum += dr + dg + db;
            count++;
          }
        }

        if (count > 0) {
          const cellIdx = row * cols + col;
          sharp[cellIdx] = Math.sqrt(smlEnergy / count);
          const eVal = sobelEnergy / count;
          edge[cellIdx] = eVal;
          if (eVal > maxEdge) maxEdge = eVal;
          sal[cellIdx] = salSum / count;
        }
      }
    }

    // Dilate saliency by 1 cell so object boundary edges inherit foreground saliency.
    const salDilated = new Float32Array(gridSize);
    let maxSal = 0;
    for (let row = MARGIN; row < rows - MARGIN_BOTTOM; row++) {
      for (let col = MARGIN; col < cols - MARGIN; col++) {
        let m = sal[row * cols + col];
        for (let dy = -1; dy <= 1; dy++) {
          const nr = row + dy;
          if (nr < 0 || nr >= rows) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nc = col + dx;
            if (nc < 0 || nc >= cols) continue;
            const v = sal[nr * cols + nc];
            if (v > m) m = v;
          }
        }
        salDilated[row * cols + col] = m;
        if (m > maxSal) maxSal = m;
      }
    }

    const edgeNormDiv = maxEdge > 0 ? maxEdge : 1;
    const salNormDiv = maxSal > 0 ? maxSal : 1;
    const scores = new Float32Array(gridSize);
    let maxScore = 0;
    let peakCol = -1;
    let peakRow = -1;

    for (let row = MARGIN; row < rows - MARGIN_BOTTOM; row++) {
      for (let col = MARGIN; col < cols - MARGIN; col++) {
        const idx = row * cols + col;
        const s = sharp[idx];
        if (s < MIN_SHARPNESS) continue;
        const eNorm = edge[idx] / edgeNormDiv;
        const sNorm = salDilated[idx] / salNormDiv;
        const score = s * (0.25 + 0.75 * eNorm) * (0.2 + 0.8 * sNorm);
        scores[idx] = score;
        if (score > maxScore) {
          maxScore = score;
          peakCol = col;
          peakRow = row;
        }
      }
    }

    if (maxScore <= 0 || peakCol < 0) return [];

    // 8-connected BFS around the peak cell to capture the full in-focus cluster.
    const threshold = maxScore * PEAK_RATIO;
    const visited = new Uint8Array(gridSize);
    const queue: number[] = [peakCol, peakRow];
    visited[peakRow * cols + peakCol] = 1;
    const picked: AfPoint[] = [];

    for (let head = 0; head < queue.length && picked.length < MAX_POINTS; head += 2) {
      const c = queue[head];
      const r = queue[head + 1];
      picked.push({ x: (c + 0.5) / cols, y: (r + 0.5) / rows });

      for (let n = 0; n < 8; n++) {
        const nc = c + DX[n];
        const nr = r + DY[n];
        if (nc < MARGIN || nc >= cols - MARGIN || nr < MARGIN || nr >= rows - MARGIN_BOTTOM) continue;
        if (Math.abs(nc - peakCol) > CLUSTER_RADIUS || Math.abs(nr - peakRow) > CLUSTER_RADIUS) continue;
        const idx = nr * cols + nc;
        if (visited[idx] || scores[idx] < threshold) continue;
        visited[idx] = 1;
        queue.push(nc, nr);
      }
    }

    return picked;
  } catch {
    return [];
  }
}
