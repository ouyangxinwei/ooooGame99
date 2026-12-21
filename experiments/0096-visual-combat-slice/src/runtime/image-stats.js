/**
 * @module runtime/image-stats
 * Responsibility: measure delivered art from decoded RGBA pixels: alpha coverage, opaque bounding box,
 *   chroma-key (magenta) fringe, pixel-grid regularity and the feet baseline of a cutout.
 * Owns state: none (pure functions over { width, height, data } as produced by canvas getImageData).
 * Public API: alphaStats(image), chromaFringe(image), gridRegularity(image, axis), feetBaseline(image, band)
 * Depends on: none
 *
 * Used by the art review page and Node tests; numbers are evidence for the art check, never game rules.
 */

/**
 * @param {{ width: number, height: number, data: Uint8ClampedArray|Uint8Array }} image
 * @returns {{ transparentRatio: number, partialRatio: number, opaqueRatio: number,
 *   bbox: null|{ x: number, y: number, w: number, h: number } }}
 */
export function alphaStats({ width, height, data }) {
  let transparent = 0;
  let partial = 0;
  let opaque = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const a = data[(y * width + x) * 4 + 3];
      if (a === 0) {
        transparent += 1;
        continue;
      }
      if (a === 255) opaque += 1;
      else partial += 1;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const total = width * height;
  return {
    transparentRatio: transparent / total,
    partialRatio: partial / total,
    opaqueRatio: opaque / total,
    bbox: maxX < 0 ? null : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 },
  };
}

/** A visible pixel whose colour is a strong magenta (typical chroma-key residue). */
export function isMagentaLike(r, g, b) {
  return r > 150 && b > 150 && g < 110;
}

/**
 * Count magenta-like visible pixels, split into those touching (near-)transparency and interior ones.
 * Fringe concentrated on the edge means a chroma-key cutout left a halo.
 * @returns {{ edge: number, interior: number }}
 */
export function chromaFringe({ width, height, data }) {
  let edge = 0;
  let interior = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      if (data[i + 3] === 0 || !isMagentaLike(data[i], data[i + 1], data[i + 2])) continue;
      const touchesClear = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) return true;
        return data[(ny * width + nx) * 4 + 3] < 64;
      });
      if (touchesClear) edge += 1;
      else interior += 1;
    }
  }
  return { edge, interior };
}

/**
 * How well colour edges along one axis line up on a fixed grid. For each candidate period s, edges are
 * binned by position mod s; score = (largest bin share) * s. Art drawn on an s-pixel grid scores close
 * to s for that period; resampled or AI-generated "pixel style" images stay near 1 for every period.
 * @param {{ width: number, height: number, data: Uint8ClampedArray|Uint8Array }} image
 * @param {"x"|"y"} axis
 * @param {{ minPeriod?: number, maxPeriod?: number, threshold?: number, lineStep?: number }} [options]
 * @returns {{ edges: number, best: Array<{ period: number, score: number }> }} Best 3 periods.
 */
export function gridRegularity({ width, height, data }, axis, { minPeriod = 2, maxPeriod = 32, threshold = 60, lineStep = 1 } = {}) {
  const bins = new Map();
  for (let s = minPeriod; s <= maxPeriod; s += 1) bins.set(s, new Array(s).fill(0));
  let edges = 0;
  const lines = axis === "x" ? height : width;
  const length = axis === "x" ? width : height;
  for (let l = 0; l < lines; l += lineStep) {
    for (let p = 1; p < length; p += 1) {
      const i = axis === "x" ? (l * width + p) * 4 : (p * width + l) * 4;
      const j = axis === "x" ? i - 4 : i - width * 4;
      if (data[i + 3] < 200 || data[j + 3] < 200) continue;
      const diff = Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2]);
      if (diff < threshold) continue;
      edges += 1;
      for (const [s, counts] of bins) counts[p % s] += 1;
    }
  }
  const best = [...bins]
    .map(([period, counts]) => ({ period, score: edges === 0 ? 0 : (Math.max(...counts) / edges) * period }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  return { edges, best };
}

/**
 * Feet baseline of a cutout: the lowest visible row, and the horizontal centre of the visible pixels
 * in the band just above it (feet/base), as a suggested anchor.
 * @param {{ width: number, height: number, data: Uint8ClampedArray|Uint8Array }} image
 * @param {number} [band=40] Rows above the lowest visible row that count as "feet".
 * @returns {null|{ baselineY: number, centerX: number, minX: number, maxX: number }}
 */
export function feetBaseline({ width, height, data }, band = 40) {
  let baselineY = -1;
  for (let y = height - 1; y >= 0 && baselineY < 0; y -= 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 128) {
        baselineY = y;
        break;
      }
    }
  }
  if (baselineY < 0) return null;
  let sum = 0;
  let count = 0;
  let minX = Infinity;
  let maxX = -1;
  for (let y = Math.max(0, baselineY - band); y <= baselineY; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] <= 128) continue;
      sum += x;
      count += 1;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
  }
  return { baselineY, centerX: Math.round(sum / count), minX, maxX };
}
