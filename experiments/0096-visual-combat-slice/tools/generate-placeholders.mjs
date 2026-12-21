/**
 * Generates the PROTOTYPE-ONLY placeholder PNGs of the 0096 slice from code (original, no third-party
 * material). Sheet layout and frame sizes are read from src/data/manifest.js, obstacle positions from
 * src/data/slice-config.js, so the placeholders always match the data the runtime uses.
 *
 * Run from the repository root:  node experiments/0096-visual-combat-slice/tools/generate-placeholders.mjs
 * Uses only Node built-ins (zlib, fs). Output is deterministic.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { SLICE_MANIFEST } from "../src/data/manifest.js";
import { SLICE_CONFIG } from "../src/data/slice-config.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// ---------- tiny RGBA canvas + PNG encoder ----------
class Raster {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 4);
  }
  set(x, y, color) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b, a = 255] = color;
    const i = (y * this.w + x) * 4;
    const sa = a / 255;
    const da = this.data[i + 3] / 255;
    const oa = sa + da * (1 - sa);
    if (oa === 0) return;
    this.data[i] = Math.round((r * sa + this.data[i] * da * (1 - sa)) / oa);
    this.data[i + 1] = Math.round((g * sa + this.data[i + 1] * da * (1 - sa)) / oa);
    this.data[i + 2] = Math.round((b * sa + this.data[i + 2] * da * (1 - sa)) / oa);
    this.data[i + 3] = Math.round(oa * 255);
  }
  rect(x, y, w, h, color) {
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) this.set(x + i, y + j, color);
  }
  ellipse(cx, cy, rx, ry, color) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, color);
      }
    }
  }
  ring(cx, cy, r, thickness, color) {
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y += 1) {
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x += 1) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= r && d >= r - thickness) this.set(x, y, color);
      }
    }
  }
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(raster) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(raster.w, 0);
  header.writeUInt32BE(raster.h, 4);
  header[8] = 8;
  header[9] = 6;
  const rows = Buffer.alloc((raster.w * 4 + 1) * raster.h);
  for (let y = 0; y < raster.h; y += 1) {
    rows[y * (raster.w * 4 + 1)] = 0;
    Buffer.from(raster.data.buffer, y * raster.w * 4, raster.w * 4).copy(rows, y * (raster.w * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function save(assetId, raster) {
  const file = join(ROOT, SLICE_MANIFEST.assets[assetId].src);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, encodePng(raster));
  console.log(`wrote ${assetId} -> ${SLICE_MANIFEST.assets[assetId].src} (${raster.w}x${raster.h})`);
}

function hash(x, y, seed = 1) {
  let h = (x * 374761393 + y * 668265263 + seed * 982451653) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const hex = (s, a = 255) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), a];

// ---------- sheet layout from the manifest ----------
function sheetSpec(actorKey, action) {
  const entry = SLICE_MANIFEST.actors[actorKey].actions[action];
  const rows = [];
  let assetId = null;
  let fw = 0;
  let fh = 0;
  let count = 0;
  for (const [facing, clip] of Object.entries(entry)) {
    if (!clip || typeof clip.assetId !== "string") continue;
    assetId = clip.assetId;
    fw = clip.frameWidth;
    fh = clip.frameHeight;
    count = Math.max(count, clip.frameCount);
    rows.push({ facing, originY: clip.originY ?? 0, frameCount: clip.frameCount });
  }
  const height = Math.max(...rows.map((r) => r.originY + fh));
  return { assetId, fw, fh, width: fw * count, height, rows };
}

function buildSheet(actorKey, action, draw) {
  const spec = sheetSpec(actorKey, action);
  const raster = new Raster(spec.width, spec.height);
  for (const row of spec.rows) {
    for (let f = 0; f < row.frameCount; f += 1) {
      draw(raster, f * spec.fw, row.originY, row.facing, f, row.frameCount);
    }
  }
  save(spec.assetId, raster);
}

// ---------- player (temporary original traveler) ----------
const P = {
  outline: hex("#1b2a2a"),
  cloak: hex("#2f7d6d"),
  cloakDark: hex("#225c50"),
  cloakLight: hex("#4fa58f"),
  skin: hex("#e8c39e"),
  hair: hex("#6b3f22"),
  pants: hex("#4a3426"),
  boot: hex("#2c211b"),
  belt: hex("#c9a25a"),
  eye: hex("#1b1b24"),
  blade: hex("#e9f1f5"),
  bladeTrail: hex("#bfe8ff", 150),
  glow: hex("#ffe58a", 170),
};

function drawPlayer(r, ox, oy, facing, pose) {
  const bob = pose.bob ?? 0;
  const lean = pose.lean ?? 0;
  const x0 = ox + lean;
  const y0 = oy + bob;
  const leg = pose.leg ?? 0;
  // legs and boots
  r.rect(ox + 11, oy + 24 + Math.max(0, leg), 4, 3, P.outline);
  r.rect(ox + 17, oy + 24 + Math.max(0, -leg), 4, 3, P.outline);
  r.rect(ox + 12, oy + 24 + Math.max(0, leg), 3, 3, P.pants);
  r.rect(ox + 17, oy + 24 + Math.max(0, -leg), 3, 3, P.pants);
  r.rect(ox + 12, oy + 27 - Math.max(0, -leg), 3, 2, P.boot);
  r.rect(ox + 17, oy + 27 - Math.max(0, leg), 3, 2, P.boot);
  // cloak body with outline
  r.rect(x0 + 9, y0 + 14, 14, 12, P.outline);
  r.rect(x0 + 10, y0 + 15, 12, 10, P.cloak);
  r.rect(x0 + 10, y0 + 15, 2, 10, P.cloakLight);
  r.rect(x0 + 20, y0 + 15, 2, 10, P.cloakDark);
  r.rect(x0 + 10, y0 + 21, 12, 1, P.belt);
  // head
  r.rect(x0 + 10, y0 + 5, 12, 10, P.outline);
  r.rect(x0 + 11, y0 + 6, 10, 8, P.skin);
  if (facing === "north") {
    r.rect(x0 + 11, y0 + 6, 10, 8, P.hair);
    r.rect(x0 + 13, y0 + 15, 6, 6, P.cloakDark);
  } else if (facing === "east") {
    r.rect(x0 + 11, y0 + 6, 10, 3, P.hair);
    r.rect(x0 + 11, y0 + 6, 4, 7, P.hair);
    r.set(x0 + 18, y0 + 10, P.eye);
  } else {
    r.rect(x0 + 11, y0 + 6, 10, 3, P.hair);
    r.set(x0 + 11, y0 + 9, P.hair);
    r.set(x0 + 20, y0 + 9, P.hair);
    r.set(x0 + 14, y0 + 10, P.eye);
    r.set(x0 + 18, y0 + 10, P.eye);
  }
  if (pose.flash) {
    for (let y = 0; y < 32; y += 1) {
      for (let x = 0; x < 32; x += 1) {
        const i = ((oy + y) * r.w + ox + x) * 4;
        if (r.data[i + 3] > 0) r.set(ox + x, oy + y, hex("#ff6a5a", 140));
      }
    }
  }
}

function drawBlade(r, ox, oy, facing, swing) {
  // swing: 0 = raised back, 1 = mid, 2 = full extension
  const paths = {
    east: [[[18, 8], [20, 4]], [[22, 12], [28, 10]], [[22, 18], [30, 20]]],
    north: [[[20, 12], [24, 14]], [[18, 4], [22, 0]], [[12, 4], [8, 0]]],
    south: [[[10, 16], [6, 14]], [[12, 24], [8, 30]], [[20, 24], [26, 30]]],
  };
  const [[ax, ay], [bx, by]] = paths[facing][swing];
  const steps = 8;
  for (let i = 0; i <= steps; i += 1) {
    const x = ax + ((bx - ax) * i) / steps;
    const y = ay + ((by - ay) * i) / steps;
    r.set(ox + x, oy + y, P.blade);
    if (swing === 2) r.set(ox + x, oy + y + (facing === "east" ? -1 : 1), P.bladeTrail);
  }
}

function generatePlayer() {
  const A = "actor.player";
  buildSheet(A, "idle", (r, ox, oy, facing, f) => drawPlayer(r, ox, oy, facing, { bob: f === 1 || f === 2 ? 1 : 0 }));
  buildSheet(A, "walk", (r, ox, oy, facing, f) => drawPlayer(r, ox, oy, facing, { leg: [1, 1, 0, -1, -1, 0][f], bob: f % 3 === 1 ? -1 : 0 }));
  buildSheet(A, "attack", (r, ox, oy, facing, f) => {
    drawPlayer(r, ox, oy, facing, { lean: facing === "east" ? [-1, -1, 1, 1, 0][f] : 0 });
    drawBlade(r, ox, oy, facing, [0, 0, 1, 2, 2][f]);
  });
  buildSheet(A, "skill", (r, ox, oy, facing, f) => {
    if (f >= 1 && f <= 4) r.ellipse(ox + 16, oy + 16, 6 + f * 2, 6 + f * 2, hex("#ffe58a", 40 + f * 15));
    drawPlayer(r, ox, oy, facing, { bob: f >= 2 && f <= 3 ? -1 : 0 });
    if (f >= 1) {
      r.rect(ox + 15, oy + 0, 2, 4, P.glow);
      r.set(ox + 16, oy + 2 - Math.min(f, 2), hex("#fff6c8"));
    }
  });
  buildSheet(A, "hit", (r, ox, oy, facing, f) => drawPlayer(r, ox, oy, facing, { lean: facing === "east" ? -2 : 0, bob: 1, flash: f === 0 }));
}

// ---------- monster-001 (temporary original moss creature) ----------
const M = {
  outline: hex("#1c2b16"),
  body: hex("#5f9a3b"),
  bodyDark: hex("#3f6e27"),
  moss: hex("#8cc05a"),
  eyeWhite: hex("#f4f1de"),
  pupil: hex("#1a1a1a"),
  mouth: hex("#4a1d1d"),
  leaf: hex("#b7e07a"),
};

function drawMonster(r, ox, oy, pose) {
  const sx = pose.sx ?? 1;
  const sy = pose.sy ?? 1;
  const dx = pose.dx ?? 0;
  const lift = pose.lift ?? 0;
  const cx = ox + 16 + dx;
  const cy = oy + 21 - lift - (sy - 1) * 4;
  const alpha = pose.alpha ?? 255;
  const a = (c) => [c[0], c[1], c[2], Math.round((c[3] * alpha) / 255)];
  r.ellipse(cx, cy, 11 * sx + 1, 8 * sy + 1, a(M.outline));
  r.ellipse(cx, cy, 11 * sx, 8 * sy, a(M.body));
  r.ellipse(cx - 1, cy + 3 * sy, 9 * sx, 4 * sy, a(M.bodyDark));
  r.ellipse(cx - 3, cy - 4 * sy, 4 * sx, 2 * sy, a(M.moss));
  r.ellipse(cx + 4, cy - 5 * sy, 3 * sx, 2 * sy, a(M.moss));
  // sprout
  r.rect(cx - 1, cy - 8 * sy - 3, 1, 3, a(M.bodyDark));
  r.rect(cx - 3, cy - 8 * sy - 4, 2, 1, a(M.leaf));
  r.rect(cx, cy - 8 * sy - 5, 2, 1, a(M.leaf));
  // eyes look east (west is mirrored by the runtime)
  if (!pose.closedEyes) {
    r.rect(cx + 2, cy - 2, 3, 3, a(M.eyeWhite));
    r.rect(cx + 6, cy - 2, 3, 3, a(M.eyeWhite));
    r.set(cx + 4, cy - 1, a(M.pupil));
    r.set(cx + 8, cy - 1, a(M.pupil));
  } else {
    r.rect(cx + 2, cy - 1, 3, 1, a(M.pupil));
    r.rect(cx + 6, cy - 1, 3, 1, a(M.pupil));
  }
  if (pose.mouth) r.rect(cx + 4, cy + 2, 5, pose.mouth, a(M.mouth));
  if (pose.flash) r.ellipse(cx, cy, 11 * sx, 8 * sy, hex("#ffffff", 150));
}

function generateMonster() {
  const A = "actor.monster001";
  buildSheet(A, "idle", (r, ox, oy, _f, f) => drawMonster(r, ox, oy, { sx: [1, 1.04, 1.08, 1.04][f], sy: [1, 0.97, 0.94, 0.97][f] }));
  buildSheet(A, "walk", (r, ox, oy, _f, f) => drawMonster(r, ox, oy, { lift: [0, 2, 3, 1][f], sx: [1.1, 0.95, 0.92, 1][f], sy: [0.9, 1.05, 1.08, 1][f] }));
  buildSheet(A, "attack", (r, ox, oy, _f, f) => drawMonster(r, ox, oy, {
    dx: [-2, -3, 3, 5, 1][f],
    sx: [0.95, 0.9, 1.15, 1.2, 1][f],
    sy: [1.05, 1.1, 0.9, 0.88, 1][f],
    mouth: [0, 1, 3, 3, 1][f],
  }));
  buildSheet(A, "hit", (r, ox, oy, _f, f) => drawMonster(r, ox, oy, { dx: -2, sx: 0.95, sy: 1.05, flash: f === 0, closedEyes: true }));
  buildSheet(A, "death", (r, ox, oy, _f, f) => {
    drawMonster(r, ox, oy, { sx: 1 + f * 0.08, sy: Math.max(0.2, 1 - f * 0.16), alpha: Math.max(30, 255 - f * 45), closedEyes: true });
    for (let i = 0; i < f * 3; i += 1) {
      r.set(ox + 6 + hash(i, f, 7) * 20, oy + 10 + hash(i, f, 9) * 16 - f, hex("#b7e07a", 200));
    }
  });
}

// ---------- skill burst effect ----------
function generateSkillEffect() {
  const clip = SLICE_MANIFEST.effects["effect.player.skill01"].clip;
  const raster = new Raster(clip.frameWidth * clip.frameCount, clip.frameHeight);
  for (let f = 0; f < clip.frameCount; f += 1) {
    const ox = f * clip.frameWidth;
    const cx = ox + 24;
    const radius = 5 + f * 3.6;
    const fade = Math.max(40, 240 - f * 36);
    r2(raster, cx, radius, fade, f);
  }
  save("effect.player.skill01", raster);
  function r2(r, cx, radius, fade, f) {
    r.ellipse(cx, 24, radius * 0.7, radius * 0.7, hex("#fff6c8", Math.round(fade * 0.25)));
    r.ring(cx, 24, radius, 2, hex("#ffe58a", fade));
    r.ring(cx, 24, radius - 3, 1, hex("#9ef0c0", Math.round(fade * 0.8)));
    for (let i = 0; i < 10; i += 1) {
      const angle = (i / 10) * Math.PI * 2 + f * 0.3;
      r.set(cx + Math.cos(angle) * (radius + 2), 24 + Math.sin(angle) * (radius + 2), hex("#ffffff", fade));
    }
  }
}

// ---------- scenes ----------
function drawTree(r, x, y, scale = 1) {
  r.ellipse(x, y + 4 * scale, 12 * scale, 5 * scale, hex("#16301a", 120));
  r.rect(x - 2, y - 2, 4, 8 * scale, hex("#5a3a22"));
  r.ellipse(x, y - 8 * scale, 13 * scale, 11 * scale, hex("#1f4d28"));
  r.ellipse(x - 3, y - 11 * scale, 9 * scale, 7 * scale, hex("#2f6b33"));
  r.ellipse(x - 5, y - 13 * scale, 4 * scale, 3 * scale, hex("#4c8b3f"));
}

function generateClearing() {
  const { width, height } = SLICE_CONFIG.world;
  const scene = SLICE_CONFIG.scenes.clearing;
  const r = new Raster(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const n = hash(x >> 1, y >> 1, 3);
      const base = n < 0.15 ? hex("#5c9440") : n < 0.85 ? hex("#68a449") : hex("#76b252");
      r.set(x, y, base);
    }
  }
  // dirt path toward the east exit
  for (let x = 20; x < width; x += 1) {
    const cy = 153 + Math.sin(x / 40) * 6;
    for (let y = cy - 12; y < cy + 12; y += 1) {
      const edge = Math.abs(y - cy) > 9 ? hash(x, y, 5) < 0.5 : true;
      if (edge) r.set(x, y, hash(x, y, 11) < 0.1 ? hex("#9d7a52") : hex("#b48e60"));
    }
  }
  // grass tufts and flowers
  for (let i = 0; i < 260; i += 1) {
    const x = Math.floor(hash(i, 1, 13) * width);
    const y = Math.floor(hash(i, 2, 13) * height);
    r.rect(x, y, 1, 2, hex("#4c7f34"));
    r.rect(x + 2, y + 1, 1, 2, hex("#4c7f34"));
  }
  const flowers = [hex("#f2e9a6"), hex("#e98fa8"), hex("#a8c8f0")];
  for (let i = 0; i < 70; i += 1) {
    const x = Math.floor(hash(i, 3, 17) * width);
    const y = Math.floor(hash(i, 4, 17) * height);
    r.set(x, y, flowers[i % 3]);
  }
  // obstacles drawn from the collision data so art and collision line up
  const [top, left, bottom, rightA, rightB, rock, log, stump] = scene.obstacles;
  for (let x = top.x; x < top.x + top.w + 20; x += 22) drawTree(r, x + 8, top.y + 26, 1.1);
  for (let y = left.y; y < left.y + left.h; y += 22) drawTree(r, left.x + 10, y + 14, 0.9);
  for (const wall of [rightA, rightB]) for (let y = wall.y; y < wall.y + wall.h; y += 22) drawTree(r, wall.x + 10, y + 14, 0.9);
  for (let x = bottom.x; x < bottom.x + bottom.w; x += 8) r.ellipse(x + 4, bottom.y + 8, 7, 6, hex("#2f6b33"));
  r.ellipse(rock.x + rock.w / 2, rock.y + rock.h / 2 + 3, rock.w / 2 + 2, rock.h / 2, hex("#3e4a45", 120));
  r.ellipse(rock.x + rock.w / 2, rock.y + rock.h / 2, rock.w / 2, rock.h / 2, hex("#8a948c"));
  r.ellipse(rock.x + rock.w / 2 - 4, rock.y + rock.h / 2 - 4, rock.w / 4, rock.h / 5, hex("#b3bbb2"));
  r.rect(log.x, log.y + 4, log.w, log.h - 6, hex("#6b4a2c"));
  r.rect(log.x, log.y + 4, log.w, 3, hex("#8c6640"));
  r.ellipse(log.x + log.w - 2, log.y + log.h / 2, 4, (log.h - 6) / 2, hex("#c9a27a"));
  r.ellipse(stump.x + stump.w / 2, stump.y + stump.h / 2, stump.w / 2, stump.h / 2, hex("#7a5534"));
  r.ellipse(stump.x + stump.w / 2, stump.y + stump.h / 2 - 3, stump.w / 2 - 3, stump.h / 2 - 4, hex("#d2b07e"));
  save("scene.clearing.background", r);

  // lighting: warm diagonal sunbeams plus a soft vignette (pre-baked, aligned to the background)
  const light = new Raster(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const beam = Math.sin((x + y * 0.6) / 26);
      const vx = (x - width / 2) / (width / 2);
      const vy = (y - height / 2) / (height / 2);
      const vignette = Math.min(1, Math.max(0, Math.hypot(vx, vy) - 0.55));
      if (beam > 0.75) light.set(x, y, hex("#fff2b0", Math.round((beam - 0.75) * 180)));
      if (vignette > 0) light.set(x, y, hex("#0f2016", Math.round(vignette * 150)));
    }
  }
  save("scene.clearing.lighting", light);
}

function generateRuins() {
  const { width, height } = SLICE_CONFIG.world;
  const scene = SLICE_CONFIG.scenes.ruins;
  const r = new Raster(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const tx = Math.floor(x / 16);
      const ty = Math.floor(y / 16);
      const tone = hash(tx, ty, 21);
      const base = tone < 0.3 ? hex("#7d8580") : tone < 0.8 ? hex("#8b938d") : hex("#9aa29b");
      const grout = x % 16 === 0 || y % 16 === 0;
      r.set(x, y, grout ? hex("#5d645f") : base);
      if (!grout && hash(x, y, 23) < 0.02) r.set(x, y, hex("#6f7772"));
      if (hash(tx, ty, 29) < 0.18 && hash(x, y, 31) < 0.35) r.set(x, y, hex("#5f8a46"));
    }
  }
  for (const o of scene.obstacles) {
    const isWall = o.w >= 100 || o.h >= 80;
    if (isWall) {
      r.rect(o.x, o.y, o.w, o.h, hex("#4b524e"));
      for (let y = o.y; y < o.y + o.h; y += 8) {
        for (let x = o.x + ((y / 8) % 2) * 6; x < o.x + o.w; x += 12) {
          r.rect(x, y, 11, 7, hash(x, y, 37) < 0.5 ? hex("#646c66") : hex("#5a615c"));
        }
      }
    } else {
      r.ellipse(o.x + o.w / 2 + 2, o.y + o.h - 1, o.w / 2 + 3, 5, hex("#2b302d", 130));
      r.rect(o.x, o.y, o.w, o.h, hex("#3f4541"));
      r.rect(o.x + 2, o.y + 2, o.w - 4, o.h - 4, hex("#a7aea7"));
      r.rect(o.x + 4, o.y + 4, o.w - 8, 4, hex("#c3c9c2"));
      r.rect(o.x + 2, o.y + o.h - 6, o.w - 4, 4, hex("#7f8780"));
    }
  }
  save("scene.ruins.background", r);

  const light = new Raster(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const d = Math.hypot((x - 250) / 200, (y - 150) / 120);
      if (d > 0.6) light.set(x, y, hex("#0b1424", Math.round(Math.min(1, d - 0.6) * 200)));
      if (d < 0.5) light.set(x, y, hex("#c9e6ff", Math.round((0.5 - d) * 90)));
    }
  }
  save("scene.ruins.lighting", light);
}

generatePlayer();
generateMonster();
generateSkillEffect();
generateClearing();
generateRuins();
