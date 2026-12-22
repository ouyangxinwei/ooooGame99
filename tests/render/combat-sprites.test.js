import test from "node:test";
import assert from "node:assert/strict";
import { ASSETS } from "../../game/data/assets.js";
import { createEnemySprite, drawSwing, getEnemyPose, getPlayerPose } from "../../game/render/combat-sprites.js";

const enemy = (over = {}) => ({ x: 100, y: 100, phase: "idle", phaseProgress: 0, facing: "west", flashing: false, telegraph: null, ...over });

const picture = { asset: ASSETS.find((asset) => asset.id === "enemy.forest-raider"), image: {} };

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

test("a hit enemy shows its hit cell", () => {
  const cellOf = (over) => {
    const cells = [];
    const context = new Proxy({}, { get: (t, key) => (key === "drawImage" ? (_, x) => cells.push(x) : () => {}), set: () => true });
    createEnemySprite().draw(context, picture, { status: "active", enemy: enemy(over) }, 0);
    return cells[0];
  };
  assert.equal(cellOf({}), 0);
  assert.equal(cellOf({ flashing: true }), 160);
});

test("actions the picture shows itself are not moved by the program", () => {
  const telegraph = { x: 78, y: 100, radius: 22 };
  const pose = getEnemyPose(enemy({ phase: "strike", telegraph }), 0, ["idle"]);
  assert.deepEqual([pose.dx, pose.scaleY, pose.turn], [0, 1, 0]);
  const fighter = { attackPhase: "recovery", attackProgress: 0, flashing: false, invulnerable: false };
  assert.equal(getPlayerPose(fighter, "east", 0, []).dx, 0);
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
    drawSwing(context, { attackRect: { x: 0, y: -12, w: 28, h: 24 }, ...fighter }, player);
    return calls.fill;
  };
  assert.equal(fills({ attackPhase: "windup", attackProgress: 0.9 }), 0);
  assert.equal(fills({ attackPhase: "recovery", attackProgress: 0.1 }), 1);
  assert.equal(fills({ attackPhase: "recovery", attackProgress: 0.9 }), 0);
});

test("the blow is drawn as far and as wide as it reaches", () => {
  const extent = (attackRect) => {
    const points = [];
    const context = new Proxy({}, { get: (target, key) => (key === "lineTo" || key === "moveTo" ? (x, y) => points.push([x, y]) : key === "arc" ? (x, y, r) => points.push([x + r, y]) : (target[key] ?? (() => {}))), set: (target, key, value) => { target[key] = value; return true; } });
    drawSwing(context, { attackPhase: "recovery", attackProgress: 0.4, attackRect }, { x: 0, y: 0, facing: "east" });
    return { reach: Math.max(...points.map(([x]) => x)), thrust: points.length > 3 };
  };
  const basic = extent({ x: 0, y: -12, w: 28, h: 24 });
  const pole = extent({ x: 0, y: -10, w: 40, h: 20 });
  const shove = extent({ x: 0, y: -24, w: 44, h: 48 });
  assert.deepEqual([basic.reach, pole.reach, shove.reach].map(Math.round), [28, 40, 44]);
  assert.deepEqual([basic.thrust, pole.thrust, shove.thrust], [false, true, false]);
});

test("the enemy falls only when its defeat was seen, and the fall ends", () => {
  const completed = { status: "completed", enemy: null };
  const loaded = makeContext();
  createEnemySprite().drawFall(loaded.context, picture, completed, 0);
  assert.equal(loaded.calls.drawImage, 0, "a save made after the fight shows no enemy");

  const { context, calls } = makeContext();
  const sprite = createEnemySprite();
  sprite.draw(context, picture, { status: "active", enemy: enemy() }, 0);
  calls.drawImage = 0;
  sprite.drawFall(context, picture, completed, 10);
  sprite.drawFall(context, picture, completed, 300);
  assert.equal(calls.drawImage, 2);
  sprite.drawFall(context, picture, completed, 2000);
  sprite.drawFall(context, picture, completed, 2100);
  assert.equal(calls.drawImage, 2);
});
