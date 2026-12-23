/**
 * @module render/picture-changes
 * Responsibility: what changes with the story, drawn by the program on top of the background picture of a ruin or of
 *   open land (0211): water, gates, covers. The picture itself shows only what always stays.
 * Owns state: none.
 * Public API: drawPictureChanges(context, options); isChanging(item)
 * Depends on: none
 */

/** Always there, but people, moving, or too open (single leaves) to be copied from the picture as a rectangle. */
const MOVING = new Set(["water", "basinWater", "poolWater", "gaugeWater", "puddle", "intake", "meetingPool", "sprouts", "sittingPeople"]);
/** Round things: only the ellipse inside their rectangle is theirs. */
const ROUND = new Set(["wornSteps"]);

/** Whether the program draws this decor item or obstacle itself on top of the picture. */
export const isChanging = ({ kind, look, showWhenFlag, hideWhenFlag, openWhenFlag }) => MOVING.has(look ?? kind) || (showWhenFlag ?? hideWhenFlag ?? openWhenFlag) !== undefined;
const meets = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Goes through the area in the order it is drawn without a picture. Something fixed that lies over a changing thing,
 * such as a bridge over water, is copied from the picture again.
 * @param {CanvasRenderingContext2D} context Already scaled to logical units.
 * @param {{ picture: { image: object }, area: object, drawItem: (item: object) => boolean,
 *   drawObstacle: (obstacle: object) => void }} options drawItem draws a changing item if it is there now, and tells
 *   whether it did.
 */
export function drawPictureChanges(context, { picture: { image }, area, drawItem, drawObstacle }) {
  const drawn = [];
  const scaleX = image.naturalWidth / area.width;
  const scaleY = image.naturalHeight / area.height;
  const restore = (item) => {
    if (item.look === "none" || !drawn.some((other) => meets(item, other))) return;
    context.save();
    if (ROUND.has(item.kind)) {
      context.beginPath();
      context.ellipse(item.x + item.w / 2, item.y + item.h / 2, item.w / 2, item.h / 2, 0, 0, Math.PI * 2);
      context.clip();
    }
    context.drawImage(image, item.x * scaleX, item.y * scaleY, item.w * scaleX, item.h * scaleY, item.x, item.y, item.w, item.h);
    context.restore();
  };
  for (const item of area.decor) {
    if (item.kind === "label") continue;
    if (!isChanging(item)) restore(item);
    else if (drawItem(item)) drawn.push(item);
  }
  for (const obstacle of area.obstacles) {
    if (!isChanging(obstacle)) restore(obstacle);
    else drawObstacle(obstacle);
  }
}
