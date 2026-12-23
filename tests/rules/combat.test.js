import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deepFreeze } from "../../game/core/freeze.js";
import { ENCOUNTER_STATUS, ENEMY_PHASE, PLAYER_ATTACK_PHASE, isBodyInTelegraph, isEnemyInAttackRange } from "../../game/rules/combat.js";
import { RULE_EVENT } from "../../game/rules/constants.js";
import { createAttackIntent, createMoveIntent } from "../../game/rules/intents.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { stepGame } from "../../game/rules/step.js";
import { currentSave, loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const CP04 = currentSave(readFileSync(new URL("../fixtures/saves/v2-ch01-cp04.json", import.meta.url), "utf8")).state;
const ENCOUNTER = data.encounters["CH01-ENC-FOREST"];
const TYPE = data.enemyTypes["CH01-ENEMY-MELEE"];
const COMBAT = { ...data.config.combat, ...data.weapons[data.config.startBuild.weaponId] };
const HALF = data.config.playerHalfSize;

/** A real A03 state (the CH01-CP04 save) with the player at (x, y) and optional partition changes. */
function inA03({ x, y, facing = "east" }, changes = {}) {
  return deepFreeze({
    ...CP04,
    player: { ...CP04.player, x, y, facing, moving: false },
    flags: { ...CP04.flags, ...changes.flags },
    events: { ...CP04.events, ...changes.events },
    world: changes.world ?? {},
  });
}

/** A running encounter: the player at (x, y), the enemy with the given fields. */
function fighting(player, enemy = {}, fighter = {}, status = ENCOUNTER_STATUS.ACTIVE) {
  return inA03(player, {
    events: { "CH01-E004": { status: "in_progress" } },
    world: {
      encounter: {
        id: ENCOUNTER.id,
        status,
        player: { hp: COMBAT.playerHp, attackPhase: PLAYER_ATTACK_PHASE.NONE, attackSteps: 0, invulnSteps: 0, flashSteps: 0, ...fighter },
        enemies: [{
          typeId: TYPE.id,
          x: 400,
          y: 300,
          facing: "west",
          hp: TYPE.hp,
          phase: ENEMY_PHASE.APPROACH,
          phaseSteps: 0,
          cooldownSteps: 0,
          invulnSteps: 0,
          flashSteps: 0,
          telegraph: null,
          ...enemy,
        }],
        turn: null,
      },
    },
  });
}

function step(state, intents = [], d = data) {
  const result = stepGame(state, { intents, autopilot: state.autopilot }, d);
  return { state: deepFreeze(result.state), events: result.events };
}

function run(state, steps, intentsAt = () => []) {
  let current = state;
  const events = [];
  for (let i = 0; i < steps; i += 1) {
    const result = step(current, intentsAt(i, current));
    current = result.state;
    events.push(...result.events);
  }
  return { state: current, events };
}

const hits = (events, target) => events.filter((e) => e.type === RULE_EVENT.COMBAT_HIT && (!target || e.context.target === target));

// --- Encounter start (0036 section 4 item 3) ---

test("the enemy waits, seen, until the player enters the trigger; then the encounter starts and it approaches", () => {
  const outside = run(inA03({ x: 250, y: 300 }), 30);
  assert.deepEqual(outside.state.world, {});
  assert.equal(outside.state.events["CH01-E004"], undefined);
  const entered = step(inA03({ x: 279, y: 300 }), [createMoveIntent(1, 0)]);
  assert.deepEqual(entered.events.map((e) => e.type), [RULE_EVENT.EVENT_STARTED, RULE_EVENT.ENCOUNTER_STARTED]);
  assert.deepEqual(entered.state.events["CH01-E004"], { status: "in_progress" });
  const { enemies: [enemy], player } = entered.state.world.encounter;
  assert.deepEqual([enemy.x, enemy.y, enemy.hp, enemy.phase], [ENCOUNTER.enemies[0].x, ENCOUNTER.enemies[0].y, TYPE.hp, ENEMY_PHASE.APPROACH]);
  assert.equal(player.hp, COMBAT.playerHp);
  const later = run(entered.state, 10).state.world.encounter.enemies[0];
  assert.ok(later.x < ENCOUNTER.enemies[0].x, "the enemy closes in on the player");
});

test("an attack intent outside an encounter does nothing", () => {
  const before = inA03({ x: 200, y: 300 });
  const after = step(before, [createAttackIntent()]);
  assert.deepEqual(after.state.world, {});
  assert.deepEqual(after.events, []);
});

// --- Player attack (COMBAT-DEV-01) ---

test("the attack hits once, on the first step after its windup, and the player cannot move until it ends", () => {
  // Enemy right in front, cooling down so it does not attack back during the test.
  let state = fighting({ x: 380, y: 300 }, { x: 400, cooldownSteps: 200 });
  const started = step(state, [createAttackIntent()]);
  assert.equal(started.state.world.encounter.player.attackPhase, PLAYER_ATTACK_PHASE.WINDUP);
  state = started.state;
  const total = COMBAT.attackWindupSteps + COMBAT.attackRecoverySteps;
  for (let i = 1; i <= total; i += 1) {
    const result = step(state, [createMoveIntent(-1, 0), createAttackIntent()]);
    assert.equal(result.state.player.x, 380, `moved during the attack (step ${i})`);
    assert.equal(hits(result.events).length, i === COMBAT.attackWindupSteps ? 1 : 0, `hit judged on step ${i}`);
    state = result.state;
  }
  assert.equal(state.world.encounter.player.attackPhase, PLAYER_ATTACK_PHASE.NONE);
  assert.equal(state.world.encounter.enemies[0].hp, TYPE.hp - COMBAT.attackDamage);
  assert.ok(step(state, [createMoveIntent(-1, 0)]).state.player.x < 380, "can move again");
});

test("the attack area follows the facing; an enemy out of reach or behind is not hit", () => {
  const enemy = { typeId: TYPE.id, x: 400, y: 300 };
  assert.equal(isEnemyInAttackRange({ x: 380, y: 300, facing: "east", build: data.config.startBuild }, enemy, data), true);
  assert.equal(isEnemyInAttackRange({ x: 380, y: 300, facing: "west", build: data.config.startBuild }, enemy, data), false);
  assert.equal(isEnemyInAttackRange({ x: 375, y: 300, facing: "north", build: data.config.startBuild }, enemy, data), false);
  assert.equal(isEnemyInAttackRange({ x: 400 - COMBAT.attackReach - TYPE.halfSize - 1, y: 300, facing: "east", build: data.config.startBuild }, enemy, data), false);
  const missed = run(fighting({ x: 380, y: 300, facing: "west" }, { cooldownSteps: 200 }), COMBAT.attackWindupSteps + 1, (i) => (i === 0 ? [createAttackIntent()] : []));
  assert.equal(hits(missed.events).length, 0);
  assert.equal(missed.state.world.encounter.enemies[0].hp, TYPE.hp);
});

// --- Enemy behaviour (COMBAT-DEV-03/04) ---

test("the enemy winds up when close, stands still with a fixed area, then strikes in exactly one step", () => {
  let state = fighting({ x: 370, y: 300 }, { x: 400 });
  state = step(state).state;
  const windup = state.world.encounter.enemies[0];
  assert.equal(windup.phase, ENEMY_PHASE.WINDUP);
  assert.deepEqual(windup.telegraph, { x: 400 - TYPE.telegraphOffset, y: 300, radius: TYPE.telegraphRadius });
  let strikes = 0;
  for (let i = 1; i <= TYPE.windupSteps + TYPE.strikeSteps; i += 1) {
    // The player walks around; the area and the enemy do not follow.
    const result = step(state, [createMoveIntent(0, i % 2 ? 1 : -1)]);
    const enemy = result.state.world.encounter.enemies[0];
    assert.deepEqual([enemy.x, enemy.y], [windup.x, windup.y]);
    if (i < TYPE.windupSteps + TYPE.strikeSteps) assert.deepEqual(enemy.telegraph, windup.telegraph);
    strikes += hits(result.events, "player").length;
    if (i === TYPE.windupSteps) assert.equal(enemy.phase, ENEMY_PHASE.STRIKE);
    state = result.state;
  }
  assert.equal(strikes, 1, "judged once, on the strike step");
  assert.equal(state.world.encounter.enemies[0].phase, ENEMY_PHASE.RECOVERY);
  assert.equal(state.world.encounter.enemies[0].telegraph, null);
});

test("the strike is judged only on its first step: entering the area afterwards is safe", () => {
  // The strike step has just passed; the player stands just south of the area, not invulnerable, and
  // walks into it on the next step, staying inside for the rest of the strike.
  const telegraph = { x: 378, y: 300, radius: TYPE.telegraphRadius };
  const outside = { x: telegraph.x, y: telegraph.y + telegraph.radius + HALF + 1 };
  const state = fighting(outside, { phase: ENEMY_PHASE.STRIKE, phaseSteps: 0, telegraph });
  assert.equal(isBodyInTelegraph(outside, HALF, telegraph), false);
  const result = run(state, TYPE.strikeSteps - 1, () => [createMoveIntent(0, -1)]);
  assert.equal(isBodyInTelegraph(result.state.player, HALF, telegraph), true, "the player did walk into the area");
  assert.equal(result.state.world.encounter.enemies[0].phase, ENEMY_PHASE.STRIKE);
  assert.equal(hits(result.events).length, 0);
  assert.equal(result.state.world.encounter.player.hp, COMBAT.playerHp);
});

test("during recovery the enemy can be hit and does not move; then it approaches again after a cooldown", () => {
  const state = fighting({ x: 380, y: 300 }, { phase: ENEMY_PHASE.RECOVERY, phaseSteps: 0 });
  const result = run(state, TYPE.recoverySteps, (i) => (i === 0 ? [createAttackIntent()] : []));
  assert.equal(hits(result.events, TYPE.id).length, 1);
  assert.equal(result.state.world.encounter.enemies[0].x, 400);
  assert.equal(result.state.world.encounter.enemies[0].phase, ENEMY_PHASE.APPROACH);
  assert.equal(result.state.world.encounter.enemies[0].cooldownSteps, TYPE.cooldownSteps);
  // Close but cooling down: no windup until the cooldown is over.
  const waited = run(result.state, TYPE.cooldownSteps - 1);
  assert.equal(waited.state.world.encounter.enemies[0].phase, ENEMY_PHASE.APPROACH);
  assert.equal(step(waited.state).state.world.encounter.enemies[0].phase, ENEMY_PHASE.WINDUP);
});

test("the enemy moves with the shared collision rule and never through an obstacle", () => {
  const walled = withChanges((c) => c.areas["CH01-A03"].obstacles.push({ id: "test-wall", kind: "rock", x: 350, y: 250, w: 10, h: 100 }));
  let state = fighting({ x: 300, y: 300 }, { x: 400 });
  let reached = false;
  for (let i = 0; i < 400 && !reached; i += 1) {
    state = step(state, [], walled).state;
    const [enemy] = state.world.encounter.enemies;
    assert.equal(isBodyBlocked(enemy.x, enemy.y, TYPE.halfSize, walled.areas["CH01-A03"], state.flags), false, `in the wall at ${enemy.x}, ${enemy.y}`);
    reached = enemy.phase === ENEMY_PHASE.WINDUP;
  }
  assert.ok(reached, "it walks round the wall (0180)");
});

// --- Hits and invulnerability (COMBAT-DEV-02) ---

test("one strike takes health once; invulnerability ignores a second strike; hits are logged with health left", () => {
  const strikeNow = { phase: ENEMY_PHASE.WINDUP, phaseSteps: TYPE.windupSteps - 1, telegraph: { x: 378, y: 300, radius: TYPE.telegraphRadius } };
  const hit = step(fighting({ x: 380, y: 300 }, strikeNow));
  assert.deepEqual(hits(hit.events, "player").map((e) => e.context), [
    { areaId: "CH01-A03", encounterId: ENCOUNTER.id, attacker: TYPE.id, target: "player", damage: TYPE.damage, hp: COMBAT.playerHp - TYPE.damage },
  ]);
  assert.equal(hit.state.world.encounter.player.invulnSteps, COMBAT.playerInvulnSteps);
  assert.ok(hit.state.world.encounter.player.flashSteps > 0);
  const again = step(fighting({ x: 380, y: 300 }, strikeNow, { invulnSteps: 5 }));
  assert.equal(hits(again.events).length, 0);
  assert.equal(again.state.world.encounter.player.hp, COMBAT.playerHp);
  assert.equal(isBodyInTelegraph({ x: 378 + TYPE.telegraphRadius + HALF + 1, y: 300 }, HALF, strikeNow.telegraph), false);
});

// --- Result: defeat and failure (decisions 3 and 8) ---

test("the defeating hit completes CH01-E004, sets the flag and clears world in the same step; the enemy stops", () => {
  const state = fighting({ x: 380, y: 300 }, { hp: 1, phase: ENEMY_PHASE.RECOVERY }, { attackPhase: PLAYER_ATTACK_PHASE.WINDUP, attackSteps: COMBAT.attackWindupSteps - 1 });
  const { state: won, events } = step(state);
  assert.deepEqual(events.map((e) => e.type).filter((t) => t !== RULE_EVENT.ENEMY_PHASE_CHANGED), [
    RULE_EVENT.COMBAT_HIT,
    RULE_EVENT.ENCOUNTER_COMPLETED,
    RULE_EVENT.EVENT_COMPLETED,
    RULE_EVENT.FLAG_SET,
    RULE_EVENT.ITEM_GAINED,
    RULE_EVENT.ITEM_GAINED,
    RULE_EVENT.EXP_GAINED,
    RULE_EVENT.LEVEL_UP,
  ]);
  assert.deepEqual(won.events["CH01-E004"], { status: "completed" });
  assert.equal(won.flags.ch01_forest_encounter_done, true);
  assert.deepEqual(won.world, {});
  // CH01-Q002 and the objective are untouched.
  assert.deepEqual(won.progress.quests, CP04.progress.quests);
  assert.equal(won.progress.objectiveId, CP04.progress.objectiveId);
  // Never started again, even standing in the trigger.
  const after = run(won, 30, () => [createAttackIntent()]);
  assert.deepEqual(after.state.world, {});
  assert.deepEqual(after.events.filter((e) => e.type.startsWith("encounter") || e.type === RULE_EVENT.COMBAT_HIT), []);
});

test("the defeat step that touches a checkpoint is saveable; any encounter step on a checkpoint is not", () => {
  const cp05 = data.checkpoints["CH01-CP05"];
  // Test geometry only: the player stands in CP05's trigger (CP04 is still current) and the enemy beside it.
  const onCp05 = { x: cp05.position.x, y: cp05.position.y, facing: "north" };
  const lastHit = { attackPhase: PLAYER_ATTACK_PHASE.WINDUP, attackSteps: COMBAT.attackWindupSteps - 1 };
  const defeat = step(fighting(onCp05, { x: onCp05.x, y: onCp05.y - 20, hp: 1, phase: ENEMY_PHASE.RECOVERY }, lastHit));
  const reached = defeat.events.find((e) => e.type === RULE_EVENT.CHECKPOINT_REACHED);
  assert.equal(reached?.context.checkpointId, "CH01-CP05");
  assert.equal(reached.context.saveable, true);
  assert.deepEqual(defeat.state.world, {});
  assert.equal(defeat.state.flags.ch01_forest_encounter_done, true);
  // During the fight (active or failed) CP05 lacks its required flag: it is not reached at all, so it stays
  // available for the step that wins the fight or a later pass.
  for (const status of [ENCOUNTER_STATUS.ACTIVE, ENCOUNTER_STATUS.FAILED]) {
    const there = step(fighting(onCp05, { x: onCp05.x, y: onCp05.y - 200, cooldownSteps: 200 }, {}, status));
    assert.equal(there.events.find((e) => e.type === RULE_EVENT.CHECKPOINT_REACHED), undefined, status);
    assert.equal(there.state.progress.checkpointId, "CH01-CP04", status);
  }
});

test("walking round the encounter to CP05 first does not use up CP05: it saves after the win (review finding)", () => {
  const cp05 = data.checkpoints["CH01-CP05"];
  // Not fought yet, standing in CP05's trigger: not reached, CP04 stays current.
  const early = step(inA03({ x: cp05.position.x, y: cp05.position.y, facing: "north" }));
  assert.equal(early.events.find((e) => e.type === RULE_EVENT.CHECKPOINT_REACHED), undefined);
  assert.equal(early.state.progress.checkpointId, "CH01-CP04");
  // After the encounter is won, passing CP05 reaches it and it is saveable.
  const won = { flags: { ch01_forest_encounter_done: true }, events: { "CH01-E004": { status: "completed" } } };
  const later = step(inA03({ x: cp05.position.x, y: cp05.trigger.y + cp05.trigger.h + 1, facing: "north" }, won), [createMoveIntent(0, -1)]);
  const reached = later.events.find((e) => e.type === RULE_EVENT.CHECKPOINT_REACHED);
  assert.deepEqual([reached?.context.checkpointId, reached?.context.saveable], ["CH01-CP05", true]);
});

test("at zero health the encounter fails once; from then on nothing of the fight runs", () => {
  const strikeNow = { phase: ENEMY_PHASE.WINDUP, phaseSteps: TYPE.windupSteps - 1, telegraph: { x: 378, y: 300, radius: TYPE.telegraphRadius } };
  const failed = step(fighting({ x: 380, y: 300 }, strikeNow, { hp: 1 }));
  assert.deepEqual(failed.events.filter((e) => e.type === RULE_EVENT.ENCOUNTER_FAILED).length, 1);
  assert.equal(failed.state.world.encounter.status, ENCOUNTER_STATUS.FAILED);
  assert.equal(failed.state.world.encounter.player.hp, 0);
  assert.deepEqual(failed.state.events["CH01-E004"], { status: "in_progress" });
  const after = run(failed.state, 60, () => [createMoveIntent(-1, 0), createAttackIntent()]);
  assert.deepEqual(after.events, []);
  assert.deepEqual(after.state.world, failed.state.world);
  assert.deepEqual(after.state.player, { ...failed.state.player, moving: false });
});

// --- A03 exit (0036 section 4 item 4) ---

test("without ch01_forest_encounter_done the A03 exit is blocked with that flag as the reason", () => {
  const openNotFought = inA03({ x: 927, y: 140 }, {
    flags: { ch01_forest_barrier_found: true, ch01_forest_gate_open: true },
    events: { "CH01-E012": { status: "completed" }, "CH01-E005": { status: "completed" } },
  });
  const { state, events } = step(openNotFought, [createMoveIntent(1, 0)]);
  const blocked = events.find((e) => e.type === RULE_EVENT.EXIT_BLOCKED);
  assert.deepEqual([blocked?.context.reason, blocked?.context.detail], ["flag_missing", "ch01_forest_encounter_done"]);
  assert.equal(state.progress.stage, "forest_deep");
});
