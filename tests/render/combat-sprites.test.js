import test from "node:test";
import assert from "node:assert/strict";
import { createEnemySprite, drawSwing, getEnemyPose, getPlayerPose } from "../../game/render/combat-sprites.js";

const enemy = (over = {}) => ({ x: 100, y: 100, phase: "idle", phaseProgress: 0, facing: "west", flashing: false, telegraph: null, ...over });

function makeContext() {
  const calls = { drawImage: 0, fill: 0 };
  const context = new Proxy({}, {
    get: (target, key) => (key in calls ? () => { calls[key] += 1; } : target[key] ?? (() => {})),
    set: (target, key, value) => { target[key] = value; return true; },
  });
  return { context, calls };
}

test("the enemy draws back in the windup and lunges at the marked area in the strike", () => {
  const telegraph = { x: 78, y: 100, radius: 22 };
  const windup = getEnemyPose(enemy({ phase: "windup", phaseProgress: 0.5, telegraph }), 0);
  const strike = getEnemyPose(enemy({ phase: "strike", telegraph }), 0);
  assert.ok(windup.dx > 0 && windup.scaleY > 1, "away from the blow, rearing up");
  assert.ok(strike.dx < 0 && strike.scaleY < 1, "towards the blow");
  // The marked area is fixed at the windup, so it wins over the facing.
  assert.ok(getEnemyPose(enemy({ phase: "strike", facing: "east", telegraph }), 0).dx < 0);
  assert.equal(Math.abs(getEnemyPose(enemy({ phase: "recovery", phaseProgress: 1, telegraph }), 0).dx), 0, "back on its own place");
});

test("a hit enemy shows its flash", () => {
  assert.equal(getEnemyPose(enemy({ flashing: true }), 0).flash, true);
  assert.equal(getEnemyPose(enemy(), 0).flash, false);
});

test("the player leans back, then forward along the facing, and blinks while invulnerable", () => {
  const fighter = { attackPhase: "none", attackProgress: 0, flashing: false, invulnerable: false };
  assert.deepEqual(getPlayerPose(null, "east", 0), { dx: 0, dy: 0, alpha: 1 });
  assert.ok(getPlayerPose({ ...fighter, attackPhase: "windup", attackProgress: 1 }, "east", 0).dx < 0);
  assert.ok(getPlayerPose({ ...fighter, attackPhase: "recovery" }, "east", 0).dx > 0);
  const alphas = [0, 70].map((now) => getPlayerPose({ ...fighter, invulnerable: true }, "east", now).alpha);
  assert.deepEqual(alphas, [0.45, 1]);
});

test("the swing shows only after the hit was judged", () => {
  const player = { x: 0, y: 0, facing: "east" };
  const fills = (fighter) => {
    const { context, calls } = makeContext();
    drawSwing(context, fighter, player);
    return calls.fill;
  };
  assert.equal(fills({ attackPhase: "windup", attackProgress: 0.9 }), 0);
  assert.equal(fills({ attackPhase: "recovery", attackProgress: 0.1 }), 1);
  assert.equal(fills({ attackPhase: "recovery", attackProgress: 0.9 }), 0);
});

test("the enemy falls only when its defeat was seen, and the fall ends", () => {
  const image = {};
  const completed = { status: "completed", enemy: null };
  const loaded = makeContext();
  createEnemySprite().drawFall(loaded.context, image, completed, 0);
  assert.equal(loaded.calls.drawImage, 0, "a save made after the fight shows no enemy");

  const { context, calls } = makeContext();
  const sprite = createEnemySprite();
  sprite.draw(context, image, { status: "active", enemy: enemy() }, 0);
  calls.drawImage = 0;
  sprite.drawFall(context, image, completed, 10);
  sprite.drawFall(context, image, completed, 300);
  assert.equal(calls.drawImage, 2);
  sprite.drawFall(context, image, completed, 2000);
  sprite.drawFall(context, image, completed, 2100);
  assert.equal(calls.drawImage, 2);
});
