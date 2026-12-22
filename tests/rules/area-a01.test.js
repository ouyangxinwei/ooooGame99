// 0177: the optional sights of the village.
import test from "node:test";
import assert from "node:assert/strict";
import { deepFreeze } from "../../game/core/freeze.js";
import { createAdvanceDialogueIntent, createInteractIntent } from "../../game/rules/intents.js";
import { getActiveDialogue, getInteractionPrompt } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const step = (state, intents) => stepGame(state, { intents, autopilot: state.autopilot }, data).state;
const settled = (() => {
  const start = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
  return step(start, []);
})();
const at = (state, x, y) => deepFreeze({ ...state, player: { ...state.player, x, y, moving: false } });
const SIGHTS = [
  { name: "村口的井", eventId: "CH01-E022", dialogueId: "CH01-CLUE-010", x: 262, y: 186 },
  { name: "枯菜地", eventId: "CH01-E023", dialogueId: "CH01-CLUE-011", x: 712, y: 326 },
];

function look(state, { x, y, eventId, dialogueId }) {
  let next = step(at(state, x, y), [createInteractIntent()]);
  assert.equal(getActiveDialogue(next, data)?.dialogueId, dialogueId);
  next = step(next, [createAdvanceDialogueIntent()]);
  assert.deepEqual(next.events[eventId], { status: "completed" });
  return next;
}

test("both sights can be seen before and after the talk with Eve, again and again, and change nothing else", () => {
  let talked = step(at(settled, 512, 350), [createInteractIntent()]);
  while (getActiveDialogue(talked, data)) talked = step(talked, [createAdvanceDialogueIntent()]);
  assert.equal(talked.flags.ch01_investigation_started, true);
  for (const before of [settled, talked]) {
    for (const sight of SIGHTS) {
      const prompt = getInteractionPrompt(at(before, sight.x, sight.y), data);
      assert.deepEqual([prompt.name, prompt.kind], [sight.name, "observable"]);
      const after = look(before, sight);
      assert.deepEqual([after.flags, after.progress, after.playerBuild ?? null], [before.flags, before.progress, before.playerBuild ?? null]);
      assert.deepEqual(after.player, at(before, sight.x, sight.y).player, "no thing and no experience");
      assert.equal(getInteractionPrompt(after, data).kind, "review");
      look(after, sight);
    }
  }
});

test("beside Eve the talk comes first", () => {
  for (const [x, y] of [[512, 350], [572, 350], [540, 366]]) assert.equal(getInteractionPrompt(at(settled, x, y), data)?.name, "伊芙");
});
