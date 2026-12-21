// Asset catalog, animation player, view model and manifest integrity tests of the 0096 slice.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { deepFreeze } from "../../../game/core/freeze.js";
import { frameAt, resolveClip } from "../src/animation/animation-player.js";
import { SLICE_MANIFEST } from "../src/data/manifest.js";
import { QUALITY_PRESETS } from "../src/data/quality-presets.js";
import { SLICE_CONFIG } from "../src/data/slice-config.js";
import { actorVisuals } from "../src/render/view-model.js";
import { MONSTER_AI, PLAYER_ACTION, createSliceState } from "../src/rules/slice-state.js";
import { assetIdsForScene, createAssetCatalog, requiredAssetSize } from "../src/runtime/asset-catalog.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = deepFreeze(structuredClone(SLICE_MANIFEST));
const config = deepFreeze(structuredClone(SLICE_CONFIG));
const silentLogger = { info() {}, warn() {} };

function pngSize(file) {
  const buffer = readFileSync(file);
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function fakeCatalog({ failing = new Set(), log = silentLogger } = {}) {
  const calls = [];
  const catalog = createAssetCatalog({
    manifest,
    baseUrl: "base/",
    loadImage: (url) => {
      calls.push(url);
      return failing.has(url) ? Promise.reject(new Error("404")) : Promise.resolve({ url });
    },
    makePlaceholder: (assetId, size) => ({ placeholderFor: assetId, size }),
    logger: log,
  });
  return { catalog, calls };
}

test("manifest integrity: every asset file exists and every clip fits inside its image", () => {
  for (const [id, asset] of Object.entries(manifest.assets)) {
    const file = join(ROOT, asset.src);
    assert.ok(existsSync(file), `missing file for ${id}: ${asset.src}`);
    const size = pngSize(file);
    const needed = requiredAssetSize(manifest, id);
    assert.ok(needed, `no size derivable for ${id}`);
    assert.ok(size.width >= needed.width && size.height >= needed.height, `${id} is ${size.width}x${size.height}, clips need ${needed.width}x${needed.height}`);
  }
  for (const sceneId of Object.keys(config.scenes)) {
    assert.ok(manifest.scenes[sceneId], `scene ${sceneId} has rules but no visuals`);
    for (const id of assetIdsForScene(manifest, sceneId)) assert.ok(manifest.assets[id], `${sceneId} references unknown asset ${id}`);
    for (const exit of config.scenes[sceneId].exits) assert.ok(config.scenes[exit.toSceneId], `exit to unknown scene ${exit.toSceneId}`);
  }
  assert.ok(Object.keys(QUALITY_PRESETS).length === 3);
});

test("every rule state an actor can be in resolves to a drawable clip", () => {
  for (const action of Object.values(PLAYER_ACTION)) {
    for (const facing of ["north", "south", "east", "west"]) {
      assert.ok(resolveClip(manifest, "actor.player", action, facing), `player ${action}/${facing} has no clip`);
    }
  }
  const state = createSliceState(config, "clearing");
  for (const ai of Object.values(MONSTER_AI)) {
    for (const facing of ["east", "west"]) {
      const visual = actorVisuals({ ...state, monster: { ...state.monster, ai, facing } }, config).find((v) => v.id === "monster");
      assert.ok(resolveClip(manifest, visual.actorKey, visual.action, visual.facing), `monster ${ai}/${facing} has no clip`);
    }
  }
});

test("animation player: mirroring, facing fallback and action fallback", () => {
  const west = resolveClip(manifest, "actor.player", "walk", "west");
  assert.equal(west.mirrored, true);
  assert.equal(west.assetId, "player.walk");
  assert.equal(west.frames[0].y, 64, "west mirrors the east row");

  const skillEast = resolveClip(manifest, "actor.player", "skill", "east");
  assert.equal(skillEast.facing, "south", "skill has only a south row in batch 1");
  assert.equal(skillEast.fallbackUsed, true);

  const death = resolveClip(manifest, "actor.player", "death", "south");
  assert.equal(death.action, "hit", "player death falls back to hit until death art exists");
  assert.equal(resolveClip(manifest, "actor.player", "unknown-action", "south").action, "idle");
  assert.throws(() => resolveClip(manifest, "actor.nobody", "idle", "south"), /Unknown actor/);
});

test("animation player: loop wraps, one-shot clamps, low fps shows fewer distinct frames", () => {
  const walk = resolveClip(manifest, "actor.player", "walk", "south");
  assert.equal(frameAt(walk, 0).index, 0);
  assert.equal(frameAt(walk, 0.1).index, 1);
  assert.equal(frameAt(walk, 0.6).index, 0, "6 frames at 10 fps wrap after 0.6 s");
  const attack = resolveClip(manifest, "actor.player", "attack", "east");
  assert.equal(frameAt(attack, 10).index, attack.frames.length - 1);
  assert.equal(frameAt(attack, 10).finished, true);
  assert.equal(frameAt(attack, 0).finished, false);

  const distinct = (scale) => new Set(Array.from({ length: 60 }, (_, i) => frameAt(walk, i / 60, scale).index)).size;
  assert.ok(distinct(0.5) <= distinct(1));
  // 10 fps clip at half rate: frames change every 0.2 s, but the clip still advances at full speed.
  assert.equal(frameAt(walk, 0.55, 0.5).index, 4, "low fps quantizes to the last shown frame, not slower motion");
});

test("asset catalog: loads once, reuses cache on the next scene, shares in-flight loads", async () => {
  const { catalog, calls } = fakeCatalog();
  const clearing = assetIdsForScene(manifest, "clearing");
  const ruins = assetIdsForScene(manifest, "ruins");
  const [first, concurrent] = await Promise.all([catalog.ensure(clearing), catalog.ensure(clearing)]);
  assert.equal(first.newlyLoaded.length, clearing.length);
  assert.equal(concurrent.newlyLoaded.length, 0, "concurrent ensure loaded twice");
  assert.equal(calls.length, clearing.length);

  const second = await catalog.ensure(ruins);
  const shared = ruins.filter((id) => clearing.includes(id));
  assert.ok(shared.length > 0, "the two scenes should share actor art");
  assert.deepEqual(second.reused.sort(), shared.sort(), "shared character art must come from the cache");
  assert.deepEqual(second.newlyLoaded.sort(), ruins.filter((id) => !clearing.includes(id)).sort());
  assert.equal(calls.length, clearing.length + second.newlyLoaded.length);

  const released = catalog.release(ruins);
  assert.deepEqual(released.sort(), clearing.filter((id) => !ruins.includes(id)).sort(), "only clearing-only assets are released");
  assert.equal(catalog.get("scene.clearing.background").status, "unloaded");
  assert.equal(catalog.get("player.idle").status, "ready");
});

test("asset catalog: a failed required asset becomes a sized placeholder; a failed optional one is skipped", async () => {
  const warnings = [];
  const infos = [];
  const { catalog } = fakeCatalog({
    failing: new Set(["base/assets/characters/player/walk.png", "base/assets/scenes/clearing/lighting.png"]),
    log: { info: (event, ctx) => infos.push({ event, ctx }), warn: (event, ctx) => warnings.push({ event, ctx }) },
  });
  const result = await catalog.ensure(assetIdsForScene(manifest, "clearing"));
  assert.deepEqual(result.failed.sort(), ["player.walk", "scene.clearing.lighting"]);
  const walk = catalog.get("player.walk");
  assert.equal(walk.status, "placeholder");
  assert.deepEqual(walk.image.size, { width: 192, height: 96 }, "placeholder must cover every walk frame");
  assert.equal(catalog.get("scene.clearing.lighting").status, "missing-optional");
  assert.equal(catalog.get("scene.clearing.lighting").image, null);
  assert.deepEqual(warnings.map((w) => w.ctx.assetId), ["player.walk"]);
  assert.deepEqual(infos.map((i) => i.ctx.assetId), ["scene.clearing.lighting"]);
  assert.deepEqual(catalog.stats().placeholders, ["player.walk"]);
  await assert.rejects(catalog.ensure(["no.such.asset"]), /Unknown asset ID/);
});

test("view model: rule phases map to animation actions with rule-driven time and depth order", () => {
  const state = createSliceState(config, "clearing");
  const striking = {
    ...state,
    player: { ...state.player, action: PLAYER_ACTION.ATTACK, actionSteps: 6, y: 200 },
    monster: { ...state.monster, ai: MONSTER_AI.STRIKE, aiSteps: 2, y: 100 },
  };
  const [back, front] = actorVisuals(striking, config);
  assert.equal(back.id, "monster");
  assert.equal(back.action, "attack");
  assert.equal(back.elapsedSeconds, (config.monsterTypes.monster001.windupSteps + 2) / 60);
  assert.equal(front.id, "player");
  assert.equal(front.action, "attack");
  assert.equal(front.elapsedSeconds, 6 / 60);
  const dead = actorVisuals({ ...state, monster: { ...state.monster, ai: MONSTER_AI.DEAD } }, config).find((v) => v.id === "monster");
  assert.equal(dead.action, "death");
});
