// 0183: the stone thrower, the horned charger and the shield warden (combat design section 3.2), tried in ?trial=foes.
import assert from "node:assert/strict";
import test from "node:test";
import { buildGameData } from "../../game/app/game-data.js";
import { createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { STEP_MS } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { checkCombatData } from "../../game/rules/data-check-combat.js";
import { ENEMY_BEHAVIOURS, isExposed } from "../../game/rules/enemy-behaviours.js";
import { getHoldDistance } from "../../game/rules/enemy-turns.js";
import { isBodyInTelegraph } from "../../game/rules/geometry.js";
import { createAttackIntent, createMoveIntent } from "../../game/rules/intents.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { drawFoeFall } from "../../game/render/foe-figures.js";
import { createFakeStorage, createRecordingLogger, loadGameData } from "../fixtures/game-data.js";

const data = buildGameData({ trial: "foes" });
const HALF = data.config.playerHalfSize;
const [THROWER, CHARGER, WARDEN] = ["ENEMY-STONE-THROWER", "ENEMY-HORNED-CHARGER", "ENEMY-SHIELD-WARDEN"].map((id) => data.enemyTypes[id]);
const OPEN = { width: 960, height: 540, obstacles: [] };

function enemyOf(type, more = {}) {
  return { typeId: type.id, x: 480, y: 270, facing: "west", hp: type.hp, phase: "approach", phaseSteps: 0, cooldownSteps: 0, invulnSteps: 0, flashSteps: 0, telegraph: null, ...more };
}

/** One enemy by itself, before the player's place in every step. */
function act(type, enemy, player, steps, { area = OPEN, bounds, holdDistance } = {}, watch = () => {}) {
  let current = enemy;
  let strikes = 0;
  for (let i = 0; i < steps; i += 1) {
    const at = typeof player === "function" ? player(i, current) : player;
    const result = ENEMY_BEHAVIOURS[type.behaviour](deepFreeze(current), type, { player: at, playerHalfSize: HALF, area, flags: {}, bounds, holdDistance });
    current = result.enemy;
    if (result.strikes) strikes += 1;
    watch(current, i, result.strikes, at);
  }
  return { enemy: current, strikes };
}

test("the thrower marks where the player stood, also over a wall, and the mark stays", () => {
  const player = { x: 330, y: 300 };
  const wall = { ...OPEN, obstacles: [{ id: "wall", kind: "rock", x: 390, y: 200, w: 30, h: 200 }] };
  const { enemy } = act(THROWER, enemyOf(THROWER), player, 1, { area: wall });
  assert.deepEqual([enemy.phase, enemy.telegraph], ["windup", { ...player, radius: THROWER.telegraphRadius }]);
  assert.deepEqual(act(THROWER, enemy, { x: 200, y: 200 }, 20).enemy.telegraph, enemy.telegraph);
});

test("the thrower backs off from a player who is close, and still throws from a corner", () => {
  const cooling = act(THROWER, enemyOf(THROWER, { cooldownSteps: 40 }), { x: 430, y: 270 }, 30).enemy;
  assert.ok(cooling.x > 490 && cooling.phase === "approach", `${cooling.x} ${cooling.phase}`);
  assert.equal(cooling.facing, "west");
  // The player follows it into the corner for ten seconds.
  const corner = act(THROWER, enemyOf(THROWER, { x: 930, y: 510, cooldownSteps: 60 }), (i, enemy) => ({ x: enemy.x - 25, y: enemy.y - 25 }), 600);
  assert.ok(corner.strikes >= 3, `${corner.strikes} throws`);
});

test("while another attacks the thrower waits at its own distance and still backs off; the others stay where they are", () => {
  const turn = { holder: 1, gapSteps: 0, steps: 0, waited: [0, 0] };
  const others = [enemyOf(THROWER), enemyOf(data.enemyTypes["CH01-ENEMY-MELEE"])];
  const holdDistance = getHoldDistance(turn, others, 0, data.config.combat, data.enemyTypes);
  assert.equal(holdDistance, THROWER.attackStartDistance);
  assert.equal(getHoldDistance({ ...turn, holder: 0 }, others, 1, data.config.combat, data.enemyTypes), data.config.combat.waitDistance);
  const near = { x: 430, y: 270 };
  assert.ok(act(THROWER, enemyOf(THROWER), near, 30, { holdDistance }).enemy.x > 490);
  assert.equal(act(CHARGER, enemyOf(CHARGER), near, 30, { holdDistance: 70 }).enemy.x, 480);
});

test("the charger runs down the lane it has marked and stops at its end", () => {
  const { enemy } = act(CHARGER, enemyOf(CHARGER), { x: 400, y: 270 }, 1);
  const { telegraph } = enemy;
  assert.equal(telegraph.width, CHARGER.laneWidth);
  assert.ok(Math.abs(telegraph.length - CHARGER.laneLength) <= 2);
  const after = act(CHARGER, enemy, { x: 400, y: 330 }, CHARGER.windupSteps + CHARGER.strikeSteps);
  assert.equal(after.enemy.phase, "recovery");
  assert.ok(Math.abs(480 - after.enemy.x - (telegraph.length - CHARGER.halfSize)) < 0.01, `ran to ${after.enemy.x}`);
  assert.equal(after.enemy.y, 270);
});

test("its lane is no longer than the way that is free, whatever the direction", () => {
  const wall = { id: "wall", kind: "rock", x: 380, y: 200, w: 20, h: 140 };
  const area = { ...OPEN, obstacles: [wall] };
  const blocked = act(CHARGER, enemyOf(CHARGER), { x: 410, y: 270 }, 1, { area }).enemy;
  assert.ok(480 - blocked.telegraph.length >= wall.x + wall.w - 0.001);
  const stopped = act(CHARGER, blocked, { x: 410, y: 270 }, CHARGER.windupSteps + CHARGER.strikeSteps, { area }).enemy;
  assert.ok(stopped.x - CHARGER.halfSize >= wall.x + wall.w - 0.001);
  const bounds = { x: 440, y: 230, w: 80, h: 80 };
  for (let turn = 0; turn < 16; turn += 1) {
    const angle = (turn * Math.PI) / 8;
    const { enemy } = act(CHARGER, enemyOf(CHARGER), { x: 480 + Math.cos(angle) * 100, y: 270 + Math.sin(angle) * 100 }, 1 + CHARGER.windupSteps + CHARGER.strikeSteps, { bounds });
    assert.ok(enemy.x >= 440 - 1e-6 && enemy.x <= 520 + 1e-6 && enemy.y >= 230 - 1e-6 && enemy.y <= 310 + 1e-6, `${turn}: ${enemy.x}, ${enemy.y}`);
  }
});

test("a lane is left sideways in time from anywhere in it, but not by running ahead of it", () => {
  const perStep = data.config.playerSpeed / 60;
  for (let turn = 0; turn < 24; turn += 1) {
    const angle = (turn * Math.PI) / 12;
    const front = { dx: Math.cos(angle), dy: Math.sin(angle) };
    const lane = { x: 0, y: 0, front, length: CHARGER.laneLength, width: CHARGER.laneWidth };
    for (const along of [40, 90, 140]) {
      const at = (side) => ({ x: front.dx * along - front.dy * side, y: front.dy * along + front.dx * side });
      assert.equal(isBodyInTelegraph(at(0), HALF, lane), true);
      assert.equal(isBodyInTelegraph(at(perStep * CHARGER.windupSteps * 0.6), HALF, lane), false);
    }
  }
  const lane = { x: 0, y: 0, front: { dx: 1, dy: 0 }, length: 160, width: 28 };
  assert.deepEqual([[166, 0], [170, 0], [80, 21], [80, 23], [-7, 0], [-9, 0]].map(([x, y]) => isBodyInTelegraph({ x, y }, HALF, lane)), [true, false, true, false, true, false]);
  assert.equal(isBodyInTelegraph({ x: 80, y: 25 }, HALF, lane, 4), true);
});

test("a player who keeps touching the charger does not keep it from charging", () => {
  const { strikes } = act(CHARGER, enemyOf(CHARGER), (i, enemy) => ({ x: enemy.x - 24, y: enemy.y }), 600);
  assert.ok(strikes >= 2, `${strikes} charges`);
});

test("the warden always faces the player except while it attacks and recovers", () => {
  const phases = new Set();
  act(WARDEN, enemyOf(WARDEN), (i) => ({ x: 480 + 30 * Math.cos(i / 20), y: 270 + 30 * Math.sin(i / 20) }), 600, {}, (enemy, i, strikes, player) => {
    phases.add(enemy.phase);
    if (enemy.phase === "approach" && enemy.phaseSteps > 0) assert.equal(isExposed(enemy, WARDEN, player), false, `step ${i}`);
    if (["windup", "strike", "recovery"].includes(enemy.phase) && isExposed(enemy, WARDEN, player)) phases.add("open");
  });
  assert.deepEqual([...phases].sort(), ["approach", "open", "recovery", "strike", "windup"]);
});

test("the warden's shield stops blows, shoves and heavy blows from the front, and nothing from the side", () => {
  const fight = (player, build) => {
    const initial = createInitialState({ data, checkpointId: "TRIAL-FOES-CP3", seed: 1 });
    Object.assign(initial.player, { x: 440, y: 270 }, build ? { build: { ...initial.player.build, ...build } } : {});
    let { state } = stepGame(deepFreeze(initial), { intents: [], autopilot: initial.autopilot }, data);
    const { encounter } = state.world;
    state = deepFreeze({ ...state, player: { ...state.player, ...player }, world: { ...state.world, encounter: { ...encounter, enemies: [{ ...encounter.enemies[0], x: 600, y: 270, phase: "recovery", phaseSteps: 0, facing: "west" }] } } });
    const types = [];
    for (let i = 0; i < 20; i += 1) {
      const result = stepGame(state, { intents: i === 0 ? [build ? { type: "skill" } : createAttackIntent()] : [], autopilot: state.autopilot }, data);
      state = deepFreeze(result.state);
      types.push(...result.events.map(({ type }) => type).filter((type) => type.startsWith("combat.") && !type.includes("phase")));
    }
    return { types, enemy: state.world.encounter.enemies[0] };
  };
  const front = { x: 576, y: 270, facing: "east" };
  assert.deepEqual(fight(front).types, ["combat.blocked"]);
  const shoved = fight(front, { weaponId: "weapon.gauging-pole" });
  assert.deepEqual([shoved.types, shoved.enemy.x, shoved.enemy.hp], [["combat.blocked"], 600, WARDEN.hp]);
  assert.deepEqual(fight({ x: 600, y: 294, facing: "north" }).types, ["combat.hit"]);
  assert.deepEqual(fight({ x: 624, y: 270, facing: "west" }).types, ["combat.hit"]);
});

function playTrial(d, limit = 9000) {
  const events = [];
  const controller = createController({ data: d, checkpointId: d.config.startCheckpointId, seed: 1, logger: createRecordingLogger(), saveStore: createSaveStore(createFakeStorage()), now: () => "x", onEvents: (list) => events.push(...list) });
  controller.start();
  for (let i = 0; i < limit && !["completed", "stuck"].includes(controller.getSnapshot().state.autopilot.phase); i += 1) controller.advance(STEP_MS);
  return { state: controller.getSnapshot().state, events };
}

test("the demo run wins all five fights unhurt", () => {
  const { state, events } = playTrial(data);
  assert.equal(state.autopilot.phase, "completed", String(state.autopilot.stuckReason));
  assert.equal(events.filter(({ type }) => type === "encounter.completed").length, 5);
  assert.equal(events.some(({ type, context }) => type === "combat.hit" && context.target === "player"), false);
});

test("neither an edge nor a tree is a place where the charger cannot hit, and pushed aside it still ends in its lane", () => {
  const hits = (player, from, area = OPEN) => {
    let hit = 0;
    act(CHARGER, enemyOf(CHARGER, from), player, 1800, { area }, (enemy, i, strikes) => { if (strikes && isBodyInTelegraph(player, HALF, enemy.telegraph)) hit += 1; });
    return hit;
  };
  for (const y of [10, 12, 15, 30]) assert.ok(hits({ x: 480, y: 8 }, { x: 590, y }) > 0, `from ${y}`);
  const { obstacles } = data.areas["TRIAL-FOES-CHARGER"];
  for (const { x, y, w, h } of obstacles) {
    for (const place of [[x - 9, y - 9], [x - 9, y + h / 2], [x + w / 2, y + h + 9], [x + w / 2, y - 9], [x + w + 9, y + h + 9]]) assert.ok(hits({ x: place[0], y: place[1] }, { x: 480, y: 270 }, { ...OPEN, obstacles }) > 0, `standing at ${place}`);
  }
  const { enemy } = act(CHARGER, enemyOf(CHARGER), { x: 400, y: 270 }, 1);
  for (const [dx, dy] of [[-40, 0], [0, 40]]) {
    const after = act(CHARGER, { ...enemy, x: enemy.x + dx, y: enemy.y + dy }, { x: 400, y: 400 }, CHARGER.windupSteps + CHARGER.strikeSteps).enemy;
    assert.ok(Math.abs(480 - after.x - (enemy.telegraph.length - CHARGER.halfSize)) < 0.01 && Math.abs(after.y - 270) < 0.01, `${after.x}, ${after.y}`);
  }
});

test("whoever stands still is hit in every fight, wherever they stand", () => {
  const { x, y, w, h } = data.encounters["TRIAL-FOES-ENC-1"].trigger;
  for (let room = 1; room <= 5; room += 1) {
    for (const [px, py] of [[x + 5, y + 5], [x + w - 5, y + 5], [x + w / 2, y + h / 2], [x + 5, y + h - 5], [20, 520], [940, 20]]) {
      const initial = createInitialState({ data, checkpointId: `TRIAL-FOES-CP${room}`, seed: 1 });
      Object.assign(initial.player, { x: x + 10, y: y + h / 2 });
      let { state } = stepGame(deepFreeze(initial), { intents: [], autopilot: initial.autopilot }, data);
      state = deepFreeze({ ...state, player: { ...state.player, x: px, y: py } });
      let hit = false;
      for (let i = 0; i < 1800 && !hit; i += 1) {
        const result = stepGame(state, { intents: [createMoveIntent(0, 0)], autopilot: state.autopilot }, data);
        state = deepFreeze(result.state);
        hit = result.events.some(({ type, context }) => type === "combat.hit" && context.target === "player");
      }
      assert.ok(hit, `room ${room}, standing at ${px}, ${py}`);
    }
  }
});

test("the check finds numbers that could not work, and chapter 1 has none of these enemies", () => {
  validateGameData(data);
  assert.deepEqual(Object.values(loadGameData().encounters).filter(({ id }) => id.startsWith("CH01")).flatMap(({ enemies }) => enemies).filter(({ typeId }) => typeId.startsWith("ENEMY-")), []);
  const check = (change) => {
    const copy = structuredClone(data);
    change(copy);
    return checkCombatData(copy).join();
  };
  assert.match(check((c) => { delete c.enemyTypes[CHARGER.id].laneWidth; }), /laneWidth must be positive/);
  assert.match(check((c) => { c.enemyTypes[CHARGER.id].laneWidth = 200; }), /too short to leave/);
  assert.match(check((c) => { c.enemyTypes[THROWER.id].keepAway = 200; }), /keepAway must lie below/);
  assert.match(check((c) => { c.encounters["TRIAL-FOES-ENC-4"].enemies[1].typeId = THROWER.id; }), /only one enemy may attack from afar/);
});

test("the beaten charger runs away from the player, whichever way it faces; the others sink where they stood", () => {
  const seenAt = (figure, facing, playerX, progress) => {
    let x = null;
    const context = new Proxy({}, { get: (_, name) => (...args) => { if (name === "translate" && x === null) [x] = args; }, set: () => true });
    drawFoeFall(context, { x: 300, y: 300, figure, facing, phase: "recovery", phaseProgress: 0 }, progress, 0, playerX);
    return x;
  };
  for (const facing of ["east", "west", "north"]) {
    assert.ok(seenAt("charger", facing, 350, 0.5) < 260, facing);
    assert.ok(seenAt("charger", facing, 250, 0.5) > 340, facing);
  }
  assert.equal(seenAt("warden", "west", 250, 0.5), 300);
});
