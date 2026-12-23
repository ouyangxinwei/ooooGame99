// 0182: water let loose in a fight (combat design section 4.1), tried in ?trial=devices.
import assert from "node:assert/strict";
import test from "node:test";
import { buildGameData } from "../../game/app/game-data.js";
import { createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { getGuardianPose } from "../../game/render/guardian-figure.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { STEP_MS } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { endAttack } from "../../game/rules/enemy-behaviours.js";
import { keepApart } from "../../game/rules/enemy-turns.js";
import { checkFightDevices } from "../../game/rules/fight-devices.js";
import { createAttackIntent, createInteractIntent, createMoveIntent } from "../../game/rules/intents.js";
import { getEncounterView, getFightActions, getFightDevices } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { createFakeStorage, createRecordingLogger, loadGameData } from "../fixtures/game-data.js";

const data = buildGameData({ trial: "devices" });
const DEVICE = data.config.fightDevices;
const ENCOUNTER = data.encounters["TRIAL-DEVICES-ENC-01"];
const { channel } = ENCOUNTER.devices[0];
const MIDDLE = channel.x + channel.w / 2;
const HALF = data.config.playerHalfSize;
const AT_VALVE = { x: 200, y: 280 };

function step(state, intents = [], d = data) {
  const result = stepGame(state, { intents, autopilot: state.autopilot }, d);
  return { state: deepFreeze(result.state), events: result.events };
}

/** In the first fight, the player at the valve and the enemy where the test wants it. */
function enter({ player = AT_VALVE, enemy = {} } = {}, d = data) {
  const initial = createInitialState({ data: d, checkpointId: d.config.startCheckpointId, seed: 1 });
  Object.assign(initial.player, player);
  const { state } = step(deepFreeze(initial), [], d);
  return place(state, enemy);
}

function place(state, enemy) {
  const { encounter } = state.world;
  return deepFreeze({ ...state, world: { ...state.world, encounter: { ...encounter, enemies: [{ ...encounter.enemies[0], ...enemy }] } } });
}

/** @param {(i: number, state: object) => object[]} [intents] */
function run(state, steps, intents = () => [], d = data) {
  const events = [];
  let current = state;
  for (let i = 0; i < steps; i += 1) {
    const result = step(current, intents(i, current), d);
    current = result.state;
    events.push(...result.events.map((event) => ({ ...event, at: i })));
  }
  return { state: current, events };
}
const first = (i) => (i === 0 ? [createInteractIntent()] : []);
const types = (events) => events.map(({ type }) => type);

test("a valve lets the water run after its warning, then fills again, and only then works once more", () => {
  const phases = [];
  let current = enter({ enemy: { x: 390, y: 390, cooldownSteps: 5000 } });
  for (let i = 0; i < 600; i += 1) {
    const { state } = step(current, first(i));
    current = place(state, { x: 390, y: 390 });
    phases.push(current.world.encounter.devices[0].phase);
  }
  const count = (phase) => phases.filter((one) => one === phase).length;
  assert.equal(phases.indexOf("warning"), DEVICE.useSteps);
  assert.equal(count("warning"), DEVICE.warningSteps);
  assert.equal(count("flowing"), DEVICE.flowSteps);
  assert.equal(count("refilling"), DEVICE.refillSteps);
  assert.equal(phases.at(-1), "ready");
});

test("while it fills, the valve refuses and says why", () => {
  const used = run(enter({ enemy: { x: 390, y: 390 } }), 60, first).state;
  assert.deepEqual(getFightActions(used, data).device, { problem: "empty" });
  const { events, state } = step(used, [createInteractIntent()]);
  const refused = events.find(({ type }) => type === "device.rejected");
  assert.equal(refused.context.hint, data.text.hints.deviceEmpty);
  assert.equal(state.world.encounter.player.use, undefined);
});

test("the hand is on the valve for a moment, without walking or striking, and can be hit meanwhile", () => {
  const start = enter({ enemy: { x: 390, y: 390 } });
  const busy = DEVICE.useSteps + DEVICE.useEndSteps;
  const { state } = run(start, busy, (i) => (i === 0 ? [createInteractIntent()] : [createMoveIntent(-1, 0), createAttackIntent()]));
  assert.equal(state.player.x, start.player.x);
  assert.equal(state.world.encounter.player.attackPhase, "none");
  assert.ok(run(state, 2, () => [createMoveIntent(-1, 0)]).state.player.x < start.player.x);
  const near = { ...start.player, x: start.player.x + 20 };
  const hit = run(place(start, { ...near, phase: "windup", phaseSteps: 0, telegraph: { x: start.player.x, y: start.player.y, radius: 30 } }), 60, first);
  assert.ok(hit.events.some(({ type, context }) => type === "combat.hit" && context.target === "player"));
});

test("the water carries an enemy off, breaks its windup, leaves it open and does not hurt it", () => {
  const start = enter({ enemy: { x: MIDDLE, y: 200 } });
  const { state: flowing } = run(start, DEVICE.useSteps + DEVICE.warningSteps, (i) => first(i));
  const windup = place(flowing, { x: MIDDLE, y: 200, phase: "windup", phaseSteps: 3, telegraph: { x: MIDDLE, y: 230, radius: 30 } });
  const swept = step(windup);
  const [enemy] = swept.state.world.encounter.enemies;
  assert.deepEqual([enemy.phase, enemy.telegraph], ["swept", null]);
  const after = run(swept.state, DEVICE.flowSteps + DEVICE.stunSteps - 3);
  const [open] = after.state.world.encounter.enemies;
  assert.ok(open.y - 200 > DEVICE.pushDistance * 0.9 && open.y - 200 <= DEVICE.pushDistance + 0.001, `${open.y - 200} units`);
  assert.equal(open.phase, "swept");
  assert.equal(open.hp, enemy.hp);
  assert.equal(getEncounterView(after.state, data).enemies[0].exposed, true);
  assert.equal(types(after.events).includes("combat.hit"), false);
  const [again] = run(after.state, 5).state.world.encounter.enemies;
  assert.equal(again.phase, "approach");
  assert.equal(again.sweep, undefined);
});

test("an enemy that can only be hurt in some phases is open in the water's wake", () => {
  const guarded = deepFreeze({ ...data, enemyTypes: { ...data.enemyTypes, "CH01-ENEMY-MELEE": { ...data.enemyTypes["CH01-ENEMY-MELEE"], hurtPhases: ["recovery"] } } });
  const strike = (phase) => {
    const start = enter({ player: { x: 150, y: 270, facing: "east" }, enemy: { x: 172, y: 270, phase, phaseSteps: 0, sweptSteps: 100, sweep: { dx: 0, dy: 1, left: 0, channel } } }, guarded);
    return types(run(start, 30, (i) => (i === 0 ? [createAttackIntent()] : []), guarded).events);
  };
  assert.ok(strike("swept").includes("combat.hit"));
  assert.ok(strike("approach").includes("combat.blocked"));
});

test("the player in the channel is carried off too, loses the blow, but no health", () => {
  const start = enter({ enemy: { x: 390, y: 390 } });
  const { state } = run(start, DEVICE.useSteps + DEVICE.warningSteps - 1, first);
  const inWater = deepFreeze({ ...state, player: { ...state.player, x: MIDDLE, y: 200 } });
  const hp = inWater.world.encounter.player.hp;
  const { state: after, events } = run(inWater, DEVICE.flowSteps, (i) => (i === 0 ? [createAttackIntent()] : [createMoveIntent(-1, 0)]));
  assert.ok(events.some(({ type, context }) => type === "combat.swept" && context.target === "player"));
  assert.ok(after.player.y > 270, `carried to ${after.player.y}`);
  assert.ok(Math.abs(after.player.x - MIDDLE) < 4);
  assert.equal(after.world.encounter.player.hp, hp);
  assert.equal(after.world.encounter.player.attackPhase, "none");
});

test("a boss does not repeat a finished attack, and its second round begins as soon as its health is low", () => {
  const type = loadGameData().enemyTypes["CH01-BOSS-GUARDIAN"];
  const phase = "approach";
  assert.equal(endAttack({ phase, hp: 9, patternIndex: 1 }, type, "recovery").patternIndex, 2);
  assert.equal(endAttack({ phase, hp: 9, patternIndex: 1 }, type, "windup").patternIndex, 1);
  const late = endAttack({ phase, hp: type.lateHp, patternIndex: 1 }, type, "recovery");
  assert.deepEqual([late.late, late.patternIndex], [true, 0]);
  const raider = { phase, hp: 1 };
  assert.equal(endAttack(raider, data.enemyTypes["CH01-ENEMY-MELEE"], "recovery"), raider);
  assert.equal(getGuardianPose({ phase: "swept", phaseProgress: 0.5, facing: "west" }, 0).open, 1);
});

test("one that was knocked over is not pushed about by the others", () => {
  const types = data.enemyTypes;
  const one = { typeId: "CH01-ENEMY-MELEE", hp: 3, x: 300, y: 300, phase: "swept" };
  const other = { ...one, x: 306, phase: "approach" };
  const area = data.areas["TRIAL-DEVICES"];
  for (const holder of [null, 1]) assert.deepEqual(keepApart([one, other], { turn: { holder }, types, area, flags: {} })[0], one);
});

test("nobody is carried past the end of the channel or into a wall", () => {
  const { state } = run(enter({ enemy: { x: 390, y: 390 } }), DEVICE.useSteps + DEVICE.warningSteps - 1, first);
  const end = channel.y + channel.h;
  const inWater = deepFreeze({ ...state, player: { ...state.player, x: MIDDLE, y: end - 30 } });
  assert.ok(run(inWater, 60).state.player.y <= end - HALF + 0.001);
  const wall = { id: "wall", kind: "rock", x: MIDDLE - 20, y: 260, w: 40, h: 20 };
  const walled = deepFreeze({ ...data, areas: { ...data.areas, "TRIAL-DEVICES": { ...data.areas["TRIAL-DEVICES"], obstacles: [wall] } } });
  const before = deepFreeze({ ...state, player: { ...state.player, x: MIDDLE, y: 220 } });
  assert.ok(run(before, 60, () => [], walled).state.player.y <= wall.y - HALF + 0.001);
});

test("away from a valve and outside a fight the key does what it always did", () => {
  const far = run(enter({ player: { x: 130, y: 380 }, enemy: { x: 390, y: 160 } }), 3, first);
  assert.equal(types(far.events).includes("device.used"), false);
  const outside = createInitialState({ data, checkpointId: data.config.startCheckpointId, seed: 1 });
  Object.assign(outside.player, { x: 92, y: 270 });
  assert.equal(types(step(deepFreeze(outside), [createInteractIntent()]).events).includes("device.used"), false);
  assert.equal(getFightDevices(outside, data)[0].level, 1);
});

function playTrial(d) {
  const events = [];
  const controller = createController({ data: d, checkpointId: d.config.startCheckpointId, seed: 1, logger: createRecordingLogger(), saveStore: createSaveStore(createFakeStorage()), now: () => "x", onEvents: (list) => events.push(...list) });
  controller.start();
  for (let i = 0; i < 6000 && controller.getSnapshot().state.autopilot.phase !== "completed"; i += 1) controller.advance(STEP_MS);
  return { state: controller.getSnapshot().state, events };
}

test("the demo run lets the water go in both fights, catches an enemy each time and wins unhurt", () => {
  const { state, events } = playTrial(data);
  assert.equal(state.autopilot.phase, "completed", String(state.autopilot.stuckReason));
  assert.equal(new Set(events.filter(({ type }) => type === "device.used").map(({ context }) => context.encounterId)).size, 2);
  assert.equal(new Set(events.filter(({ type }) => type === "combat.swept").map(({ context }) => context.encounterId)).size, 2);
  assert.equal(events.some(({ type, context }) => ["combat.hit", "combat.swept"].includes(type) && context.target === "player"), false);
});

test("both fights are won without any device", () => {
  const plain = structuredClone(data);
  for (const plan of Object.values(plain.autopilotPlans)) for (const one of plan.steps) delete one.deviceStand;
  const { state, events } = playTrial(deepFreeze(plain));
  assert.equal(state.autopilot.phase, "completed", String(state.autopilot.stuckReason));
  assert.equal(types(events).includes("device.used"), false);
});

test("the check finds devices that could not work, and chapter 1 has none", () => {
  validateGameData(data);
  assert.deepEqual(Object.values(loadGameData().encounters).filter(({ devices }) => devices).map(({ id }) => id), ["CH02-ENC-CORRIDOR", "CH02-ENC-GATEKEEPER", "CH04-ENC-UPKEEP", "CH04-ENC-CORE-GUARDIAN"]);
  const check = (changes) => checkFightDevices({ ...ENCOUNTER, devices: [{ ...ENCOUNTER.devices[0], ...changes }] }, data).join();
  assert.equal(check({}), "");
  assert.match(check({ flow: "up" }), /unknown flow/);
  assert.match(check({ markerId: "none" }), /marker none is missing/);
  assert.match(check({ basin: undefined }), /basin must be a rect/);
  assert.match(check({ channel: { ...channel, x: 100 } }), /beside its channel/);
  assert.match(check({ channel: { x: 232, y: 0, w: 400, h: 400 } }), /too short to walk out/);
  assert.match(checkFightDevices({ ...ENCOUNTER, devices: [] }, data).join(), /one or more/);
});
