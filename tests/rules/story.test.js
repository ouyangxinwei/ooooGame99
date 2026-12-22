import test from "node:test";
import assert from "node:assert/strict";
import { deepFreeze } from "../../game/core/freeze.js";
import { RULE_EVENT } from "../../game/rules/constants.js";
import { createAdvanceDialogueIntent, createInteractIntent, createMoveIntent } from "../../game/rules/intents.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const NEAR_EVE = { x: 512, y: 350 };

/** A state after the opening step, standing at (x, y). */
function stateAt({ x, y } = NEAR_EVE, changes = {}) {
  const s = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
  return deepFreeze({
    ...s,
    progress: { ...s.progress, enteredAreaId: "CH01-A01", ...changes.progress },
    player: { ...s.player, x, y },
    flags: changes.flags ?? {},
    events: { "CH01-E001": { status: "completed" }, ...changes.events },
  });
}

function step(state, intents, d = data) {
  const result = stepGame(state, { intents, autopilot: state.autopilot }, d);
  return { state: deepFreeze(result.state), events: result.events };
}

const types = (events) => events.map((e) => e.type);
const talking = (lineIndex) => ({ events: { "CH01-E002": { status: "in_progress", dialogueId: "CH01-DLG-001", lineIndex } } });

test("interact within Eve's radius starts CH01-E002 and shows the first line at once", () => {
  const { state, events } = step(stateAt(), [createInteractIntent()]);
  assert.deepEqual(state.events["CH01-E002"], { status: "in_progress", dialogueId: "CH01-DLG-001", lineIndex: 0 });
  assert.deepEqual(types(events), [RULE_EVENT.EVENT_STARTED, RULE_EVENT.DIALOGUE_ADVANCED]);
  assert.equal(events[0].context.eventId, "CH01-E002");
});

test("interact out of range is rejected with the distance and changes nothing but the log", () => {
  const before = stateAt({ x: 440, y: 350 });
  const { state, events } = step(before, [createInteractIntent()]);
  assert.deepEqual(state.events, before.events);
  assert.deepEqual(state.flags, before.flags);
  assert.equal(events[0].type, RULE_EVENT.INTERACTION_REJECTED);
  assert.equal(events[0].context.reason, "too_far");
  assert.match(events[0].context.detail, /> 40$/);
});

test("interact is rejected when a precondition fails or the event is already completed", () => {
  const unmet = step(stateAt(NEAR_EVE, { progress: { quests: { "CH01-Q001": "completed" } } }), [createInteractIntent()]);
  assert.equal(unmet.events[0].context.reason, "precondition");
  assert.equal(unmet.state.events["CH01-E002"], undefined);
  const done = step(stateAt(NEAR_EVE, { events: { "CH01-E002": { status: "completed" } } }), [createInteractIntent()]);
  assert.equal(done.events[0].context.reason, "already_completed");
  const busy = step(stateAt(NEAR_EVE, talking(1)), [createInteractIntent()]);
  assert.equal(busy.events[0].context.reason, "busy");
  assert.equal(busy.state.events["CH01-E002"].lineIndex, 1);
});

test("the player cannot move while a dialogue is in progress", () => {
  const before = stateAt(NEAR_EVE, talking(0));
  const { state } = step(before, [createMoveIntent(1, 0)]);
  assert.equal(state.player.x, before.player.x);
  assert.equal(state.player.moving, false);
});

test("each advance moves one line; advancing on the last line completes the event and writes its results", () => {
  let current = stateAt(NEAR_EVE, talking(0));
  current = step(current, [createAdvanceDialogueIntent()]).state;
  assert.equal(current.events["CH01-E002"].lineIndex, 1);
  current = step(current, [createAdvanceDialogueIntent()]).state;
  assert.equal(current.events["CH01-E002"].lineIndex, 2, "the last line is shown before completion");
  const last = step(current, [createAdvanceDialogueIntent()]);
  assert.deepEqual(last.state.events["CH01-E002"], { status: "completed" });
  assert.deepEqual(last.state.flags, { ch01_intro_talk_done: true, ch01_investigation_started: true });
  assert.deepEqual(last.state.progress.quests, { "CH01-Q001": "completed" });
  assert.equal(last.state.progress.objectiveId, "CH01-OBJ-VILLAGE-EXIT");
  assert.deepEqual(types(last.events), [
    RULE_EVENT.EVENT_COMPLETED,
    RULE_EVENT.FLAG_SET,
    RULE_EVENT.FLAG_SET,
    RULE_EVENT.QUEST_COMPLETED,
    RULE_EVENT.OBJECTIVE_CHANGED,
  ]);
});

test("advance without a dialogue does nothing", () => {
  const before = stateAt();
  const { state, events } = step(before, [createAdvanceDialogueIntent()]);
  assert.deepEqual(state.events, before.events);
  assert.deepEqual(events, []);
});

test("the exit is blocked before the investigation goal, reported once, and reached after it", () => {
  const outside = stateAt({ x: 822, y: 37 });
  const entering = step(outside, [createMoveIntent(0, -1)]);
  assert.deepEqual(types(entering.events), [RULE_EVENT.EXIT_BLOCKED]);
  assert.equal(entering.events[0].context.detail, "ch01_investigation_started");
  assert.equal(entering.state.progress.stage, "village");
  const staying = step(entering.state, [createMoveIntent(0, -1)]);
  assert.deepEqual(types(staying.events), [], "blocked is not repeated while inside");

  const open = stateAt({ x: 822, y: 20 }, {
    flags: { ch01_intro_talk_done: true, ch01_investigation_started: true },
    progress: { quests: { "CH01-Q001": "completed" }, objectiveId: "CH01-OBJ-VILLAGE-EXIT" },
    events: { "CH01-E002": { status: "completed" } },
  });
  const reached = step(open, []);
  assert.equal(reached.state.progress.stage, "creek_trail");
  assert.equal(reached.state.progress.areaId, "CH01-A02");
  assert.deepEqual(types(reached.events), [
    RULE_EVENT.EXIT_REACHED,
    RULE_EVENT.QUEST_STARTED,
    RULE_EVENT.OBJECTIVE_CHANGED,
    RULE_EVENT.AREA_EXITED,
    RULE_EVENT.AREA_ENTERED,
  ]);
  assert.deepEqual(types(step(reached.state, []).events), [], "reaching and entering are not repeated");
});

// A data variant with Eve standing on the plaza checkpoint, to test checkpoints during a dialogue.
const eveOnCheckpoint = withChanges((copy) => {
  const eve = copy.areas["CH01-A01"].markers.find((m) => m.id === "CH01-A01-NPC-EVE");
  eve.x = 386;
  eve.y = 325;
});

test("a checkpoint touched during a dialogue becomes current but this occurrence is not saveable", () => {
  const before = stateAt({ x: 386, y: 350 }, talking(0));
  const { state, events } = step(before, [], eveOnCheckpoint);
  assert.equal(state.progress.checkpointId, "CH01-CP02");
  const reached = events.find((e) => e.type === RULE_EVENT.CHECKPOINT_REACHED);
  assert.equal(reached.context.saveable, false);
  assert.equal(reached.context.checkpointSaveable, true);
});

test("on the step a dialogue ends, a checkpoint sees the completed state and is saveable", () => {
  const before = stateAt({ x: 386, y: 350 }, talking(2));
  const { state, events } = step(before, [createAdvanceDialogueIntent()], eveOnCheckpoint);
  assert.equal(state.events["CH01-E002"].status, "completed");
  const order = types(events);
  assert.ok(order.indexOf(RULE_EVENT.EVENT_COMPLETED) < order.indexOf(RULE_EVENT.CHECKPOINT_REACHED));
  assert.equal(events.find((e) => e.type === RULE_EVENT.CHECKPOINT_REACHED).context.saveable, true);
});

test("a rejected interaction names the event it would have started", () => {
  const { events } = step(stateAt({ x: 440, y: 350 }), [createInteractIntent()]);
  assert.equal(events[0].context.eventId, "CH01-E002");
  assert.equal(events[0].context.targetId, "CH01-NPC-EVE");
  assert.equal(events[0].context.targetKind, "npc");
});
