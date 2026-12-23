/**
 * @module render/deep-looks
 * Responsibility: the temporary picture of what chapter 3 adds below and above ground (0194): the mouths of great
 *   pipes and a walled up branch, drawn by the program on the shapes of the area data.
 * Owns state: none.
 * Public API: DEEP_LOOKS
 * Depends on: none
 *
 * Used next to the looks of render/ruins-layer. Every shape stays inside its item, so what is solid looks solid.
 */
const COLORS = Object.freeze({
  joint: "#33322d",
  stone: "#8d8878",
  stoneDark: "#625e52",
  stoneLight: "#a8a291",
  depth: "#17191a",
  mortar: "#b9b2a0",
});

export const DEEP_LOOKS = Object.freeze({ pipeMouth: drawPipeMouth, sealedStones: drawSealedStones });

/** The round end of a pipe a grown person could stand in. */
function drawPipeMouth(context, { x, y, w, h }) {
  const r = Math.min(w, h) / 2;
  const [cx, cy] = [x + w / 2, y + h / 2];
  disc(context, COLORS.joint, cx, cy, r);
  disc(context, COLORS.stone, cx, cy, r - 1);
  disc(context, COLORS.stoneDark, cx, cy, r - 5);
  disc(context, COLORS.depth, cx, cy + 1, r - 8);
}

/** An opening like the others, filled with stones of every size; the light mortar is newer than the wall. */
function drawSealedStones(context, { x, y, w, h }) {
  fill(context, COLORS.joint, x, y, w, h);
  fill(context, COLORS.stoneDark, x + 2, y + 2, w - 4, h - 4);
  fill(context, COLORS.mortar, x + 8, y + 8, w - 16, h - 10);
  for (let row = 0; row < 5; row += 1) {
    const height = (h - 12) / 5;
    for (let at = x + 9, i = 0; at < x + w - 12; i += 1) {
      const width = Math.min(9 + ((row * 7 + i * 5) % 9), x + w - 9 - at);
      fill(context, (row + i) % 3 ? COLORS.stone : COLORS.stoneLight, at, y + 9 + row * height, width - 2, height - 2);
      at += width;
    }
  }
}

function disc(context, color, x, y, r) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, r, 0, Math.PI * 2);
  context.fill();
}

function fill(context, color, x, y, w, h) {
  context.fillStyle = color;
  context.fillRect(x, y, w, h);
}
