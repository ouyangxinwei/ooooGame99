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
      enemy: { typeId: TYPE_ID, x: 400, y: 300, facing: "west", hp: 3, phase: "approach", phaseSteps: 0, cooldownSteps: 200, invulnSteps: 0, flashSteps: 0, telegraph: null },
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
    if (state.world.encounter.enemy.hp < 3) return { hp: state.world.encounter.enemy.hp, step: i };
  }
  return { hp: 3, step: null };
}

test("without a build the player has the starting weapon's numbers of 0036", () => {
  const data = loadGameData();
  assert.deepEqual(getPlayerStats({}, data), { maxHp: 3, attackDamage: 1, attackReach: 28, attackWidth: 24, attackWindupSteps: 6, attackRecoverySteps: 14 });
});

test("a new weapon is only data: its damage, speed and reach decide the fight", () => {
  const data = withChanges((c) => {
    c.weapons["weapon.heavy"] = { id: "weapon.heavy", name: "测试重击", attackDamage: 2, attackReach: 60, attackWidth: 30, attackWindupSteps: 12, attackRecoverySteps: 15 };
  });
  assert.deepEqual(attackOnce(data), { hp: 2, step: 6 });
  assert.deepEqual(attackOnce(data, { weaponId: "weapon.heavy" }), { hp: 1, step: 12 });
  const enemy = { typeId: TYPE_ID, x: 445, y: 300 };
  const player = { x: 380, y: 300, facing: "east" };
  assert.equal(isEnemyInAttackRange(player, enemy, data), false);
  assert.equal(isEnemyInAttackRange({ ...player, build: { weaponId: "weapon.heavy" } }, enemy, data), true, "the autopilot uses the same reach");
  const state = fight(data, { weaponId: "weapon.heavy" });
  state.world.encounter.player.attackPhase = "windup";
  assert.equal(getEncounterView(state, data).player.attackRect.w, 60, "and so does the picture");
});

test("an unknown weapon is a FatalError, not a silent default", () => {
  assert.throws(() => getPlayerStats({ build: { weaponId: "__proto__" } }, loadGameData()), { code: "data.weapon.missing" });
});
