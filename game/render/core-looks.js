/**
 * @module render/core-looks
 * Responsibility: the temporary picture of what chapter 4 adds round the central core (0203): the wall with a mark for
 *   every place, the camp and those who wait in it, the bench, lock and coat of
 *   the works, the starting ring and console of the core, the round floor of its guardian; all drawn by the program on the shapes of the area data.
 * Owns state: none.
 * Public API: CORE_LOOKS
 * Depends on: none
 *
 * Used next to the looks of render/ruins-layer. Every shape stays inside its item, so what is solid looks solid.
 */
const COLORS = Object.freeze({
  joint: "#33322d",
  stone: "#8d8878",
  stoneDark: "#625e52",
  stoneLight: "#a8a291",
  groove: "#3a352c",
  water: "#4f9fc4",
  cloth: "#8f8468",
  clothDark: "#6b624c",
  patch: "#7a5f45",
  timber: "#6b5136",
  skin: "#c79d78",
  hair: "#3f342a",
  mechanism: "#d07a2c",
  coat: "#4d6672",
  shadow: "rgba(12, 12, 10, 0.35)",
});

export const CORE_LOOKS = Object.freeze({ markWall: drawMarkWall, tent: drawTent, waterBucket: drawWaterBucket, sittingPeople: drawSittingPeople, struckMark: drawStruckMark, workbench: drawWorkbench, safetyLock: drawSafetyLock, hangingCoat: drawHangingCoat, startRing: drawStartRing, controlDesk: drawControlDesk, lockedGate: drawLockedGate, carriedGoods: drawCarriedGoods, roundFloor: drawRoundFloor, fallenRing: drawFallenRing });

/** A wall from end to end full of marks, no two rows alike; below each a groove. Few of them are still wet. */
function drawMarkWall(context, { x, y, w, h }) {
  fill(context, COLORS.joint, x, y, w, h);
  fill(context, COLORS.stoneDark, x + 2, y + 2, w - 4, h - 4);
  fill(context, COLORS.stone, x + 5, y + 5, w - 10, h - 14);
  const [COLUMN, ROW] = [15, 16];
  const [columns, rows] = [Math.floor((w - 20) / COLUMN), Math.floor((h - 22) / ROW)];
  const left = x + (w - columns * COLUMN) / 2;
  for (let row = 0; row < rows; row += 1) {
    for (let i = 0; i < columns; i += 1) {
      const [cx, cy] = [left + (i + 0.5) * COLUMN, y + 11 + row * ROW];
      const kind = (i * 7 + row * 5) % 4;
      const wet = (i * 13 + row * 29) % 9 === 0;
      drawMark(context, cx, cy + 3, kind, wet ? COLORS.stoneLight : COLORS.groove);
      fill(context, wet ? COLORS.water : COLORS.groove, cx - 1, cy + 8, 2, 5);
    }
  }
}

/** One place's sign: a ring, a ring with its channel, a fork or two bars. */
function drawMark(context, x, y, kind, color) {
  context.strokeStyle = color;
  context.lineWidth = 1.3;
  context.beginPath();
  if (kind < 2) context.arc(x, y, 3, 0, Math.PI * 2);
  if (kind === 1) strokeLine(context, x - 5, y, x + 5, y);
  if (kind === 2) {
    strokeLine(context, x, y + 4, x, y);
    strokeLine(context, x - 4, y - 4, x, y);
    strokeLine(context, x + 4, y - 4, x, y);
  }
  if (kind === 3) {
    strokeLine(context, x - 4, y - 2, x + 4, y - 2);
    strokeLine(context, x - 4, y + 2, x + 4, y + 2);
  }
  context.stroke();
}

function strokeLine(context, fromX, fromY, toX, toY) {
  context.moveTo(fromX, fromY);
  context.lineTo(toX, toY);
}

/** A tent seen from above its front: patched cloth over a ridge, open to the south. */
function drawTent(context, { x, y, w, h }) {
  fill(context, COLORS.shadow, x + 2, y + h - 4, w - 4, 4);
  shape(context, COLORS.clothDark, [[x + 2, y + h - 4], [x + w * 0.22, y + 4], [x + w * 0.78, y + 4], [x + w - 2, y + h - 4]]);
  shape(context, COLORS.cloth, [[x + 7, y + h - 7], [x + w * 0.25, y + 8], [x + w * 0.75, y + 8], [x + w - 7, y + h - 7]]);
  shape(context, COLORS.groove, [[x + w * 0.38, y + h - 7], [x + w / 2, y + h * 0.36], [x + w * 0.62, y + h - 7]]);
  fill(context, COLORS.timber, x + w / 2 - 1.5, y + 2, 3, h * 0.4);
  fill(context, COLORS.patch, x + w * 0.24, y + h * 0.5, 15, 11);
  fill(context, COLORS.patch, x + w * 0.7, y + h * 0.3, 11, 13);
}

/** A great tub of boards, looked into from above. level: how full it is, 0 to 1. */
function drawWaterBucket(context, { x, y, w, h, level }) {
  const [cx, cy, r] = [x + w / 2, y + h / 2, Math.min(w, h) / 2];
  disc(context, COLORS.joint, cx, cy, r);
  disc(context, COLORS.timber, cx, cy, r - 1);
  context.strokeStyle = COLORS.joint;
  context.lineWidth = 1;
  context.beginPath();
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6;
    strokeLine(context, cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7), cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1));
  }
  context.stroke();
  disc(context, COLORS.groove, cx, cy, r - 7);
  disc(context, COLORS.water, cx, cy, (r - 8) * Math.sqrt(level));
}

/** People sitting side by side, wrapped in what they brought. */
function drawSittingPeople(context, { x, y, w, h }) {
  const COATS = [COLORS.patch, COLORS.clothDark, COLORS.stoneDark, COLORS.cloth];
  const place = w / COATS.length;
  COATS.forEach((coat, i) => {
    const cx = x + (i + 0.5) * place;
    fill(context, COLORS.shadow, cx - 11, y + h - 4, 22, 4);
    shape(context, COLORS.joint, [[cx - 11, y + h - 2], [cx - 7, y + 11], [cx + 7, y + 11], [cx + 11, y + h - 2]]);
    shape(context, coat, [[cx - 10, y + h - 3], [cx - 6, y + 12], [cx + 6, y + 12], [cx + 10, y + h - 3]]);
    disc(context, COLORS.joint, cx, y + 7, 6.5);
    disc(context, COLORS.skin, cx, y + 8, 5);
    fill(context, COLORS.hair, cx - 5, y + 2, 10, 4);
  });
}

/** One sign of the wall with a stroke through it; carved: and the same sign cut anew beside it. */
function drawStruckMark(context, { x, y, w, h, carved = false }) {
  fill(context, COLORS.stone, x, y, w, h);
  const [left, right, cy] = [x + w * 0.27, x + w * 0.73, y + h * 0.38];
  drawMark(context, left, cy, 1, COLORS.groove);
  fill(context, COLORS.groove, left - 1, cy + 7, 2, 7);
  context.beginPath();
  strokeLine(context, left - 7, cy + 6, left + 7, cy - 6);
  strokeLine(context, left - 7, cy + 9, left + 7, cy - 3);
  context.stroke();
  if (!carved) return;
  drawMark(context, right, cy + 1, 1, COLORS.stoneLight);
  fill(context, COLORS.stoneLight, right - 1, cy + 8, 2, 7);
}

/** A long bench, its tools in a row from small to great. */
function drawWorkbench(context, { x, y, w, h }) {
  fill(context, COLORS.shadow, x, y + h - 4, w, 4);
  fill(context, COLORS.joint, x, y, w, h - 4);
  fill(context, COLORS.timber, x + 1.5, y + 1.5, w - 3, h - 13);
  fill(context, COLORS.patch, x + 1.5, y + h - 11, w - 3, 5.5);
  for (let i = 0; i < 9; i += 1) {
    const [at, length] = [x + 8 + (i * (w - 16)) / 9, 5 + i * 1.2];
    fill(context, COLORS.clothDark, at, y + 4, 3, length * 0.6);
    fill(context, COLORS.stoneLight, at, y + 4 + length * 0.6, 3, length * 0.4);
  }
}

/** A lock as high as a man beside the door: its bolt lies across it, or has been drawn back. */
function drawSafetyLock(context, { x, y, w, h, open = false }) {
  fill(context, COLORS.joint, x, y, w, h);
  fill(context, COLORS.stoneDark, x + 1.5, y + 1.5, w - 3, h - 3);
  disc(context, COLORS.groove, x + w / 2, y + h / 2, w * 0.36);
  if (open) fill(context, COLORS.mechanism, x + w / 2 - 2, y + 4, 4, h - 8);
  else fill(context, COLORS.mechanism, x + 2, y + h / 2 - 2.5, w - 4, 5);
  disc(context, open ? COLORS.water : COLORS.joint, x + w / 2, y + h / 2, 3);
}

/** A coat on its peg, patched at the shoulders. */
function drawHangingCoat(context, { x, y, w, h }) {
  fill(context, COLORS.timber, x + w / 2 - 2, y, 4, 5);
  shape(context, COLORS.joint, [[x + w * 0.3, y + 3], [x + w * 0.7, y + 3], [x + w, y + h * 0.5], [x + w * 0.84, y + h], [x + w * 0.16, y + h], [x, y + h * 0.5]]);
  shape(context, COLORS.coat, [[x + w * 0.33, y + 4.5], [x + w * 0.67, y + 4.5], [x + w - 2, y + h * 0.5], [x + w * 0.8, y + h - 1.5], [x + w * 0.2, y + h - 1.5], [x + 2, y + h * 0.5]]);
  fill(context, COLORS.patch, x + w * 0.24, y + h * 0.2, 5, 5);
  fill(context, COLORS.patch, x + w * 0.6, y + h * 0.22, 4, 6);
  fill(context, COLORS.joint, x + w / 2 - 0.5, y + 6, 1, h - 8);
}

/** The ring that starts the core, lying in its pool: a broad band with notches, seen from above. turning: how fast. */
function drawStartRing(context, { x, y, w, h, turning = 0 }, area, now) {
  const [cx, cy, r] = [x + w / 2, y + h / 2, Math.min(w, h) / 2];
  band(context, COLORS.joint, cx, cy, r - 9, 18);
  band(context, COLORS.stoneLight, cx, cy, r - 9, 14);
  band(context, COLORS.stoneDark, cx, cy, r - 9, 2);
  context.save();
  context.translate(cx, cy);
  context.rotate(turning ? (now / 1000) * turning : 0);
  for (let i = 0; i < 12; i += 1) {
    context.rotate(Math.PI / 6);
    fill(context, i % 4 === 0 ? COLORS.mechanism : COLORS.groove, -2, -r + 4, 4, 10);
  }
  context.restore();
}

/** A sloping desk of stone with three lines of writing. */
function drawControlDesk(context, { x, y, w, h }) {
  fill(context, COLORS.shadow, x, y + h - 3, w, 5);
  fill(context, COLORS.joint, x, y, w, h);
  fill(context, COLORS.stoneLight, x + 1.5, y + 1.5, w - 3, h - 7);
  fill(context, COLORS.stoneDark, x + 1.5, y + h - 5, w - 3, 3.5);
  for (let i = 0; i < 3; i += 1) fill(context, COLORS.mechanism, x + 8 + i * ((w - 14) / 3), y + 5, (w - 14) / 3 - 6, 2.5);
}

/** A sluice gate that is down, with a bar of stone across it. */
function drawLockedGate(context, { x, y, w, h }) {
  fill(context, COLORS.stoneDark, x, y, 7, h);
  fill(context, COLORS.stoneDark, x + w - 7, y, 7, h);
  fill(context, COLORS.joint, x + 6, y + 11, w - 12, 18);
  for (let i = 0; i < 4; i += 1) fill(context, i % 2 ? COLORS.patch : COLORS.timber, x + 7, y + 12 + i * 4, w - 14, 3.5);
  fill(context, COLORS.mechanism, x + 4, y + 9, w - 8, 3.5);
  fill(context, COLORS.joint, x - 1, y + 16, w + 2, 7);
  fill(context, COLORS.stoneLight, x, y + 17, w, 5);
}

/** Baskets, rolled cloth and pipes, set down side by side. */
function drawCarriedGoods(context, { x, y, w, h }) {
  fill(context, COLORS.shadow, x, y + h - 4, w, 5);
  const place = w / 3;
  fill(context, COLORS.joint, x, y + h * 0.3, place - 3, h * 0.7);
  fill(context, COLORS.timber, x + 1.5, y + h * 0.3 + 1.5, place - 6, h * 0.7 - 3);
  fill(context, COLORS.patch, x + 1.5, y + h * 0.6, place - 6, 3);
  for (let i = 0; i < 3; i += 1) {
    disc(context, COLORS.joint, x + place * 1.3, y + h - 7 - i * 9, 6);
    disc(context, COLORS.cloth, x + place * 1.3, y + h - 7 - i * 9, 4.5);
  }
  for (let i = 0; i < 4; i += 1) fill(context, i % 2 ? COLORS.stoneDark : COLORS.stoneLight, x + place * 2, y + h - 6 - i * 6, place - 2, 4.5);
}

/** The floor of a round hall: three circles of stone round the place where the pillar stood. */
function drawRoundFloor(context, { x, y, w, h }) {
  const [cx, cy] = [x + w / 2, y + h / 2];
  context.globalAlpha = 0.5;
  for (const part of [1, 0.7, 0.4]) {
    for (const [width, colour] of [[8, COLORS.stoneDark], [5, COLORS.stone]]) {
      context.strokeStyle = colour;
      context.lineWidth = width;
      context.beginPath();
      context.ellipse(cx, cy, (w / 2 - 5) * part, (h / 2 - 5) * part, 0, 0, Math.PI * 2);
      context.stroke();
    }
  }
  context.globalAlpha = 1;
}

/** A whole ring of stone, flat on the floor. */
function drawFallenRing(context, { x, y, w, h }) {
  for (const [width, colour] of [[9, COLORS.joint], [6, COLORS.stoneLight]]) {
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.beginPath();
    context.ellipse(x + w / 2, y + h / 2, w / 2 - 5, h / 2 - 5, 0, 0, Math.PI * 2);
    context.stroke();
  }
}

function band(context, color, x, y, r, width) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.beginPath();
  context.arc(x, y, r, 0, Math.PI * 2);
  context.stroke();
}

function disc(context, color, x, y, r) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, r, 0, Math.PI * 2);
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
