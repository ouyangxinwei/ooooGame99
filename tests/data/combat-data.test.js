import test from "node:test";
import assert from "node:assert/strict";
import { validateGameData } from "../../game/rules/data-check.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

function problemsOf(d) {
  try {
    validateGameData(d);
    return [];
  } catch (error) {
    return error.context.problems;
  }
}

test("the real combat data passes every check", () => {
  assert.deepEqual(problemsOf(loadGameData()), []);
});

test("data checks find bad encounters, enemy numbers, combat steps and checkpoint flags (0036 item 8)", () => {
  const enc = (c) => c.encounters["CH01-ENC-FOREST"];
  const enemy = (c) => c.enemyTypes["CH01-ENEMY-MELEE"];
  const cases = [
    [(c) => { enc(c).trigger = { x: 100, y: 220, w: 100, h: 160 }; }, "trigger must lie inside a reserved space"],
    [(c) => { c.areas["CH01-A03"].obstacles.push({ id: "test-rock", kind: "rock", x: 600, y: 360, w: 1, h: 1 }); enc(c).enemies[0].x = 615; enc(c).enemies[0].y = 365; }, "enemy start position is blocked"],
    [(c) => { enc(c).enemies[0].x = 490; }, "enemy must start inside the reserved space"],
    [(c) => { c.events["CH01-E004"].onComplete.setFlags = []; }, "sets no flag"],
    [(c) => { enc(c).eventId = "CH01-E005"; }, "is missing or not its encounter event"],
    [(c) => { enemy(c).behaviour = "toString"; }, "unknown behaviour toString"],
    [(c) => { enemy(c).hp = 0; }, "hp must be positive"],
    [(c) => { enemy(c).windupSteps = 1.5; }, "windupSteps must be a positive integer"],
    [(c) => { c.weapons["weapon.basic"].attackReach = -1; }, "weapon weapon.basic: attackReach must be positive"],
    [(c) => { c.config.startBuild.weaponId = "weapon.none"; }, "config.startBuild: weapon weapon.none is missing"],
    [(c) => { c.weapons["weapon.slow"] = { ...c.weapons["weapon.basic"], id: "weapon.slow", attackRecoverySteps: 60 }; }, "against weapon.slow: cooldownSteps must be longer"],
    [(c) => { c.config.autopilot.encounterStuckSteps = 0; }, "encounterStuckSteps must be a positive integer"],
    [(c) => { enemy(c).windupSteps = 20; }, "too short to leave the attack area"],
    [(c) => { enemy(c).cooldownSteps = 5; }, "cooldownSteps must be longer than the player's whole attack"],
    [(c) => { enemy(c).recoverySteps = 3; }, "recoverySteps must be longer than the player's attack windup"],
    [(c) => { c.autopilotPlans["CH01-A03-PLAN"].steps[1].eventId = "CH01-E012"; }, "is not the encounter's event"],
    [(c) => { c.autopilotPlans["CH01-A03-PLAN"].steps[1].encounterId = "NOPE"; }, "encounter NOPE is missing"],
    [(c) => { c.checkpoints["CH01-CP05"].requiresFlags = ["no_such_flag"]; }, "required flag no_such_flag is missing"],
    [(c) => { c.checkpoints["CH01-CP04"].trigger = { x: 300, y: 284, w: 12, h: 32 }; c.checkpoints["CH01-CP04"].position = { x: 306, y: 300 }; }, "lies in the trigger"],
  ];
  for (const [mutate, expected] of cases) {
    const problems = problemsOf(withChanges(mutate));
    assert.ok(problems.some((p) => p.includes(expected)), `expected "${expected}" in ${JSON.stringify(problems)}`);
  }
});
