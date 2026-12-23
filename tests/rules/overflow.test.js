// 0199: the boss of chapter 3: three forms, a rush and water that comes up where the player stood (combat design 5.4).
import assert from "node:assert/strict";
import test from "node:test";
import { deepFreeze } from "../../game/core/freeze.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { createGuardianFigure } from "../../game/render/guardian-figure.js";
import { OVERFLOW, POOL_STATES, drawFormPools, getPoolState } from "../../game/render/overflow-figure.js";
import { isBodyInTelegraph } from "../../game/rules/geometry.js";
import { getEncounterView } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const boss = (state) => state.world.encounter.enemies[0];
const step = (state, intents = []) => stepGame(state, { intents, autopilot: state.autopilot }, data);
const atCheckpoint = (build = {}) => {
  const start = createInitialState({ data, checkpointId: "CH03-CP07", seed: 1 });
  return { ...start, progress: { ...start.progress, stage: "ch03_second", objectiveId: "CH03-OBJ-SECOND" }, player: { ...start.player, build: { ...start.player.build, ...build } } };
};
/** In the fields, at the place given; the fight runs. */
function fight(position, enemy = {}) {
  const start = atCheckpoint();
  const state = structuredClone(step(deepFreeze({ ...start, player: { ...start.player, x: 300, y: 280 } })).state);
  Object.assign(boss(state), enemy);
  Object.assign(state.player, position);
  return deepFreeze(state);
}
const untilWindup = (state) => {
  while (boss(state).phase !== "windup") ({ state } = step(state));
  return state;
};
const hitsPlayer = ({ type, context }) => type === "combat.hit" && context.target === "player";

test("it can be stopped with either weapon level, each form shows all its attacks and opens with the new one", () => {
  const { weaponId } = data.config.startBuild;
  for (const build of [{}, { weaponLevels: { [weaponId]: 2 } }]) {
    let state = deepFreeze(atCheckpoint(build));
    const before = state.player.build.exp;
    const seen = [[], [], []];
    const said = [];
    for (let i = 0; i < 3600 && state.events["CH03-E021"]?.status !== "completed"; i += 1) {
      const from = state.world.encounter?.enemies[0]?.phase;
      const result = stepGame(state, planAutopilot(state, data), data);
      ({ state } = result);
      said.push(...result.events.map(({ context }) => context?.hint).filter(Boolean));
      const enemy = state.world.encounter?.enemies[0];
      if (enemy?.phase === "windup" && from !== "windup") seen[enemy.form ?? 0].push(enemy.attackId);
    }
    assert.equal(state.events["CH03-E021"]?.status, "completed", JSON.stringify(build));
    assert.deepEqual(seen.map((form) => form[0]), ["slam", "rush", "spout"]);
    assert.deepEqual(seen.map((form) => [...new Set(form)].sort()), [["quake", "slam"], ["quake", "rush", "slam"], ["quake", "rush", "spout"]]);
    assert.deepEqual([state.flags.ch03_guardian_stopped, state.player.items["item.coin"], state.progress.objectiveId], [true, 10, "CH03-OBJ-SECOND"]);
    assert.equal(state.player.build.exp - before, 10);
    for (const line of ["泥石围着节点聚了起来。等它停下，再动手。", "水往一边涌。别站在它的正前方。", "脚下在冒水。别站着不动。", "泥石散开了。水还在忽涨忽落。"]) assert.ok(said.includes(line), line);
  }
});

test("the rush: a strip of 180 by 36, which it runs down itself; beside it is safe", () => {
  let state = untilWindup(fight({ x: 440, y: 280 }, { x: 560, y: 280, form: 1, hp: 6, cooldownSteps: 0 }));
  const { telegraph, attackId, x } = boss(state);
  assert.deepEqual([attackId, telegraph.width, telegraph.length > 170 && telegraph.length <= 180, Math.round(telegraph.front.dx)], ["rush", 36, true, -1]);
  const hit = (px, py) => isBodyInTelegraph({ x: px, y: py }, data.config.playerHalfSize, telegraph);
  assert.deepEqual([hit(440, 280), hit(440, 310), hit(590, 280)], [true, false, false]);
  let hits = 0;
  while (boss(state).phase !== "recovery") {
    const result = step(state);
    ({ state } = result);
    hits += result.events.filter(hitsPlayer).length;
  }
  assert.equal(hits, 1);
  assert.ok(x - boss(state).x > 150, "the water carries it along");
});

test("the spout: a circle where the player stood; walking out of it is enough, standing still is not", () => {
  const start = untilWindup(fight({ x: 420, y: 280 }, { x: 560, y: 280, form: 2, hp: 6, cooldownSteps: 0 }));
  assert.equal(boss(start).attackId, "spout");
  assert.deepEqual(boss(start).telegraph, { x: 420, y: 280, radius: 30 });
  for (const [move, expected] of [[null, 1], [{ type: "move", dx: 0, dy: 1 }, 0]]) {
    let state = start;
    let hits = 0;
    while (boss(state).phase !== "recovery") {
      const result = step(state, move ? [move] : []);
      ({ state } = result);
      hits += result.events.filter(hitsPlayer).length;
    }
    assert.equal(hits, expected);
  }
});

test("no corner of the farmland is out of its reach", () => {
  for (const form of [0, 1, 2]) {
    for (const position of [{ x: 8, y: 268 }, { x: 8, y: 300 }, { x: 10, y: 332 }, { x: 30, y: 130 }, { x: 30, y: 300 }, { x: 60, y: 485 }, { x: 440, y: 440 }, { x: 770, y: 480 }, { x: 930, y: 480 }, { x: 930, y: 70 }, { x: 900, y: 266 }, { x: 400, y: 70 }]) {
      let state = fight(position, { x: 400, y: 280, form, hp: 6 });
      let hit = false;
      for (let i = 0; i < 2400 && !hit; i += 1) {
        const result = step(state);
        ({ state } = result);
        hit = result.events.some(hitsPlayer);
      }
      assert.equal(hit, true, JSON.stringify({ form, ...position }));
    }
  }
});

test("the water gathers behind it: by the way it rushes only while it does, else by the way it looks", () => {
  const front = (phase) => OVERFLOW.getPose({ phase, phaseProgress: 0.5, attackId: "rush", form: 1, facing: "east" }, 0, { dx: -1, dy: 0 }).front;
  assert.deepEqual(["approach", "windup", "strike", "recovery"].map(front), [[1, 0], [-1, 0], [-1, 0], [-1, 0]]);
});

test("it can only be hurt while the mud has run off", () => {
  const state = structuredClone(fight({ x: 500, y: 280 }));
  for (const [phase, exposed] of [["approach", false], ["windup", false], ["strike", false], ["change", false], ["recovery", true]]) {
    boss(state).phase = phase;
    boss(state).attackId = "slam";
    assert.equal(getEncounterView(state, data).enemies[0].exposed, exposed, phase);
  }
});

test("it is drawn in every pose of its three forms, and lies as a heap beside the way afterwards", () => {
  const calls = { count: 0 };
  const context = new Proxy({}, { get: (target, key) => target[key] ?? (() => { calls.count += 1; }), set: (target, key, value) => { target[key] = value; return true; } });
  const figure = createGuardianFigure(OVERFLOW);
  for (const form of [0, 1, 2]) {
    for (const attackId of ["slam", "quake", "rush", "spout"]) {
      for (const phase of ["idle", "approach", "change", "windup", "strike", "recovery", "swept"]) {
        for (const facing of ["east", "west", "north", "south"]) {
          calls.count = 0;
          const acts = phase === "windup" || phase === "strike";
          const telegraph = !acts ? null : attackId === "rush" ? { x: 0, y: 0, front: { dx: 0.6, dy: 0.8 }, length: 180, width: 36 } : { x: 9, y: 9, radius: 30 };
          figure.draw(context, { x: 0, y: 0, form, attackId, phase, facing, phaseProgress: 0.5, telegraph, flashing: false, guarding: phase === "approach" }, "active", 1000);
          assert.ok(calls.count > 40, `${form} ${attackId} ${phase} ${facing}`);
        }
      }
    }
  }
  const pose = (more) => OVERFLOW.getPose({ phase: "approach", facing: "west", phaseProgress: 0.5, ...more }, 100);
  assert.equal(new Set([0, 1, 2].map((form) => JSON.stringify(pose({ form })))).size, 3);
  const area = data.areas["CH03-A07"];
  const place = (id) => area.markers.find((marker) => marker.id === `CH03-A07-${id}`);
  figure.drawStopped(context, place("PILE"), 5000);
  for (const id of ["NODE", "LATCH", "EXIT-WEST"]) assert.ok(Math.hypot(place("PILE").x - place(id).x, place("PILE").y - place(id).y) > 100);
});

test("the pools show the form of what stands among them, and afterwards how the water is", () => {
  const { formPools } = data.areas["CH03-A07"];
  const view = (form) => ({ status: "active", enemies: [{ form }] });
  assert.deepEqual([0, 1, 2].map((form) => getPoolState(formPools, view(form), {})), POOL_STATES);
  assert.equal(getPoolState(formPools, { status: "idle", enemies: [{}] }, {}), "dry");
  const drawn = (state, now) => {
    const calls = [];
    const context = new Proxy({}, { get: (target, key) => target[key] ?? ((...args) => { calls.push([key, target.fillStyle, ...args]); }), set: (target, key, value) => { target[key] = value; return true; } });
    drawFormPools(context, formPools, state, now);
    return JSON.stringify(calls);
  };
  assert.equal(new Set([...POOL_STATES, "low"].map((state) => drawn(state, 0))).size, 4);
  assert.notEqual(drawn("swelling", 0), drawn("swelling", 700), "rising and falling");
  assert.equal(drawn("low", 0), drawn("low", 700), "still at one height");
});
