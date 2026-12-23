import test from "node:test";
import assert from "node:assert/strict";
import { ENCOUNTER_STATUS, isEnemyInAttackRange } from "../../game/rules/combat.js";
import { createAttackIntent } from "../../game/rules/intents.js";
import { getPlayerStats } from "../../game/rules/player-stats.js";
import { getEncounterView } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const TYPE_ID = "CH01-ENEMY-MELEE";

/** Fighting at 380,300 against an enemy at 400,300 that is waiting out a long cooldown. */
function fight(data, build) {
  const state = createInitialState({ data, checkpointId: "CH01-CP04", seed: 1 });
  Object.assign(state.player, { x: 380, y: 300, facing: "east" }, build ? { build } : {});
  state.events["CH01-E004"] = { status: "in_progress" };
  state.world = {
    encounter: {
      id: "CH01-ENC-FOREST",
      status: ENCOUNTER_STATUS.ACTIVE,
      player: { hp: getPlayerStats(state.player, data).maxHp, attackPhase: "none", attackSteps: 0, invulnSteps: 0, flashSteps: 0 },
      enemies: [{ typeId: TYPE_ID, x: 400, y: 300, facing: "west", hp: 3, phase: "approach", phaseSteps: 0, cooldownSteps: 200, invulnSteps: 0, flashSteps: 0, telegraph: null }],
      turn: null,
    },
  };
  return state;
}

/** Attack once and return the enemy's hp and the step of the hit. */
function attackOnce(data, build) {
  let state = fight(data, build);
  for (let i = 0; i < 60; i += 1) {
    const result = stepGame(state, { intents: i === 0 ? [createAttackIntent()] : [], autopilot: state.autopilot }, data);
    state = result.state;
    if (state.world.encounter.enemies[0].hp < 3) return { hp: state.world.encounter.enemies[0].hp, step: i };
  }
  return { hp: 3, step: null };
}

test("a new player has the starting weapon's numbers of 0036", () => {
  const data = loadGameData();
  assert.deepEqual(getPlayerStats({ build: data.config.startBuild }, data), { maxHp: 3, attackDamage: 1, attackReach: 28, attackWidth: 24, attackWindupSteps: 6, attackRecoverySteps: 14, fightSpeedBonus: 0, staminaRegenBonus: 0, healBonus: 0 });
});

test("a new weapon is only data: its damage, speed and reach decide the fight", () => {
  const data = withChanges((c) => {
    c.weapons["weapon.heavy"] = { id: "weapon.heavy", name: "测试重击", attackDamage: 2, attackReach: 60, attackWidth: 30, attackWindupSteps: 12, attackRecoverySteps: 15 };
  });
  assert.deepEqual(attackOnce(data), { hp: 2, step: 6 });
  assert.deepEqual(attackOnce(data, { ...data.config.startBuild, weaponId: "weapon.heavy" }), { hp: 1, step: 12 });
  const enemy = { typeId: TYPE_ID, x: 445, y: 300 };
  const player = { x: 380, y: 300, facing: "east", build: data.config.startBuild };
  assert.equal(isEnemyInAttackRange(player, enemy, data), false);
  assert.equal(isEnemyInAttackRange({ ...player, build: { ...data.config.startBuild, weaponId: "weapon.heavy" } }, enemy, data), true, "the autopilot uses the same reach");
  const state = fight(data, { ...data.config.startBuild, weaponId: "weapon.heavy" });
  state.world.encounter.player.attackPhase = "windup";
  assert.equal(getEncounterView(state, data).player.attackRect.w, 60, "and so does the picture");
});

test("level and equipment add to the weapon's numbers, in any order, down to the lowest value", () => {
  const data = withChanges((c) => {
    c.levels[1].modifiers = { maxHp: 1, attackDamage: 1 };
    c.equipment["equipment.coat"] = { id: "equipment.coat", name: "测试外衣", slot: "body", modifiers: { maxHp: 2, attackRecoverySteps: 3 } };
    c.equipment["equipment.charm"] = { id: "equipment.charm", name: "测试护符", slot: "charm", modifiers: { attackWindupSteps: -99, attackReach: 5 } };
  });
  const build = { weaponId: "weapon.basic", level: 2, equipment: { body: "equipment.coat", charm: "equipment.charm" }, weaponLevels: {}, learnedSkills: [], carriedSkillId: null };
  const expected = { maxHp: 6, attackDamage: 2, attackReach: 33, attackWidth: 24, attackWindupSteps: 1, attackRecoverySteps: 17, fightSpeedBonus: 0, staminaRegenBonus: 0, healBonus: 0 };
  assert.deepEqual(getPlayerStats({ build }, data), expected);
  assert.deepEqual(getPlayerStats({ build: { ...build, equipment: { charm: "equipment.charm", body: "equipment.coat" } } }, data), expected);
  assert.deepEqual(attackOnce(data, build), { hp: 1, step: 1 }, "the fight uses them");
});

test("the start of an encounter gives the player their full health", () => {
  const data = withChanges((c) => { c.levels[1].modifiers = { maxHp: 4 }; });
  const state = createInitialState({ data, checkpointId: "CH01-CP04", seed: 1 });
  Object.assign(state.player, { x: 300, y: 300, build: { ...data.config.startBuild, level: 2 } });
  const result = stepGame(state, { intents: [], autopilot: state.autopilot }, data);
  assert.equal(result.state.world.encounter.player.hp, 7);
});

test("an unknown weapon, piece or level is a FatalError, not a silent default", () => {
  const data = loadGameData();
  assert.throws(() => getPlayerStats({}, data), TypeError, "a player who lost their build does not go on as a beginner");
  const start = data.config.startBuild;
  assert.throws(() => getPlayerStats({ build: { ...start, weaponId: "__proto__" } }, data), { code: "data.weapon.missing" });
  assert.throws(() => getPlayerStats({ build: { ...start, equipment: { body: "none" } } }, data), { code: "data.equipment.missing" });
  assert.throws(() => getPlayerStats({ build: { ...start, level: 99 } }, data), { code: "data.level.missing" });
});
