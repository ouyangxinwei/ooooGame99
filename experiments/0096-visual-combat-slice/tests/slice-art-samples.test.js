// Round 2: image measurement helpers, the P0 sample overlay and the draw-scale field.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { deepFreeze } from "../../../game/core/freeze.js";
import { resolveClip } from "../src/animation/animation-player.js";
import { P0_OVERLAY, P0_SAMPLES, P0_SIZE_PRESETS } from "../src/data/art-samples-p0.js";
import { SLICE_MANIFEST } from "../src/data/manifest.js";
import { alphaStats, chromaFringe, feetBaseline, gridRegularity } from "../src/runtime/image-stats.js";
import { applyManifestOverlay } from "../src/runtime/manifest-overlay.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function makeImage(width, height, paint) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a] = paint(x, y);
      data.set([r, g, b, a], (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

/** Width/height from a PNG IHDR or a WebP VP8X / VP8 / VP8L header. */
function imageSize(file) {
  const b = readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  assert.equal(b.toString("ascii", 0, 4), "RIFF");
  const chunk = b.toString("ascii", 12, 16);
  if (chunk === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  if (chunk === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (chunk === "VP8L") {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  throw new Error(`Unknown WebP chunk ${chunk}`);
}

test("alphaStats finds the visible bounding box and alpha coverage", () => {
  const img = makeImage(10, 10, (x, y) => (x >= 2 && x <= 5 && y >= 3 && y <= 8 ? [10, 20, 30, 255] : [0, 0, 0, 0]));
  const stats = alphaStats(img);
  assert.deepEqual(stats.bbox, { x: 2, y: 3, w: 4, h: 6 });
  assert.equal(stats.opaqueRatio, 24 / 100);
  assert.equal(stats.partialRatio, 0);
});

test("chromaFringe separates a magenta halo from interior magenta", () => {
  // 6x6 opaque green square with a magenta ring, centred in 10x10, plus one interior magenta pixel.
  const img = makeImage(10, 10, (x, y) => {
    if (x < 2 || x > 7 || y < 2 || y > 7) return [0, 0, 0, 0];
    if (x === 2 || x === 7 || y === 2 || y === 7) return [255, 0, 255, 255];
    if (x === 4 && y === 4) return [255, 0, 255, 255];
    return [0, 200, 0, 255];
  });
  assert.deepEqual(chromaFringe(img), { edge: 20, interior: 1 });
});

test("gridRegularity scores true block art near its block size and noise near 1", () => {
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  const blocks = new Map();
  const blockArt = makeImage(96, 96, (x, y) => {
    const key = `${Math.floor(x / 8)},${Math.floor(y / 8)}`;
    if (!blocks.has(key)) blocks.set(key, rand() < 0.5 ? [20, 20, 20, 255] : [230, 230, 230, 255]);
    return blocks.get(key);
  });
  const best = gridRegularity(blockArt, "x").best[0];
  assert.equal(best.period % 8, 0, `expected a multiple of 8, got ${best.period}`);
  assert.ok(best.score > 4);
  const noise = makeImage(96, 96, () => (rand() < 0.5 ? [20, 20, 20, 255] : [230, 230, 230, 255]));
  assert.ok(gridRegularity(noise, "x").best[0].score < 1.5);
});

test("feetBaseline returns the lowest visible row and the feet centre", () => {
  const img = makeImage(20, 20, (x, y) => ((y >= 4 && y <= 15 && x >= 8 && x <= 11) || (y >= 14 && y <= 16 && x >= 5 && x <= 14) ? [9, 9, 9, 255] : [0, 0, 0, 0]));
  assert.deepEqual(feetBaseline(img, 2), { baselineY: 16, centerX: 10, minX: 5, maxX: 14 });
  assert.equal(feetBaseline(makeImage(4, 4, () => [0, 0, 0, 0])), null);
});

test("P0 sample files exist with the sizes the overlay declares, and crops/anchors fit inside them", () => {
  for (const sample of P0_SAMPLES) assert.ok(existsSync(join(ROOT, "../../asset", sample.file)), `missing ${sample.file}`);
  for (const [id, asset] of Object.entries(P0_OVERLAY.assets)) {
    const size = imageSize(join(ROOT, asset.src));
    assert.deepEqual(size, { width: asset.width, height: asset.height }, `${id} size`);
  }
  for (const actor of Object.values(P0_OVERLAY.actors)) {
    const clip = actor.actions.idle.south;
    const asset = P0_OVERLAY.assets[clip.assetId];
    const [f] = clip.frames;
    assert.ok(f.x + f.w <= asset.width && f.y + f.h <= asset.height, `${clip.assetId} crop outside image`);
    assert.ok(clip.anchorX >= 0 && clip.anchorX <= f.w && clip.anchorY >= 0 && clip.anchorY <= f.h, `${clip.assetId} anchor outside crop`);
  }
  for (const sample of P0_SAMPLES) assert.match(sample.licence, /待确认/, "licence must stay pending until registered");
});

test("overlay swaps art without touching the base manifest and applies size presets", () => {
  const base = deepFreeze(structuredClone(SLICE_MANIFEST));
  const merged = applyManifestOverlay(base, P0_OVERLAY, P0_SIZE_PRESETS.l);
  assert.equal(base.assets["scene.clearing.background"].src, "assets/scenes/clearing/background.png", "base mutated");
  assert.match(merged.assets["scene.clearing.background"].src, /asset\/create-a-high-quality/);
  assert.equal(merged.assets["scene.ruins.background"].src, base.assets["scene.ruins.background"].src, "ruins stays on placeholders");

  // Every action resolves to the single static sample frame, scaled to the preset height.
  for (const action of ["idle", "walk", "attack", "skill", "hit", "death"]) {
    const clip = resolveClip(merged, "actor.player", action, "east");
    assert.equal(clip.assetId, "player.sample.p0");
    assert.equal(clip.frames[0].h * clip.drawScale, P0_SIZE_PRESETS.l["actor.player"]);
  }
  assert.equal(P0_OVERLAY.actors["actor.monster001"].actions.idle.south.drawHeight, 44);
  assert.equal(resolveClip(merged, "actor.monster001", "death", "west").drawScale, 44 / 1077);
  for (const preset of Object.values(P0_SIZE_PRESETS)) assert.equal(preset["actor.monster001"], 44, "producer-approved monster height must not vary by review size");
  assert.throws(() => applyManifestOverlay(base, { actors: { "actor.ghost": {} } }), /unknown actor/);
  assert.throws(() => applyManifestOverlay(base, {}, { "actor.ghost": 10 }), /unknown actor/);
});

test("placeholder clips keep a draw scale of 1 (round-1 behaviour unchanged)", () => {
  assert.equal(resolveClip(SLICE_MANIFEST, "actor.player", "walk", "west").drawScale, 1);
  assert.equal(resolveClip(SLICE_MANIFEST, "actor.monster001", "attack", "east").drawScale, 1);
});
