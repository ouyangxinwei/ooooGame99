// 0143: several enemies in one fight (combat design section 3.1).
import assert from "node:assert/strict";
import test from "node:test";
import { buildGameData } from "../../game/app/game-data.js";
import { createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { STEP_MS } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { keepApart, updateTurns } from "../../game/rules/enemy-turns.js";
import { createAttackIntent, createMoveIntent } from "../../game/rules/intents.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { getEncounterView } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { createFakeStorage, createRecordingLogger, loadGameData } from "../fixtures/game-data.js";

const data = buildGameData({ trial: "enemies" });
const COMBAT = data.config.combat;
const TYPE = data.enemyTypes["CH01-ENEMY-MELEE"];
const BUSY = ["windup", "strike", "recovery"];

function enter(encounterId, place) {
  const state = createInitialState({ data, checkpointId: data.config.startCheckpointId, seed: 1 });
  if (encounterId === "TRIAL-ENEMIES-ENC-03") {
    state.events["TRIAL-ENEMIES-E02"] = { status: "completed" };
    state.flags.trial_enemies_two_done = true;
  }
  Object.assign(state.player, place);
  return step(deepFreeze(state)).state;
}

function step(state, intents = []) {
  const result = stepGame(state, { intents, autopilot: state.autopilot }, data);
  return { state: deepFreeze(result.state), events: result.events };
}

/** The place can be given once more after the fight has started; health is refilled, so that only the turns count. */
function stand(state, steps, watch = () => {}, move = () => []) {
  let current = state;
  for (let i = 0; i < steps; i += 1) {
    const { encounter } = current.world;
    current = step(deepFreeze({ ...current, world: { ...current.world, encounter: { ...encounter, player: { ...encounter.player, hp: 5 } } } }), move(i, current)).state;
    watch(current.world.encounter, i, current);
  }
  return current;
}

test("only one attacks at a time, all of them get a turn, and there is a pause between two attacks", () => {
  for (const [id, place, count] of [["TRIAL-ENEMIES-ENC-02", { x: 300, y: 300 }, 2], ["TRIAL-ENEMIES-ENC-03", { x: 700, y: 250 }, 3]]) {
    const turns = [];
    let ended = -Infinity;
    let previous = null;
    stand(enter(id, place), 1800, ({ enemies }, i) => {
      const busy = enemies.flatMap((enemy, index) => (BUSY.includes(enemy.phase) ? [index] : []));
      assert.ok(busy.length <= 1, `${id} step ${i}: ${busy.length} attack at once`);
      if (busy.length === 1 && previous === null) {
        assert.ok(i - ended > COMBAT.turnGapSteps, `only ${i - ended} steps after the last attack`);
        turns.push(busy[0]);
      }
      if (busy.length === 0 && previous !== null) ended = i;
      previous = busy[0] ?? null;
    });
    assert.ok(turns.length >= 6, `${turns.length} attacks in 30 seconds`);
    assert.equal(new Set(turns.slice(0, count)).size, count, `the first ${count} turns go to all: ${turns}`);
    assert.equal(new Set(turns.slice(-count)).size, count, `still in turn at the end: ${turns}`);
  }
});

test("those waiting stay where they are when the player comes closer, and never attack out of turn", () => {
  const start = stand(enter("TRIAL-ENEMIES-ENC-02", { x: 300, y: 300 }), 200);
  const { turn, enemies } = start.world.encounter;
  const waiting = enemies.findIndex((_, index) => index !== turn.holder && turn.holder !== null);
  assert.ok(waiting >= 0);
  const place = enemies[waiting];
  // Beside the waiting one, inside its reach, for as long as the turn of the other lasts.
  const beside = deepFreeze({ ...start, player: { ...start.player, x: place.x - 25, y: place.y } });
  stand(beside, 20, ({ enemies: now, turn: t }) => {
    if (t.holder === turn.holder) assert.equal(now[waiting].phase, "approach");
  });
});

test("bodies do not overlap and never stand in a wall while the player walks", () => {
  const move = (i) => [createMoveIntent(...[[1, 0], [0, 1], [-1, 0], [0, -1]][Math.floor(i / 70) % 4])];
  let worst = 0;
  stand(enter("TRIAL-ENEMIES-ENC-03", { x: 700, y: 250 }), 2400, ({ enemies }, i, state) => {
    enemies.forEach((a, n) => {
      assert.equal(isBodyBlocked(a.x, a.y, TYPE.halfSize, data.areas[state.progress.areaId]), false, `in a wall at step ${i}`);
      for (const b of enemies.slice(n + 1)) worst = Math.max(worst, TYPE.halfSize * 2 - Math.hypot(a.x - b.x, a.y - b.y));
    });
  }, move);
  assert.ok(worst <= 3, `overlap of ${worst}`);
});

test("one that cannot get to the player gives its turn to the next", () => {
  const near = (x) => ({ typeId: "CH01-ENEMY-MELEE", hp: 3, phase: "approach", x, y: 0 });
  const enemies = [near(60), near(65)];
  let turn = { holder: null, gapSteps: 0, steps: 0, waited: [0, 0] };
  const holders = [];
  for (let i = 0; i < 3 * COMBAT.turnTimeoutSteps; i += 1) {
    turn = updateTurns(turn, enemies, enemies, { x: 0, y: 0 }, COMBAT, data.enemyTypes);
    if (turn.holder !== null && turn.holder !== holders.at(-1)) holders.push(turn.holder);
  }
  assert.deepEqual(holders, [0, 1, 0]);
});

test("one blow hits all enemies in its area; the fight ends with the last, and each gives its reward", () => {
  let state = structuredClone(enter("TRIAL-ENEMIES-ENC-02", { x: 300, y: 300 }));
  state.player.facing = "east";
  const { enemies } = state.world.encounter;
  Object.assign(enemies[0], { x: 322, y: 292, hp: 2, cooldownSteps: 900 });
  Object.assign(enemies[1], { x: 322, y: 313, hp: 1, cooldownSteps: 900 });
  state.world.encounter.turn.gapSteps = 900;
  state = deepFreeze(state);
  const blow = () => {
    const events = [];
    for (let i = 0; i < 40; i += 1) {
      const result = step(state, i === 0 ? [createAttackIntent()] : []);
      state = result.state;
      events.push(...result.events);
    }
    return events;
  };
  const first = blow();
  assert.deepEqual(first.filter((e) => e.type === "combat.hit").map((e) => [e.context.index, e.context.hp]), [[0, 1], [1, 0]]);
  assert.equal(first.some((e) => e.type === "encounter.completed"), false);
  assert.deepEqual(getEncounterView(state, data).enemies.map(({ index }) => index), [0], "the defeated one is not shown");
  const second = blow();
  assert.ok(second.some((e) => e.type === "encounter.completed"));
  const { exp } = data.rewards[TYPE.id];
  const before = data.config.startBuild.exp;
  assert.equal(state.player.build.exp - before, 2 * exp);
});

test("after the attacker is defeated the last one still waits for the pause, then attacks freely", () => {
  let state = structuredClone(enter("TRIAL-ENEMIES-ENC-02", { x: 300, y: 300 }));
  // The first is open and about to fall; the second stands ready beside the player.
  const { enemies } = state.world.encounter;
  Object.assign(state.player, { facing: "east" });
  Object.assign(enemies[0], { x: 322, y: 300, hp: 1, phase: "recovery", phaseSteps: 0 });
  Object.assign(enemies[1], { x: 275, y: 300 });
  state.world.encounter.turn.holder = 0;
  state = step(deepFreeze(state), [createAttackIntent()]).state;
  let fallenAt = null;
  let windupAt = null;
  stand(state, 200, ({ enemies: now }, i) => {
    if (now[0].hp === 0) fallenAt ??= i;
    if (now[1].phase === "windup") windupAt ??= i;
  });
  assert.ok(fallenAt !== null && windupAt !== null);
  assert.ok(windupAt - fallenAt >= COMBAT.turnGapSteps, `${windupAt - fallenAt} steps`);
});

test("a player who only steps out of the danger area still meets both in turn", () => {
  const attacks = [0, 0];
  let before = null;
  const dodge = (_, state) => {
    const { player, world: { encounter } } = state;
    const danger = encounter.enemies.find(({ telegraph }) => telegraph && Math.hypot(player.x - telegraph.x, player.y - telegraph.y) < telegraph.radius + 14);
    return danger ? [createMoveIntent(player.x - danger.telegraph.x || 1, player.y - danger.telegraph.y)] : [];
  };
  stand(enter("TRIAL-ENEMIES-ENC-02", { x: 300, y: 300 }), 3600, ({ enemies }) => {
    enemies.forEach((enemy, i) => { if (enemy.phase === "windup" && before?.[i].phase !== "windup") attacks[i] += 1; });
    before = enemies;
  }, dodge);
  assert.ok(Math.min(...attacks) >= 8 && Math.abs(attacks[0] - attacks[1]) <= 3, String(attacks));
});

test("beside rocks and in corners bodies do not walk through each other", () => {
  for (const [id, place] of [["TRIAL-ENEMIES-ENC-02", { x: 308, y: 168 }], ["TRIAL-ENEMIES-ENC-03", { x: 12, y: 12 }], ["TRIAL-ENEMIES-ENC-03", { x: 740, y: 390 }]]) {
    // The fight starts where it always does; then the player stands at the place.
    const start = enter(id, id.endsWith("02") ? { x: 300, y: 300 } : { x: 700, y: 250 });
    let worst = 0;
    const attacked = new Set();
    stand(deepFreeze({ ...start, player: { ...start.player, ...place } }), 2400, ({ enemies }) => enemies.forEach((a, n) => {
      if (a.phase === "strike") attacked.add(n);
      for (const b of enemies.slice(n + 1)) worst = Math.max(worst, TYPE.halfSize * 2 - Math.hypot(a.x - b.x, a.y - b.y));
    }));
    assert.ok(worst <= 4, `${id} ${JSON.stringify(place)}: ${worst}`);
    assert.ok(attacked.size >= 2, `${id}: only ${[...attacked]} attacked`);
  }
});

test("two bodies on the very same spot come apart", () => {
  const area = { width: 200, height: 200, obstacles: [] };
  let enemies = [0, 1].map(() => ({ typeId: TYPE.id, hp: 1, phase: "approach", x: 100, y: 100 }));
  for (let i = 0; i < 30; i += 1) enemies = keepApart(enemies, { turn: null, types: data.enemyTypes, area, flags: {} });
  assert.ok(Math.hypot(enemies[0].x - enemies[1].x, enemies[0].y - enemies[1].y) >= TYPE.halfSize * 2);
});

test("the autopilot wins against two and three, and its save between them can be loaded", () => {
  validateGameData(data);
  const storage = createFakeStorage();
  const controller = createController({ data, checkpointId: data.config.startCheckpointId, seed: 1, logger: createRecordingLogger(), saveStore: createSaveStore(storage), now: () => "x" });
  controller.start();
  const left = [];
  for (let i = 0; i < 20000 && controller.getSnapshot().state.autopilot.phase !== "completed"; i += 1) {
    const before = controller.getSnapshot().state.world.encounter;
    controller.advance(STEP_MS);
    if (before && !controller.getSnapshot().state.world.encounter) left.push(before.player.hp);
  }
  assert.equal(controller.getSnapshot().state.autopilot.phase, "completed");
  assert.equal(left.length, 2);
  assert.ok(left.every((hp) => hp >= 1), String(left));
  assert.equal(controller.getSnapshot().state.progress.checkpointId, "TRIAL-ENEMIES-CP02");
  const again = createController({ data, checkpointId: data.config.startCheckpointId, seed: 1, logger: createRecordingLogger(), saveStore: createSaveStore(storage), now: () => "x" });
  assert.equal(again.getSnapshot().notice, null);
});

test("at most three, not on top of each other, all with a known type", () => {
  const broken = (change) => {
    const copy = structuredClone(data);
    change(copy.encounters["TRIAL-ENEMIES-ENC-03"].enemies);
    return () => validateGameData(copy);
  };
  const [first] = data.encounters["TRIAL-ENEMIES-ENC-03"].enemies;
  assert.throws(broken((enemies) => enemies.push({ ...first, y: 220 })), /needs 1 to 3 enemies/);
  assert.throws(broken((enemies) => enemies.splice(0)), /needs 1 to 3 enemies/);
  assert.throws(broken((enemies) => { enemies[1] = { ...first, x: first.x + 5 }; }), /on top of each other/);
  assert.throws(broken((enemies) => { enemies[2].typeId = "none"; }), /enemy type none is missing/);
});

test("the trial has a content of its own; chapter 1 keeps one enemy per fight", () => {
  assert.deepEqual(Object.keys(data.areas), ["TRIAL-ENEMIES"]);
  assert.ok(Object.values(loadGameData().encounters).filter(({ id }) => id.startsWith("CH01")).every(({ enemies }) => enemies.length === 1));
});
