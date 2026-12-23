/**
 * @module render/land-looks
 * Responsibility: the temporary picture of open land and of the old city (0186): earth and grass, roads, rock, trees,
 *   houses, walls and fields, drawn by the program on the shapes of the area data until there are pictures.
 * Owns state: none.
 * Public API: LAND_LOOKS, drawLand(context, area), drawPerson(context, marker)
 * Depends on: none
 *
 * Used by areas with ground "land", next to the looks of the ruins. Every shape stays inside its item, so what is solid
 * looks solid; only a tree's crown reaches a little beyond its trunk.
 */
const COLORS = Object.freeze({
  earth: "#5b6245",
  grass: "#69724c",
  grassDark: "#4c5439",
  road: "#a08d68",
  roadDark: "#86744f",
  roadLight: "#b5a27a",
  rock: "#76736a",
  rockDark: "#54524b",
  rockLight: "#8f8b80",
  depth: "#24231f",
  bark: "#50402c",
  leaf: "#3d5b33",
  leafLight: "#517343",
  leafDark: "#2c4326",
  wall: "#b1a588",
  wallDark: "#877c62",
  roof: "#5d6a72",
  roofDark: "#47525a",
  door: "#4d3a27",
  far: "#8f988f",
  farDark: "#788279",
  soil: "#77613f",
  soilDark: "#5f4c30",
  soilWet: "#574630",
  dry: "#a8925a",
  green: "#78a04c",
  timber: "#75573a",
  timberDark: "#543c26",
  cloth: "#b5674a",
  clothLight: "#d9c39a",
  water: "#4f9fc4",
  waterLight: "#8fd0e8",
  glass: "#26343a",
  sky: "#a9c4c6",
  metal: "#6b6f6c",
  metalDark: "#3f4442",
  metalLight: "#9aa09a",
  mechanism: "#d07a2c",
  shadow: "rgba(16, 18, 12, 0.32)",
});

export const LAND_LOOKS = Object.freeze({
  road: drawRoad,
  cliff: drawCliff,
  gully: drawGully,
  thicket: drawThicket,
  tree: drawTree,
  house: drawHouse,
  farCity: drawFarCity,
  brokenBridge: drawBrokenBridge,
  farmland: (context, item) => drawFarmland(context, item, false),
  farmlandGreen: (context, item) => drawFarmland(context, item, true),
  wellRing: (context, item) => drawWell(context, item, false),
  wellRingFull: (context, item) => drawWell(context, item, true),
  stall: drawStall,
  notice: drawNotice,
  window: drawWindow,
  gaugeFrame: drawGaugeFrame,
  gaugeTube: drawGaugeTube,
  gaugeWater: (context, { x, y, w, h }) => {
    fill(context, COLORS.water, x, y, w, h);
    fill(context, COLORS.waterLight, x + 1, y, 2, h);
  },
  regulator: drawRegulator,
});

/** Earth with grass in patches; the same picture for the same area every time. */
export function drawLand(context, area) {
  fill(context, COLORS.earth, 0, 0, area.width, area.height);
  for (let i = 0; i < 260; i += 1) {
    const x = noise(i * 3 + 1) * area.width;
    const y = noise(i * 7 + 2) * area.height;
    const size = 8 + noise(i * 5) * 26;
    fill(context, i % 3 ? COLORS.grass : COLORS.grassDark, x, y, size, 3 + (i % 4));
  }
  for (let i = 0; i < 90; i += 1) {
    const x = noise(i * 11 + 5) * area.width;
    const y = noise(i * 13 + 9) * area.height;
    for (const at of [0, 3, 6]) fill(context, COLORS.leafLight, x + at, y - (at === 3 ? 6 : 4), 1, at === 3 ? 6 : 4);
  }
}

/** An opening in a wall, with bars of stone. */
function drawWindow(context, { x, y, w, h }) {
  fill(context, COLORS.wallDark, x, y, w, h);
  fill(context, COLORS.sky, x + 3, y + 3, w - 6, h - 6);
  for (let bar = x + 24; bar < x + w - 6; bar += 24) fill(context, COLORS.wallDark, bar, y + 3, 4, h - 6);
}

function drawGaugeFrame(context, { x, y, w, h }) {
  fill(context, COLORS.metalDark, x, y, w, h);
  fill(context, COLORS.metal, x + 2, y + 2, w - 4, h - 4);
  // One mark for every step, all the way across.
  for (let mark = y + 12; mark < y + h - 8; mark += 12) fill(context, COLORS.metalLight, x + 4, mark, w - 8, 1);
}

function drawGaugeTube(context, { x, y, w, h }) {
  fill(context, COLORS.metalDark, x - 1, y - 2, w + 2, h + 4);
  fill(context, COLORS.glass, x + 1, y, w - 2, h);
}

/** The heavy machine in the middle of the station: a housing with a great wheel. */
function drawRegulator(context, { x, y, w, h }) {
  fill(context, COLORS.shadow, x, y + h, w, 5);
  fill(context, COLORS.metalDark, x, y, w, h);
  fill(context, COLORS.metal, x + 3, y + 3, w - 6, h - 26);
  fill(context, COLORS.wallDark, x + 3, y + h - 21, w - 6, 18);
  const [cx, cy] = [x + w / 2, y + (h - 20) / 2];
  for (const [radius, color] of [[30, COLORS.metalDark], [27, COLORS.mechanism], [20, COLORS.metalDark], [7, COLORS.metalLight]]) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.fill();
  }
  fill(context, COLORS.mechanism, cx - 2, cy - 22, 4, 44);
  fill(context, COLORS.mechanism, cx - 22, cy - 2, 44, 4);
}

/** What people without a picture wear, by the marker's clothes: [coat, hair, something light over it]. */
const CLOTHES = Object.freeze({
  scholar: ["#4f6483", "#5a4634", "#c9bfa4"],
  founder: ["#7a3f3a", "#3a332e", "#b99a56"],
  keeper: ["#6d6a4e", "#a8a39a", "#8f8a68"],
  repairer: ["#8c5a3c", "#33302b", "#b9b2a0"],
  worn: ["#77736a", "#6e6257", "#5d5a52"],
  trader: ["#8a6236", "#4a3526", "#c4a26a"],
});
const PLAIN = ["#7b7060", "#5b4531", "#9a8f7a"];

/** A person seen like the player, with the feet a little below the marker, where they stand. */
export function drawPerson(context, { x, y, clothes }) {
  const [coat, hair, light] = CLOTHES[clothes] ?? PLAIN;
  context.fillStyle = COLORS.shadow;
  context.beginPath();
  context.ellipse(x, y + 8, 9, 3, 0, 0, Math.PI * 2);
  context.fill();
  fill(context, COLORS.door, x - 5, y + 1, 4, 7);
  fill(context, COLORS.door, x + 1, y + 1, 4, 7);
  fill(context, coat, x - 7, y - 13, 14, 16);
  fill(context, light, x - 7, y - 13, 14, 3);
  fill(context, light, x - 1, y - 10, 2, 11);
  fill(context, "#d9b48f", x - 5, y - 23, 10, 10);
  fill(context, hair, x - 6, y - 26, 12, 6);
  fill(context, hair, x - 6, y - 22, 2, 6);
  fill(context, hair, x + 4, y - 22, 2, 6);
}

function drawRoad(context, { x, y, w, h }) {
  fill(context, COLORS.roadDark, x, y, w, h);
  const along = w >= h;
  fill(context, COLORS.road, x + (along ? 0 : 2), y + (along ? 2 : 0), w - (along ? 0 : 4), h - (along ? 4 : 0));
  for (let i = 0, count = Math.round((w * h) / 420); i < count; i += 1) {
    const px = x + 3 + noise(i * 17 + x) * (w - 12);
    const py = y + 4 + noise(i * 23 + y) * (h - 10);
    fill(context, i % 2 ? COLORS.roadLight : COLORS.roadDark, px, py, 3 + (i % 4), 2);
  }
}

function drawCliff(context, { x, y, w, h }) {
  fill(context, COLORS.rockDark, x, y, w, h);
  const STONE = 34;
  for (let row = 0; row * 26 < h; row += 1) {
    for (let left = -(row % 2) * 17, i = 0; left < w; left += STONE, i += 1) {
      const from = Math.max(0, left + 1);
      const to = Math.min(w, left + STONE - 2 - noise(i * 7 + row) * 8);
      const top = row * 26 + 1;
      const height = Math.min(23 - noise(i + row * 5) * 7, h - top - 1);
      if (to - from < 4 || height < 4) continue;
      fill(context, COLORS.rock, x + from, y + top, to - from, height);
      fill(context, COLORS.rockLight, x + from + 2, y + top, Math.max(1, to - from - 6), 3);
    }
  }
}

function drawGully(context, { x, y, w, h }) {
  fill(context, COLORS.rockDark, x, y, w, h);
  fill(context, COLORS.depth, x + 9, y, w - 18, h - 9);
  for (let at = 0; at < h; at += 16) {
    fill(context, COLORS.rock, x, y + at, 5 + noise(at) * 5, Math.min(13, h - at));
    const width = 5 + noise(at + 3) * 5;
    fill(context, COLORS.rock, x + w - width, y + at, width, Math.min(13, h - at));
  }
}

function drawThicket(context, { x, y, w, h }) {
  fill(context, COLORS.leafDark, x, y, w, h);
  context.save();
  context.beginPath();
  context.rect(x, y, w, h);
  context.clip();
  for (let row = 0; row * 20 < h + 10; row += 1) {
    for (let at = (row % 2) * 13, i = 0; at < w + 12; at += 26, i += 1) disc(context, (i + row) % 3 ? COLORS.leaf : COLORS.leafLight, x + at, y + row * 20 + 6, 13 + noise(i + row * 9) * 4);
  }
  context.restore();
}

function drawTree(context, { x, y, w, h }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = w / 2;
  disc(context, COLORS.shadow, cx + 3, cy + 5, r + 5);
  fill(context, COLORS.bark, cx - 5, cy, 10, h / 2);
  disc(context, COLORS.leafDark, cx, cy - 3, r + 5);
  disc(context, COLORS.leaf, cx - 2, cy - 5, r + 2);
  disc(context, COLORS.leafLight, cx - 6, cy - 10, r * 0.55);
}

/** Roof seen from above with the front wall below it. dry: the outlet beside the door. */
function drawHouse(context, { x, y, w, h, outlet }) {
  const front = Math.round(h * 0.38);
  fill(context, COLORS.shadow, x + 3, y + h, w, 5);
  fill(context, COLORS.roofDark, x, y, w, h - front);
  for (let row = 0; row * 9 < h - front - 2; row += 1) {
    for (let at = (row % 2) * 8; at < w; at += 16) fill(context, COLORS.roof, x + at, y + row * 9 + 1, Math.min(14, w - at), Math.min(7, h - front - row * 9 - 2));
  }
  fill(context, COLORS.wall, x + 3, y + h - front, w - 6, front);
  fill(context, COLORS.wallDark, x + 3, y + h - front, w - 6, 4);
  fill(context, COLORS.door, x + w / 2 - 8, y + h - front + 7, 16, front - 7);
  for (const at of [0.2, 0.8]) fill(context, COLORS.door, x + w * at - 6, y + h - front + 9, 12, 9);
  if (outlet) {
    fill(context, COLORS.rockDark, x + w / 2 + 14, y + h - 12, 14, 12);
    fill(context, COLORS.depth, x + w / 2 + 18, y + h - 9, 6, 5);
  }
}

/** Walls and towers over the hills, pale with distance. */
function drawFarCity(context, { x, y, w, h }) {
  fill(context, COLORS.farDark, x, y + h * 0.6, w, h * 0.4);
  for (let at = 0, i = 0; at < w - 16; at += 26 + noise(i) * 18, i += 1) {
    const height = h * (0.45 + noise(i * 3 + 2) * 0.55);
    fill(context, i % 2 ? COLORS.far : COLORS.farDark, x + at, y + h - height, 16 + noise(i * 5) * 12, height);
  }
}

/** One end of the bridge: planks that stop in the air on the side towards the gap. */
function drawBrokenBridge(context, { x, y, w, h, gapOn }) {
  for (let at = 0, i = 0; at + 6 <= h; at += 7, i += 1) {
    const missing = noise(i * 7 + 3) * w * 0.55;
    fill(context, i % 2 ? COLORS.timber : COLORS.timberDark, gapOn === "east" ? x : x + missing, y + at, w - missing, 6);
  }
}

function drawFarmland(context, { x, y, w, h }, green) {
  fill(context, COLORS.soilDark, x, y, w, h);
  for (let row = 6; row < h - 6; row += 18) {
    fill(context, green ? COLORS.soilWet : COLORS.soil, x + 4, y + row, w - 8, 11);
    for (let at = 12, i = 0; at < w - 10; at += 20, i += 1) {
      const height = green ? 9 : 5;
      fill(context, green ? COLORS.green : COLORS.dry, x + at, y + row + 6 - height, 2, height);
      if (green || i % 2) fill(context, green ? COLORS.green : COLORS.dry, x + at - 3, y + row + 3 - height / 2, 8, 2);
    }
  }
}

function drawWell(context, { x, y, w, h }, full) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(w, h) / 2;
  disc(context, COLORS.rockDark, cx, cy, r);
  disc(context, COLORS.rockLight, cx, cy, r - 2);
  disc(context, COLORS.depth, cx, cy, r - 9);
  disc(context, COLORS.water, cx, cy, full ? r - 10 : 4);
}

function drawStall(context, { x, y, w, h }) {
  fill(context, COLORS.shadow, x + 2, y + h, w, 4);
  fill(context, COLORS.timberDark, x, y, w, h);
  for (let at = 0; at < w; at += 12) fill(context, (at / 12) % 2 ? COLORS.clothLight : COLORS.cloth, x + at, y, Math.min(12, w - at), h * 0.6);
  for (const at of [8, 24, 40]) if (at + 9 < w) fill(context, COLORS.timber, x + at, y + h * 0.7, 9, 6);
}

/** Lines cut or painted on a wall: something to read. */
function drawNotice(context, { x, y, w, h }) {
  fill(context, COLORS.wallDark, x, y, w, h);
  fill(context, COLORS.wall, x + 2, y + 2, w - 4, h - 4);
  for (let at = 5; at < h - 4; at += 5) fill(context, COLORS.rockDark, x + 5, y + at, (w - 10) * (0.5 + noise(at) * 0.5), 1.5);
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

/** The same number for the same place every time, 0 to 1. */
function noise(n) {
  const value = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return value - Math.floor(value);
}
