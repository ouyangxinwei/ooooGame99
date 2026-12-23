/**
 * @module render/core-looks
 * Responsibility: the temporary picture of what chapter 4 adds round the central core (0203): the wall with a mark for
 *   every place, drawn by the program on the shapes of the area data.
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
});

export const CORE_LOOKS = Object.freeze({ markWall: drawMarkWall });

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

function fill(context, color, x, y, w, h) {
  context.fillStyle = color;
  context.fillRect(x, y, w, h);
}
