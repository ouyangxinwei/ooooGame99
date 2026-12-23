/**
 * @module render/scene-marks
 * Responsibility: how things to look at, to use and to leave by show on an area with a picture (0169, visual
 *   style section 3.1.2): only their own trace from afar; a ring under the nearest one the player can act on.
 *   Also the flowing water of the greybox ruins.
 * Owns state: none.
 * Public API: drawTraceMark(context, marker), drawExitHint(context, marker), drawReachRing(context, marker, now),
 *   drawFlowingWater(context, item, now)
 * Depends on: rules/geometry
 *
 * Traces are drawn by the program until the pictures contain them; marker.trace names one of TRACES.
 */
import { FACING_VECTOR } from "../rules/geometry.js";
const COLORS = Object.freeze({
  print: "rgba(58, 38, 22, 0.55)",
  stain: "rgba(222, 232, 226, 0.6)",
  stainDark: "rgba(44, 66, 66, 0.5)",
  post: "#5d3f25",
  board: "#a97b45",
  paper: "#efe6cc",
  stone: "#7c776a",
  boardEdge: "#3a2614",
  exit: "rgba(244, 239, 224, 0.6)",
  exitEdge: "rgba(27, 28, 23, 0.45)",
  ring: "244, 239, 224",
  water: "#4f9fc4",
  crest: "rgba(214, 240, 246, 0.75)",
});
const CREST_GAP = 22;
const CREST_UNITS_PER_MS = 0.03;

/** How each trace is drawn around the marker's position. */
const TRACES = Object.freeze({ prints: drawPrints, waterline: drawWaterline, sign: drawSign, gaugepole: drawGaugePole, letter: drawLetter });

/**
 * @param {CanvasRenderingContext2D} context
 * @param {{ trace?: string, x: number, y: number }} marker Without a known trace nothing is drawn.
 */
export function drawTraceMark(context, marker) {
  TRACES[marker.trace]?.(context, marker);
}

// A post on the canal's edge with a mark for every step of the water, and a small board of names.
function drawGaugePole(context, { x, y }) {
  const fill = (color, left, top, width, height) => {
    context.fillStyle = color;
    context.fillRect(left, top, width, height);
  };
  fill(COLORS.boardEdge, x - 5, y - 30, 10, 50);
  fill(COLORS.paper, x - 4, y - 29, 8, 48);
  fill(COLORS.water, x - 1, y - 8, 2, 27);
  for (let i = 0; i < 9; i += 1) fill(COLORS.boardEdge, x - 4, y - 25 + i * 5, i % 3 === 0 ? 5 : 3, 1);
  fill(COLORS.boardEdge, x + 7, y - 28, 20, 15);
  fill(COLORS.board, x + 8, y - 27, 18, 13);
  for (const row of [-24, -21, -18]) fill(COLORS.boardEdge, x + 10, y + row, row === -21 ? 10 : 13, 1);
}

// A folded sheet with a stone on it.
function drawLetter(context, { x, y }) {
  context.fillStyle = COLORS.boardEdge;
  context.fillRect(x - 9, y - 5, 18, 12);
  context.fillStyle = COLORS.paper;
  context.fillRect(x - 8, y - 4, 16, 10);
  context.fillStyle = COLORS.print;
  for (const row of [-2, 0, 2]) context.fillRect(x - 6, y + row, 9, 1);
  context.fillStyle = COLORS.stone;
  context.beginPath();
  context.ellipse(x + 5, y + 2, 4, 3, 0, 0, Math.PI * 2);
  context.fill();
}

// Two lines of paw prints wandering off, one pad and two toes each.
function drawPrints(context, { x, y }) {
  context.fillStyle = COLORS.print;
  for (let i = 0; i < 6; i += 1) {
    const px = x - 26 + i * 10;
    const py = y + (i % 2 === 0 ? -3 : 4) + Math.sin(i) * 2;
    for (const [dx, dy, r] of [[0, 0, 2.4], [2.6, -1.8, 1.1], [2.8, 1.6, 1.1]]) {
      context.beginPath();
      context.ellipse(px + dx, py + dy, r, r * 0.8, 0, 0, Math.PI * 2);
      context.fill();
    }
  }
}

// The pale edge old water has left on the stones.
function drawWaterline(context, { x, y }) {
  for (const [color, offset, width] of [[COLORS.stainDark, 3, 3], [COLORS.stain, 0, 2]]) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(x - 34, y + 13 + offset);
    for (let i = 1; i <= 6; i += 1) context.lineTo(x - 34 + i * 11, y + 13 + offset + (i % 2 === 0 ? 0 : 1.5));
    context.stroke();
  }
}

// A signpost: its board points up the road.
function drawSign(context, { x, y }) {
  context.fillStyle = COLORS.post;
  context.fillRect(x - 2, y - 20, 4, 24);
  context.fillStyle = COLORS.board;
  context.strokeStyle = COLORS.boardEdge;
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(x + 13, y - 26);
  context.lineTo(x + 13, y - 15);
  context.lineTo(x - 9, y - 15);
  context.lineTo(x - 16, y - 20.5);
  context.lineTo(x - 9, y - 26);
  context.closePath();
  context.fill();
  context.stroke();
}

/** A faint arrow at the end of the road. */
export function drawExitHint(context, marker) {
  const [dx, dy] = FACING_VECTOR[marker.facing] ?? FACING_VECTOR.east;
  for (const [color, width] of [[COLORS.exitEdge, 5], [COLORS.exit, 2.5]]) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(marker.x - 4 * dx + 8 * dy, marker.y - 4 * dy - 8 * dx);
    context.lineTo(marker.x + 5 * dx, marker.y + 5 * dy);
    context.lineTo(marker.x - 4 * dx - 8 * dy, marker.y - 4 * dy + 8 * dx);
    context.stroke();
  }
}

/** Under the one thing an interact key would act on now. */
export function drawReachRing(context, marker, now) {
  context.strokeStyle = `rgba(${COLORS.ring}, ${0.65 + 0.2 * Math.sin(now / 260)})`;
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(marker.x, marker.y + 6, 20, 8, 0, 0, Math.PI * 2);
  context.stroke();
}

/** Water running along its channel: south or east, the way every channel of the ruins falls, unless flow says otherwise. */
export function drawFlowingWater(context, { x, y, w, h, flow }, now) {
  context.fillStyle = COLORS.water;
  context.fillRect(x, y, w, h);
  const down = h > w;
  const length = down ? h : w;
  context.strokeStyle = COLORS.crest;
  context.lineWidth = 1.5;
  context.beginPath();
  const run = now * CREST_UNITS_PER_MS;
  const passed = Math.floor(run / CREST_GAP);
  for (let along = run % CREST_GAP; along < length - 6; along += CREST_GAP) {
    const side = 2 + (Math.abs(Math.floor(along / CREST_GAP) - passed) % 2) * 3;
    const at = flow === "west" || flow === "north" ? length - 6 - along : along;
    if (down) {
      context.moveTo(x + side, y + at);
      context.lineTo(x + side, y + at + 6);
    } else {
      context.moveTo(x + at, y + side);
      context.lineTo(x + at + 6, y + side);
    }
  }
  context.stroke();
}
