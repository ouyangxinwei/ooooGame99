// 0202: reading a finished clue once more changes nothing about what has happened.
import assert from "node:assert/strict";
import test from "node:test";
import { getOpenCommissions } from "../../game/rules/commissions.js";
import { isEventDone } from "../../game/rules/event-status.js";
import { createCarriedSkillIntent, createInteractIntent, createMoveIntent } from "../../game/rules/intents.js";
import { isPickupThere } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { SKILL_ACTIONS } from "../../game/rules/skill-effects.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();

test("an event is done once completed, also while it is read again, and not before", () => {
  assert.deepEqual([undefined, { status: "in_progress" }, { status: "completed" }, { status: "in_progress", review: true }].map(isEventDone), [false, false, true, true]);
});

test("a thing that was taken stays away while the place is looked at again", () => {
  let looked = 0;
  for (const area of Object.values(data.areas)) {
    for (const thing of area.pickups ?? []) {
      const target = Object.values(data.interactables).find(({ eventId }) => eventId === thing.eventId);
      const marker = area.markers.find(({ id }) => id === target.markerId);
      const start = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
      const state = {
        ...start,
        progress: { ...start.progress, areaId: area.id, enteredAreaId: area.id },
        player: { ...start.player, x: marker.x, y: marker.y },
        events: { ...start.events, [thing.eventId]: { status: "completed" } },
      };
      const again = stepGame(state, { intents: [createInteractIntent()], autopilot: state.autopilot }, data).state;
      if (again.events[thing.eventId].review !== true) continue;
      assert.equal(isPickupThere(thing, again), false, thing.id);
      looked += 1;
    }
  }
  assert.ok(looked >= 3, `${looked} things`);
});

test("a commission does not go back a step while one of its finds is read again", () => {
  const { id, commission } = Object.values(data.quests).find((quest) => quest.commission);
  const [first, second] = commission.steps;
  const step = (entry) => getOpenCommissions({ progress: { quests: { [id]: "active" } }, events: { [first.eventId]: entry } }, data)[0].step;
  assert.equal(step(undefined), first.label);
  assert.equal(step({ status: "completed" }), second.label);
  assert.equal(step({ status: "in_progress", review: true }), second.label);
});

test("a dash without a direction goes where the player looks, never to nowhere", () => {
  const dash = Object.values(data.skills).find(({ action }) => action === "dash");
  const entry = data.skillTree.flatMap(({ entries }) => entries).find(({ id }) => id === dash.id);
  assert.ok(entry && SKILL_ACTIONS.dash);
  const start = createInitialState({ data, checkpointId: "CH01-CP04", seed: 1 });
  let state = { ...start, player: { ...start.player, x: 300, y: 300, facing: "east", build: { ...start.player.build, level: 6, learnedSkills: [dash.id], carriedSkillId: dash.id } } };
  for (let i = 0; i < 5; i += 1) state = stepGame(state, { intents: [], autopilot: state.autopilot }, data).state;
  assert.ok(state.world.encounter, "a fight is needed for a skill");
  const before = state.player.x;
  for (let i = 0; i < 8; i += 1) state = stepGame(state, { intents: i === 0 ? [createMoveIntent(0, 0), createCarriedSkillIntent()] : [], autopilot: state.autopilot }, data).state;
  assert.ok(state.player.x > before + 5, `x ${state.player.x}`);
});
