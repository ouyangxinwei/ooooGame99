// Composes the CH01-A03 pictures on the map's own coordinates (0127): the background, the barrier of the
// maintenance entrance (closed and open) and the enemy. Open scripts/map-backgrounds.html?map=a03 from a
// local server. Deterministic.
import { FOREST_SCALE, HEIGHT, K, SHAPES, VILLAGE_SCALE, WIDTH, cutOut, loadImage, makeCanvas, mix, noise, paintAlong, paintBarePatches, strip, texture, times } from "./background-tools.js";

const TRAIL = { half: 12, lines: [
  [[-20, 301], [120, 298], [240, 301], [380, 299], [496, 300], [514, 292], [521, 274], [519, 168], [526, 148], [544, 140], [700, 141], [980, 140]],
] };
const LEVER_PATH = { half: 9, lines: [[[640, 138], [641, 214]]] };
const SIDE_PATH = { half: 8, lines: [[[180, 304], [178, 430], [188, 448], [300, 449], [398, 447]]] };
const CREEK = { half: 14, lines: [[[-30, 424], [150, 422], [330, 424], [480, 427], [640, 432], [800, 430], [990, 432]]] };
// The village picture's old wall and boulders form the rock corridor.
const CORRIDOR = [
  ["greatRock", 742, 78, 1], ["greatRock", 834, 74, 1.05], ["wall", 780, 98, 1.05],
  ["wall", 782, 119, 1.08], ["wall", 926, 187, 1.05], ["wall", 780, 186, 1.05], ["greatRock", 746, 206, 0.95], ["greatRock", 832, 208, 1],
];

async function composeBackground(forest, village) {
  const [f, v] = [FOREST_SCALE, VILLAGE_SCALE];
  const grass = texture(forest, [[640, 660, 520, 160], [1180, 600, 330, 200], [760, 420, 300, 160], [1080, 480, 400, 110]], f, 420, 11);
  const dirt = texture(village, [[560, 500, 130, 100], [1030, 600, 100, 46], [1240, 300, 80, 70], [640, 390, 80, 100]], v * 1.1, 900, 33);
  const bed = texture(village, [[180, 716, 160, 70], [440, 716, 170, 72], [880, 738, 230, 58]], v * 0.8, 1000, 9);
  const [canvas, g] = makeCanvas();
  g.drawImage(grass.canvas, 0, 0);
  paintBarePatches(g, dirt, { creekY: 400, bias: 0.5, most: 0.72 });

  // The woods close in: the picture's own north-west corner, then crowns along the top and the east.
  strip(g, forest, [1040, 0, 540, 225], 300, 0, { flip: true, sides: "sew", fade: 22 });
  strip(g, forest, [1040, 0, 540, 225], 450, 0, { sides: "sew", fade: 22 });
  strip(g, forest, [0, 0, 860, 520], 0, 0, { sides: "se", fade: 60 });
  strip(g, forest, [1040, 0, 540, 225], 690, 0, { sides: "sw", fade: 26 });
  strip(g, forest, [430, 0, 420, 225], 520, 0, { flip: true, sides: "sew", fade: 22 });
  strip(g, forest, [0, 0, 250, 235], 392, 0, { flip: true, sides: "sew", fade: 22 });
  strip(g, forest, [0, 0, 250, 235], 848, 0, { flip: true, sides: "sw", fade: 26 });
  strip(g, forest, [1700, 480, 348, 380], 797, 208, { sides: "nsw", fade: 44 });
  strip(g, forest, [1370, 850, 290, 260], 668, 226, { sides: "nesw", fade: 40 });
  strip(g, forest, [440, 820, 320, 176], 560, 330, { sides: "nesw", fade: 22 });
  strip(g, forest, [0, 1000, 2048, 152], 0, 469, { sides: "n", fade: 40 });

  // Deeper, drier woods: cooler light, less green towards the creek.
  g.save();
  g.globalCompositeOperation = "multiply";
  g.fillStyle = "rgb(206, 208, 196)";
  g.fillRect(0, 0, WIDTH, HEIGHT);
  g.globalCompositeOperation = "soft-light";
  const dry = g.createLinearGradient(0, 180 * K, 0, HEIGHT);
  dry.addColorStop(0, "rgba(214, 150, 70, 0.2)");
  dry.addColorStop(0.55, "rgba(226, 150, 60, 0.8)");
  dry.addColorStop(1, "rgba(200, 150, 80, 0.3)");
  g.fillStyle = dry;
  g.fillRect(0, 180 * K, WIDTH, HEIGHT);
  g.restore();
  paintClearing(g, dirt);

  const path = ({ depth, under, over }) => {
    if (depth <= -1.5) return under;
    if (depth <= 0) return times(under, 0.72);
    return times(over, depth < 2 ? 0.78 : 0.92);
  };
  const faint = ({ depth, under, over }) => (depth > 0 ? mix(under, times(over, 0.9), Math.min(0.75, depth / 5)) : under);
  paintAlong(g, dirt, SIDE_PATH, 3, faint);
  paintAlong(g, dirt, { lines: CREEK.lines, half: 21 }, 7, ({ depth, under, over }) => (depth > 0 ? mix(under, over, Math.min(0.75, depth / 10)) : under));
  paintAlong(g, bed, CREEK, 4, ({ depth, dy, under, over }) => {
    if (depth <= -2) return under;
    if (depth <= 0) return times(under, dy < 0 ? 1.1 : 0.6);
    if (dy < 0 && depth < 5) return times(mix(over, [92, 58, 34], 0.65), 0.7);
    if (dy < 0 && depth < 10) return times(over, 0.62 + (depth - 5) * 0.05);
    return times(over, 0.94);
  });
  paintAlong(g, dirt, LEVER_PATH, 2.5, path);
  paintAlong(g, dirt, TRAIL, 3, path);
  drawPipe(g);
  drawPawPrints(g);

  for (const [shape, x, y, size] of CORRIDOR) cutOut(g, village, SHAPES[shape], { at: [x, y], scale: v * size, shadow: 0.45, flip: x % 4 === 0 });
  cutOut(g, village, SHAPES.lowRock, { at: [641, 242], scale: v, shadow: 0.4 });
  cutOut(g, village, SHAPES.rock, { at: [470, 416], scale: v * 0.8 });
  cutOut(g, village, SHAPES.smallRock, { at: [70, 416], scale: v });
  cutOut(g, village, SHAPES.smallRock, { at: [842, 440], scale: v, flip: true });
  cutOut(g, village, SHAPES.bush, { at: [396, 545], scale: v * 0.44, stretch: 0.95, flip: true, shadow: 0, key: true });
  cutOut(g, village, SHAPES.bush, { at: [525, 545], scale: v * 0.44, stretch: 1.4, shadow: 0, key: true });
  return canvas;
}

/** Trodden ground where the encounter takes place (reserved space x 260..480, y 220..380). */
function paintClearing(target, dirt) {
  const out = target.getImageData(0, 0, WIDTH, HEIGHT);
  const from = dirt.getImageData(0, 0, WIDTH, HEIGHT).data;
  for (let py = 190 * K; py < 400 * K; py += 1) {
    for (let px = 210 * K; px < 520 * K; px += 1) {
      const [x, y] = [px / K, py / K];
      const reach = 1 - Math.hypot((x - 370) / 132, (y - 302) / 82);
      const amount = reach + noise(x / 22, y / 14) * 0.22 + noise((px >> 1) / 3, (py >> 1) / 3) * 0.14;
      if (amount <= 0) continue;
      const i = (py * WIDTH + px) * 4;
      const t = Math.min(0.7, amount * 2.4);
      for (let c = 0; c < 3; c += 1) out.data[i + c] = out.data[i + c] * (1 - t) + from[i + c] * 0.93 * t;
    }
  }
  target.putImageData(out, 0, 0);
}

/** The old bronze pipe that joins the lever to the barrier: shows which device moves which obstacle. */
function drawPipe(g) {
  g.save();
  g.scale(K, K);
  g.lineJoin = "round";
  for (const [color, width, dy] of [["rgba(20, 24, 16, 0.45)", 6, 2], ["#3f2c1c", 5, 0], ["#9a6a35", 3, 0], ["#d8a35a", 1, -0.8]]) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(648, 232 + dy);
    g.lineTo(692, 232 + dy);
    g.lineTo(692, 214 + dy);
    g.lineTo(772, 214 + dy);
    g.lineTo(772, 160 + dy);
    g.stroke();
  }
  g.fillStyle = "#6f4a26";
  for (const [x, y, w, h] of [[666, 229, 4, 7], [689, 229, 7, 7], [689, 211, 7, 7], [730, 211, 4, 7], [769, 211, 7, 7]]) g.fillRect(x, y, w, h);
  g.restore();
}

/** Tracks from the turn-off to CH01-A03-TRACKS, clearer at the marker (0069). */
function drawPawPrints(g) {
  g.save();
  g.scale(K, K);
  const prints = [[206, 320], [214, 332], [204, 348], [196, 372], [190, 398], [214, 446], [252, 452], [300, 446], [336, 452], [362, 436], [372, 424], [386, 428], [394, 416]];
  prints.forEach(([x, y], index) => {
    g.fillStyle = `rgba(58, 34, 18, ${0.35 + index * 0.035})`;
    g.beginPath();
    g.ellipse(x, y, 3, 2.3, 0, 0, Math.PI * 2);
    g.fill();
    for (const [dx, dy] of [[-3, -3], [0, -4.2], [3, -3]]) {
      g.beginPath();
      g.ellipse(x + dx, y + dy, 1.1, 1.2, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
  g.restore();
}

/**
 * Two cells of 80x80 units around the gate's centre (772, 140): the fallen trunks and stones that close
 * the corridor, and the same pieces pushed against its walls.
 */
function composeBarrier(forest, village) {
  const [canvas, g] = makeCanvas(320, 160);
  const [f, v] = [FOREST_SCALE, VILLAGE_SCALE];
  const place = (cell, image, shape, x, y, options) => cutOut(g, image, SHAPES[shape], { at: [cell * 80 + 40 + x, 40 + y], ...options });
  place(0, village, "rock", 6, -6, { scale: v * 0.95 });
  place(0, village, "lowRock", -9, 2, { scale: v * 0.8 });
  place(0, village, "rock", 5, 11, { scale: v * 1.05, flip: true });
  place(0, forest, "log", -3, 2, { scale: f * 0.62, rotate: -0.7, shadow: 0 });
  place(0, village, "rock", -8, 27, { scale: v * 0.95 });
  place(0, village, "rock", 12, 27, { scale: v * 0.85, flip: true });
  place(0, village, "smallRock", 0, 30, { scale: v });
  place(1, forest, "log", 6, -21, { scale: f * 0.5, rotate: 0.36, shadow: 0 });
  place(1, village, "rock", -18, -14, { scale: v * 0.75 });
  place(1, village, "smallRock", 24, -13, { scale: v * 0.8 });
  place(1, village, "rock", 20, 34, { scale: v * 0.85, flip: true });
  place(1, village, "lowRock", -10, 32, { scale: v * 0.8 });
  return canvas;
}

/** Two cells of 160x160 pixels, feet on the lower edge: the enemy, and its white flash when hit. */
function composeEnemy(monster) {
  const [box, size] = [[262, 248, 1066, 1090], 160];
  const [full, c] = makeCanvas(box[2], box[3]);
  c.drawImage(monster, -box[0], -box[1]);
  const picture = c.getImageData(0, 0, box[2], box[3]);
  const { data } = picture;
  // The cut-out carries a thin magenta outline from its old background.
  for (let i = 0; i < data.length; i += 4) if (data[i] > data[i + 1] * 1.5 + 25 && data[i + 2] > data[i + 1] * 1.5 + 25) data[i + 3] = 0;
  c.putImageData(picture, 0, 0);
  const [canvas, g] = makeCanvas(size * 2, size);
  g.imageSmoothingQuality = "high";
  const width = (size * box[2]) / box[3];
  for (const cell of [0, 1]) g.drawImage(full, cell * size + (size - width) / 2, 0, width, size);
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = "rgba(255, 250, 235, 0.88)";
  g.fillRect(size, 0, size, size);
  return canvas;
}

/** Pictures by file name. */
export async function composeAll(root = "..") {
  const [forest, village, monster] = await Promise.all([
    loadImage(`${root}/game/asset/create-a-high-quality-pixel-art-game-background-fo.webp`),
    loadImage(`${root}/game/asset/a_detailed_top_down_isometric_ish_pixel_art_rpg.png`),
    loadImage(`${root}/game/asset/forest_monster_cutout.png`),
  ]);
  return {
    "ch01-a03-dry-creek-forest.webp": await composeBackground(forest, village),
    "ch01-a03-barrier.webp": composeBarrier(forest, village),
    "forest-raider.webp": composeEnemy(monster),
  };
}
