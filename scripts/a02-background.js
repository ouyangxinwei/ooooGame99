// Composes the CH01-A02 background from two pictures already in the repository, on the map's own
// coordinates (0126). Browser only; open scripts/a02-background.html from a local server. Deterministic.
// World units are the game's (960x540); the picture is drawn at 2 pixels per unit.
const K = 2;
const WIDTH = 960 * K;
const HEIGHT = 540 * K;
const FOREST_SCALE = WIDTH / 2048;
const VILLAGE_SCALE = WIDTH / 1672;

const TRAIL = { half: 13, lines: [
  [[-20, 131], [120, 128], [250, 132], [372, 129], [392, 142], [394, 180], [408, 196], [494, 196], [507, 182], [508, 146], [524, 131], [660, 128], [800, 133], [980, 130]],
  [[302, 132], [303, 206]],
] };
// Where the trail went before the log fell: overgrown, still readable.
const OLD_TRAIL = { half: 10, lines: [[[392, 131], [520, 131]]] };
const SIDE_PATH = { half: 7, lines: [[[648, 126], [650, 90], [647, 52]]] };
const CREEK = { half: 23, lines: [[[-30, 272], [140, 274], [260, 267], [390, 256], [520, 254], [650, 266], [790, 276], [990, 273]]] };

const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

function makeCanvas(width = WIDTH, height = HEIGHT) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext("2d", { willReadFrequently: true })];
}

function makeRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const hash = (x, y) => {
  const n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  const m = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((m ^ (m >>> 16)) >>> 0) / 2 ** 32;
};
/** Smooth noise in [-1, 1]. */
function noise(x, y) {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const s = (t) => t * t * (3 - 2 * t);
  const [fx, fy] = [s(x - ix), s(y - iy)];
  const top = hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx;
  const bottom = hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx;
  return (top * (1 - fy) + bottom * fy) * 2 - 1;
}

/** Distance in units to the nearest line, and the side (dy < 0: north of it). */
function nearest(lines, x, y) {
  let best = { distance: Infinity, dy: 0 };
  for (const line of lines) {
    for (let i = 1; i < line.length; i += 1) {
      const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      const distance = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
      if (distance < best.distance) best = { distance, dy: y - ay - t * (by - ay) };
    }
  }
  return best;
}

/** Fills a texture canvas with soft-edged patches of plain areas of a picture. */
function texture(image, rects, scale, count, seed) {
  const [canvas, context] = makeCanvas();
  const random = makeRandom(seed);
  // Under the patches, so that their soft edges never leave a hole.
  const [bx, by, bw, bh] = rects[0];
  for (let y = 0; y < HEIGHT; y += bh * scale) for (let x = 0; x < WIDTH; x += bw * scale) context.drawImage(image, bx, by, bw, bh, Math.floor(x), Math.floor(y), Math.ceil(bw * scale) + 1, Math.ceil(bh * scale) + 1);
  for (let i = 0; i < count; i += 1) {
    const [sx, sy, sw, sh] = rects[Math.floor(random() * rects.length)];
    const [w, h] = [Math.round(sw * scale), Math.round(sh * scale)];
    const [patch, p] = makeCanvas(w, h);
    p.save();
    if (random() < 0.5) p.transform(-1, 0, 0, 1, w, 0);
    p.drawImage(image, sx, sy, sw, sh, 0, 0, w, h);
    p.restore();
    fadeEdges(p, w, h, Math.min(w, h) * 0.28, "nesw");
    // The first patches lie on a grid so that nothing stays empty.
    const columns = Math.ceil(WIDTH / (w * 0.6)) + 1;
    const rows = Math.ceil(HEIGHT / (h * 0.6)) + 1;
    const onGrid = i < columns * rows;
    const x = onGrid ? (i % columns) * w * 0.6 - w * 0.3 : random() * (WIDTH + w) - w;
    const y = onGrid ? Math.floor(i / columns) * h * 0.6 - h * 0.3 : random() * (HEIGHT + h) - h;
    context.drawImage(patch, Math.round(x), Math.round(y));
  }
  return context;
}

/** Fades the named sides (n, e, s, w) of a cut-out over a distance in pixels. */
function fadeEdges(context, width, height, distance, sides) {
  context.save();
  context.globalCompositeOperation = "destination-out";
  const fade = (x0, y0, x1, y1) => {
    const gradient = context.createLinearGradient(x0, y0, x1, y1);
    gradient.addColorStop(0, "#000");
    gradient.addColorStop(1, "transparent");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  };
  if (sides.includes("n")) fade(0, 0, 0, distance);
  if (sides.includes("s")) fade(0, height, 0, height - distance);
  if (sides.includes("w")) fade(0, 0, distance, 0);
  if (sides.includes("e")) fade(width, 0, width - distance, 0);
  context.restore();
}

/** Paints a texture along lines with an uneven edge; shade(pixel, info) may change or skip a pixel. */
function paintAlong(target, source, { lines, half }, roughness, shade) {
  const out = target.getImageData(0, 0, WIDTH, HEIGHT);
  const from = source.getImageData(0, 0, WIDTH, HEIGHT).data;
  for (let py = 0; py < HEIGHT; py += 1) {
    for (let px = 0; px < WIDTH; px += 1) {
      const [x, y] = [px / K, py / K];
      const { distance, dy } = nearest(lines, x, y);
      if (distance > half + roughness * 2 + 8) continue;
      // Noise in blocks of two pixels keeps the pixel-art edge.
      const [nx, ny] = [px >> 1, py >> 1];
      const wobble = noise(nx / 14, ny / 14) * roughness + noise(nx / 3, ny / 3) * roughness * 0.45;
      const depth = half + wobble - distance;
      const i = (py * WIDTH + px) * 4;
      const result = shade({ depth, dy, under: [out.data[i], out.data[i + 1], out.data[i + 2]], over: [from[i], from[i + 1], from[i + 2]] });
      for (let c = 0; c < 3; c += 1) out.data[i + c] = result[c];
    }
  }
  target.putImageData(out, 0, 0);
}
const times = (color, factor) => color.map((value) => Math.min(255, value * factor));
const mix = (a, b, t) => a.map((value, c) => value * (1 - t) + b[c] * t);

/** Cuts a polygon out of a picture; at/size in units, points in picture pixels. */
function cutOut(target, image, points, { at, scale, rotate = 0, flip = false, feather = 1.2, shadow = 0.35, stretch = 1, key = false }) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, top, right, bottom] = [Math.min(...xs) - 6, Math.min(...ys) - 6, Math.max(...xs) + 6, Math.max(...ys) + 6];
  const [mask, m] = makeCanvas(right - left, bottom - top);
  m.filter = `blur(${feather}px)`;
  m.beginPath();
  points.forEach(([x, y]) => m.lineTo(x - left, y - top));
  m.closePath();
  m.fill();
  m.filter = "none";
  m.globalCompositeOperation = "source-in";
  m.drawImage(image, -left, -top);
  if (key) dropEarth(m, right - left, bottom - top);
  target.save();
  // at is the middle of the bottom edge of the cut-out before rotation.
  target.translate(at[0] * K, at[1] * K);
  if (shadow > 0) {
    target.fillStyle = `rgba(16, 34, 24, ${shadow})`;
    target.filter = "blur(5px)";
    target.beginPath();
    target.ellipse(0, -4, ((right - left) * scale) / 2.05, Math.max(8, (bottom - top) * scale * 0.16), 0, 0, Math.PI * 2);
    target.fill();
    target.filter = "none";
  }
  target.scale((flip ? -scale : scale) * stretch, scale);
  target.rotate(rotate);
  target.drawImage(mask, -(right - left) / 2, rotate ? -(bottom - top) / 2 : -(bottom - top));
  target.restore();
}

/** Clears the brown ground left between the leaves of a cut-out bush. */
function dropEarth(context, width, height) {
  const picture = context.getImageData(0, 0, width, height);
  const { data } = picture;
  for (let i = 0; i < data.length; i += 4) if (data[i] > 95 && data[i] > data[i + 1] * 1.04) data[i + 3] = 0;
  context.putImageData(picture, 0, 0);
}

/** Copies a strip of the forest picture with soft edges; x, y in units. */
function strip(target, image, [sx, sy, sw, sh], x, y, { flip = false, fade = 40, sides = "s" } = {}) {
  const [w, h] = [Math.round(sw * FOREST_SCALE), Math.round(sh * FOREST_SCALE)];
  const [canvas, c] = makeCanvas(w, h);
  if (flip) c.transform(-1, 0, 0, 1, w, 0);
  c.drawImage(image, sx, sy, sw, sh, 0, 0, w, h);
  c.setTransform(1, 0, 0, 1, 0, 0);
  fadeEdges(c, w, h, fade, sides);
  target.drawImage(canvas, Math.round(x * K), Math.round(y * K));
}

const SHAPES = {
  // Forest picture.
  log: [[1530, 150], [1545, 118], [1600, 104], [1680, 92], [1735, 62], [1772, 42], [1784, 62], [1764, 90], [1742, 118], [1708, 126], [1640, 154], [1590, 172], [1552, 170]],
  // Village picture.
  wall: [[822, 684], [860, 680], [905, 680], [950, 681], [1000, 682], [1050, 684], [1104, 688], [1108, 712], [1096, 732], [1040, 734], [980, 730], [920, 732], [870, 734], [824, 728]],
  rock: [[1412, 510], [1418, 485], [1436, 478], [1460, 480], [1472, 498], [1477, 516], [1465, 524], [1430, 523]],
  lowRock: [[448, 800], [456, 786], [478, 781], [500, 788], [506, 804], [490, 812], [460, 811]],
  smallRock: [[299, 806], [306, 797], [325, 795], [337, 804], [336, 815], [318, 820], [302, 816]],
  greatRock: [[1188, 184], [1198, 172], [1214, 160], [1218, 142], [1240, 134], [1282, 130], [1300, 144], [1326, 152], [1332, 178], [1354, 180], [1356, 196], [1336, 202], [1316, 194], [1270, 196], [1254, 182], [1230, 192], [1200, 194]],
  bush: [[0, 941], [0, 728], [30, 722], [60, 738], [80, 760], [78, 792], [100, 800], [122, 838], [118, 816], [150, 808], [190, 806], [222, 826], [236, 850], [262, 880], [268, 868], [300, 838], [350, 836], [390, 852], [416, 884], [440, 912], [450, 941]],
  post: [[1378, 180], [1374, 124], [1382, 114], [1390, 124], [1391, 180]],
};

/** @returns {Promise<HTMLCanvasElement>} */
export async function composeBackground(root = "..") {
  const forest = await loadImage(`${root}/asset/create-a-high-quality-pixel-art-game-background-fo.webp`);
  const village = await loadImage(`${root}/asset/a_detailed_top_down_isometric_ish_pixel_art_rpg.png`);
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

function castShadow(g, points) {
  g.save();
  g.filter = "blur(6px)";
  g.fillStyle = "rgba(20, 34, 16, 0.55)";
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x * K, y * K);
  g.fill();
  g.restore();
}

/** Bare, dried-out ground between the trail and the woods, more of it upstream (east). */
function paintBarePatches(target, dirt) {
  const out = target.getImageData(0, 0, WIDTH, HEIGHT);
  const from = dirt.getImageData(0, 0, WIDTH, HEIGHT).data;
  for (let py = 0; py < HEIGHT; py += 1) {
    for (let px = 0; px < WIDTH; px += 1) {
      const [x, y] = [px / K, py / K];
      const nearCreek = 1 - Math.min(1, Math.abs(y - 268) / 170);
      const level = noise(x / 46, y / 20) + noise((px >> 1) / 9, (py >> 1) / 7) * 0.35 + noise((px >> 1) / 2, (py >> 1) / 2) * 0.3;
      const amount = (level - 0.62 + nearCreek * 0.45 + (x / 960) * 0.22) * 2.2;
      if (amount <= 0) continue;
      const i = (py * WIDTH + px) * 4;
      const t = Math.min(0.62, amount);
      for (let c = 0; c < 3; c += 1) out.data[i + c] = out.data[i + c] * (1 - t) + from[i + c] * t;
    }
  }
  target.putImageData(out, 0, 0);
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
