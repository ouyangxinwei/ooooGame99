import test from "node:test";
import assert from "node:assert/strict";
import { fitViewport } from "../../game/app/viewport.js";

test("wide space is limited by height and keeps 16:9", () => {
  assert.deepEqual(fitViewport(1920, 540, 16, 9), { width: 960, height: 540 });
});

test("phone landscape space is limited by width or height without stretching", () => {
  const size = fitViewport(812, 255, 16, 9);
  assert.ok(size.width <= 812 && size.height <= 255);
  assert.ok(Math.abs(size.width / size.height - 16 / 9) < 0.02);
});
