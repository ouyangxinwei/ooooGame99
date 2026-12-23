/**
 * @module render/deep-looks
 * Responsibility: the temporary picture of what chapter 3 adds below and above ground (0194): the mouths of great
 *   pipes and a walled up branch, a water wheel, the map of the network, an intake and
 *   the small node with what blocks its water, and what the keepers left in their gallery, drawn by the program on the shapes of the area data.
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
  timber: "#6b5136",
  timberDark: "#3f2f20",
  mechanism: "#d07a2c",
  water: "#4f9fc4",
  line: "#d9d2bd",
  thick: "#3a352c",
  silt: "#6d5a41",
  siltDark: "#554531",
  bark: "#8a5f3a",
  lit: "#ffd98a",
});

export const DEEP_LOOKS = Object.freeze({ pipeMouth: drawPipeMouth, sealedStones: drawSealedStones, waterWheel: drawWaterWheel, zoneMap: drawZoneMap, intake: drawIntake, smallNode: drawSmallNode, surgeWater: drawSurgeWater, fallenStones: drawFallenStones, silt: drawSilt, toolRack: drawToolRack, orderSlabs: drawOrderSlabs, waterModel: drawWaterModel, isolationGate: drawIsolationGate, litBricks: drawLitBricks });

/** One turn of the wheel. */
const WHEEL_MS = 9000;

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

/** A great wheel in its frame, seen from the side; turning: water drives it. */
function drawWaterWheel(context, { x, y, w, h, turning }, area, now) {
  const [cx, cy, r] = [x + w / 2, y + h / 2, Math.min(w, h) / 2];
  fill(context, COLORS.joint, x, y, w, h);
  fill(context, COLORS.stoneDark, x + 2, y + 2, w - 4, h - 4);
  disc(context, COLORS.depth, cx, cy, r - 3);
  context.save();
  context.translate(cx, cy);
  context.rotate(turning ? ((now % WHEEL_MS) / WHEEL_MS) * Math.PI * 2 : 0.2);
  for (let i = 0; i < 12; i += 1) {
    context.rotate(Math.PI / 6);
    fill(context, COLORS.timber, -2, -r + 14, 4, r - 14);
    // The blades, wet once it turns.
    fill(context, turning && i % 2 ? COLORS.water : COLORS.timberDark, -9, -r + 6, 18, 6);
  }
  context.strokeStyle = COLORS.timber;
  context.lineWidth = 5;
  context.beginPath();
  context.arc(0, 0, r - 16, 0, Math.PI * 2);
  context.stroke();
  context.restore();
  disc(context, COLORS.mechanism, cx, cy, 9);
  disc(context, COLORS.joint, cx, cy, 4);
}

/** Dozens of small circles with their own water, older than the thick lines that join them all to the middle. */
function drawZoneMap(context, { x, y, w, h }) {
  fill(context, COLORS.joint, x, y, w, h);
  fill(context, COLORS.stone, x + 2, y + 2, w - 4, h - 4);
  const [cx, cy] = [x + w / 2, y + h / 2];
  const places = [];
  for (let row = 0; row < 4; row += 1) for (let i = 0; i < 7; i += 1) places.push([x + 15 + i * ((w - 30) / 6) + (row % 2) * 6 - 3, y + 14 + row * ((h - 28) / 3)]);
  context.strokeStyle = COLORS.thick;
  context.lineWidth = 2.5;
  context.beginPath();
  for (const [px, py] of places) {
    context.moveTo(px, py);
    context.lineTo(cx, cy);
  }
  context.stroke();
  for (const [px, py] of places) {
    disc(context, COLORS.line, px, py, 4.5);
    disc(context, COLORS.stoneDark, px, py, 2.5);
  }
  disc(context, COLORS.thick, cx, cy, 9);
  // The one whose number the traveller knows from the station.
  disc(context, COLORS.mechanism, places[20][0], places[20][1], 4.5);
}

/** The mouth that takes water for the city: a ring of the same stone as the station there, with its gauge in front. */
function drawIntake(context, { x, y, w, h }, area, now) {
  const [cx, cy, r] = [x + w / 2, y + h / 2 - 6, Math.min(w, h) / 2 - 8];
  fill(context, COLORS.joint, x, y, w, h);
  fill(context, COLORS.stone, x + 2, y + 2, w - 4, h - 4);
  for (let i = 1; i < 4; i += 1) fill(context, COLORS.stoneDark, x + 2, y + (i * h) / 4, w - 4, 1);
  disc(context, COLORS.stoneDark, cx, cy, r);
  disc(context, COLORS.water, cx, cy, r - 5);
  disc(context, COLORS.depth, cx, cy, r - 18);
  // It never stops drawing: the water turns in towards the middle.
  context.strokeStyle = COLORS.stoneLight;
  context.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const turn = now / 700 + (i * Math.PI * 2) / 3;
    context.beginPath();
    context.arc(cx, cy, r - 10 - i * 2, turn, turn + 1.1);
    context.stroke();
  }
  fill(context, COLORS.line, cx - 5, y + h - 20, 10, 18);
  for (let i = 0; i < 4; i += 1) fill(context, COLORS.thick, cx - 5, y + h - 18 + i * 4, i % 2 ? 5 : 8, 1);
}

/** A node a few people can look after: a ring of stones in a basin; turning: the water runs round it. */
function drawSmallNode(context, { x, y, w, h, turning }, area, now) {
  const [cx, cy, r] = [x + w / 2, y + h / 2, Math.min(w, h) / 2];
  disc(context, COLORS.joint, cx, cy, r);
  disc(context, COLORS.stone, cx, cy, r - 2);
  disc(context, turning ? COLORS.water : COLORS.stoneDark, cx, cy, r - 7);
  context.save();
  context.translate(cx, cy);
  if (turning) context.rotate(turning === "halting" ? haltingTurn(now) : now / 2600);
  for (let i = 0; i < 6; i += 1) {
    context.rotate(Math.PI / 3);
    fill(context, COLORS.joint, -5, -r + 10, 10, 7);
    fill(context, COLORS.stoneLight, -4, -r + 11, 8, 5);
  }
  context.restore();
  disc(context, COLORS.joint, cx, cy, 7);
  disc(context, turning ? COLORS.line : COLORS.stone, cx, cy, 5);
}

/** A bit on, then still: too little water to keep it going. */
function haltingTurn(now) {
  const beat = now / 1800;
  return (Math.floor(beat) + Math.min(1, (beat % 1) * 2.5)) * (Math.PI / 12);
}

/** Water that comes now too strong, now hardly at all, in a channel of this width. */
function drawSurgeWater(context, { x, y, w, h }, area, now) {
  const level = 0.15 + 0.85 * (0.5 + 0.5 * Math.sin(now / 420)) ** 2;
  const across = Math.min(w, h) * level;
  if (w > h) fill(context, COLORS.water, x, y + (h - across) / 2, w, across);
  else fill(context, COLORS.water, x + (w - across) / 2, y, across, h);
}

/** Stones that came down into a channel. */
function drawFallenStones(context, { x, y, w, h }) {
  for (const [px, py, r] of [[0.24, 0.34, 0.24], [0.62, 0.28, 0.2], [0.42, 0.66, 0.26], [0.78, 0.66, 0.2], [0.16, 0.76, 0.15]]) {
    disc(context, COLORS.joint, x + px * w, y + py * h, r * h + 1);
    disc(context, COLORS.stone, x + px * w, y + py * h, r * h);
    disc(context, COLORS.stoneLight, x + px * w - 2, y + py * h - 2, r * h * 0.5);
  }
}

/** Mud that has filled a channel. */
function drawSilt(context, { x, y, w, h }) {
  fill(context, COLORS.siltDark, x + 2, y + 3, w - 4, h - 5);
  fill(context, COLORS.silt, x + 5, y + 5, w - 10, h - 10);
  for (let i = 0; i < 9; i += 1) fill(context, COLORS.siltDark, x + 7 + ((i * 19) % (w - 18)), y + 8 + ((i * 11) % (h - 15)), 7, 1.5);
}

/** Shovels and hooks, their handles bound with bark. */
function drawToolRack(context, { x, y, w, h }) {
  fill(context, COLORS.timberDark, x, y, w, h);
  fill(context, COLORS.timber, x + 1, y + 1, w - 2, 4);
  fill(context, COLORS.timber, x + 1, y + h - 5, w - 2, 4);
  for (let i = 0; i < 4; i += 1) {
    const at = x + 8 + i * ((w - 16) / 3);
    fill(context, COLORS.stoneLight, at - (i % 2 ? 1 : 3), y + 2, i % 2 ? 5 : 6, 5);
    fill(context, COLORS.bark, at - 1, y + 7, 3, h - 10);
  }
}

/** One slab after another: the first full of writing, each later one with less, the last with a single number. */
function drawOrderSlabs(context, { x, y, w, h }) {
  const COUNT = 6;
  const width = w / COUNT;
  fill(context, COLORS.joint, x, y, w, h);
  for (let i = 0; i < COUNT; i += 1) {
    const left = x + i * width;
    fill(context, i === COUNT - 1 ? COLORS.stoneLight : COLORS.stone, left + 1, y + 1, width - 2, h - 2);
    if (i === COUNT - 1) {
      fill(context, COLORS.thick, left + width / 2 - 2, y + 9, 4, h - 18);
      continue;
    }
    for (let line = 0; line < 6 - i; line += 1) fill(context, COLORS.thick, left + 5, y + 7 + line * 5, width - 10 - ((line * 7 + i * 3) % 9), 1.5);
  }
}

/** The network as a model of stone in the floor: cracked, one part under dried mud, another bleached. */
function drawWaterModel(context, { x, y, w, h }) {
  fill(context, COLORS.joint, x, y, w, h);
  fill(context, COLORS.stoneDark, x + 2, y + 2, w - 4, h - 4);
  fill(context, COLORS.silt, x + 8, y + h * 0.52, w * 0.36, h * 0.38);
  fill(context, COLORS.stoneLight, x + w * 0.6, y + 8, w * 0.34, h * 0.36);
  const [cx, cy] = [x + w / 2, y + h / 2];
  const places = [[0.12, 0.2], [0.34, 0.16], [0.66, 0.2], [0.88, 0.3], [0.86, 0.74], [0.62, 0.84], [0.3, 0.8], [0.12, 0.66]].map(([px, py]) => [x + px * w, y + py * h]);
  context.strokeStyle = COLORS.thick;
  context.lineWidth = 3;
  context.beginPath();
  for (const [px, py] of places) {
    context.moveTo(px, py);
    context.lineTo(cx, cy);
  }
  context.stroke();
  for (const [px, py] of places) disc(context, COLORS.line, px, py, 4);
  disc(context, COLORS.thick, cx, cy, 7);
  context.strokeStyle = COLORS.depth;
  context.lineWidth = 1.5;
  context.beginPath();
  for (const [fromX, fromY, midX, midY, toX, toY] of [[0.22, 0.03, 0.3, 0.4, 0.2, 0.95], [0.56, 0.05, 0.7, 0.45, 0.6, 0.97], [0.03, 0.44, 0.24, 0.5, 0.46, 0.38], [0.74, 0.6, 0.86, 0.5, 0.97, 0.56]]) {
    context.moveTo(x + fromX * w, y + fromY * h);
    context.lineTo(x + midX * w, y + midY * h);
    context.lineTo(x + toX * w, y + toY * h);
  }
  context.stroke();
}

/** A gate as high as the gallery, let fall for good; on its near side the winch with the end of a cut rope. */
function drawIsolationGate(context, { x, y, w, h }) {
  fill(context, COLORS.joint, x, y, w, h);
  fill(context, COLORS.stoneDark, x + 2, y + 2, w - 4, h - 4);
  for (let at = y + 14; at < y + h - 10; at += 34) fill(context, COLORS.thick, x + 2, at, w - 4, 5);
  const cy = y + h / 2 - 8;
  disc(context, COLORS.joint, x + 11, cy, 10);
  disc(context, COLORS.timber, x + 11, cy, 8);
  disc(context, COLORS.mechanism, x + 11, cy, 3);
  // The rope ends in the air, cut straight.
  fill(context, COLORS.line, x + 17, cy + 2, 2.5, 22);
}

/** Bricks nobody mortared; a light shows between them. */
function drawLitBricks(context, { x, y, w, h }) {
  fill(context, COLORS.lit, x, y, w, h);
  for (let row = 0; row < 2; row += 1) {
    const height = h / 2;
    for (let at = x - row * 6; at < x + w; at += 13) {
      const from = Math.max(x, at);
      fill(context, COLORS.stone, from + 1, y + row * height + 1, Math.min(at + 12, x + w) - from - 1, height - 1.5);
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
