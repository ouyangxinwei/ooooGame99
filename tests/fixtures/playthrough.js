// Playing through chapters in tests: a controller, the demo to its end, and a player at the controls. Not a test file itself.
import assert from "node:assert/strict";
import { createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { AUTOPILOT_PHASE, STEP_MS } from "../../game/rules/constants.js";
import { createAdvanceDialogueIntent, createAnswerIntent, createInteractIntent, createMoveIntent } from "../../game/rules/intents.js";
import { stepGame } from "../../game/rules/step.js";
import { createFakeStorage, createRecordingLogger, loadGameData } from "./game-data.js";

export const data = loadGameData();

export function newController(more = {}) {
  return createController({ data, checkpointId: "CH01-CP01", seed: 1, logger: createRecordingLogger(), saveStore: createSaveStore(createFakeStorage()), now: () => "2026-12-23T00:00:00.000Z", ...more });
}

export function runToEnd(controller, watch = () => {}) {
  for (let i = 0; i < 60 * 400 && controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED; i += 1) {
    const { state } = controller.getSnapshot();
    assert.notEqual(state.autopilot.phase, AUTOPILOT_PHASE.STUCK, `${state.progress.areaId}: ${state.autopilot.stuckReason}`);
    controller.advance(STEP_MS);
    watch(controller.getSnapshot());
  }
  const { state } = controller.getSnapshot();
  const { areaId, objectiveId, stage } = state.progress;
  assert.equal(state.autopilot.phase, AUTOPILOT_PHASE.COMPLETED, `not finished in time: ${areaId}, ${objectiveId}, ${stage}, ${JSON.stringify(state.autopilot)}`);
  return state;
}

/** A controller that has just gone on into the chapter after the one a save has finished. */
export function enterNextChapter(save, more = {}) {
  const controller = newController(more);
  controller.importSave(save);
  controller.resume();
  controller.goToNextChapter();
  controller.advance(STEP_MS);
  return controller;
}

const STORY = new Set(["area.entered", "event.completed", "encounter.completed", "quest.started", "quest.completed"]);
/** What happens in the story, in order. */
export const storyLog = ({ entries }) =>
  entries.filter(({ event }) => STORY.has(event)).map(({ event, context }) => `${event}:${event === "area.entered" ? context.areaId : context.questId ?? context.eventId}`);

/** A player at the controls from a state on. */
export function createPlayerFrom(start) {
  let state = start;
  const said = [];
  const send = (...intents) => {
    const result = stepGame(state, { intents, autopilot: state.autopilot }, data);
    ({ state } = result);
    for (const { context } of result.events) if (context.hint) said.push(context.hint);
    return result.events;
  };
  const walk = (...points) => {
    for (const [x, y] of points) {
      const { areaId } = state.progress;
      for (let i = 0; i < 1500; i += 1) {
        const [dx, dy] = [x - state.player.x, y - state.player.y];
        if (Math.hypot(dx, dy) < 2 || state.progress.areaId !== areaId) break;
        send(createMoveIntent(dx / Math.hypot(dx, dy), dy / Math.hypot(dx, dy)));
      }
    }
  };
  // answer: what is said when someone asks for something.
  const interact = (answer = true) => {
    send(createInteractIntent());
    for (let i = 0; i < 12 && Object.values(state.events).some(({ status }) => status === "in_progress"); i += 1) send(createAdvanceDialogueIntent(), createAnswerIntent(answer));
  };
  return { send, walk, interact, said, get state() { return state; } };
}
/** As if everything up to an area had been done. */
export const standIn = (areaId, position, more) => (state) => ({ ...state, player: { ...state.player, ...position }, progress: { ...state.progress, areaId, enteredAreaId: areaId, ...more } });
