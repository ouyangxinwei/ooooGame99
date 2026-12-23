/**
 * @module render/ruins-layer
 * Responsibility: the temporary picture of the old waterway ruins (0171): stone ground, walls, channels, gates
 *   and devices drawn by the program on the shapes of the area data, until there are pictures.
 * Owns state: the drawn ground of the last area shown (a cache only).
 * Public API: LOOKS, createRuinsLayer(canvas) -> { drawGround(context, area), drawItem(context, item, area, now?) -> boolean,
 *   drawSluice(context, gate, opening) }, drawSource(context, marker, done, turned)
 * Depends on: render/confluence-looks, render/core-looks, render/deep-looks, render/land-looks, render/puzzle-layer
 *
 * An item is drawn by its look, or by its kind when it has none; what is in neither list is left to the caller.
 * Areas with ground "land" (0186) stand on earth instead of slabs and use the looks of render/land-looks as well.
 * Nothing here moves an edge: every shape stays inside its item, so what is solid looks solid.
 */
import { CONFLUENCE_LOOKS } from "./confluence-looks.js";
import { CORE_LOOKS } from "./core-looks.js";
import { DEEP_LOOKS } from "./deep-looks.js";
import { drawLand, LAND_LOOKS } from "./land-looks.js";
import { PUZZLE_LOOKS } from "./puzzle-layer.js";

const COLORS = Object.freeze({
  dirt: "#3b3a35",
  slab: "#4b4a44",
  floor: "#625f56",
  joint: "#33322d",
  wall: "#8d8878",
  wallFace: "#625e52",
  path: "#97917f",
  rim: "#7d796b",
  bed: "#3a352c",
  bedWet: "#463f33",
  rock: "#7a766b",
  light: "#b9b2a0",
  timber: "#5d4630",
  iron: "#2f2b26",
  // The colour of everything that belongs to a mechanism, as in the forest.
  mechanism: "#d07a2c",
  paper: "#cfc3a0",
  moss: "rgba(98, 118, 70, 0.55)",
  shadow: "rgba(12, 12, 10, 0.35)",
  glow: "159, 227, 245",
  lit: "#c9f6ff",
  still: "#40545b",
});
const GROUND_SCALE = 2;

/** How things look in the ruins. */
export const LOOKS = Object.freeze({
  ruinfloor: (context, item) => drawSlabs(context, item, COLORS.floor, 0),
  channel: drawChannel,
  ruin: drawWall,
  walkway: drawWalkway,
  rock: drawRubble,
  block: (context, item) => drawBlock(context, item, COLORS.wall),
  facility: (context, item) => drawBlock(context, item, COLORS.light),
  slot: drawSlot,
  gate: drawTimber,
  log: drawTimber,
  board: drawBoard,
  catch: (context, item) => drawBlock(context, item, COLORS.rock),
  cable: drawConduit,
  pin: drawPin,
  clue: drawPaper,
  lamp: (context, item) => drawLamp(context, item, false),
  lampLit: (context, item) => drawLamp(context, item, true),
  keepersMark: drawKeepersMark,
  ...PUZZLE_LOOKS,
  ...LAND_LOOKS,
  ...DEEP_LOOKS,
  ...CORE_LOOKS,
  ...CONFLUENCE_LOOKS,
});

/** @param {HTMLCanvasElement} canvas The game's canvas; its document makes the one for the cached ground. */
export function createRuinsLayer(canvas) {
  let ground = null;

  /** The stone floor never changes, so it is drawn once and then copied. */
  function drawGround(context, area) {
    if (ground?.areaId !== area.id) ground = { areaId: area.id, picture: paint(canvas.ownerDocument, area) };
    if (ground.picture) context.drawImage(ground.picture, 0, 0, area.width, area.height);
    else drawWholeGround(context, area);
  }

  /** now: the renderer's clock, for what moves by itself. */
  function drawItem(context, item, area, now = 0) {
    const draw = LOOKS[item.look ?? item.kind];
    draw?.(context, item, area, now);
    return draw !== undefined;
  }

  return Object.freeze({ drawGround, drawItem, drawSluice });
}

function paint(document, area) {
  const picture = document?.createElement("canvas");
  const context = picture?.getContext?.("2d");
  if (!context) return null;
  picture.width = area.width * GROUND_SCALE;
  picture.height = area.height * GROUND_SCALE;
  context.scale(GROUND_SCALE, GROUND_SCALE);
  drawWholeGround(context, area);
  return picture;
}

function drawWholeGround(context, area) {
  if (area.ground === "land") return drawLand(context, area);
  context.fillStyle = COLORS.dirt;
  context.fillRect(0, 0, area.width, area.height);
  drawSlabs(context, { x: 0, y: 0, w: area.width, h: area.height }, COLORS.slab, 0.3);
}

/** The sign of those who keep the waterway: a ring with its channel, cut into the wall. */
function drawKeepersMark(context, { x, y, w, h }) {
  const [cx, cy, r] = [x + w / 2, y + h / 2, h / 2 - 1.5];
  context.strokeStyle = COLORS.mechanism;
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(cx, cy, r, 0, Math.PI * 2);
  context.moveTo(x, cy);
  context.lineTo(x + w, cy);
  context.stroke();
}

/** Rows of flat stones; missing: the part of them that is gone. */
function drawSlabs(context, { x, y, w, h }, color, missing) {
  if (missing === 0) fill(context, shade(color, 0.72), x, y, w, h);
  const ROW = 20;
  for (let row = 0; row * ROW < h; row += 1) {
    const top = y + row * ROW;
    const height = Math.min(ROW, y + h - top) - 1;
    for (let left = x - (row % 2) * 17, i = 0; left < x + w; i += 1) {
      const chance = noise(row * 131 + i * 17 + w);
      const width = 26 + Math.floor(chance * 20);
      const from = Math.max(x, left);
      const to = Math.min(x + w, left + width - 1);
      left += width;
      const kept = noise(row * 71 + i * 37 + h);
      if (to - from < 3 || kept < missing) continue;
      fill(context, shade(color, 0.92 + chance * 0.16), from, top, to - from, height);
      fill(context, shade(color, 1.1), from, top, to - from, 1);
      if (kept > 0.9) drawCrack(context, from + (to - from) * 0.3, top + 2, height - 3);
      if (kept > 0.8 && kept < 0.86) fill(context, COLORS.moss, from, top + height - 4, Math.min(9, to - from), 4);
    }
  }
}

/** A trough of stone: its rim is one line, open only where another channel joins it. */
function drawChannel(context, item, area) {
  const { x, y, w, h } = item;
  fill(context, COLORS.bed, x, y, w, h);
  const down = h > w;
  const length = down ? h : w;
  const width = down ? w : h;
  if (width < 12) return drawSlot(context, item);
  const others = area.decor.filter((other) => other !== item && other.kind === "channel" && Math.min(other.w, other.h) >= 12);
  const joins = (px, py) => others.some((other) => px >= other.x && px < other.x + other.w && py >= other.y && py < other.y + other.h);
  // Old water has left its line along the bed.
  if (down) fill(context, COLORS.bedWet, x + w / 2 - 5, y, 10, h);
  else fill(context, COLORS.bedWet, x, y + h / 2 - 5, w, 10);
  const STONE = 12;
  for (let at = 0; at < length; at += STONE) {
    const size = Math.min(STONE, length - at) - 1;
    const tone = shade(COLORS.rim, 0.9 + noise(at + x + y) * 0.2);
    for (const side of [0, 1]) {
      const rx = down ? x + side * (w - 5) : x + at;
      const ry = down ? y + at : y + side * (h - 5);
      const outX = down ? (side ? x + w + 1 : x - 1) : x + at + size / 2;
      const outY = down ? y + at + size / 2 : side ? y + h + 1 : y - 1;
      if (joins(outX, outY)) continue;
      fill(context, tone, rx, ry, down ? 5 : size, down ? size : 5);
      fill(context, side === 0 ? shade(COLORS.rim, 1.2) : COLORS.joint, down ? rx + side * 4 : rx, down ? ry : ry + side * 4, down ? 1 : size, down ? size : 1);
    }
  }
}

/** A wall seen from above with a little of its front. */
function drawWall(context, { x, y, w, h }, area) {
  const face = Math.min(14, Math.round(h * 0.55));
  fill(context, COLORS.shadow, x, y + h, w, 5);
  fill(context, COLORS.joint, x, y, w, h);
  drawCourses(context, x, y, w, h - face, 12, COLORS.wall);
  drawCourses(context, x, y + h - face, w, face, 7, COLORS.wallFace);
  fill(context, shade(COLORS.wall, 1.18), x, y, w, 1);
  fill(context, COLORS.joint, x, y + h - face, w, 1);
  // Where a channel runs through the wall it has a mouth on either side.
  for (const channel of area?.decor ?? []) {
    if (channel.kind !== "channel" || channel.w < 60 || channel.y < y || channel.y + channel.h > y + h || channel.x >= x + w || channel.x + channel.w <= x) continue;
    for (const side of [x, x + w - 8]) {
      fill(context, COLORS.wallFace, side, channel.y - 3, 8, channel.h + 6);
      fill(context, COLORS.iron, side, channel.y + 4, 8, channel.h - 8);
    }
  }
}

function drawCourses(context, x, y, w, h, course, color) {
  for (let row = 0; row * course < h; row += 1) {
    const top = y + row * course;
    const height = Math.min(course, y + h - top) - 1;
    if (height < 1) return;
    for (let left = x - (row % 2) * 11; left < x + w; left += 22) {
      const from = Math.max(x, left);
      const to = Math.min(x + w, left + 21);
      if (to - from < 2) continue;
      const chance = noise(left * 3 + top * 7);
      fill(context, shade(color, 0.9 + chance * 0.18), from, top, to - from, height);
      if (chance > 0.93) fill(context, COLORS.moss, from, top + height - 3, to - from, 3);
    }
  }
}

/** The way through the ruins: worn, lighter stones. */
function drawWalkway(context, { x, y, w, h }) {
  fill(context, COLORS.joint, x, y, w, h);
  for (let left = x, i = 0; left < x + w; i += 1) {
    const width = Math.min(22 + Math.floor(noise(i * 29) * 14), x + w - left);
    const half = noise(i * 13) > 0.5 ? Math.round(h * 0.45) : 0;
    for (const [top, height] of half ? [[y + 1, half], [y + 2 + half, h - half - 3]] : [[y + 1, h - 2]]) {
      fill(context, shade(COLORS.path, 0.9 + noise(i * 7 + top) * 0.16), left, top, width - 1, height);
      fill(context, shade(COLORS.path, 1.14), left, top, width - 1, 1);
    }
    left += width;
  }
}

function drawRubble(context, { x, y, w, h }) {
  fill(context, COLORS.shadow, x + 1, y + h - 3, w, 5);
  for (const [px, py, pw, ph, tone] of [[0.3, 0, 0.5, 0.6, 0.86], [0, 0.3, 0.45, 0.65, 1], [0.42, 0.38, 0.58, 0.62, 0.94]]) {
    const [left, top, width, height] = [x + px * w, y + py * h, pw * w, ph * h];
    context.fillStyle = shade(COLORS.rock, tone);
    context.strokeStyle = COLORS.joint;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(left + width * 0.2, top);
    context.lineTo(left + width * 0.8, top + height * 0.05);
    context.lineTo(left + width, top + height * 0.45);
    context.lineTo(left + width * 0.88, top + height);
    context.lineTo(left + width * 0.1, top + height);
    context.lineTo(left, top + height * 0.4);
    context.closePath();
    context.fill();
    context.stroke();
    fill(context, shade(COLORS.rock, tone * 1.2), left + width * 0.24, top + 2, width * 0.45, 2);
  }
}

/** One worked stone: a base, a table. */
function drawBlock(context, { x, y, w, h }, color) {
  const face = Math.min(6, Math.round(h * 0.25));
  fill(context, COLORS.shadow, x, y + h, w, 3);
  fill(context, shade(color, 0.6), x, y, w, h);
  fill(context, color, x + 1, y + 1, w - 2, h - face - 1);
  fill(context, shade(color, 1.15), x + 1, y + 1, w - 2, 1);
}

function drawSlot(context, { x, y, w, h }) {
  fill(context, COLORS.iron, x, y, w, h);
  fill(context, COLORS.bed, x + 1, y + 2, w - 2, h - 2);
}

/** Planks held by iron: doors and gates. */
function drawTimber(context, { x, y, w, h }) {
  if (w <= 0 || h <= 0) return;
  fill(context, COLORS.iron, x, y, w, h);
  const planks = Math.max(1, Math.round(w / 8));
  const width = (w - 2) / planks;
  for (let i = 0; i < planks; i += 1) fill(context, shade(COLORS.timber, 0.92 + noise(i * 5 + w) * 0.2), x + 1 + i * width, y + 1, width - 1, Math.max(0, h - 2));
  if (h > 20) for (const at of [0.22, 0.72]) fill(context, COLORS.iron, x, y + h * at, w, 3);
}

/** The board across the branch, held by its handle in the colour of the mechanism. */
function drawBoard(context, item) {
  drawTimber(context, item);
  fill(context, COLORS.mechanism, item.x - 2, item.y, item.w + 4, Math.min(4, item.h));
}

function drawConduit(context, { x, y, w, h }) {
  const down = h > w;
  fill(context, COLORS.iron, down ? x - 1 : x, down ? y : y - 1, down ? w + 2 : w, down ? h : h + 2);
  fill(context, COLORS.mechanism, x, y, w, h);
  for (let at = 14; at < (down ? h : w) - 6; at += 34) fill(context, COLORS.iron, down ? x - 2 : x + at, down ? y + at : y - 2, down ? w + 4 : 4, down ? 4 : h + 4);
}

function drawPin(context, { x, y, w, h }) {
  fill(context, COLORS.mechanism, x, y, w, h);
  fill(context, shade(COLORS.mechanism, 1.3), x, y, w, 1);
}

function drawPaper(context, { x, y, w, h }) {
  fill(context, COLORS.paper, x, y, w, h);
  for (let at = 4; at < h - 2; at += 4) fill(context, shade(COLORS.paper, 0.6), x + 3, y + at, w - 6, 1);
}

/** A stone post with a cap; lit, the cap is open and shines. */
function drawLamp(context, { x, y, w, h }, lit) {
  const middle = x + w / 2;
  if (lit) {
    const light = context.createRadialGradient?.(middle, y, 2, middle, y, 34);
    if (light) {
      light.addColorStop(0, `rgba(${COLORS.glow}, 0.4)`);
      light.addColorStop(1, `rgba(${COLORS.glow}, 0)`);
      context.fillStyle = light;
      context.fillRect(middle - 34, y - 34, 68, 68);
    }
  }
  fill(context, COLORS.shadow, x - 1, y + h, w + 2, 3);
  const top = lit ? y - 10 : y - 6;
  fill(context, COLORS.joint, x - 1, top - 1, w + 2, y + h - top + 1);
  fill(context, COLORS.wallFace, x + 1, y, w - 2, h - 4);
  fill(context, COLORS.light, x, y + h - 4, w, 3);
  fill(context, lit ? COLORS.lit : COLORS.still, x + 2, top + 3, w - 4, y + 1 - top - 3);
  fill(context, COLORS.light, x, top, w, 3);
}

/** The gate in the wall. opening: 0 shut, 1 drawn up; its lower edge then still shows under the wall. */
function drawSluice(context, { x, y, w, h }, opening) {
  // Nothing stands across the way once the leaf is up, only the groove it runs in.
  fill(context, COLORS.joint, x + w / 2 - 1, y, 2, h);
  const leaf = Math.max(6, h * (1 - opening));
  drawTimber(context, { x, y, w, h: leaf });
  fill(context, COLORS.mechanism, x + 1, y + leaf - 4, w - 2, 3);
}

/**
 * The source core and the node: a ring of stone set into the waterway. At rest its inner ring stands across
 * the channels; once it works the openings face them and the water in its middle is clear.
 * @param {{ kind: string, x: number, y: number }} marker @param {boolean} done
 * @param {number} turned 0 to 1: how far the inner ring has turned.
 */
export function drawSource(context, marker, done, turned) {
  const isNode = marker.kind === "node";
  const radius = isNode ? 25 : 12;
  const x = marker.x;
  const y = marker.y - (isNode ? 40 : 18);
  const disc = (r, color) => {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  };
  disc(radius + 1.5, COLORS.joint);
  disc(radius, COLORS.wall);
  disc(radius * 0.74, COLORS.wallFace);
  disc(radius * 0.52, done ? shade("#4f9fc4", 0.8 + turned * 0.2) : COLORS.still);
  // The outer openings always face the channels; the inner ring turns to meet them.
  context.lineWidth = Math.max(2, radius * 0.16);
  const spokes = (color, angle, from, to) => {
    context.strokeStyle = color;
    context.beginPath();
    for (let i = 0; i < 4; i += 1) {
      const a = angle + (i * Math.PI) / 2;
      context.moveTo(x + Math.cos(a) * from, y + Math.sin(a) * from);
      context.lineTo(x + Math.cos(a) * to, y + Math.sin(a) * to);
    }
    context.stroke();
  };
  spokes(COLORS.joint, 0, radius * 0.76, radius);
  spokes(done ? COLORS.lit : COLORS.iron, (1 - turned) * (Math.PI / 4), radius * 0.5, radius * 0.74);
  if (!done) return;
  context.strokeStyle = `rgba(${COLORS.glow}, ${0.8 * turned})`;
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(x, y, radius * 0.52, 0, Math.PI * 2);
  context.stroke();
}

function drawCrack(context, x, y, h) {
  fill(context, COLORS.joint, x, y, 1, h * 0.5);
  fill(context, COLORS.joint, x + 1, y + h * 0.5, 1, h * 0.5);
}

function fill(context, color, x, y, w, h) {
  context.fillStyle = color;
  context.fillRect(x, y, w, h);
}

/** The same number for the same place every time, 0 to 1. */
function noise(n) {
  const value = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return value - Math.floor(value);
}

const shades = new Map();
function shade(color, factor) {
  const step = Math.round(factor * 32);
  const key = `${color}${step}`;
  if (!shades.has(key)) {
    const part = (at) => Math.min(255, Math.round((parseInt(color.slice(at, at + 2), 16) * step) / 32));
    shades.set(key, `rgb(${part(1)}, ${part(3)}, ${part(5)})`);
  }
  return shades.get(key);
}
