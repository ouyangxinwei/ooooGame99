/**
 * @module runtime/manifest-overlay
 * Responsibility: merge an art-review overlay (e.g. data/art-samples-p0) over the base manifest without
 *   touching either input, and apply a draw-height size preset to the overlaid actors.
 * Owns state: none (pure; returns a new manifest object).
 * Public API: applyManifestOverlay(base, overlay, sizePreset)
 * Depends on: none
 *
 * Rules never see the manifest, so swapping art this way cannot change movement or combat.
 */

/**
 * @param {object} base Manifest (e.g. SLICE_MANIFEST).
 * @param {{ assets?: object, actors?: object, scenes?: object }} overlay Assets replaced by ID; actors
 *   and scenes replaced whole by key.
 * @param {Record<string, number>|null} [sizePreset] actorKey -> draw height (world px) for every clip.
 * @returns {object} New manifest.
 * @throws {Error} When the overlay replaces an actor the base does not have, or a preset names an
 *   actor that the result does not have (a data bug).
 */
export function applyManifestOverlay(base, overlay, sizePreset = null) {
  const merged = structuredClone(base);
  Object.assign(merged.assets, structuredClone(overlay.assets ?? {}));
  for (const [key, actor] of Object.entries(overlay.actors ?? {})) {
    if (!merged.actors[key]) throw new Error(`Overlay replaces unknown actor: ${key}`);
    merged.actors[key] = structuredClone(actor);
  }
  Object.assign(merged.scenes, structuredClone(overlay.scenes ?? {}));
  for (const [key, height] of Object.entries(sizePreset ?? {})) {
    const actor = merged.actors[key];
    if (!actor) throw new Error(`Size preset names unknown actor: ${key}`);
    for (const action of Object.values(actor.actions)) {
      for (const [facing, clip] of Object.entries(action)) {
        if (facing !== "fallbackAction" && clip && typeof clip.assetId === "string") clip.drawHeight = height;
      }
    }
  }
  return merged;
}
