/**
 * @module app/viewport
 * Responsibility: compute the largest 16:9 view that fits the available space (MPG plan section 2).
 * Owns state: none.
 * Public API: fitViewport(availableWidth, availableHeight, aspectWidth, aspectHeight) -> { width, height }
 * Depends on: none
 */

/**
 * @returns {{ width: number, height: number }} Whole CSS pixels, never stretched (uniform scale).
 */
export function fitViewport(availableWidth, availableHeight, aspectWidth, aspectHeight) {
  const width = Math.max(0, availableWidth);
  const height = Math.max(0, availableHeight);
  const scale = Math.min(width / aspectWidth, height / aspectHeight);
  return {
    width: Math.floor(aspectWidth * scale),
    height: Math.floor(aspectHeight * scale),
  };
}
