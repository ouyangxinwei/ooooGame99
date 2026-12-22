// 0147: a boss with several forms, each with its own health (combat design section 5.2).
import assert from "node:assert/strict";
import test from "node:test";
import { buildGameData } from "../../game/app/game-data.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { isBodyInTelegraph } from "../../game/rules/geometry.js";
import { createAttackIntent, createMoveIntent } from "../../game/rules/intents.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { drawEncounterGround, drawForms } from "../../game/render/combat-layer.js";
import { getEncounterView } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";

const data = buildGameData({ trial: "boss" });
const TYPE = data.enemyTypes["TRIAL-BOSS-TYPE"];
const HALF = data.config.playerHalfSize;
const step = (state, intents) => stepGame(state, { intents, autopilot: state.autopilot }, data);

/** The running fight with the boss open right beside the player. */
function fight({ boss = {}, fighter = {} } = {}) {
  let state = structuredClone(createInitialState({ data, checkpointId: "TRIAL-BOSS-CP01", seed: 1 }));
  Object.assign(state.player, { x: 400, y: 270, facing: "east" });
  state = structuredClone(step(deepFreeze(state), []).state);
  const { encounter } = state.world;
  Object.assign(encounter.enemies[0], { x: 432, y: 270, phase: "recovery", phaseSteps: 0, attackId: "quake", missed: true, patternIndex: 2, ...boss });
  Object.assign(encounter.player, fighter);
  return deepFreeze(state);
}
function run(state, steps, intents = () => []) {
  const events = [];
  for (let i = 0; i < steps; i += 1) {
    const result = step(state, intents(state, i));
    state = result.state;
    events.push(...result.events);
  }
  return { state, events };
}
const once = (_, i) => (i === 0 ? [createAttackIntent()] : []);
const boss = (state) => state.world.encounter.enemies[0];

test("an empty health bar starts the next form: full bar, the player recovers one, stamina stays", () => {
  const before = fight({ boss: { hp: 1 }, fighter: { hp: 2, stamina: 6000 * 4 } });
  const { state, events } = run(before, 8, once);
  const changed = events.find((event) => event.type === "encounter.form.changed");
  assert.deepEqual([changed.context.form, changed.context.enemyHp, changed.context.playerHp], [1, TYPE.forms[1].hp, 3]);
  assert.match(changed.context.hint, /横扫/);
  assert.equal(events.some((event) => event.type === "encounter.completed"), false);
  assert.deepEqual([boss(state).form, boss(state).hp, boss(state).phase, boss(state).telegraph], [1, 6, "change", null]);
  assert.equal(state.world.encounter.player.stamina, 6000 * 4 + 8 * 100, "only what 8 steps always give");
  const view = getEncounterView(state, data).enemies[0];
  assert.deepEqual([view.form, view.forms, view.hp, view.maxHp], [1, 2, 6, 6]);
  const healthy = run(fight({ boss: { hp: 1 } }), 8, once).state.world.encounter.player;
  assert.equal(healthy.hp, before.player.build.level === 3 ? 4 : NaN, "never above the most");
});

test("while it changes nobody is hurt and the player may walk; then the new attack comes first", () => {
  let { state } = run(fight({ boss: { hp: 1 } }), 20, once);
  const hpBefore = state.world.encounter.player.hp;
  const x = state.player.x;
  let events;
  ({ state, events } = run(state, 20, (_, i) => (i === 0 ? [createAttackIntent()] : [])));
  assert.equal(boss(state).phase, "change");
  assert.equal(boss(state).hp, 6);
  assert.equal(events.some((event) => event.type === "combat.hit"), false);
  ({ state } = run(state, 10, () => [createMoveIntent(-1, 0)]));
  assert.ok(state.player.x < x);
  assert.equal(state.world.encounter.player.hp, hpBefore);
  for (let i = 0; i < 300 && boss(state).phase !== "windup"; i += 1) ({ state } = run(state, 1));
  assert.equal(boss(state).attackId, "sweep");
  assert.ok(boss(state).telegraph.front);
});

test("nothing the old form was doing goes on, wherever it was struck", () => {
  // Struck while its danger area is out, as another boss could be.
  const open = structuredClone(data);
  open.enemyTypes[TYPE.id].hurtPhases = ["windup", "recovery"];
  const stepOpen = (state, intents) => stepGame(state, { intents, autopilot: state.autopilot }, open).state;
  let state = fight({ boss: { hp: 1, phase: "windup", phaseSteps: 0, attackId: "quake", late: true, telegraph: { x: 432, y: 270, radius: 56 } } });
  state = stepOpen(state, [createAttackIntent()]);
  for (let i = 0; i < 10 && boss(state).phase !== "change"; i += 1) state = stepOpen(state, []);
  assert.equal(boss(state).telegraph, null);
  for (const key of ["late", "missed", "attackId"]) assert.equal(key in boss(state), false, key);
  // Changing, it cannot be hurt even where hurtPhases would not say so.
  delete open.enemyTypes[TYPE.id].hurtPhases;
  state = stepOpen(state, [createAttackIntent()]);
  for (let i = 0; i < 30; i += 1) state = stepOpen(state, []);
  assert.deepEqual([boss(state).phase, boss(state).hp], ["change", 6]);
});

test("a blow begun just before the change ends leaves time to get away from the sweep", () => {
  let { state } = run(fight({ boss: { hp: 1 } }), 8, once);
  while (boss(state).phase === "change" && boss(state).phaseSteps < TYPE.changeSteps - 2) ({ state } = run(state, 1));
  const hp = state.world.encounter.player.hp;
  ({ state } = run(state, 1, () => [createAttackIntent()]));
  const { events } = run(state, 140, () => [createMoveIntent(-1, 0)]);
  assert.equal(events.some(({ type, context }) => type === "combat.hit" && context.target === "player"), false, `${hp}`);
});

test("each form has its own numbers: the harder one hurts more", () => {
  const harder = structuredClone(data);
  harder.enemyTypes[TYPE.id].forms[1].damage = 3;
  const hurt = (form) => {
    const state = fight({ boss: { form, phase: "windup", attackId: "slam", phaseSteps: 49, telegraph: { x: 406, y: 270, radius: 26 } }, fighter: { hp: 4 } });
    let now = state;
    for (let i = 0; i < 6; i += 1) now = stepGame(now, { intents: [], autopilot: now.autopilot }, harder).state;
    return 4 - now.world.encounter.player.hp;
  };
  assert.deepEqual([hurt(0), hurt(1)], [1, 3]);
});

test("the autopilot wins both forms unhurt within its time, also with the pole", () => {
  for (const weaponId of ["weapon.basic", "weapon.gauging-pole"]) {
    let state = structuredClone(createInitialState({ data, checkpointId: "TRIAL-BOSS-CP01", seed: 1 }));
    state.player.build.weaponId = weaponId;
    const forms = [];
    let hurt = 0;
    for (let i = 0; i < 6000 && state.autopilot.phase !== "completed"; i += 1) {
      const result = stepGame(state, planAutopilot(state, data), data);
      state = result.state;
      assert.notEqual(state.autopilot.phase, "stuck", state.autopilot.stuckReason);
      for (const { type, context } of result.events) {
        if (type === "encounter.form.changed") forms.push(context.form);
        if (type === "combat.hit" && context.target === "player") hurt += 1;
      }
    }
    assert.deepEqual([forms, hurt, state.flags.trial_boss_done], [[1], 0, true], weaponId);
  }
});

test("on the screen: one mark for each form, the ones done crossed out, and the half that is dangerous", () => {
  const calls = [];
  const context = new Proxy({}, { get: (_, name) => (...args) => calls.push([name, ...args]), set: (_, name, value) => calls.push([`${name}=`, value]) > 0 });
  const viewOf = (changes) => getEncounterView(fight({ boss: changes }), data);
  const count = (name) => calls.filter(([call]) => call === name).length;
  drawForms(context, viewOf({}), 480, 74);
  assert.deepEqual([count("closePath"), count("moveTo")], [2, 0]);
  calls.length = 0;
  drawForms(context, viewOf({ form: 1 }), 480, 74);
  assert.deepEqual([count("closePath"), count("moveTo")], [2, 1]);
  calls.length = 0;
  drawForms(context, getEncounterView(createInitialState({ data: buildGameData({ trial: "enemies" }), checkpointId: "TRIAL-ENEMIES-CP01", seed: 1 }), buildGameData({ trial: "enemies" })), 480, 74);
  assert.equal(calls.length, 0, "nothing for an enemy with one form");

  // A sweep to the west: the drawn arc goes through the west, not the east.
  drawEncounterGround(context, viewOf({ form: 1, phase: "windup", attackId: "sweep", telegraph: { x: 432, y: 270, radius: 72, front: { dx: -1, dy: 0 } } }), true);
  const [, , , , from, to] = calls.find(([name, , , radius]) => name === "arc" && radius === 72);
  const middle = (from + to) / 2;
  assert.ok(Math.cos(middle) < -0.99 && Math.abs(to - from - Math.PI) < 1e-9, `${from} ${to}`);
});

test("the last form's end is the end of the fight", () => {
  const { state, events } = run(fight({ boss: { form: 1, hp: 1 } }), 8, once);
  assert.ok(events.some((event) => event.type === "encounter.completed"));
  assert.equal(events.some((event) => event.type === "encounter.form.changed"), false);
  assert.equal(state.world.encounter, undefined);
});

test("a half circle reaches only what is in front of its line", () => {
  // Compared with many points of the body, which is what the rule means.
  const reaches = (body, area) => {
    for (let i = 0; i <= 80; i += 1) {
      for (let j = 0; j <= 80; j += 1) {
        const [px, py] = [body.x - HALF + (i * HALF) / 40 - area.x, body.y - HALF + (j * HALF) / 40 - area.y];
        if (Math.hypot(px, py) <= area.radius && px * area.front.dx + py * area.front.dy >= 0) return true;
      }
    }
    return false;
  };
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let differing = 0;
  let inside = 0;
  for (let i = 0; i < 2000; i += 1) {
    const angle = random() * Math.PI * 2;
    const area = { x: 500, y: 300, radius: 72, front: { dx: Math.cos(angle), dy: Math.sin(angle) } };
    const body = { x: 400 + random() * 200, y: 200 + random() * 200 };
    const sampled = reaches(body, area);
    const judged = isBodyInTelegraph(body, HALF, area);
    // The samples can only miss a touch thinner than their distance, never see one that is not there.
    if (sampled) {
      inside += 1;
      assert.equal(judged, true, JSON.stringify({ body, area }));
    } else if (judged) differing += 1;
  }
  assert.ok(inside > 500 && differing < 15, `${inside} ${differing}`);
  const west = { x: 500, y: 300, radius: 72, front: { dx: -1, dy: 0 } };
  assert.equal(isBodyInTelegraph({ x: 509, y: 300 }, HALF, west), false, "right behind it");
  assert.equal(isBodyInTelegraph({ x: 509, y: 300 }, HALF, west, 4), true, "the margin counts behind too");
  assert.equal(isBodyInTelegraph({ x: 440, y: 300 }, HALF, west), true);
});

test("a boss whose forms bring nothing new, or that is not alone, is reported at startup", () => {
  const wrong = (change) => {
    const copy = structuredClone(data);
    change(copy);
    return (message) => assert.throws(() => validateGameData(copy), (e) => e.context.problems.some((p) => p.includes(message)), message);
  };
  wrong((c) => { c.enemyTypes[TYPE.id].forms[1].pattern = ["slam", "quake"]; })("form 1 brings no new attack");
  wrong((c) => { c.enemyTypes[TYPE.id].forms[1].pattern = ["swep"]; })("names unknown attack swep");
  wrong((c) => { delete c.enemyTypes[TYPE.id].changeSteps; })("changeSteps must be a positive integer");
  wrong((c) => { c.enemyTypes[TYPE.id].forms = {}; })("forms needs a list");
  wrong((c) => { c.enemyTypes[TYPE.id].behaviour = "melee"; })("a behaviour that goes through them");
  wrong((c) => { c.enemyTypes[TYPE.id].forms[1].changeSteps = -5; })("changeSteps must be a positive integer");
  wrong((c) => { c.enemyTypes[TYPE.id].forms[1].cooldownSteps = 1.5; })("cooldownSteps must be a positive integer");
  wrong((c) => { c.enemyTypes[TYPE.id].attacks.sweep.telegraphHalf = "no"; })("telegraphHalf can only be true");
  wrong((c) => { delete c.enemyTypes[TYPE.id].forms[1].hp; })("hp must be positive");
  wrong((c) => { c.encounters["TRIAL-BOSS-ENC"].enemies.push({ ...c.encounters["TRIAL-BOSS-ENC"].enemies[0], x: 500 }); })("must be alone");
});
