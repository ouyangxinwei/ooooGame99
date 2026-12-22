/**
 * @module render/asset-store
 * Responsibility: load the pictures listed in data/assets and choose and draw their frames (0128).
 * Owns state: the image elements (presentation only).
 * Public API: createAssetStore(canvas, assets) -> { get(id) }, pickClip(asset, actions, facing),
 *   pickFrame(clip, now, progress), drawFrame(context, picture, frame, x, y)
 * Depends on: none
 *
 * A "picture" is { asset, image }: an entry of data/assets with its loaded image.
 */

/**
 * @param {HTMLCanvasElement} canvas
 * @param {Record<string, object>} assets Entries of data/assets by id.
 */
export function createAssetStore(canvas, assets) {
  const pictures = new Map(Object.values(assets).map((asset) => [asset.id, { asset, image: loadImage(canvas, asset.file) }]));
  return Object.freeze({
    /** The picture, or null while it is not usable: the caller then draws the greybox. */
    get(id) {
      const picture = pictures.get(id);
      const { asset, image } = picture ?? {};
      // A smaller file than listed would lose cells.
      const ready = image?.complete === true && image.naturalWidth >= asset.width && image.naturalHeight >= asset.height;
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

function loadImage(canvas, file) {
  try {
    const image = canvas.ownerDocument?.createElement?.("img");
    if (!image) return null;
    image.decoding = "async";
    image.src = new URL(`./${file}`, canvas.ownerDocument.baseURI).href;
    return image;
  } catch {
    return null;
  }
}
