/**
 * @module runtime/asset-catalog
 * Responsibility: resolve asset IDs to files through the manifest, load images once, cache them, share
 *   concurrent loads, substitute a visible placeholder for a failed required asset, skip a failed
 *   optional asset, and release assets a new scene no longer references.
 * Owns state: the image cache of one catalog instance (runtime only; never game state).
 * Public API: assetIdsForScene(manifest, sceneId), requiredAssetSize(manifest, assetId),
 *   createAssetCatalog({ manifest, baseUrl, loadImage, makePlaceholder, logger })
 *   -> { ensure(ids), get(id), release(keepIds), stats() }
 * Depends on: none (image loading and placeholder drawing are injected, so Node tests use fakes)
 *
 * Never decides combat or movement: rules do not import this module.
 */

/** Asset entry status as reported by get(). */
export const ASSET_STATUS = Object.freeze({
  READY: "ready",
  PLACEHOLDER: "placeholder",
  MISSING_OPTIONAL: "missing-optional",
  LOADING: "loading",
  UNLOADED: "unloaded",
});

/**
 * Every asset ID a scene needs: background, lighting, all clips of its actors and its effects.
 * @param {object} manifest
 * @param {string} sceneId
 * @returns {string[]} Sorted, unique asset IDs.
 * @throws {Error} When the scene is not in the manifest.
 */
export function assetIdsForScene(manifest, sceneId) {
  const scene = manifest.scenes[sceneId];
  if (!scene) {
    throw new Error(`Unknown scene in manifest: ${sceneId}`);
  }
  const ids = new Set();
  if (scene.background) ids.add(scene.background);
  if (scene.lighting) ids.add(scene.lighting);
  for (const actorKey of scene.actors) {
    for (const clip of clipsOfActor(manifest, actorKey)) ids.add(clip.assetId);
  }
  for (const effectKey of scene.effects ?? []) {
    ids.add(manifest.effects[effectKey].clip.assetId);
  }
  return [...ids].sort();
}

/**
 * The smallest image size that holds every clip frame using this asset, or the declared width/height.
 * Used to draw a placeholder of the right size so a missing sheet still animates frame by frame.
 * @returns {{ width: number, height: number }|null} Null when nothing declares a size.
 */
export function requiredAssetSize(manifest, assetId) {
  const entry = manifest.assets[assetId];
  if (entry && Number.isFinite(entry.width) && Number.isFinite(entry.height)) {
    return { width: entry.width, height: entry.height };
  }
  let width = 0;
  let height = 0;
  const allClips = [
    ...Object.keys(manifest.actors).flatMap((key) => clipsOfActor(manifest, key)),
    ...Object.values(manifest.effects).map((effect) => effect.clip),
  ];
  for (const clip of allClips) {
    if (clip.assetId !== assetId) continue;
    for (const frame of clipFrameRects(clip)) {
      width = Math.max(width, frame.x + frame.w);
      height = Math.max(height, frame.y + frame.h);
    }
  }
  return width > 0 && height > 0 ? { width, height } : null;
}

/**
 * @param {{ manifest: object, baseUrl: string, loadImage: (url: string) => Promise<object>,
 *   makePlaceholder: (assetId: string, size: {width:number,height:number}|null) => object,
 *   logger: { info: Function, warn: Function } }} options
 */
export function createAssetCatalog({ manifest, baseUrl, loadImage, makePlaceholder, logger }) {
  /** @type {Map<string, { status: string, image: object|null, promise: Promise<void>|null }>} */
  const entries = new Map();
  const counters = { loads: 0, failures: 0, reused: 0 };

  function startLoad(assetId) {
    const asset = manifest.assets[assetId];
    const entry = { status: ASSET_STATUS.LOADING, image: null, promise: null };
    entries.set(assetId, entry);
    counters.loads += 1;
    entry.promise = loadImage(baseUrl + asset.src).then(
      (image) => {
        entry.status = ASSET_STATUS.READY;
        entry.image = image;
      },
      (error) => {
        counters.failures += 1;
        if (asset.optional) {
          entry.status = ASSET_STATUS.MISSING_OPTIONAL;
          logger.info("asset.optional.missing", { assetId, src: asset.src });
          return;
        }
        entry.status = ASSET_STATUS.PLACEHOLDER;
        entry.image = makePlaceholder(assetId, requiredAssetSize(manifest, assetId));
        logger.warn("asset.load.failed", { assetId, src: asset.src, fallback: "placeholder" }, error);
      },
    );
    return entry.promise;
  }

  return {
    /**
     * Load every listed asset that is not cached yet; cached ones are reused, in-flight ones shared.
     * Never rejects for a failed file: that asset becomes a placeholder (or missing-optional).
     * @param {string[]} ids
     * @returns {Promise<{ requested: number, newlyLoaded: string[], reused: string[], failed: string[] }>}
     * @throws {Error} Synchronously, for an asset ID that is not in the manifest (a data bug).
     */
    async ensure(ids) {
      for (const id of ids) {
        if (!manifest.assets[id]) throw new Error(`Unknown asset ID: ${id}`);
      }
      const newlyLoaded = [];
      const reused = [];
      const pending = [];
      for (const id of ids) {
        const existing = entries.get(id);
        if (existing) {
          reused.push(id);
          counters.reused += 1;
          if (existing.promise) pending.push(existing.promise);
          continue;
        }
        newlyLoaded.push(id);
        pending.push(startLoad(id));
      }
      await Promise.all(pending);
      const failed = ids.filter((id) => {
        const status = entries.get(id).status;
        return status === ASSET_STATUS.PLACEHOLDER || status === ASSET_STATUS.MISSING_OPTIONAL;
      });
      return { requested: ids.length, newlyLoaded, reused, failed };
    },

    /**
     * @param {string} assetId
     * @returns {{ status: string, image: object|null }}
     */
    get(assetId) {
      const entry = entries.get(assetId);
      return entry ? { status: entry.status, image: entry.image } : { status: ASSET_STATUS.UNLOADED, image: null };
    },

    /**
     * Drop cached assets that are not in keepIds and not still loading.
     * @param {string[]} keepIds
     * @returns {string[]} Released IDs.
     */
    release(keepIds) {
      const keep = new Set(keepIds);
      const released = [];
      for (const [id, entry] of entries) {
        if (keep.has(id) || entry.status === ASSET_STATUS.LOADING) continue;
        entries.delete(id);
        released.push(id);
      }
      return released;
    },

    /** @returns {{ cached: number, loads: number, failures: number, reused: number, placeholders: string[] }} */
    stats() {
      const placeholders = [...entries].filter(([, e]) => e.status === ASSET_STATUS.PLACEHOLDER).map(([id]) => id);
      return { cached: entries.size, ...counters, placeholders };
    },
  };
}

function clipsOfActor(manifest, actorKey) {
  const actor = manifest.actors[actorKey];
  if (!actor) {
    throw new Error(`Unknown actor in manifest: ${actorKey}`);
  }
  const clips = [];
  for (const action of Object.values(actor.actions)) {
    for (const [key, value] of Object.entries(action)) {
      if (key === "fallbackAction") continue;
      if (value && typeof value.assetId === "string") clips.push(value);
    }
  }
  return clips;
}

/**
 * Frame rectangles of a clip: an explicit `frames` list, or frameCount frames in a row from origin.
 * @param {object} clip
 * @returns {Array<{x:number,y:number,w:number,h:number}>}
 */
export function clipFrameRects(clip) {
  if (Array.isArray(clip.frames)) {
    return clip.frames.map((f) => ({ x: f.x, y: f.y, w: f.w, h: f.h }));
  }
  const originX = clip.originX ?? 0;
  const originY = clip.originY ?? 0;
  const rects = [];
  for (let i = 0; i < clip.frameCount; i += 1) {
    rects.push({ x: originX + i * clip.frameWidth, y: originY, w: clip.frameWidth, h: clip.frameHeight });
  }
  return rects;
}
