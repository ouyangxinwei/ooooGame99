import test from "node:test";
import assert from "node:assert/strict";
import { buildGameData } from "../../game/app/game-data.js";
import { createCanvasRenderer } from "../../game/render/canvas-renderer.js";

function createHarness({ imageLoaded = true } = {}) {
  const calls = { drawImage: [], fillRect: [] };
  const context = new Proxy({}, {
    get(target, key) {
      if (key === "drawImage") return (...args) => calls.drawImage.push(args);
      if (key === "fillRect") return (...args) => calls.fillRect.push(args);
      if (!(key in target)) target[key] = () => {};
      return target[key];
    },
    set(target, key, value) { target[key] = value; return true; },
  });
  const image = { complete: imageLoaded, naturalWidth: imageLoaded ? 1672 : 0, naturalHeight: imageLoaded ? 941 : 0 };
  const document = {
    baseURI: "https://example.test/game/index.html",
    createElement(tag) { assert.equal(tag, "img"); return image; },
  };
  const canvas = { style: {}, ownerDocument: document, getContext: () => context, width: 960, height: 540 };
  const renderer = createCanvasRenderer(canvas, buildGameData());
  renderer.resize(960, 540, 1);
  return { renderer, calls, image };
}

function snapshot(areaId) {
  return { state: {
    progress: { areaId },
    flags: {},
    events: {},
    player: { x: 540, y: 270, facing: "south", moving: false },
    autopilot: { planId: null, stepIndex: 0, waypointIndex: 0, phase: "completed" },
    world: { encounter: null },
  } };
}

test("A01 draws the selected village background beneath runtime markers and player", () => {
  const { renderer, calls, image } = createHarness();
  renderer.draw(snapshot("CH01-A01"));
  assert.equal(calls.drawImage.length, 1);
  assert.equal(calls.drawImage[0][0], image);
  assert.deepEqual(calls.drawImage[0].slice(1), [0, 0, 960, 540]);
  assert.ok(calls.fillRect.length > 0, "runtime player remains drawn above the background");
});

test("A01 falls back to the original greybox when the image is not loaded", () => {
  const { renderer, calls } = createHarness({ imageLoaded: false });
  renderer.draw(snapshot("CH01-A01"));
  assert.equal(calls.drawImage.length, 0);
  assert.ok(calls.fillRect.length > 1, "ground, decor and runtime entities use the greybox path");
});

test("A06 keeps its state-aware greybox rendering and does not use the A01 background", () => {
  const { renderer, calls } = createHarness();
  renderer.draw(snapshot("CH01-A06"));
  assert.equal(calls.drawImage.length, 0);
  assert.ok(calls.fillRect.length > 1);
});
