/**
 * @module render/puzzle-layer
 * Responsibility: draw the parts of the water puzzles (0149) as they stand, and the pools and basins they fill.
 * Owns state: when each part was seen to move on this page (presentation only).
 * Public API: PUZZLE_PARTS, PUZZLE_LOOKS, createPuzzleLayer(getNow) -> { handleEvents(events), drawPart(context, marker, part, now) }
 * Depends on: rules/constants, rules/puzzles
 *
 * Drawn by the program until there are pictures. Everything that can be moved has the colour of the mechanisms; a
 * part's shape shows its position, never its colour alone.
 */
import { RULE_EVENT } from "../rules/constants.js";
import { PUZZLE_REASON } from "../rules/puzzles.js";

const TURN_MS = 280;
const FALL_MS = 1100;
const STONE = 28;
const COLORS = Object.freeze({
  joint: "#33322d",
  stone: "#8d8878",
  stoneDark: "#625e52",
  stoneLight: "#a8a291",
  mechanism: "#d07a2c",
  mechanismDark: "#8a4d18",
  bed: "#3a352c",
  wet: "#463f33",
  deep: "#1f3a48",
  water: "#4f9fc4",
  waterLight: "rgba(214, 240, 246, 0.55)",
  timber: "#6b5136",
  timberLight: "#8a6a48",
  shadow: "rgba(12, 12, 10, 0.35)",
  stain: "rgba(206, 214, 202, 0.45)",
  dust: "rgba(190, 170, 126, 0.55)",
  dampStone: "rgba(28, 44, 46, 0.45)",
  lit: "#c9f6ff",
});

/** How each part is drawn around its marker: (context, position, all positions,
 * { wet, falling }). falling: 0..1 while a part that does not hold comes up and falls back. position may lie between two. */
export const PUZZLE_PARTS = Object.freeze({ splitter: drawSplitter, board: drawBoard, wheel: drawWheel, reset: drawReset, divider: drawDivider, elbow: drawElbow, tee: drawTee, straight: drawStraight, sluice: drawSluiceGate, valve: drawValve, linkHandle: drawLinkHandle });

/** Parts that go on turning the same way after their last position. */
const TURNING = new Set(["elbow", "tee", "straight", "valve"]);

/** How the still water and what floats on it is drawn, by look. */
export const PUZZLE_LOOKS = Object.freeze({
  none: () => {},
  basin: (context, item) => drawBasin(context, item),
  basinWater: (context, { x, y, w, h, depth }) => drawStillWater(context, { x: x + 6, y: y + 6, w: w - 12, h: h - 12 }, depth),
  pool: (context, { x, y, w, h }) => {
    fill(context, COLORS.joint, x, y, w, h);
    fill(context, COLORS.bed, x + 3, y, w - 6, h);
    // The old waterlines on both banks: how high it can stand.
    for (const [at, color] of [[5, COLORS.stoneDark], [9, COLORS.wet]]) for (const side of [x + at, x + w - at - 1]) fill(context, color, side, y, 1.5, h);
  },
  poolWater: (context, item) => drawPoolWater(context, item),
  planks: (context, item) => drawPlanks(context, item, false),
  planksDown: (context, item) => drawPlanks(context, item, true),
  stairs: (context, { x, y, w, h }) => { for (let i = 0; i < 4; i += 1) fill(context, i % 2 ? COLORS.stoneDark : COLORS.stone, x + (i * w) / 4, y, w / 4 - 1, h); },
  landing: (context, { x, y, w, h }) => { fill(context, COLORS.joint, x, y, w, h); fill(context, COLORS.timber, x + 2, y + 2, w - 4, h - 4); },
  // Stains and signs that tell which way the water took, or still takes.
  oldwater: (context, { x, y, w, h }) => {
    const along = w > h;
    for (const at of [0, 1]) fill(context, COLORS.stain, along ? x : x + at * (w - 2.5), along ? y + at * (h - 2.5) : y, along ? w : 2.5, along ? 2.5 : h);
  },
  dust: (context, { x, y, w, h }) => {
    for (let i = 0; i < 14; i += 1) fill(context, COLORS.dust, x + ((i * 29) % w), y + ((i * 47) % h), 4 + (i % 3) * 2, 2);
  },
  damp: (context, { x, y, w, h }) => {
    context.fillStyle = COLORS.dampStone;
    ellipse(context, x + w / 2, y + h / 2, w / 2, h / 2);
    for (let i = 0; i < 5; i += 1) fill(context, COLORS.waterLight, x + 5 + ((i * 17) % (w - 10)), y + 14 + ((i * 23) % (h - 24)), 4, 1);
  },
  cover: (context, { x, y, w, h }) => {
    for (let at = y; at < y + h; at += 28) {
      fill(context, COLORS.joint, x, at, w, Math.min(28, y + h - at));
      fill(context, COLORS.stone, x + 1, at + 1, w - 2, Math.min(28, y + h - at) - 2);
    }
  },
  nodeLight: (context, { x, y, w, h, lit }) => {
    context.fillStyle = COLORS.joint;
    ellipse(context, x + w / 2, y + h / 2, w / 2, h / 2);
    context.fillStyle = lit ? COLORS.lit : COLORS.wet;
    ellipse(context, x + w / 2, y + h / 2, w / 2 - 3, h / 2 - 3);
    if (lit) fill(context, COLORS.joint, x + 5, y + h / 2 - 1, w - 10, 2);
  },
  linkStone: (context, { x, y, w, h, lit }) => {
    fill(context, COLORS.joint, x, y, w, h);
    fill(context, COLORS.stone, x + 1, y + 1, w - 2, h - 2);
    fill(context, COLORS.joint, x + 10, y + h / 2 - 3, w - 20, 6);
    // One line from side to side only when both are steady.
    if (lit) fill(context, COLORS.lit, x + 11, y + h / 2 - 2, w - 22, 4);
    else for (const at of [x + 11, x + w - 25]) fill(context, COLORS.wet, at, y + h / 2 - 2, 14, 4);
  },
  linkSide: (context, { x, y, w, h }) => fill(context, COLORS.lit, x, y, w, h),
  // A little of the water swaying from one basin to the other and back.
  linkRipples: (context, { x, y, w, h }, area, now) => {
    context.strokeStyle = COLORS.waterLight;
    context.lineWidth = 1.5;
    const sway = 26 * Math.sin(now / 1100);
    for (let at = x + 40; at < x + w - 30; at += 68) {
      context.beginPath();
      context.arc(at + sway, y + h / 2, h / 2, sway > 0 ? -0.9 : Math.PI - 0.9, sway > 0 ? 0.9 : Math.PI + 0.9);
      context.stroke();
    }
  },
  puddle: (context, { x, y, w, h }) => {
    context.fillStyle = COLORS.water;
    context.globalAlpha *= 0.75;
    ellipse(context, x + w / 2, y + h / 2, w / 2, h / 2);
    context.globalAlpha /= 0.75;
  },
});

/** @param {() => number} getNow Milliseconds on the renderer's clock. */
export function createPuzzleLayer(getNow) {
  const moves = new Map();
  const falls = new Map();

  function handleEvents(events) {
    for (const { type, context } of events) {
      if (type === RULE_EVENT.PUZZLE_MOVED) moves.set(`${context.puzzleId}/${context.partId}`, { from: context.from, to: context.to, since: getNow() });
      if (type === RULE_EVENT.PUZZLE_RESET) moves.clear();
      if (type === RULE_EVENT.PUZZLE_REJECTED && context.reason === PUZZLE_REASON.FELL_BACK) {
        // Pressed again while it moves, it finishes first.
        const key = `${context.puzzleId}/${context.partId}`;
        if (!falls.has(key) || getNow() - falls.get(key) >= FALL_MS) falls.set(key, getNow());
      }
    }
  }

  /** @param {{ key: string, position: number, positions: number, wet?: boolean }} part Of rules/queries getPuzzleParts. */
  function drawPart(context, marker, { key, position, positions, wet = false }, now) {
    const move = moves.get(key);
    const p = move?.to === position ? Math.min(1, (now - move.since) / TURN_MS) : 1;
    // What turns round and round goes on from the last position to the first; everything else goes back.
    const from = TURNING.has(marker.look) && move && move.to < move.from ? move.from - positions : move?.from;
    const fall = falls.has(key) ? (now - falls.get(key)) / FALL_MS : 1;
    context.save();
    context.translate(marker.x, marker.y);
    PUZZLE_PARTS[marker.look]?.(context, p < 1 ? from + (position - from) * (1 - (1 - p) ** 2) : position, positions, { wet, falling: fall < 1 ? fall : null });
    context.restore();
  }

  return Object.freeze({ handleEvents, drawPart });
}

/** Where three channels meet: a tongue that leaves more room on the side it turns away from. */
function drawSplitter(context, position) {
  disc(context, 17, COLORS.joint);
  disc(context, 15.5, COLORS.stone);
  disc(context, 11, COLORS.wet);
  // To the east it closes the east, so that most goes west: position 2 is most for the west.
  context.save();
  context.rotate(((position - 1) * Math.PI) / 5);
  fill(context, COLORS.mechanismDark, -3.5, -14, 7, 24);
  fill(context, COLORS.mechanism, -2.5, -13, 5, 22);
  context.restore();
  disc(context, 4, COLORS.mechanismDark);
}

/** A gate over a way that parts below it: shut at 0; at 1 its pointer shows west, at 2 east, to whom it serves first. */
function drawDivider(context, position) {
  disc(context, 17, COLORS.joint);
  disc(context, 15.5, COLORS.stone);
  disc(context, 11, COLORS.wet);
  context.save();
  context.rotate(position <= 1 ? (-position * Math.PI) / 2 : (position - 1.5) * Math.PI);
  fill(context, COLORS.mechanismDark, -3.5, -15, 7, 19);
  fill(context, COLORS.mechanism, -2.5, -14, 5, 17);
  context.restore();
  // The slab before the way down.
  if (position < 1) fill(context, COLORS.joint, -13, 9 - 6 * position, 26, 7 * (1 - position));
  disc(context, 4, COLORS.mechanismDark);
}

/** A board beside the leak, or in it. */
function drawBoard(context, position) {
  fill(context, COLORS.joint, -12, -6, 5, 14);
  fill(context, COLORS.joint, 7, -6, 5, 14);
  const y = -26 * (1 - position);
  fill(context, COLORS.joint, -8, y - 6, 16, 13);
  for (let i = 0; i < 3; i += 1) fill(context, i % 2 ? COLORS.timberLight : COLORS.timber, -7, y - 5 + i * 4, 14, 3.5);
  fill(context, COLORS.mechanism, -9, y - 8, 18, 3);
}

/** A wheel on its post, with a dial of three marks: how high the water stands. */
function drawWheel(context, position, positions) {
  fill(context, COLORS.shadow, -9, 11, 18, 4);
  fill(context, COLORS.stoneDark, -4, 0, 8, 13);
  context.save();
  context.translate(0, -5);
  context.rotate(position * 1.3);
  context.strokeStyle = COLORS.mechanismDark;
  ring(context, 11, 5);
  context.strokeStyle = COLORS.mechanism;
  ring(context, 11, 3);
  context.lineWidth = 2.5;
  context.beginPath();
  for (let i = 0; i < 4; i += 1) {
    context.moveTo(0, 0);
    context.lineTo(Math.cos((i * Math.PI) / 2) * 11, Math.sin((i * Math.PI) / 2) * 11);
  }
  context.stroke();
  context.restore();
  fill(context, COLORS.joint, 15, -18, 9, 30);
  const height = ((position + 1) / positions) * 26;
  fill(context, COLORS.water, 17, 10 - height, 5, height);
  for (let i = 1; i <= positions; i += 1) fill(context, COLORS.stoneLight, 15, 10 - (i / positions) * 26, 9, 1.5);
}

/** A stone with a bent channel: open to north and east at 0, a quarter further at each position. */
function drawElbow(context, position, positions, { wet }) {
  drawTurningStone(context, position, wet, (width, color) => {
    fill(context, color, -width / 2, -STONE, width, STONE + width / 2);
    fill(context, color, -width / 2, -width / 2, STONE + width / 2, width);
  });
}

/** A stone with three openings: all but the west at 0. */
function drawTee(context, position, positions, { wet }) {
  drawTurningStone(context, position, wet, (width, color) => {
    fill(context, color, -width / 2, -STONE, width, STONE * 2);
    fill(context, color, -width / 2, -width / 2, STONE + width / 2, width);
  });
}

/** A stone with a straight channel: north to south at 0. */
function drawStraight(context, position, positions, { wet }) {
  drawTurningStone(context, position, wet, (width, color) => fill(context, color, -width / 2, -STONE, width, STONE * 2));
}

function drawTurningStone(context, position, wet, cut) {
  // The turntable stays; only the stone on it turns.
  fill(context, COLORS.joint, -STONE, -STONE, STONE * 2, STONE * 2);
  context.save();
  context.rotate((position * Math.PI) / 2);
  disc(context, STONE - 1, COLORS.stone);
  cut(20, COLORS.joint);
  cut(16, wet ? COLORS.wet : COLORS.bed);
  if (wet) cut(8, COLORS.water);
  context.restore();
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) fill(context, COLORS.mechanism, x * (STONE - 5) - 2.5, y * (STONE - 5) - 2.5, 5, 5);
}

/** A small gate over a channel. One that does not hold comes up, lets out a last drop and falls back. */
function drawSluiceGate(context, position, positions, { falling }) {
  const lifted = falling === null ? position : falling < 0.35 ? falling / 0.35 : Math.max(0, 1 - (falling - 0.5) / 0.3);
  if (falling !== null) fill(context, COLORS.water, -2, 8, 4, 16 * Math.sin(Math.min(1, falling * 1.4) * Math.PI));
  fill(context, COLORS.stoneDark, -18, -20, 7, 30);
  fill(context, COLORS.stoneDark, 11, -20, 7, 30);
  const y = -8 - Math.min(1, lifted) * 16;
  fill(context, COLORS.joint, -12, y - 1, 24, 18);
  for (let i = 0; i < 4; i += 1) fill(context, i % 2 ? COLORS.timberLight : COLORS.timber, -11, y + i * 4, 22, 3.5);
  fill(context, COLORS.mechanism, -14, y - 3, 28, 3.5);
}

/** A hand wheel on the channel, with a mark on its scale for each step it is open. */
function drawValve(context, position, positions) {
  fill(context, COLORS.shadow, -10, 9, 20, 4);
  disc(context, 12, COLORS.mechanismDark);
  disc(context, 9, COLORS.stoneDark);
  context.save();
  context.rotate((position * Math.PI) / 4);
  fill(context, COLORS.mechanism, -10, -1.75, 20, 3.5);
  fill(context, COLORS.mechanism, -1.75, -10, 3.5, 20);
  context.restore();
  for (let i = 0; i < positions - 1; i += 1) {
    fill(context, COLORS.joint, 17, 7 - i * 8, 10, 6);
    if (position > i + 0.5) fill(context, COLORS.water, 18, 8 - i * 8, 8, 4);
  }
}

/** Two bars under the link stone: in one line while it works, apart when it is paused. */
function drawLinkHandle(context, position) {
  fill(context, COLORS.shadow, -16, 5, 32, 3);
  fill(context, COLORS.joint, -17, -4, 34, 9);
  fill(context, COLORS.mechanism, -14 - 2 * position, -2, 14 - 2 * position, 5);
  fill(context, COLORS.mechanism, 4 * position, -2, 14 - 2 * position, 5);
}

/** A flat stone with an arrow turning back on itself. */
function drawReset(context) {
  disc(context, 13, COLORS.joint);
  disc(context, 11.5, COLORS.stone);
  context.strokeStyle = COLORS.mechanism;
  context.lineWidth = 2.5;
  context.beginPath();
  context.arc(0, 0, 6.5, -2.4, 2.2);
  context.stroke();
  const [x, y] = [Math.cos(-2.4) * 6.5, Math.sin(-2.4) * 6.5];
  context.fillStyle = COLORS.mechanism;
  context.beginPath();
  context.moveTo(x - 3.5, y + 4.5);
  context.lineTo(x - 2.5, y - 3.5);
  context.lineTo(x + 4.5, y + 0.5);
  context.closePath();
  context.fill();
}

function drawBasin(context, { x, y, w, h }) {
  fill(context, COLORS.shadow, x, y + h, w, 4);
  fill(context, COLORS.joint, x, y, w, h);
  fill(context, COLORS.stone, x + 1, y + 1, w - 2, h - 2);
  fill(context, COLORS.bed, x + 6, y + 6, w - 12, h - 12);
  // How high it has to stand.
  fill(context, COLORS.mechanism, x + 1, y + 11, 5, 2);
  fill(context, COLORS.mechanism, x + w - 6, y + 11, 5, 2);
  fill(context, COLORS.stoneLight, x + 6, y + 12, w - 12, 1);
}

/** Depth 1: a little at the lowest place; 2: too low; 3: up to the mark; 4: over the rim. */
function drawStillWater(context, { x, y, w, h }, depth) {
  const height = [0, h * 0.18, h * 0.5, h - 6, h + 5][depth];
  const inset = [0, 12, 3, 0, -4][depth];
  context.fillStyle = COLORS.water;
  context.fillRect(x + inset, y + h - height, w - inset * 2, height);
  fill(context, COLORS.waterLight, x + inset + 3, y + h - height + 2, w - inset * 2 - 6, 1.5);
}

/** lane: [y, h] of the way that falls dry when the water is low. */
function drawPoolWater(context, { x, y, w, h, depth, lane }) {
  const inset = [0, 26, 8, 2][depth];
  const parts = lane ? [[y, lane[0] - y], [lane[0] + lane[1], y + h - lane[0] - lane[1]]] : [[y, h]];
  for (const [top, height] of parts) {
    context.save();
    context.globalAlpha *= [0, 0.8, 0.82, 0.95][depth];
    fill(context, depth === 3 ? COLORS.water : COLORS.deep, x + inset, top, w - inset * 2, height);
    context.restore();
    // More light on it the higher it stands.
    for (let at = 14; at < height - 6; at += depth === 3 ? 26 : 46) fill(context, COLORS.waterLight, x + inset + 8 + ((at * 7) % 40), top + at, depth === 3 ? 44 : 24, 1.5);
  }
}

/** Floating planks: across the pool when it is full, else sunk at its side. */
function drawPlanks(context, { x, y, w, h }, down) {
  if (down) {
    for (let i = 0; i < 4; i += 1) fill(context, COLORS.timber, x + 14 + i * 9, y + 6 + (i % 2) * 5, 7, h - 8);
    return;
  }
  fill(context, COLORS.shadow, x, y + h - 2, w, 5);
  for (let at = 0; at < w; at += 14) {
    fill(context, COLORS.joint, x + at, y, 14, h);
    fill(context, (at / 14) % 2 ? COLORS.timberLight : COLORS.timber, x + at + 1, y + 1, 12, h - 2);
  }
}

function fill(context, color, x, y, w, h) {
  context.fillStyle = color;
  context.fillRect(x, y, w, h);
}

function disc(context, radius, color) {
  context.fillStyle = color;
  ellipse(context, 0, 0, radius, radius);
}

function ellipse(context, x, y, rx, ry) {
  context.beginPath();
  context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  context.fill();
}

function ring(context, radius, width) {
  context.lineWidth = width;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.stroke();
}
