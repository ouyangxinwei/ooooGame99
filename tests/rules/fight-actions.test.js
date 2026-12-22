import test from "node:test";
import assert from "node:assert/strict";
import { createKeyboardInput } from "../../game/input/keyboard.js";
import { RULE_EVENT } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createAttackIntent, createSkillIntent, createUseItemIntent } from "../../game/rules/intents.js";
import { getEncounterView, getFightActions } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const real = loadGameData();
const POLE = "weapon.gauging-pole";
const HERB = "item.herb-pouch";
const SKILL = real.skills["skill.pole-shove"];

/** A fight with the enemy standing at 410,300, waiting out a long cooldown. */
function fight({ items = {}, weaponId = "weapon.basic", hp = 3, enemy = {}, data = real } = {}) {
  const state = createInitialState({ data, checkpointId: "CH01-CP04", seed: 1 });
  Object.assign(state.player, { x: 380, y: 300, facing: "east", items, build: { ...data.config.startBuild, weaponId } });
  state.events["CH01-E004"] = { status: "in_progress" };
  state.world = { encounter: {
    id: "CH01-ENC-FOREST",
    status: "active",
    player: { hp, attackPhase: "none", attackSteps: 0, invulnSteps: 0, flashSteps: 0 },
    enemies: [{ typeId: "CH01-ENEMY-MELEE", x: 410, y: 300, facing: "west", hp: 3, phase: "recovery", phaseSteps: -500, cooldownSteps: 500, invulnSteps: 0, flashSteps: 0, telegraph: null, ...enemy }],
    turn: null,
  } };
  return state;
}
function step(state, intents = [], data = real) {
  return stepGame(state, { intents, autopilot: state.autopilot }, data);
}
function run(state, steps, first = [], data = real) {
  let events = [];
  for (let i = 0; i < steps; i += 1) {
    const result = step(state, i === 0 ? first : [], data);
    state = result.state;
    events = events.concat(result.events);
  }
  return { state, events };
}
const of = (events, type) => events.filter((e) => e.type === type);

test("an herb pouch heals one point, up to the maximum, and is used up (0137)", () => {
  const { state, events } = step(fight({ items: { [HERB]: 2 }, hp: 1 }), [createUseItemIntent()]);
  assert.equal(state.world.encounter.player.hp, 2);
  assert.deepEqual(state.player.items, { [HERB]: 1 });
  assert.deepEqual(of(events, RULE_EVENT.ITEM_USED)[0].context, { itemId: HERB, effect: "heal", left: 1, hp: 2 });
  assert.deepEqual(step(fight({ items: { [HERB]: 1 }, hp: 1 }), [createUseItemIntent(HERB)]).state.player.items, {}, "the last one leaves no entry");
});

test("a refused use keeps the item", () => {
  const idle = fight({ items: { [HERB]: 1 } });
  idle.world = {};
  idle.events = {};
  idle.player.x = 100;
  for (const [state, itemId, reason] of [
    [fight({ items: { [HERB]: 1 }, hp: 3 }), HERB, "no_effect"],
    [fight({ hp: 1 }), null, "not_owned"],
    [fight({ hp: 1 }), HERB, "not_owned"],
    [fight({ hp: 1, items: { "item.raider-bark": 1 } }), "item.raider-bark", "not_usable"],
    [idle, HERB, "no_encounter"],
  ]) {
    const result = step(state, [createUseItemIntent(itemId)]);
    assert.equal(of(result.events, RULE_EVENT.ITEM_USE_REJECTED)[0].context.reason, reason);
    assert.deepEqual(result.state.player.items, state.player.items);
  }
});

test("an item is offered only while it would do something", () => {
  const items = { [HERB]: 2 };
  assert.equal(getFightActions(fight({ items, hp: 3 }), real).item, null, "full health");
  assert.deepEqual(getFightActions(fight({ items, hp: 2 }), real).item, { name: real.items[HERB].name, count: 2 });
});

test("the pole's skill hits a wider area once, pushes the enemy away, and the next one waits (0140, 0152)", () => {
  const start = fight({ weaponId: POLE });
  const { state, events } = run(start, SKILL.attackWindupSteps + 1, [createSkillIntent()]);
  const hits = of(events, RULE_EVENT.COMBAT_HIT);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].context.skillId, SKILL.id);
  assert.equal(state.world.encounter.enemies[0].hp, 2);
  assert.equal(state.world.encounter.enemies[0].x, 410 + SKILL.effect.distance);
  assert.equal(getFightActions(state, real).skill.problem, "too_soon");
  // Asked for again and again: a second apart, and only while there is stamina: 10 points, 4 each.
  let again = state;
  const started = [];
  let refused = 0;
  for (let i = 0; i < 360; i += 1) {
    const result = step(again, [createSkillIntent()]);
    if (of(result.events, RULE_EVENT.SKILL_STARTED).length > 0) started.push(i + SKILL.attackWindupSteps + 1);
    refused += of(result.events, RULE_EVENT.SKILL_REJECTED).length;
    again = result.state;
  }
  assert.deepEqual(started, [real.config.combat.skillGapSteps, 120, 360]);
  assert.ok(refused > 0);
});

test("while a skill runs a normal attack cannot start, and the picture shows the skill's area", () => {
  const { state } = run(fight({ weaponId: POLE }), 3, [createSkillIntent()]);
  assert.equal(getEncounterView(state, real).player.attackRect.h, SKILL.attackWidth);
  assert.equal(step(state, [createAttackIntent()]).state.world.encounter.player.skillId, SKILL.id);
  const { state: after } = run(state, SKILL.attackWindupSteps + SKILL.attackRecoverySteps);
  assert.equal(after.world.encounter.player.skillId, undefined);
  assert.equal(after.world.encounter.player.attackPhase, "none");
});

test("without a skill the key does nothing, and nothing new appears in the state", () => {
  const { state, events } = step(fight(), [createSkillIntent()]);
  assert.deepEqual(state.world.encounter.player, { hp: 3, attackPhase: "none", attackSteps: 0, invulnSteps: 0, flashSteps: 0 });
  assert.equal(of(events, RULE_EVENT.SKILL_STARTED).length, 0);
  assert.deepEqual(getFightActions(state, real), { skill: null, carried: null, device: null, item: null });
});

test("a push stops at a wall", () => {
  const data = withChanges((c) => c.areas["CH01-A03"].obstacles.push({ id: "test-wall", x: 432, y: 280, w: 4, h: 40 }));
  const { state } = run(fight({ weaponId: POLE, data }), SKILL.attackWindupSteps + 1, [createSkillIntent()], data);
  assert.ok(state.world.encounter.enemies[0].x + real.enemyTypes["CH01-ENEMY-MELEE"].halfSize <= 432, String(state.world.encounter.enemies[0].x));
});

test("K, L and Q give the skill and item intents", () => {
  const keyboard = createKeyboardInput({ isActive: () => true, onPauseToggle: () => false });
  for (const code of ["KeyK", "KeyL", "KeyQ"]) keyboard.handleKeyDown({ code, repeat: false, target: { tagName: "BODY" }, preventDefault() {} });
  assert.deepEqual(keyboard.takeIntents(), [{ type: "skill" }, { type: "carried_skill" }, { type: "use_item", itemId: null }]);
});

test("wrong skill and item effect data is reported at startup", () => {
  for (const [change, message] of [
    [(c) => { c.items[HERB].use.effect = "none"; }, "unknown effect none"],
    [(c) => { c.items[HERB].use.amount = 0; }, "amount must be"],
    [(c) => { c.skills[SKILL.id].effect.kind = "none"; }, "unknown effect none"],
    [(c) => { c.skills[SKILL.id].staminaCost = 11; }, "staminaCost must be"],
    [(c) => { c.skills[SKILL.id].action = "none"; }, "unknown action none"],
    [(c) => { c.skills["skill.dash"].distance = 0; }, "distance must be"],
    [(c) => { c.skillTree[0].entries[0].modifiers = { luck: 1 }; }, "modifier luck"],
    [(c) => { c.skillTree[0].entries[2].skillChanges = { none: { distance: 1 } }; }, "skill none is missing"],
    [(c) => { c.skillTree[0].entries.push(c.skillTree[1].entries[0]); }, "an id appears twice"],
    [(c) => { c.config.combat.staminaRegenSteps = 0; }, "staminaRegenSteps"],
    [(c) => { c.weapons[POLE].skillId = "none"; }, "skill none is missing"],
  ]) assert.throws(() => validateGameData(withChanges(change)), (e) => e.context.problems.some((p) => p.includes(message)), message);
});
