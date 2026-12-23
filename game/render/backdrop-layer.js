/**
 * @module render/backdrop-layer
 * Responsibility: draw on top of an area's background picture what changes with the state (0124): shallow
 *   water in the canal, filled buckets and new shoots, which the caller chooses from the real flags; what the
 *   picture lacks until it is redrawn (0172): puddles and the old water gauge; and draw the
 *   picture's tall things again over a character standing behind them (0040).
 * Owns state: none.
 * Public API: drawBackdropDecor(context, item, now), drawOccluders(context, options),
 *   drawBarrier(context, picture, gate, opening, now)
 * Depends on: render/asset-store
 */
import { drawFrame, pickFrame } from "./asset-store.js";

const COLORS = Object.freeze({
  water: "rgba(58, 138, 170, 0.62)",
  shore: "rgba(38, 74, 84, 0.55)",
  ripple: "rgba(214, 240, 246, 0.6)",
  bucketWater: "#5fb2d0",
  dampSoil: "rgba(74, 44, 20, 0.3)",
  sprout: "#5fae3a",
  sproutLight: "#a6d957",
  puddle: "rgba(74, 128, 142, 0.72)",
  puddleEdge: "rgba(70, 46, 26, 0.55)",
  stone: "#a8a294",
  stoneLight: "#c9c3b2",
  stoneFace: "#7c776a",
  stoneEdge: "#3f3b33",
  carved: "#2f2c26",
  dust: "rgba(190, 164, 122, 0.8)",
  hiddenRing: "rgba(244, 239, 224, 0.75)",
});
// The character stays visible behind a crown or roof, with a ring at their feet: dark clothes on dark
// leaves would otherwise be lost.
const OCCLUDER_ALPHA = 0.55;
const RIPPLE_SPACING = 46;
const RIPPLE_UNITS_PER_MS = 0.012;

/**
 * @param {CanvasRenderingContext2D} context Already scaled to logical units.
 * @param {{ kind: string, points?: [number, number][] }} item
 * @param {number} now Milliseconds.
 */
export function drawBackdropDecor(context, item, now) {
  if (item.kind === "shallowwater") drawShallowWater(context, item.points, now);
  if (item.kind === "fullbuckets") drawFullBuckets(context, item.points);
  if (item.kind === "sprouts") drawSprouts(context, item.points);
  if (item.kind === "puddles") drawPuddles(context, item.points, now);
  if (item.kind === "gaugestone") drawGaugeStone(context, item);
  if (item.kind === "reservoir") drawReservoir(context, item, now);
}

/**
 * @param {CanvasRenderingContext2D} context Already scaled to logical units.
 * @param {{ image: object, area: { width: number, height: number, occluders?: object[] },
 *   player: { x: number, y: number }, sprite: { width: number, height: number } }} options The
 *   picture, and the character's sprite size, drawn upwards from its feet at the player position.
 */
export function drawOccluders(context, { image, area, player, sprite }) {
  let hidden = false;
  for (const { baseY, points } of area.occluders ?? []) {
    if (player.y >= baseY) continue;
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    const apart =
      player.x + sprite.width / 2 <= Math.min(...xs) ||
      player.x - sprite.width / 2 >= Math.max(...xs) ||
      player.y <= Math.min(...ys) ||
      player.y - sprite.height >= Math.max(...ys);
    if (apart) continue;
    context.save();
    tracePolygon(context, points);
    context.clip();
    context.globalAlpha = OCCLUDER_ALPHA;
    context.drawImage(image, 0, 0, area.width, area.height);
    context.restore();
    hidden = true;
  }
  if (!hidden) return;
  context.strokeStyle = COLORS.hiddenRing;
  context.lineWidth = 1.5;
  context.beginPath();
  context.ellipse(player.x, player.y - 1, 11, 4.5, 0, 0, Math.PI * 2);
  context.stroke();
}

/**
 * A barrier that closes a way until its flag is set, drawn around the gate's centre.
 * @param {{ asset: object, image: object }} picture A sprite with closed and open clips; with an opening
 *   clip its frames show the change, otherwise the pieces shake loose and give way here.
 * @param {{ x: number, y: number, w: number, h: number }} gate
 * @param {number} opening 0 closed, 1 open.
 * @param {number} now Milliseconds.
 */
export function drawBarrier(context, picture, gate, opening, now) {
  const { clips, draw, procedural = [] } = picture.asset;
  const middle = gate.x + gate.w / 2;
  const x = middle - draw.width / 2;
  const y = gate.y + gate.h / 2 + draw.feetBelow - draw.height;
  const moving = opening > 0 && opening < 1;
  context.save();
  if (moving && clips.opening) {
    drawFrame(context, picture, pickFrame(clips.opening, now, opening), x, y);
  } else {
    if (opening < 1) {
      context.globalAlpha = 1 - opening;
      const shake = opening > 0 ? Math.sin(opening * 60) * 2 : 0;
      drawFrame(context, picture, pickFrame(clips.closed, now), x + shake, y + opening * 10);
    }
    if (opening > 0) {
      context.globalAlpha = opening;
      drawFrame(context, picture, pickFrame(clips.open, now), x, y);
    }
  }
  if (moving && procedural.includes("opening")) {
    const centre = y + draw.height / 2 + 2;
    context.fillStyle = COLORS.dust;
    context.globalAlpha = 1 - opening;
    for (let i = 0; i < 9; i += 1) {
      context.beginPath();
      context.ellipse(middle + Math.cos(i * 2.3) * 34 * opening, centre + Math.sin(i * 2.3) * 26 * opening, 5 + 8 * opening, 4 + 5 * opening, 0, 0, Math.PI * 2);
      context.fill();
    }
  }
  context.restore();
}

function tracePolygon(context, points) {
  context.beginPath();
  points.forEach(([x, y], index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
  context.closePath();
}

/** The little water left in a dry bed: it stands still, only the light on it moves. [x, y, half width] each. */
function drawPuddles(context, points, now) {
  for (const [x, y, half] of points) {
    for (const [color, grow] of [[COLORS.puddleEdge, 2.5], [COLORS.puddle, 0]]) {
      context.fillStyle = color;
      for (const [dx, dy, part] of [[0, 0, 1], [half * 0.6, 1.5, 0.55], [-half * 0.55, -1, 0.5]]) {
        context.beginPath();
        context.ellipse(x + dx, y + dy, half * part + grow, half * part * 0.28 + grow * 0.7, 0, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.strokeStyle = COLORS.ripple;
    context.lineWidth = 1;
    context.beginPath();
    const glint = Math.sin(now / 900 + x) * 2;
    context.moveTo(x - half * 0.4 + glint, y - 1);
    context.lineTo(x + half * 0.15 + glint, y - 1);
    context.stroke();
  }
}

/** A basin dug beside the canal (0209): new stones, the water a hand below the edge. */
function drawReservoir(context, { x, y, w, h }, now) {
  const fill = (color, left, top, width, height) => {
    context.fillStyle = color;
    context.fillRect(left, top, width, height);
  };
  fill(COLORS.stoneEdge, x, y, w, h);
  for (let left = x + 1, i = 0; left < x + w - 2; left += 13, i += 1) {
    const width = Math.min(12, x + w - 1 - left);
    fill(i % 3 === 1 ? COLORS.stone : COLORS.stoneLight, left, y + 1, width, 6);
    fill(i % 3 === 0 ? COLORS.stone : COLORS.stoneLight, left, y + h - 7, width, 6);
  }
  fill(COLORS.stoneLight, x + 1, y + 8, 6, h - 16);
  fill(COLORS.stoneLight, x + w - 7, y + 8, 6, h - 16);
  fill(COLORS.stoneFace, x + 8, y + 8, w - 16, h - 16);
  fill(COLORS.bucketWater, x + 8, y + 13, w - 16, h - 21);
  context.fillStyle = COLORS.ripple;
  for (let i = 0; i < 4; i += 1) {
    const at = (i * 31 + now * 0.004) % (w - 34);
    context.fillRect(x + 11 + at, y + 15 + (i % 2) * 5, 12, 1);
  }
}

/** The old gauge: a stone table with water marks along its front, an old low waterline and a carved sign. */
function drawGaugeStone(context, { x, y, w, h }) {
  const fill = (color, left, top, width, height) => {
    context.fillStyle = color;
    context.fillRect(left, top, width, height);
  };
  const top = Math.round(h * 0.4);
  fill(COLORS.stoneEdge, x, y, w, h);
  fill(COLORS.stone, x + 1, y + 1, w - 2, top - 1);
  fill(COLORS.stoneLight, x + 1, y + 1, w - 2, 1);
  fill(COLORS.stoneFace, x + 1, y + top + 1, w - 2, h - top - 2);
  // The marks stand on a paler strip; every third one is longer.
  const strip = x + w - 13;
  fill(COLORS.stoneLight, strip, y + top + 1, 12, h - top - 2);
  for (let mark = y + top + 2, i = 0; mark < y + h - 1; mark += 2, i += 1) fill(COLORS.carved, strip + 1, mark, i % 3 === 0 ? 9 : 5, 1);
  fill(COLORS.puddle, x + 1, y + h - 4, w - 2, 1);
  // The sign of the waterway's keepers: a ring with its channel.
  context.strokeStyle = COLORS.carved;
  context.lineWidth = 1;
  context.beginPath();
  context.arc(x + w * 0.3, y + top + (h - top) * 0.45, 3.2, 0, Math.PI * 2);
  context.moveTo(x + w * 0.3 - 7, y + top + (h - top) * 0.45);
  context.lineTo(x + w * 0.3 + 7, y + top + (h - top) * 0.45);
  context.stroke();
}

function drawShallowWater(context, points, now) {
  context.save();
  tracePolygon(context, points);
  context.fillStyle = COLORS.water;
  context.fill();
  context.strokeStyle = COLORS.shore;
  context.lineWidth = 2;
  context.stroke();
  context.clip();
  // Short ripples drift east, from upstream towards the field.
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const drift = (now * RIPPLE_UNITS_PER_MS) % RIPPLE_SPACING;
  context.strokeStyle = COLORS.ripple;
  context.lineWidth = 1;
  context.beginPath();
  for (let row = 0, y = top + 10; y < bottom - 2; row += 1, y += 9) {
    for (let x = left - RIPPLE_SPACING + drift + (row % 2) * 21; x < right; x += RIPPLE_SPACING) {
      context.moveTo(x, y);
      context.lineTo(x + 7, y - 1);
      context.lineTo(x + 15, y);
    }
  }
  context.stroke();
  context.restore();
}

function drawFullBuckets(context, points) {
  context.fillStyle = COLORS.bucketWater;
  for (const [x, y] of points) {
    context.beginPath();
    context.ellipse(x, y, 5.5, 2.2, 0, 0, Math.PI * 2);
    context.fill();
  }
}

function drawSprouts(context, points) {
  for (const [x, y] of points) {
    context.fillStyle = COLORS.dampSoil;
    context.beginPath();
    context.ellipse(x, y + 1, 12, 4, 0, 0, Math.PI * 2);
    context.fill();
    // A pair of leaves on each side of the old stalk.
    for (const [dx, color] of [[-6, COLORS.sprout], [6, COLORS.sproutLight]]) {
      context.fillStyle = color;
      context.beginPath();
      context.ellipse(x + dx - 2.2, y - 2.5, 3, 1.5, 0.6, 0, Math.PI * 2);
      context.ellipse(x + dx + 2.2, y - 2.5, 3, 1.5, -0.6, 0, Math.PI * 2);
      context.fill();
    }
  }
}
