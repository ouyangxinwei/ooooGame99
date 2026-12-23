// 0206: the boss of chapter 4: four forms, and a ring whose middle is safe (combat design 5.5).
import assert from "node:assert/strict";
import test from "node:test";
import { deepFreeze } from "../../game/core/freeze.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { drawEncounterGround, drawTelegraphOver } from "../../game/render/combat-layer.js";
import { CORE_GUARDIAN } from "../../game/render/core-guardian-figure.js";
import { createGuardianFigure } from "../../game/render/guardian-figure.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { isBodyInTelegraph } from "../../game/rules/geometry.js";
import { getEncounterView } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const boss = (state) => state.world.encounter.enemies[0];
const step = (state, intents = []) => stepGame(state, { intents, autopilot: state.autopilot }, data);
const atCheckpoint = (build = {}) => {
  const start = createInitialState({ data, checkpointId: "CH04-CP05", seed: 1 });
  return { ...start, progress: { ...start.progress, stage: "ch04_guardian", objectiveId: "CH04-OBJ-GUARDIAN" }, player: { ...start.player, build: { ...start.player.build, ...build } } };
};
/** In the hall, at the place given; the fight runs. */
function fight(position, enemy = {}) {
  const start = atCheckpoint();
  const state = structuredClone(step(deepFreeze({ ...start, player: { ...start.player, x: 480, y: 200 } })).state);
  Object.assign(boss(state), enemy);
  Object.assign(state.player, position);
  return deepFreeze(state);
}
const untilWindup = (state) => {
  while (boss(state).phase !== "windup") ({ state } = step(state));
  return state;
};
const hitsPlayer = ({ type, context }) => type === "combat.hit" && context.target === "player";
const FORMS = [["slam", "slam", "quake"], ["push", "sweep", "slam"], ["spout", "push", "quake"], ["ring", "quake", "spout"]];

test("it can be stopped with either weapon level, and each form opens with what is new", () => {
  const { weaponId } = data.config.startBuild;
  for (const build of [{}, { weaponLevels: { [weaponId]: 2 } }]) {
    let state = deepFreeze(atCheckpoint(build));
    const before = state.player.build.exp;
    const seen = [[], [], [], []];
    const said = [];
    let hits = 0;
    let steps = 0;
    for (; steps < 6000 && state.events["CH04-E009"]?.status !== "completed"; steps += 1) {
      const from = state.world.encounter?.enemies[0]?.phase;
      const result = stepGame(state, planAutopilot(state, data), data);
      ({ state } = result);
      said.push(...result.events.map(({ context }) => context?.hint).filter(Boolean));
      hits += result.events.filter(hitsPlayer).length;
      const enemy = state.world.encounter?.enemies[0];
      if (enemy?.phase === "windup" && from !== "windup") seen[enemy.form ?? 0].push(enemy.attackId);
    }
    if (process.env.TRIAL) console.log(JSON.stringify({ build, seconds: steps / 60, hits, seen }));
    assert.equal(state.events["CH04-E009"]?.status, "completed", JSON.stringify(build));
    assert.deepEqual(seen.map((form) => form[0]), ["slam", "push", "spout", "ring"]);
    // With the basic weapon the whole round of each form is seen; with the better one at least what is new in it.
    const expected = build.weaponLevels ? [["slam"], ["push", "sweep"], ["spout"], ["ring"]] : FORMS;
    expected.forEach((form, index) => assert.ok(form.every((attackId) => seen[index].includes(attackId)), `form ${index + 1} at ${JSON.stringify(build)}: ${seen[index]}`));
    assert.deepEqual([state.flags.ch04_guardian_stopped, state.player.items["item.coin"], state.progress.objectiveId], [true, 10, "CH04-OBJ-RETURN"]);
    assert.equal(state.player.build.exp - before, 10);
    for (const line of ["石环转了起来。它不许任何人改动指令。", "环片伸了出来。小心正前方。", "地下在渗水。别站着不动。", "外圈亮了，中间没有。往里走。", "石环都落在了地上。设施的锁松开了。"]) assert.ok(said.includes(line), line);
  }
});

test("the ring: only who stands wholly inside its middle, or outside of it, is safe", () => {
  const ring = { x: 0, y: 0, radius: 130, innerRadius: 54 };
  const half = data.config.playerHalfSize;
  const hit = (x, y, margin) => isBodyInTelegraph({ x, y }, half, ring, margin);
  assert.deepEqual([hit(0, 0), hit(30, 0), hit(54 - half - 1.2, 0), hit(54, 0), hit(90, 0), hit(130, 0), hit(130 + half + 1, 0)], [false, false, false, true, true, true, false]);
  // At a slant one corner reaches out first.
  const slant = (54 - half * Math.SQRT2 + 1) / Math.SQRT2;
  assert.deepEqual([hit(slant, slant), hit(slant - 1.5, slant - 1.5)], [true, false]);
  assert.deepEqual([hit(32, 0), hit(32, 0, 14)], [false, true], "a margin makes the safe middle smaller");
});

test("walking up to it is enough, standing still in the band is not", () => {
  const start = untilWindup(fight({ x: 470, y: 310 }, { x: 560, y: 310, form: 3, hp: 7, cooldownSteps: 0 }));
  assert.deepEqual([boss(start).attackId, boss(start).telegraph.radius, boss(start).telegraph.innerRadius], ["ring", 130, 54]);
  for (const [dx, expected] of [[0, 1], [-1, 0], [1, 0]]) {
    let state = start;
    let hits = 0;
    while (boss(state).phase !== "recovery") {
      const near = Math.hypot(state.player.x - boss(state).x, state.player.y - boss(state).y) < 34;
      const result = step(state, dx === 0 || near ? [] : [{ type: "move", dx, dy: 0 }]);
      ({ state } = result);
      hits += result.events.filter(hitsPlayer).length;
    }
    assert.equal(hits, expected, `moving ${dx}`);
  }
  // Who stands where one strikes from is safe already.
  const near = untilWindup(fight({ x: 524, y: 310 }, { x: 560, y: 310, form: 3, hp: 7, cooldownSteps: 0 }));
  assert.deepEqual([boss(near).attackId, isBodyInTelegraph(near.player, data.config.playerHalfSize, boss(near).telegraph)], ["ring", false]);
});

test("after the ring the quake sends the player out again", () => {
  let state = untilWindup(fight({ x: 524, y: 310 }, { x: 560, y: 310, form: 3, hp: 7, cooldownSteps: 0 }));
  while (boss(state).attackId !== "quake" || boss(state).phase !== "windup") ({ state } = step(state));
  const { telegraph } = boss(state);
  assert.deepEqual([telegraph.radius, telegraph.innerRadius], [56, undefined]);
  assert.equal(isBodyInTelegraph(state.player, data.config.playerHalfSize, telegraph), true);
});

test("a ring that leaves no room inside, or no time to get there, is refused at the start", () => {
  const attack = (change) => () => validateGameData(withChanges((copy) => Object.assign(copy.enemyTypes["CH04-BOSS-CORE-GUARDIAN"].attacks.ring, change)));
  for (const change of [{ telegraphInner: 12 }, { telegraphInner: 130 }, { telegraphOffset: 20 }, { telegraphHalf: true }, { aimsAtPlayer: true }]) assert.throws(attack(change), ({ context }) => context.problems.some((line) => line.includes("telegraphInner needs")), JSON.stringify(change));
  assert.throws(attack({ windupSteps: 30 }), ({ context }) => context.problems.some((line) => line.includes("too short to leave")));
});

test("no corner of the hall is out of its reach, in any form", () => {
  for (const form of [0, 1, 2, 3]) {
    for (const position of [{ x: 90, y: 174 }, { x: 90, y: 446 }, { x: 146, y: 130 }, { x: 146, y: 490 }, { x: 814, y: 130 }, { x: 870, y: 174 }, { x: 870, y: 446 }, { x: 814, y: 490 }, { x: 480, y: 30 }, { x: 450, y: 14 }, { x: 510, y: 14 }, { x: 94, y: 310 }]) {
      let state = fight(position, { x: 480, y: 310, form, hp: 7 });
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

test("it can only be hurt while its rings stand still", () => {
  const state = structuredClone(fight({ x: 500, y: 310 }));
  for (const [phase, exposed] of [["approach", false], ["windup", false], ["strike", false], ["change", false], ["recovery", true]]) {
    boss(state).phase = phase;
    boss(state).attackId = "slam";
    assert.equal(getEncounterView(state, data).enemies[0].exposed, exposed, phase);
  }
});

/** A canvas that keeps every call; what is set on it can be read again. */
function createContext(calls) {
  return new Proxy({}, { get: (target, key) => target[key] ?? ((...args) => { calls.push([key, ...args]); }), set: (target, key, value) => { target[key] = value; return true; } });
}

test("it is drawn in every pose of its four forms, each without NaN, and stands as a bare pillar afterwards", () => {
  const calls = [];
  const context = createContext(calls);
  const figure = createGuardianFigure(CORE_GUARDIAN);
  for (const form of [0, 1, 2, 3]) {
    for (const attackId of FORMS[form]) {
      for (const phase of ["idle", "approach", "change", "windup", "strike", "recovery", "swept"]) {
        for (const facing of ["east", "west", "north", "south"]) {
          calls.length = 0;
          const acts = phase === "windup" || phase === "strike";
          const telegraph = !acts ? null : attackId === "push" ? { x: 0, y: 0, front: { dx: 0.6, dy: 0.8 }, length: 150, width: 36 } : { x: 9, y: 9, radius: 30 };
          figure.draw(context, { x: 0, y: 0, form, attackId, phase, facing, phaseProgress: 0.5, telegraph, flashing: false, guarding: phase === "approach" }, "active", 1000);
          assert.ok(calls.length > 25, `${form} ${attackId} ${phase} ${facing}`);
          for (const [name, ...args] of calls) assert.ok(args.every((value) => !Number.isNaN(value)), `${name} in ${form} ${attackId} ${phase}`);
        }
      }
    }
  }
  const pose = (more) => JSON.stringify(CORE_GUARDIAN.getPose({ phase: "windup", facing: "west", phaseProgress: 0.5, attackId: "slam", ...more }, 100));
  assert.equal(new Set([0, 1, 2, 3].map((form) => pose({ form }))).size, 4);
  assert.equal(new Set(["slam", "quake", "sweep", "push", "spout", "ring"].map((attackId) => pose({ attackId, telegraph: { x: 1, y: 1, radius: 30 } }))).size, 6);
  calls.length = 0;
  const area = data.areas["CH04-A05"];
  const place = (id) => area.markers.find((marker) => marker.id === `CH04-A05-${id}`);
  figure.drawStopped(context, place("PILLAR"), 5000);
  assert.ok(calls.length > 5);
  for (const id of ["VALVE", "SIDE-DOOR", "EXIT-NORTH", "EXIT-WEST"]) assert.ok(Math.hypot(place("PILLAR").x - place(id).x, place("PILLAR").y - place(id).y) > 100, id);
});

test("the marked ring leaves its middle free, on the floor and over the bodies", () => {
  for (const phase of ["windup", "strike"]) {
    const enemy = { x: 300, y: 200, halfSize: 16, phase, windupProgress: 0.5, telegraph: { x: 300, y: 200, radius: 130, innerRadius: 54 } };
    for (const draw of [drawEncounterGround, drawTelegraphOver]) {
      const calls = [];
      draw(createContext(calls), { status: "active", enemies: [enemy], player: null }, true);
      const arcs = calls.filter(([name, x, y]) => name === "arc" && x === 300 && y === 200);
      const inner = arcs.filter(([, , , radius]) => radius === 54);
      assert.ok(arcs.some(([, , , radius]) => radius === 130), `${draw.name} ${phase}`);
      assert.ok(inner.length > 0 && inner.every((arc) => arc.at(-1) === true), `${draw.name} ${phase}: the middle is cut out`);
    }
  }
});

test("the demo leaves the ring by the shorter way: in from its inner half, out from its outer half", () => {
  const start = untilWindup(fight({ x: 480, y: 310 }, { x: 560, y: 310, form: 3, hp: 7, cooldownSteps: 0 }));
  for (const [away, inwards] of [[70, true], [88, true], [100, false], [128, false]]) {
    const { autopilot } = start;
    const state = { ...start, player: { ...start.player, x: boss(start).x - away }, autopilot: { ...autopilot, planId: "CH04-A05-PLAN", stepIndex: 1 } };
    const [intent] = planAutopilot(state, data).intents;
    assert.deepEqual([intent.type, intent.dx > 0], ["move", inwards], String(away));
  }
});

test("wherever the ring begins, the way in is the shorter one", () => {
  const { attackStartDistance, telegraphRadius, telegraphInner } = data.enemyTypes["CH04-BOSS-CORE-GUARDIAN"].attacks.ring;
  const corner = data.config.playerHalfSize * Math.SQRT2;
  const [inwards, outwards] = [attackStartDistance - (telegraphInner - corner), telegraphRadius + corner - attackStartDistance];
  assert.ok(inwards < outwards, `${inwards} < ${outwards}`);
});
