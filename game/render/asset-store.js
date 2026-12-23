/**
 * @module render/asset-store
 * Responsibility: load the pictures listed in data/assets and choose and draw their frames (0128).
 * Owns state: the image elements (presentation only).
 * Public API: createAssetStore(canvas, assets, options) -> { get(id) }, pickClip(asset, actions, facing),
 *   pickFrame(clip, now, progress), drawFrame(context, picture, frame, x, y)
 * Depends on: core/logger
 *
 * A "picture" is { asset, image }: an entry of data/assets with its loaded image.
 */

import { createLogger } from "../core/logger.js";

const log = createLogger("render/asset-store");
/** Not made yet, or not accepted: seen only in the preview, in whatever size it was made. */
const PLANNED = "planned";

/**
 * @param {HTMLCanvasElement} canvas
 * @param {Record<string, object>} assets Entries of data/assets by id.
 * @param {{ preview?: boolean }} [options] preview: also load the planned pictures, which may not be there yet.
 */
export function createAssetStore(canvas, assets, { preview = false } = {}) {
  const pictures = new Map(Object.values(assets).filter(({ quality }) => preview || quality !== PLANNED).map((asset) => [asset.id, { asset, image: loadImage(canvas, asset) }]));
  return Object.freeze({
    /** The picture, or null while it is not usable: the caller then draws the greybox. */
    get(id) {
      const picture = pictures.get(id);
      const { asset, image } = picture ?? {};
      const ready = image?.complete === true && isLargeEnough(image, asset);
      return ready ? picture : null;
    },
  });
}

/**
 * The clip for the first of the wanted actions the picture has; otherwise standing still.
 * @param {object} asset
 * @param {string[]} actions In order of preference.
 * @param {string} facing
 * @returns {{ frames: number[][], frameMs?: number, directed: boolean }} directed: drawn for this facing.
 */
export function pickClip(asset, actions, facing) {
  for (const action of [...actions, "idle"]) {
    const own = asset.clips[`${action}.${facing}`];
    if (own) return { ...own, directed: true };
    if (asset.clips[action]) return { ...asset.clips[action], directed: false };
  }
  return { ...asset.clips["idle.south"], directed: false };
}

/**
 * @param {{ frames: number[][], frameMs?: number }} clip
 * @param {number} now Milliseconds.
 * @param {number} [progress] 0..1 through the action, for clips that play once.
 * @returns {number[]} [column, row]
 */
export function pickFrame({ frames, frameMs }, now, progress = 0) {
  const index = frameMs ? Math.floor(now / frameMs) % frames.length : Math.min(frames.length - 1, Math.floor(progress * frames.length));
  return frames[index];
}

/** Draw one cell in the picture's display size, with its top left corner at x, y. */
export function drawFrame(context, { asset, image }, [column, row], x, y) {
  const [width, height] = asset.cell;
  context.drawImage(image, column * width, row * height, width, height, x, y, asset.draw.width, asset.draw.height);
}

/** A smaller file than listed would lose cells. */
function isLargeEnough(image, asset) {
  if (asset.quality === PLANNED && asset.type === "scene") return image.naturalWidth > 0;
  return image.naturalWidth >= asset.width && image.naturalHeight >= asset.height;
}

/** The game goes on without the picture, so the log is the only place that tells why it is missing. */
function loadImage(canvas, asset) {
  const { id: assetId, file } = asset;
  try {
    const image = canvas.ownerDocument?.createElement?.("img");
    if (!image) return null;
    image.decoding = "async";
    image.addEventListener("error", () => {
      // Most planned pictures are not made yet; that is no failure.
      if (asset.quality === PLANNED) log.info("asset.planned.missing", { assetId, file });
      else log.warn("asset.load.failed", { assetId, file });
    });
    image.addEventListener("load", () => {
      if (!isLargeEnough(image, asset)) log.warn("asset.size.wrong", { assetId, file, width: image.naturalWidth, height: image.naturalHeight });
    });
    // A picture just replaced must be seen at the next reload.
    const fresh = asset.quality === PLANNED ? `?made=${Date.now()}` : "";
    image.src = new URL(`./${file}${fresh}`, canvas.ownerDocument.baseURI).href;
    return image;
  } catch (error) {
    log.warn("asset.load.failed", { assetId, file }, error);
    return null;
  }
}
