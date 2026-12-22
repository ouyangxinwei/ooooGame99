import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deepFreeze } from "../../game/core/freeze.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { ENEMY_PHASE, isBodyInTelegraph } from "../../game/rules/combat.js";
import { AUTOPILOT_PHASE, RULE_EVENT, STUCK_REASON } from "../../game/rules/constants.js";
import { INTENT_TYPE } from "../../game/rules/intents.js";
import { stepGame } from "../../game/rules/step.js";
import { currentSave, loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const CP04 = deepFreeze(currentSave(readFileSync(new URL("../fixtures/saves/v2-ch01-cp04.json", import.meta.url), "utf8")).state);
const HALF = data.config.playerHalfSize;

/**
 * Run the autopilot from the CH01-CP04 save until the combat step is done (or a limit), checking every
 * step: planAutopilot returns only intents and its own state, and only rules change the game.
 */
function fightFromCp04(d = data, limit = 60 * 40) {
  let state = CP04;
  const events = [];
  const intentTypes = new Set();
  let dodgedEveryStrike = true;
  for (let i = 0; i < limit; i += 1) {
    const plan = planAutopilot(state, d);
    assert.deepEqual(Object.keys(plan).sort(), ["autopilot", "intents"]);
    for (const intent of plan.intents) intentTypes.add(intent.type);
    const result = stepGame(state, plan, d);
    const enemy = result.state.world.encounter?.enemies[0];
    if (result.events.some((e) => e.type === RULE_EVENT.ENEMY_PHASE_CHANGED && e.context.to === ENEMY_PHASE.STRIKE)) {
      // On the strike step the player must already stand outside the telegraphed area.
      if (isBodyInTelegraph(result.state.player, HALF, enemy?.telegraph ?? null)) dodgedEveryStrike = false;
    }
    state = deepFreeze(result.state);
    events.push(...result.events);
    if (state.autopilot.stepIndex > 1 || state.autopilot.phase === AUTOPILOT_PHASE.STUCK) break;
  }
  return { state, events, intentTypes, dodgedEveryStrike };
}

test("from CP04 the autopilot wins the encounter with move and attack intents only, unhurt", () => {
  const { state, events, intentTypes, dodgedEveryStrike } = fightFromCp04();
  assert.equal(state.autopilot.stepIndex, 2, `stuck: ${state.autopilot.stuckReason}`);
  assert.deepEqual([...intentTypes].sort(), [INTENT_TYPE.ATTACK, INTENT_TYPE.MOVE]);
  assert.equal(state.flags.ch01_forest_encounter_done, true);
  assert.deepEqual(state.world, {});
  assert.equal(dodgedEveryStrike, true);
  const playerHits = events.filter((e) => e.type === RULE_EVENT.COMBAT_HIT && e.context.target === "player");
  assert.deepEqual(playerHits, [], "the autopilot was hit");
  const enemyHits = events.filter((e) => e.type === RULE_EVENT.COMBAT_HIT && e.context.attacker === "player");
  assert.equal(enemyHits.length, data.enemyTypes["CH01-ENEMY-MELEE"].hp);
  // At least one windup happened, so the dodge was really exercised.
  assert.ok(events.some((e) => e.type === RULE_EVENT.ENEMY_PHASE_CHANGED && e.context.to === ENEMY_PHASE.STRIKE));
});

test("the same fight twice gives exactly the same result", () => {
  assert.equal(JSON.stringify(fightFromCp04().state), JSON.stringify(fightFromCp04().state));
});

test("an autopilot that never dodges gets hit (reverse check of the dodge rule)", () => {
  // The dodge only triggers inside the area grown by dodgeMargin; a huge negative margin disables it.
  const noDodge = withChanges((c) => { c.config.autopilot.dodgeMargin = -1000; });
  const { events } = fightFromCp04(noDodge);
  assert.ok(events.some((e) => e.type === RULE_EVENT.COMBAT_HIT && e.context.target === "player"));
});

test("a fight that does not end within encounterStuckSteps is stuck with encounter_not_finished", () => {
  const unbeatable = withChanges((c) => {
    c.config.autopilot.encounterStuckSteps = 600;
    c.enemyTypes["CH01-ENEMY-MELEE"].hp = 1000;
  });
  const { state, events } = fightFromCp04(unbeatable, 60 * 20);
  assert.equal(state.autopilot.phase, AUTOPILOT_PHASE.STUCK);
  assert.equal(state.autopilot.stuckReason, STUCK_REASON.ENCOUNTER_NOT_FINISHED);
  const stuck = events.filter((e) => e.type === RULE_EVENT.AUTOPILOT_STUCK);
  assert.equal(stuck.length, 1);
  assert.equal(stuck[0].context.reason, STUCK_REASON.ENCOUNTER_NOT_FINISHED);
});
