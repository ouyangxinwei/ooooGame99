/**
 * @module render/confluence-looks
 * Responsibility: the temporary picture of the place where the waters meet (0208): its pool, the worn steps round it, the
 *   two stone tables, and what the pool shows once it is decided; all drawn by the program on the shapes of the area data.
 * Owns state: none.
 * Public API: CONFLUENCE_LOOKS
 * Depends on: none
 *
 * Used next to the looks of render/ruins-layer. Every shape stays inside its item, so what is solid looks solid.
 */
const COLORS = Object.freeze({
  edge: "#4d4b43",
  stone: "#8d8878",
  stoneLight: "#a8a291",
  stoneDark: "#625e52",
  water: "#4a93b5",
  deep: "#376f8d",
  ripple: "rgba(201, 238, 250, 0.55)",
  mirror: "rgba(24, 48, 60, 0.75)",
  timber: "#8a6a48",
  roof: "#6d7b84",
  wall: "#c2b594",
  person: "#d9b48f",
  coat: "#a5714f",
  linked: "#8fe3f5",
  dark: "#50564f",
  cloth: "#b9ab86",
});

export const CONFLUENCE_LOOKS = Object.freeze({ meetingPool: drawMeetingPool, wornSteps: drawWornSteps, stoneTable: drawStoneTable, poolScenes: drawPoolScenes });

function drawMeetingPool(context, { x, y, w, h }, area, now) {
  const [cx, cy] = [x + w / 2, y + h / 2];
  ellipse(context, COLORS.edge, cx, cy, w / 2, h / 2);
  ellipse(context, COLORS.water, cx, cy, w / 2 - 4, h / 2 - 4);
  ellipse(context, COLORS.deep, cx, cy, w / 3, h / 3);
  // Everything goes slowly once round before it leaves.
  const turn = ((now ?? 0) / 6000) % (Math.PI * 2);
  context.strokeStyle = COLORS.ripple;
  context.lineWidth = 2;
  for (const [part, from] of [[0.86, 0], [0.7, 2], [0.5, 4]]) {
    for (const half of [0, Math.PI]) {
      context.beginPath();
      context.ellipse(cx, cy, (w / 2) * part, (h / 2) * part, 0, turn + from + half, turn + from + half + 1.1);
      context.stroke();
    }
  }
}

/** Three rings of low steps, worn in the middle of each side. */
function drawWornSteps(context, { x, y, w, h }) {
  const [cx, cy] = [x + w / 2, y + h / 2];
  [COLORS.stoneDark, COLORS.stone, COLORS.stoneLight].forEach((color, index) => {
    ellipse(context, COLORS.edge, cx, cy, w / 2 - index * 8, h / 2 - index * 8);
    ellipse(context, color, cx, cy, w / 2 - index * 8 - 1, h / 2 - index * 8 - 1);
  });
}

/** A table of stone; on its top two rings, joined by a line or each for itself. */
function drawStoneTable(context, { x, y, w, h, joined }) {
  fill(context, COLORS.edge, x, y, w, h);
  fill(context, COLORS.stoneLight, x + 2, y + 2, w - 4, h - 14);
  fill(context, COLORS.stoneDark, x + 2, y + h - 12, w - 4, 10);
  const middle = y + 2 + (h - 14) / 2;
  context.strokeStyle = COLORS.stoneDark;
  context.lineWidth = 2;
  for (const at of [x + w * 0.3, x + w * 0.7]) {
    context.beginPath();
    context.arc(at, middle, 6, 0, Math.PI * 2);
    context.stroke();
  }
  if (joined) line(context, x + w * 0.3 + 6, middle, x + w * 0.7 - 6, middle);
}

/** Left the well of the city, in the middle the settlement and the fields, right the camp. */
function drawPoolScenes(context, { x, y, w, h, linked }) {
  const [cx, cy] = [x + w / 2, y + h / 2];
  ellipse(context, COLORS.mirror, cx, cy, w / 2 - 10, h / 2 - 10);
  drawWell(context, cx - 82, cy, linked);
  drawSettlement(context, cx, cy, linked);
  drawCamp(context, cx + 82, cy, linked);
}

function drawWell(context, x, y, linked) {
  // Cut open: how high the water stands.
  fill(context, COLORS.stone, x - 16, y - 18, 32, 44);
  fill(context, COLORS.mirror, x - 10, y - 18, 20, 40);
  const level = linked ? 18 : 7;
  fill(context, COLORS.water, x - 10, y + 22 - level, 20, level);
  if (linked) {
    // The board with the watches.
    fill(context, COLORS.timber, x + 22, y - 12, 3, 26);
    fill(context, COLORS.wall, x + 17, y - 16, 14, 12);
    line(context, x + 19, y - 12, x + 29, y - 12);
    line(context, x + 19, y - 8, x + 27, y - 8);
  } else {
    // Someone digs an old channel free.
    fill(context, COLORS.stoneDark, x + 19, y + 14, 22, 5);
    drawBody(context, x + 27, y + 4);
    line(context, x + 30, y + 2, x + 37, y + 13);
  }
}

function drawSettlement(context, x, y, linked) {
  for (const side of [-1, 1]) {
    const at = x + side * 24;
    fill(context, COLORS.wall, at - 8, y - 16, 16, 13);
    shape(context, COLORS.roof, [[at - 11, y - 16], [at, y - 25], [at + 11, y - 16]]);
    fill(context, COLORS.water, at - 14, y + 4, 28, 5);
  }
  // The stone that joins the two, and its line while it is alight.
  if (linked) fill(context, COLORS.linked, x - 12, y - 2, 24, 3);
  context.fillStyle = linked ? COLORS.linked : COLORS.dark;
  context.beginPath();
  context.arc(x, y - 1, 6, 0, Math.PI * 2);
  context.fill();
  if (linked) drawBody(context, x - 26, y + 20);
}

function drawCamp(context, x, y, linked) {
  if (linked) {
    shape(context, COLORS.cloth, [[x - 22, y + 8], [x - 8, y - 18], [x + 6, y + 8]]);
    drawBody(context, x + 12, y + 2);
    drawBody(context, x + 24, y + 2);
    fill(context, COLORS.stone, x + 14, y + 12, 10, 8);
    return;
  }
  // The tents are rolled up, the place is empty.
  for (const row of [0, 1]) fill(context, COLORS.cloth, x - 18, y - 2 + row * 9, 30, 6);
  fill(context, COLORS.timber, x + 16, y - 12, 3, 28);
}

function drawBody(context, x, y) {
  fill(context, COLORS.coat, x - 3, y, 6, 10);
  context.fillStyle = COLORS.person;
  context.beginPath();
  context.arc(x, y - 3, 3.5, 0, Math.PI * 2);
  context.fill();
}

function line(context, fromX, fromY, toX, toY) {
  context.strokeStyle = COLORS.stoneDark;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(fromX, fromY);
  context.lineTo(toX, toY);
  context.stroke();
}

function ellipse(context, color, x, y, radiusX, radiusY) {
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  context.fill();
}

function shape(context, color, points) {
  context.fillStyle = color;
  context.beginPath();
  points.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
  context.closePath();
  context.fill();
}

function fill(context, color, x, y, w, h) {
  context.fillStyle = color;
  context.fillRect(x, y, w, h);
}
