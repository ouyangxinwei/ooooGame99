// Composes the CH01-A02 background on the map's own coordinates (0126). Open
// scripts/map-backgrounds.html from a local server. Deterministic.
import { FOREST_SCALE, HEIGHT, K, SHAPES, VILLAGE_SCALE, WIDTH, castShadow, cutOut, loadImage, makeCanvas, mix, paintAlong, paintBarePatches, strip, texture, times } from "./background-tools.js";

const TRAIL = { half: 13, lines: [
  [[-20, 131], [120, 128], [250, 132], [372, 129], [392, 142], [394, 180], [408, 196], [494, 196], [507, 182], [508, 146], [524, 131], [660, 128], [800, 133], [980, 130]],
  [[302, 132], [303, 206]],
] };
// Where the trail went before the log fell: overgrown, still readable.
const OLD_TRAIL = { half: 10, lines: [[[392, 131], [520, 131]]] };
const SIDE_PATH = { half: 7, lines: [[[648, 126], [650, 90], [647, 52]]] };
const CREEK = { half: 23, lines: [[[-30, 272], [140, 274], [260, 267], [390, 256], [520, 254], [650, 266], [790, 276], [990, 273]]] };

/** @returns {Promise<HTMLCanvasElement>} */
export async function composeBackground(root = "..") {
  const forest = await loadImage(`${root}/game/asset/create-a-high-quality-pixel-art-game-background-fo.webp`);
  const village = await loadImage(`${root}/game/asset/a_detailed_top_down_isometric_ish_pixel_art_rpg.png`);
  const grass = texture(forest, [[640, 660, 520, 160], [1180, 600, 330, 200], [760, 420, 300, 160], [1080, 480, 400, 110]], FOREST_SCALE, 420, 7);
  const dirt = texture(village, [[560, 500, 130, 100], [1030, 600, 100, 46], [1240, 300, 80, 70], [640, 390, 80, 100]], VILLAGE_SCALE * 1.1, 900, 21);
  const bed = texture(village, [[180, 716, 160, 70], [440, 716, 170, 72], [880, 738, 230, 58]], VILLAGE_SCALE, 700, 5);
  const [canvas, g] = makeCanvas();
  g.drawImage(grass.canvas, 0, 0);
  paintBarePatches(g, dirt);

  // Forest edges: the south strip keeps its place on the picture; the north one is arranged so that the
  // side path has its gap at x 648.
  strip(g, forest, [0, 700, 2048, 452], 0, 328, { sides: "n", fade: 70 });
  strip(g, forest, [900, 690, 420, 150], 350, 372, { sides: "nesw", fade: 34 });
  strip(g, forest, [1040, 0, 540, 255], 676, 0, { sides: "sw", fade: 26 });
  strip(g, forest, [0, 0, 250, 250], 378, 0, { flip: true, sides: "sew", fade: 22 });
  strip(g, forest, [1130, 0, 260, 95], 604, 0, { sides: "sew", fade: 22 });
  strip(g, forest, [430, 0, 420, 245], 440, 0, { flip: true, sides: "sew", fade: 22 });
  strip(g, forest, [0, 0, 850, 250], 0, 0, { sides: "se", fade: 26 });
  strip(g, forest, [0, 0, 250, 250], 848, 0, { flip: true, sides: "sw", fade: 26 });

  // The drought: yellowed grass, stronger towards the creek.
  g.save();
  g.globalCompositeOperation = "soft-light";
  const dry = g.createLinearGradient(0, 110 * K, 0, 440 * K);
  dry.addColorStop(0, "rgba(214, 160, 70, 0.25)");
  dry.addColorStop(0.45, "rgba(230, 160, 60, 0.75)");
  dry.addColorStop(1, "rgba(214, 160, 70, 0.15)");
  g.fillStyle = dry;
  g.fillRect(0, 90 * K, WIDTH, HEIGHT);
  g.restore();
  paintAlong(g, dirt, { lines: CREEK.lines, half: 34 }, 9, ({ depth, under, over }) => (depth > 0 ? mix(under, over, Math.min(0.8, depth / 12)) : under));

  const path = ({ depth, under, over }) => {
    if (depth <= -1.5) return under;
    if (depth <= 0) return times(under, 0.72);
    return depth < 2 ? times(over, 0.86) : over;
  };
  paintAlong(g, dirt, OLD_TRAIL, 5, ({ depth, under, over }) => (depth > 0 ? mix(under, over, Math.min(0.8, depth / 6)) : under));
  paintAlong(g, dirt, SIDE_PATH, 2.5, path);
  paintAlong(g, dirt, TRAIL, 3, path);
  // Sunk bed: an earth face and its shadow on the north side, a lit rim on the south side.
  paintAlong(g, bed, CREEK, 5, ({ depth, dy, under, over }) => {
    if (depth <= -2) return under;
    if (depth <= 0) return dy < 0 ? times(under, 1.12) : times(under, 0.6);
    if (dy < 0 && depth < 7) return times(mix(over, [92, 58, 34], 0.65), 0.75);
    if (dy < 0 && depth < 15) return times(over, 0.66 + (depth - 7) * 0.04);
    if (dy > 0 && depth < 2.5) return times(over, 1.14);
    return over;
  });

  const [f, v] = [FOREST_SCALE, VILLAGE_SCALE];
  // Remains of the old waterway: wall stones on the bank and at the lookout.
  cutOut(g, village, SHAPES.wall, { at: [760, 262], scale: v, shadow: 0 });
  cutOut(g, village, SHAPES.wall, { at: [104, 258], scale: v * 0.92, flip: true, shadow: 0 });
  cutOut(g, village, SHAPES.wall, { at: [648, 34], scale: v * 0.5, shadow: 0.5 });
  cutOut(g, village, SHAPES.post, { at: [628, 46], scale: v });
  cutOut(g, village, SHAPES.post, { at: [670, 46], scale: v });
  cutOut(g, village, SHAPES.greatRock, { at: [436, 96], scale: v * 0.98 });
  castShadow(g, [[424, 180], [452, 176], [478, 100], [462, 92]]);
  cutOut(g, forest, SHAPES.log, { at: [440, 138], scale: f * 0.8, rotate: -0.72, shadow: 0 });
  for (const [x, y, k, flip] of [[293, 215, 0.62, false], [318, 214, 0.55, true], [299, 224, 0.75, true], [313, 226, 0.68, false]]) {
    cutOut(g, village, SHAPES.smallRock, { at: [x, y], scale: v * k, flip, shadow: 0 });
  }
  drawTrace(g);
  cutOut(g, village, SHAPES.rock, { at: [575, 300], scale: v });
  cutOut(g, village, SHAPES.rock, { at: [163, 256], scale: v * 0.8, flip: true });
  cutOut(g, village, SHAPES.lowRock, { at: [872, 262], scale: v });
  cutOut(g, village, SHAPES.smallRock, { at: [350, 262], scale: v });
  cutOut(g, village, SHAPES.smallRock, { at: [690, 292], scale: v, flip: true });
  cutOut(g, village, SHAPES.smallRock, { at: [466, 232], scale: v, flip: true });
  // The bush is cut by the picture's left edge; two of them meet at that edge.
  cutOut(g, village, SHAPES.bush, { at: [396, 544], scale: v * 0.62, stretch: 0.95, flip: true, shadow: 0, key: true });
  cutOut(g, village, SHAPES.bush, { at: [581, 544], scale: v * 0.62, stretch: 1.42, shadow: 0, key: true });
  return canvas;
}

/** CH01-A02-TRACE: wet stones and a damp stain that runs up the bank, away from the empty bed. */
function drawTrace(g) {
  g.save();
  g.scale(K, K);
  g.globalCompositeOperation = "multiply";
  g.filter = "blur(2px)";
  g.fillStyle = "rgba(120, 146, 164, 0.7)";
  for (const [x, y, rx, ry] of [[305, 219, 21, 9], [292, 211, 9, 5], [319, 210, 8, 4], [308, 232, 7, 7]]) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.globalCompositeOperation = "source-over";
  g.filter = "none";
  g.fillStyle = "rgba(206, 234, 242, 0.85)";
  for (const [x, y, w] of [[289, 210.5, 5], [315, 209.5, 4], [295, 218.5, 6], [310, 220.5, 5], [303, 214, 4], [304, 229, 5], [309, 233, 3]]) g.fillRect(x, y, w, 0.8);
  g.restore();
}

/** Pictures by file name. */
export async function composeAll() {
  return { "ch01-a02-dry-creek-trail.webp": await composeBackground() };
}
