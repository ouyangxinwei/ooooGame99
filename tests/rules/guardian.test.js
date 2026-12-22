// 0167: the old waterway guardian (CH01-E018, combat design section 5.1), the branch board puzzle
// (CH01-E020 before CH01-E006) and the first perception after the diversion (CH01-PERC-002).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createController, NOTICE } from "../../game/app/controller.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { RULE_EVENT, STEP_MS } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createAdvanceDialogueIntent, createAttackIntent, createInteractIntent, createMoveIntent, createSkillIntent } from "../../game/rules/intents.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { getEncounterView, getInteractionPrompt, isDecorShown } from "../../game/rules/queries.js";
import { stepGame } from "../../game/rules/step.js";
import { createRecordingLogger, currentSave, loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const CP06 = currentSave(readFileSync(new URL("../fixtures/saves/v2-ch01-cp06.json", import.meta.url), "utf8")).state;
const A04 = data.areas["CH01-A04"];
const ENCOUNTER = data.encounters["CH01-ENC-GUARDIAN"];
const TYPE = data.enemyTypes["CH01-BOSS-GUARDIAN"];
const HALF = data.config.playerHalfSize;
const NEAR_VALVE = { x: 560, y: 332 };
const NEAR_BOARD = { x: 690, y: 262 };
const STOPPED = { flags: { ch01_a04_guardian_stopped: true }, events: { "CH01-E018": { status: "completed" } } };

function at({ x, y }, changes = {}) {
  return deepFreeze({
    ...CP06,
    player: { ...CP06.player, x, y, moving: false, ...changes.player },
    flags: { ...CP06.flags, ...changes.flags },
    events: { ...CP06.events, ...changes.events },
    world: changes.world ?? {},
  });
}

/** The fight running: the guardian at (560, 270) with the given fields. */
function fighting(player, enemy = {}, fighter = {}) {
  return at(player, {
    player: { facing: player.facing ?? "east" },
    events: { "CH01-E018": { status: "in_progress" } },
    world: {
      encounter: {
        id: ENCOUNTER.id,
        status: "active",
        player: { hp: 3, attackPhase: "none", attackSteps: 0, invulnSteps: 0, flashSteps: 0, ...fighter },
        enemies: [{ typeId: TYPE.id, x: 560, y: 270, facing: "west", hp: TYPE.hp, phase: "approach", phaseSteps: 0, cooldownSteps: 0, invulnSteps: 0, flashSteps: 0, telegraph: null, ...enemy }],
        turn: null,
      },
    },
  });
}

function step(state, intents = []) {
  const result = stepGame(state, { intents, autopilot: state.autopilot }, data);
  return { state: deepFreeze(result.state), events: result.events };
}

const enemyOf = (state) => state.world.encounter.enemies[0];

/** Steps until check(state) holds; collects every event and the attacks started. */
function runUntil(state, check, { intents = () => [], limit = 2000 } = {}) {
  let current = state;
  const events = [];
  const attacks = [];
  for (let i = 0; !check(current); i += 1) {
    assert.ok(i < limit, "never happened");
    const before = current.world.encounter?.enemies[0].phase;
    const result = step(current, intents(current));
    current = result.state;
    events.push(...result.events);
    if (before !== "windup" && current.world.encounter?.enemies[0].phase === "windup") attacks.push(enemyOf(current).attackId);
  }
  return { state: current, events, attacks };
}

test("the fight starts on the whole way into the hall, in sight of the maintenance room, and never inside it", () => {
  for (const y of [159, 270, 381]) {
    assert.equal(isBodyBlocked(412, y, HALF, A04, {}), false);
    const { state, events } = runUntil(at({ x: 412, y }), (s) => s.world.encounter, { intents: () => [createMoveIntent(1, 0)], limit: 20 });
    assert.ok(state.player.x < 424 + 2);
    const started = events.find((e) => e.type === RULE_EVENT.ENCOUNTER_STARTED);
    assert.equal(started.context.hint, "树根裹住了它的核心。等它砸空，再动手。");
  }
  assert.equal(getEncounterView(at({ x: 404, y: 270 }), data).status, "idle");
  // No way out of the room but the opening: its walls reach the edge of the map.
  for (const y of [143, 397]) for (let x = HALF; x <= 416 + HALF - 1; x += 1) assert.equal(isBodyBlocked(x, y, HALF, A04, {}), true, `(${x}, ${y})`);
});

test("the attacks come in a fixed order: slam, slam, quake; from half health two slams without a pause, then the quake", () => {
  // A player who cannot be hurt for the test, always in reach.
  const stand = { x: 530, y: 270 };
  const immune = { invulnSteps: 1e6 };
  const early = runUntil(fighting(stand, {}, immune), (s) => (enemyOf(s).patternIndex ?? 0) >= 6);
  assert.deepEqual(early.attacks, ["slam", "slam", "quake", "slam", "slam", "quake"]);
  const again = runUntil(fighting(stand, {}, immune), (s) => (enemyOf(s).patternIndex ?? 0) >= 6);
  assert.deepEqual(again.state, early.state, "nothing random");

  const late = runUntil(fighting(stand, { hp: 5, phase: "recovery", attackId: "slam", patternIndex: 1 }, immune), (s) => enemyOf(s).late && enemyOf(s).patternIndex >= 6);
  assert.deepEqual(late.attacks, ["chainSlam", "slam", "quake", "chainSlam", "slam", "quake"]);
  assert.equal(late.events.filter((e) => e.type === RULE_EVENT.ENCOUNTER_STAGE_CHANGED).length, 1);
  assert.deepEqual([TYPE.attacks.chainSlam.telegraphRadius, TYPE.attacks.chainSlam.windupSteps], [TYPE.attacks.slam.telegraphRadius, TYPE.attacks.slam.windupSteps], "not faster or bigger");
  // After the first of the two slams it is never open.
  const afterChain = runUntil(fighting(stand, { hp: 5, late: true, patternIndex: 0 }, immune), (s) => enemyOf(s).patternIndex === 1);
  assert.equal(enemyOf(afterChain.state).phase, "approach");
  assert.ok(!afterChain.events.some((e) => e.type === RULE_EVENT.ENEMY_PHASE_CHANGED && e.context.to === "recovery"));
});

test("it is hurt only while the core is open; any other blow is blocked, seen and reported", () => {
  const readyToHit = { attackPhase: "windup", attackSteps: data.weapons["weapon.basic"].attackWindupSteps - 1 };
  const player = { x: 530, y: 270 };
  for (const enemy of [{ phase: "approach" }, { phase: "windup", attackId: "slam", telegraph: { x: 700, y: 400, radius: 26 } }]) {
    const { state, events } = step(fighting(player, enemy, readyToHit));
    assert.equal(enemyOf(state).hp, 10);
    assert.ok(events.some((e) => e.type === RULE_EVENT.COMBAT_BLOCKED));
    assert.ok(!events.some((e) => e.type === RULE_EVENT.COMBAT_HIT));
    const view = getEncounterView(state, data).enemies[0];
    assert.deepEqual([view.guarding, view.flashing, view.exposed], [true, false, false]);
    assert.equal(getEncounterView(runUntil(state, (s) => !(enemyOf(s).guardSteps > 0), { limit: 20 }).state, data).enemies[0].guarding, false);
  }
  const { state, events } = step(fighting(player, { phase: "recovery", attackId: "slam", missed: true }, readyToHit));
  assert.equal(enemyOf(state).hp, 9);
  assert.ok(events.some((e) => e.type === RULE_EVENT.COMBAT_HIT && e.context.target === TYPE.id));
});

test("a miss leaves the core open long, a hit only briefly", () => {
  const openSteps = (player, attackId) => {
    const attack = TYPE.attacks[attackId];
    const telegraph = { x: 560 - attack.telegraphOffset, y: 270, radius: attack.telegraphRadius };
    let state = fighting(player, { phase: "windup", phaseSteps: attack.windupSteps - 1, attackId, telegraph });
    state = runUntil(state, (s) => enemyOf(s).phase === "recovery").state;
    let count = 0;
    while (enemyOf(state).phase === "recovery") { state = step(state).state; count += 1; }
    return [count, state.world.encounter.player.hp];
  };
  const far = { x: 660, y: 420 };
  assert.deepEqual(openSteps(far, "slam"), [35, 3]);
  assert.deepEqual(openSteps(far, "quake"), [80, 3]);
  assert.deepEqual(openSteps({ x: 530, y: 270 }, "slam"), [16, 2]);
  assert.deepEqual(openSteps({ x: 530, y: 270 }, "quake"), [16, 2]);
});

test("it never follows the player into the maintenance room", () => {
  let state = fighting({ x: 300, y: 270 }, { x: 460 });
  for (let i = 0; i < 600; i += 1) {
    state = step(state).state;
    assert.ok(enemyOf(state).x >= ENCOUNTER.bounds.x);
  }
  assert.equal(enemyOf(state).x, ENCOUNTER.bounds.x);
});

test("stopping it completes CH01-E018 with its line and reward in one notice; losing goes back to CH01-CP10", () => {
  const { state, events } = step(fighting({ x: 530, y: 270 }, { hp: 1, phase: "recovery", attackId: "slam" }, { attackPhase: "windup", attackSteps: data.weapons["weapon.basic"].attackWindupSteps - 1 }));
  assert.equal(state.flags.ch01_a04_guardian_stopped, true);
  assert.deepEqual(state.world, {});
  assert.equal(state.player.items["item.coin"], (CP06.player.items["item.coin"] ?? 0) + 10);
  assert.ok(events.some((e) => e.type === RULE_EVENT.EXP_GAINED && e.context.amount === 10));

  // Walk into the hall and stand there: the fight is lost, and the run goes on from right before it.
  const logger = createRecordingLogger();
  const controller = createController({
    data, checkpointId: "CH01-CP01", seed: 1, logger, now: () => "t",
    planInput: (s) => ({ intents: s.player.x < 530 ? [createMoveIntent(1, 0)] : [], autopilot: s.autopilot }),
  });
  controller.start();
  assert.ok(controller.importSave(readFileSync(new URL("../fixtures/saves/v3-ch01-cp06-before-0167.json", import.meta.url), "utf8")).ok);
  for (let i = 0; !logger.entries.some((e) => e.event === "save.restored" && e.context.source === "encounter_failed"); i += 1) {
    assert.ok(i < 60 * 40, "never lost");
    controller.advance(STEP_MS);
  }
  const lost = controller.getSnapshot();
  assert.equal(lost.state.progress.checkpointId, "CH01-CP10");
  assert.equal(lost.state.events["CH01-E018"], undefined);
  assert.equal(lost.notice.kind, NOTICE.ENCOUNTER_RESTARTED);
});

test("the board before the valve: the wrong order is explained and costs nothing, the right one opens the way", () => {
  assert.equal(step(at(NEAR_BOARD), [createInteractIntent()]).events[0].type, RULE_EVENT.INTERACTION_REJECTED, "not before the guardian has stopped");
  assert.equal(getInteractionPrompt(at(NEAR_BOARD), data), null);

  const valveFirst = step(at(NEAR_VALVE, STOPPED), [createInteractIntent()]);
  assert.equal(valveFirst.events[0].context.hint, "水转进支渠，却在半路被挡住，又退回了废渠。");
  assert.equal(valveFirst.state.flags.ch01_diversion_aligned, undefined);
  assert.equal(valveFirst.state.events["CH01-E006"], undefined);
  assert.equal(getInteractionPrompt(valveFirst.state, data).targetId, "CH01-MECH-DIVERSION-VALVE", "it can be tried again at once");

  const water = (flags) => A04.decor.filter((d) => d.kind === "water" && isDecorShown(d, flags));
  const raised = step(at(NEAR_BOARD, STOPPED), [createInteractIntent()]).state;
  assert.equal(raised.flags.ch01_a04_branch_board_raised, true);
  assert.deepEqual(water(raised.flags), water(valveFirst.state.flags), "raising the board moves no water");
  assert.equal(step(raised, [createInteractIntent()]).events[0].context.reason, "already_completed");
  const diverted = step(at(NEAR_VALVE, { flags: raised.flags, events: raised.events }), [createInteractIntent()]).state;
  assert.equal(diverted.flags.ch01_diversion_aligned, true);
});

test("the stopped guardian can be looked at, blocks nothing and stands clear of both devices", () => {
  const place = A04.markers.find((m) => m.id === "CH01-A04-GUARDIAN");
  assert.equal(isDecorShown(place, {}), false);
  assert.equal(getInteractionPrompt(at({ x: place.x, y: place.y - 30 }), data), null);
  const beside = at({ x: place.x, y: place.y - 30 }, STOPPED);
  assert.equal(isDecorShown(place, beside.flags), true);
  assert.equal(getInteractionPrompt(beside, data).name, "停下的守护者");
  const reading = step(beside, [createInteractIntent()]).state;
  const read = step(reading, [createAdvanceDialogueIntent()]);
  assert.equal(read.state.events["CH01-E019"].status, "completed");
  assert.deepEqual([read.state.flags, read.state.progress], [beside.flags, beside.progress], "it changes nothing else");
  assert.equal(isBodyBlocked(place.x, place.y, HALF, A04, {}), false);
  for (const id of ["CH01-A04-VALVE", "CH01-A04-BRANCH-BOARD"]) {
    const device = A04.markers.find((m) => m.id === id);
    assert.ok(Math.hypot(device.x - place.x, device.y - place.y) > 80, id);
  }
});

test("the first perception has its own lines once the water already runs to the node", () => {
  const core = { x: 240, y: 236 };
  const untouched = { events: { "CH01-E003": undefined } };
  const lineOf = (changes) => {
    const state = at(core, changes);
    const events = { ...state.events };
    delete events["CH01-E003"];
    return step(deepFreeze({ ...state, events }), [createInteractIntent()]).state.events["CH01-E003"].dialogueId;
  };
  assert.equal(lineOf(untouched), "CH01-PERC-001");
  assert.equal(lineOf({ flags: { ch01_diversion_aligned: true } }), "CH01-PERC-002");
});

test("data checks reject a guardian the player could never beat, and a refusal flow without a refusal", () => {
  const problemsOf = (mutate) => {
    try {
      validateGameData(withChanges(mutate));
      return [];
    } catch (error) {
      return error.context.problems;
    }
  };
  const guardian = (d) => d.enemyTypes["CH01-BOSS-GUARDIAN"];
  const cases = [
    [(d) => { guardian(d).pattern = ["slam", "nope"]; }, "unknown attack nope"],
    [(d) => { guardian(d).latePattern = ["chainSlam"]; }, "never leaves an opening"],
    [(d) => { guardian(d).lateHp = 10; }, "lateHp must lie between"],
    [(d) => { guardian(d).hurtPhases = ["windup"]; }, "hurtPhases must include recovery"],
    [(d) => { guardian(d).attacks.quake.windupSteps = 20; }, "attack quake against"],
    [(d) => { guardian(d).figure = "nope"; }, "unknown figure nope"],
    [(d) => { d.areas["CH01-A04"].refusalFlows[0].eventId = "CH01-E003"; }, "never explains a refusal"],
    [(d) => { d.events["CH01-E003"].dialogueVariants[0].dialogueId = "nope"; }, "dialogue variant"],
    [(d) => { d.encounters["CH01-ENC-GUARDIAN"].bounds.x = 600; }, "inside its bounds"],
    [(d) => { d.areas["CH01-A04"].markers.at(-2).showWhenFlag = "nope"; }, "showWhenFlag flag nope is missing"],
  ];
  for (const [mutate, expected] of cases) assert.ok(problemsOf(mutate).some((p) => p.includes(expected)), `${expected}: ${problemsOf(mutate)}`);
});

test("the pole shove never pushes it out of the hall, not even for one step", () => {
  const { bounds } = ENCOUNTER;
  let state = fighting({ x: bounds.x + 30, y: 270, facing: "west" }, { x: bounds.x + 1, phase: "recovery", attackId: "slam" });
  state = deepFreeze({ ...state, player: { ...state.player, build: { ...state.player.build, weaponId: "weapon.gauging-pole" } } });
  const seen = [];
  for (let i = 0; i < 14; i += 1) {
    const result = step(state, i === 0 ? [createSkillIntent()] : []);
    state = result.state;
    seen.push(...result.events.filter(({ type }) => type === RULE_EVENT.COMBAT_HIT));
    assert.ok(enemyOf(state).x >= bounds.x, `step ${i}: ${enemyOf(state).x}`);
  }
  assert.equal(seen[0]?.context.skillId, "skill.pole-shove", "the shove did hit");
});
