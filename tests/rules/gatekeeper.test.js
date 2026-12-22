// 0192: the gatekeeper of chapter 2: two forms, a push that does not move it, and water in its hall (combat design 5.3).
import assert from "node:assert/strict";
import test from "node:test";
import { deepFreeze } from "../../game/core/freeze.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { GATEKEEPER } from "../../game/render/gatekeeper-figure.js";
import { createGuardianFigure } from "../../game/render/guardian-figure.js";
import { isBodyInTelegraph } from "../../game/rules/geometry.js";
import { getEncounterView } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const TYPE = data.enemyTypes["CH02-BOSS-GATEKEEPER"];
const boss = (state) => state.world.encounter.enemies[0];
const step = (state, intents = [], using = data) => stepGame(state, { intents, autopilot: state.autopilot }, using);

/** In the hall, at the place given; the fight runs. */
function fight(position, enemy = {}, build = {}) {
  const start = createInitialState({ data, checkpointId: "CH02-CP09", seed: 1 });
  let state = { ...start, progress: { ...start.progress, stage: "ch02_hall", objectiveId: "CH02-OBJ-HALL" }, player: { ...start.player, ...position, build: { ...start.player.build, ...build } } };
  state = structuredClone(step(deepFreeze(state)).state);
  Object.assign(boss(state), enemy);
  return deepFreeze(state);
}

/** The demo's fight to its end, or for at most a minute. */
function play(state, { water = true } = {}) {
  const using = structuredClone(data);
  if (!water) for (const one of using.autopilotPlans["CH02-A08-PLAN"].steps) delete one.deviceStand;
  const seen = [new Set(), new Set()];
  const events = [];
  for (let i = 0; i < 3600 && state.events["CH02-E015"]?.status !== "completed"; i += 1) {
    const result = stepGame(state, planAutopilot(state, using), using);
    ({ state } = result);
    events.push(...result.events);
    const enemy = state.world.encounter?.enemies[0];
    if (enemy?.phase === "windup") seen[enemy.form ?? 0].add(enemy.attackId);
  }
  return { state, seen, events };
}
const atCheckpoint = (build) => {
  const start = createInitialState({ data, checkpointId: "CH02-CP09", seed: 1 });
  return { ...start, progress: { ...start.progress, stage: "ch02_hall", objectiveId: "CH02-OBJ-HALL" }, player: { ...start.player, build: { ...start.player.build, ...build } } };
};

test("it can be stopped with and without the water, also with the better weapon, and its new push is always seen", () => {
  const { weaponId } = data.config.startBuild;
  for (const water of [true, false]) {
    for (const build of [{}, { weaponLevels: { [weaponId]: 2 } }]) {
      const { state, seen, events } = play(atCheckpoint(build), { water });
      assert.equal(state.events["CH02-E015"]?.status, "completed", JSON.stringify({ water, build }));
      assert.equal(seen[1].has("push"), true);
      assert.equal(seen[0].has("push"), false);
      assert.equal(events.some(({ type }) => type === "device.used"), water);
      assert.equal(state.flags.ch02_guard_stopped, true);
      assert.equal(state.progress.objectiveId, "CH02-OBJ-GATE");
      assert.equal(state.player.items["item.coin"], 10);
    }
  }
});

test("the push: a strip of 150 by 36 straight at the player; it stays where it is, and beside or behind it is safe", () => {
  let state = fight({ x: 460, y: 300 }, { x: 560, y: 300, form: 1, hp: 8, cooldownSteps: 0 });
  while (boss(state).phase !== "windup") ({ state } = step(state));
  const { telegraph, attackId, x, y } = boss(state);
  assert.deepEqual([attackId, telegraph.width, telegraph.length, Math.round(telegraph.front.dx), Math.round(telegraph.front.dy)], ["push", 36, 150, -1, 0]);
  const hit = (px, py) => isBodyInTelegraph({ x: px, y: py }, data.config.playerHalfSize, telegraph);
  assert.deepEqual([hit(460, 300), hit(460, 330), hit(400, 300), hit(590, 300)], [true, false, false, false]);
  const { hp } = state.world.encounter.player;
  let hits = 0;
  while (boss(state).phase !== "recovery") {
    const result = step(state);
    ({ state } = result);
    hits += result.events.filter(({ type, context }) => type === "combat.hit" && context.target === "player").length;
    assert.deepEqual([boss(state).x, boss(state).y], [x, y]);
  }
  assert.deepEqual([hits, state.world.encounter.player.hp], [1, hp - 1]);
});

test("no corner of the hall is out of its reach", () => {
  for (const form of [0, 1]) {
    for (const position of [{ x: 600, y: 80 }, { x: 100, y: 280 }, { x: 30, y: 80 }, { x: 890, y: 300 }, { x: 890, y: 465 }, { x: 400, y: 76 }]) {
      let state = fight({ x: 300, y: 300 }, { form, hp: 8 });
      state = { ...state, player: { ...state.player, ...position } };
      let hit = false;
      for (let i = 0; i < 2400 && !hit; i += 1) {
        const result = step(state);
        ({ state } = result);
        hit = result.events.some(({ type, context }) => type === "combat.hit" && context.target === "player");
      }
      assert.equal(hit, true, JSON.stringify({ form, ...position }));
    }
  }
});

test("the push ends at the edge of the hall", () => {
  let state = fight({ x: 230, y: 300 }, { x: 320, y: 300, form: 1, hp: 8, cooldownSteps: 0 });
  while (boss(state).phase !== "windup") ({ state } = step(state));
  const { bounds } = data.encounters["CH02-ENC-GATEKEEPER"];
  assert.ok(boss(state).telegraph.x - boss(state).telegraph.length >= bounds.x - TYPE.halfSize);
});

test("water carries it to the end of the channel and leaves it open, also out of its push", () => {
  const { channel } = data.encounters["CH02-ENC-GATEKEEPER"].devices[0];
  let state = structuredClone(fight({ x: 340, y: 300 }, { x: 446, y: 250, form: 1, hp: 8, cooldownSteps: 0 }));
  state.world.encounter.devices = [{ phase: "warning", steps: 20 }];
  while (boss(state).phase !== "swept") ({ state } = step(state));
  assert.equal(boss(state).telegraph, null);
  const from = boss(state).y;
  for (let i = 0; i < 60; i += 1) ({ state } = step(state));
  assert.equal(boss(state).phase, "swept");
  assert.ok(boss(state).y > from + 40 && boss(state).y <= channel.y + channel.h);
  assert.equal(getEncounterView(state, data).enemies[0].exposed ?? true, true);
});

test("it is drawn in every pose of both forms, and stands beside the entrance afterwards, out of the way", () => {
  const calls = { count: 0 };
  const context = new Proxy({}, { get: (target, key) => target[key] ?? (() => { calls.count += 1; }), set: (target, key, value) => { target[key] = value; return true; } });
  const figure = createGuardianFigure(GATEKEEPER);
  for (const form of [0, 1]) {
    for (const attackId of ["slam", "sweep", "push"]) {
      for (const phase of ["idle", "approach", "change", "windup", "strike", "recovery", "swept"]) {
        for (const facing of ["east", "west", "north", "south"]) {
          calls.count = 0;
          const telegraph = phase === "windup" && attackId === "push" ? { x: 0, y: 0, front: { dx: 0.6, dy: 0.8 }, length: 150, width: 36 } : null;
          figure.draw(context, { x: 0, y: 0, form, attackId, phase, facing, phaseProgress: 0.5, telegraph, flashing: false, guarding: phase === "approach" }, "active", 1000);
          assert.ok(calls.count > 40, `${form} ${attackId} ${phase} ${facing}`);
        }
      }
    }
  }
  const pose = (more) => GATEKEEPER.getPose({ phase: "approach", facing: "west", phaseProgress: 0.5, ...more }, 0);
  assert.notDeepEqual(pose({ form: 0 }), pose({ form: 1 }));
  const area = data.areas["CH02-A08"];
  const place = area.markers.find(({ id }) => id === "CH02-A08-GUARD");
  const way = area.markers.find(({ id }) => id === "CH02-A08-DEEP-WAY");
  assert.ok(Math.hypot(place.x - way.x, place.y - way.y) > 60);
});
