/**
 * @module data/quality-presets
 * Responsibility: low / standard / high render quality presets of the 0096 slice. Pure data only.
 * Owns state: none.
 * Public API: QUALITY_PRESETS, DEFAULT_QUALITY
 * Depends on: none
 *
 * Presets change presentation only (internal render scale, animation frame rate, weather and hit
 * particles, lighting layer); they never change rule timing, hit ranges or damage.
 */

export const QUALITY_PRESETS = {
  low: { label: "低", renderScale: 1, animationFpsScale: 0.5, weatherParticles: 0, hitParticles: 4, lighting: false },
  standard: { label: "标准", renderScale: 2, animationFpsScale: 1, weatherParticles: 28, hitParticles: 10, lighting: true },
  high: { label: "高", renderScale: 3, animationFpsScale: 1, weatherParticles: 70, hitParticles: 18, lighting: true },
};

export const DEFAULT_QUALITY = "standard";
