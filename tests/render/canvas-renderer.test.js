import test from "node:test";
import assert from "node:assert/strict";
import { buildGameData } from "../../game/app/game-data.js";
import { createCanvasRenderer } from "../../game/render/canvas-renderer.js";

function createHarness({ imagesLoaded = true } = {}) {
  const calls = { drawImage: [], fillRect: [], fillText: [] };
  const context = new Proxy({}, {
    get(target, key) {
      if (key === "drawImage") return (...args) => calls.drawImage.push(args);
      if (key === "fillText") return (...args) => calls.fillText.push(args);
      if (key === "fillRect") return (...args) => calls.fillRect.push(args);
      if (!(key in target)) target[key] = () => {};
      return target[key];
    },
    set(target, key, value) { target[key] = value; return true; },
  });
  const images = [];
  const document = {
    baseURI: "https://example.test/game/index.html",
    createElement(tag) {
      assert.equal(tag, "img");
      const image = { complete: imagesLoaded, naturalWidth: imagesLoaded ? 1024 : 0, naturalHeight: imagesLoaded ? 1024 : 0 };
      images.push(image);
      return image;
    },
  };
  const canvas = { style: {}, ownerDocument: document, getContext: () => context, width: 960, height: 540 };
  const renderer = createCanvasRenderer(canvas, buildGameData());
  renderer.resize(960, 540, 1);
  return { renderer, calls, images };
}

function snapshot(areaId, facing = "south", moving = false) {
  return { state: {
    progress: { areaId },
    flags: {},
    events: {},
    player: { x: 540, y: 270, facing, moving },
    autopilot: { planId: null, stepIndex: 0, waypointIndex: 0, phase: "completed" },
    world: { encounter: null },
  } };
}

test("A01 draws the village background and both character sprite sheets", () => {
  const { renderer, calls, images } = createHarness();
  renderer.draw(snapshot("CH01-A01"));
  assert.equal(calls.drawImage.length, 3, "background, Eve and player are drawn");
  assert.equal(calls.drawImage[0][0], images[0]);
  assert.deepEqual(calls.drawImage[0].slice(1), [0, 0, 960, 540]);
  assert.equal(calls.drawImage[1][0], images[2], "Eve uses the NPC sheet");
  assert.deepEqual(calls.drawImage[1].slice(1, 5), [0, 0, 256, 256]);
  assert.deepEqual(calls.drawImage[2].slice(1, 5), [0, 0, 256, 256]);
  assert.ok(calls.fillText.length > 0, "runtime labels remain");
});

test("player facing selects the matching sprite row and moving selects the next frame", () => {
  const { renderer, calls } = createHarness();
  renderer.draw(snapshot("CH01-A01", "east", true));
  const playerDraw = calls.drawImage.at(-1);
  assert.equal(playerDraw[2], 512, "east-facing animation uses the east row");
  assert.ok([0, 256, 512, 768].includes(playerDraw[1]), "moving cycles through four horizontal frames");
  assert.deepEqual(playerDraw.slice(3, 5), [256, 256]);
});

test("A01 idle player uses the first frame", () => {
  const { renderer, calls } = createHarness();
  renderer.draw(snapshot("CH01-A01", "south", false));
  assert.deepEqual(calls.drawImage.at(-1).slice(1, 5), [0, 0, 256, 256]);
});

test("A01 falls back to greybox and player marker when images are not loaded", () => {
  const { renderer, calls } = createHarness({ imagesLoaded: false });
  renderer.draw(snapshot("CH01-A01"));
  assert.equal(calls.drawImage.length, 0);
  assert.ok(calls.fillRect.length > 1);
});

test("A06 keeps its state-aware greybox rendering and does not use A01 sprites", () => {
  const { renderer, calls } = createHarness();
  renderer.draw(snapshot("CH01-A06"));
  assert.equal(calls.drawImage.length, 0);
  assert.ok(calls.fillRect.length > 1);
});
