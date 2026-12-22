// Helpers that compose map backgrounds from the two pictures already in the repository (0126, 0127).
// Browser only. World units are the game's (960x540); pictures are drawn at 2 pixels per unit.
export const K = 2;
export const WIDTH = 960 * K;
export const HEIGHT = 540 * K;
export const FOREST_SCALE = WIDTH / 2048;
export const VILLAGE_SCALE = WIDTH / 1672;

export const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

export function makeCanvas(width = WIDTH, height = HEIGHT) {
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
export function noise(x, y) {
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
export function texture(image, rects, scale, count, seed) {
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
export function paintAlong(target, source, { lines, half }, roughness, shade) {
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
export const times = (color, factor) => color.map((value) => Math.min(255, value * factor));
export const mix = (a, b, t) => a.map((value, c) => value * (1 - t) + b[c] * t);

/** Cuts a polygon out of a picture; at/size in units, points in picture pixels. */
export function cutOut(target, image, points, { at, scale, rotate = 0, flip = false, feather = 1.2, shadow = 0.35, stretch = 1, key = false }) {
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
export function strip(target, image, [sx, sy, sw, sh], x, y, { flip = false, fade = 40, sides = "s" } = {}) {
  const [w, h] = [Math.round(sw * FOREST_SCALE), Math.round(sh * FOREST_SCALE)];
  const [canvas, c] = makeCanvas(w, h);
  if (flip) c.transform(-1, 0, 0, 1, w, 0);
  c.drawImage(image, sx, sy, sw, sh, 0, 0, w, h);
  c.setTransform(1, 0, 0, 1, 0, 0);
  fadeEdges(c, w, h, fade, sides);
  target.drawImage(canvas, Math.round(x * K), Math.round(y * K));
}

export const SHAPES = {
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

export function castShadow(g, points) {
  g.save();
  g.filter = "blur(6px)";
  g.fillStyle = "rgba(20, 34, 16, 0.55)";
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x * K, y * K);
  g.fill();
  g.restore();
}

/** Bare, dried-out ground, more of it near the creek and upstream (east). */
export function paintBarePatches(target, dirt, { creekY = 268, bias = 0.62, most = 0.62 } = {}) {
  const out = target.getImageData(0, 0, WIDTH, HEIGHT);
  const from = dirt.getImageData(0, 0, WIDTH, HEIGHT).data;
  for (let py = 0; py < HEIGHT; py += 1) {
    for (let px = 0; px < WIDTH; px += 1) {
      const [x, y] = [px / K, py / K];
      const nearCreek = 1 - Math.min(1, Math.abs(y - creekY) / 170);
      const level = noise(x / 46, y / 20) + noise((px >> 1) / 9, (py >> 1) / 7) * 0.35 + noise((px >> 1) / 2, (py >> 1) / 2) * 0.3;
      const amount = (level - bias + nearCreek * 0.45 + (x / 960) * 0.22) * 2.2;
      if (amount <= 0) continue;
      const i = (py * WIDTH + px) * 4;
      const t = Math.min(most, amount);
      for (let c = 0; c < 3; c += 1) out.data[i + c] = out.data[i + c] * (1 - t) + from[i + c] * t;
    }
  }
  target.putImageData(out, 0, 0);
}
