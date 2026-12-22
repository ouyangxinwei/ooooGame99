// 0038: the return village, epilogue and chapter result use real story rules.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deepFreeze } from "../../game/core/freeze.js";
import { createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { AUTOPILOT_PHASE, RULE_EVENT, STEP_MS } from "../../game/rules/constants.js";
import { createAdvanceDialogueIntent, createInteractIntent, createMoveIntent } from "../../game/rules/intents.js";
import { getActiveDialogue, isDecorShown, isResultStage } from "../../game/rules/queries.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { stepGame } from "../../game/rules/step.js";
import { validateSave } from "../../game/save/save-validation.js";
import { currentSave, createFakeStorage, createRecordingLogger, loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const fixture = (id) => currentSave(readFileSync(new URL(`../fixtures/saves/v2-ch01-${id}.json`, import.meta.url), "utf8"));
const cp09 = fixture("cp09");

function at(state, x, y) {
  return deepFreeze({ ...state, player: { ...state.player, x, y, moving: false } });
}
function step(state, intents = []) {
  return stepGame(state, { intents, autopilot: state.autopilot }, data);
}
function readDialogue(state, id) {
  for (let i = 0; i < 10 && state.events[id]?.status === "in_progress"; i += 1) {
    state = step(state, [createAdvanceDialogueIntent()]).state;
  }
  assert.equal(state.events[id]?.status, "completed");
  return state;
}

test("A06 reuses village geometry without inheriting opening objects, events, exits or checkpoints", () => {
  const a01 = data.areas["CH01-A01"];
  const a06 = data.areas["CH01-A06"];
  assert.deepEqual(a06.obstacles, a01.obstacles);
  assert.equal(a06.obstacles, a01.obstacles);
  assert.ok(!a06.markers.some((m) => a01.markers.some((n) => n.id === m.id)));
  assert.deepEqual(Object.values(data.interactables).filter((x) => x.areaId === a06.id).map((x) => x.eventId), ["CH01-E009", "CH01-E010", "CH01-E021"]);
  assert.deepEqual(Object.values(data.checkpoints).filter((x) => x.areaId === a06.id).map((x) => x.id), ["CH01-CP08", "CH01-CP09", "CH01-CP11"]);
  assert.deepEqual(Object.values(data.events).filter((x) => x.kind === "area_enter" && x.areaId === a06.id).map((x) => x.id), ["CH01-E008"]);
  const water = a06.decor.find((x) => x.kind === "water");
  const field = a06.decor.find((x) => x.kind === "recoveredfield");
  for (const item of [water, field]) {
    assert.equal(isDecorShown(item, {}), false);
    assert.equal(isDecorShown(item, cp09.state.flags), true);
  }
});

test("direction is rejected before the epilogue; only E010 completes the chapter and the quest", () => {
  let state = cp09.state;
  const rejected = step(at(state, 846, 122), [createInteractIntent()]);
  assert.equal(rejected.events[0].context.hint, "先和伊芙确认村里的情况。");
  assert.equal(rejected.events[0].context.reason, "precondition");
  assert.match(rejected.events[0].context.detail, /ch01_epilogue_talk_done/);
  assert.equal(rejected.state.flags.ch01_completed, undefined);

  state = step(at(state, 568, 350), [createInteractIntent()]).state;
  assert.equal(state.flags.ch01_epilogue_talk_done, undefined);
  state = readDialogue(state, "CH01-E009");
  assert.equal(state.flags.ch01_epilogue_talk_done, true);
  assert.equal(state.progress.quests["CH01-Q005"], "active");
  assert.equal(state.flags.ch01_completed, undefined);
  // The way out says what is still missing; the player only just left its trigger's edge.
  const early = step(at(state, 822, 29), [createMoveIntent(0, -1)]);
  assert.deepEqual(early.events.map((e) => [e.type, e.context.hint]), [[RULE_EVENT.EXIT_BLOCKED, "先看看路边的方向标记。"]]);
  state = step(at(state, 846, 122), [createInteractIntent()]).state;
  assert.equal(state.flags.ch01_completed, undefined);
  state = readDialogue(state, "CH01-E010");
  assert.equal(state.flags.ch01_completed, true);
  assert.equal(state.progress.quests["CH01-Q005"], "completed");
  assert.equal(state.progress.checkpointId, "CH01-CP11", "the finished chapter is saved in the same step");
  // Back at the start of the way: the finished chapter stays the save.
  assert.equal(step(at(state, 822, 70)).state.progress.checkpointId, "CH01-CP11");
  assert.equal(isResultStage(state, data), false);
  assert.equal(step(state, [createInteractIntent()]).events[0].context.cause, "review");
  state = step(at(state, 822, 20)).state;
  assert.equal(state.progress.stage, "chapter_complete");
  assert.equal(state.progress.chapterId, "CH01");
  assert.equal(isResultStage(state, data), true);
});

test("CP08 and CP09 saves match their bound plan steps and reject contradictory epilogue flags", () => {
  for (const [id, index] of [["cp08", 0], ["cp09", 1]]) {
    const save = fixture(id);
    assert.doesNotThrow(() => validateSave(save, data));
    assert.equal(save.state.autopilot.planId, "CH01-A06-PLAN");
    assert.equal(save.state.autopilot.stepIndex, index);
    assert.equal(save.state.events["CH01-E008"].status, "completed");
    assert.equal(save.state.events["CH01-E009"], undefined);
    assert.equal(save.state.progress.quests["CH01-Q005"], "active");
  }
  const invalid = fixture("cp09");
  invalid.state.events["CH01-E010"] = { status: "completed" };
  invalid.state.flags.ch01_completed = true;
  invalid.state.progress.quests["CH01-Q005"] = "completed";
  assert.throws(() => validateSave(invalid, data), /Story state is inconsistent/);
});

test("reimporting CP09 does not repeat the return event or start Q005 again", () => {
  const logger = createRecordingLogger();
  const controller = createController({
    data, checkpointId: "CH01-CP01", seed: data.config.defaultSeed,
    logger, saveStore: createSaveStore(createFakeStorage()),
  });
  const text = JSON.stringify(fixture("cp09"));
  for (let i = 0; i < 2; i += 1) assert.deepEqual(controller.importSave(text), { ok: true, persisted: true });
  for (let i = 0; controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED; i += 1) {
    assert.ok(i < 60 * 120, "restored epilogue did not finish");
    controller.advance(STEP_MS);
  }
  const completed = logger.entries.filter((e) => e.event === "event.completed").map((e) => e.context.eventId);
  assert.deepEqual(completed, ["CH01-E009", "CH01-E010"]);
  assert.ok(!logger.entries.some((e) => e.event === "quest.started" && e.context.questId === "CH01-Q005"));
  assert.equal(controller.getSnapshot().state.progress.stage, "chapter_complete");
});

// 0176: the epilogue with what the player saw on the way.
function readEpilogue(seen) {
  const events = Object.fromEntries(Object.entries(cp09.state.events).filter(([id]) => !["CH01-E011", "CH01-E013", "CH01-E014", "CH01-E017", "CH01-E021"].includes(id)));
  for (const id of seen) events[id] = { status: "completed" };
  let state = step(at({ ...cp09.state, events }, 568, 350), [createInteractIntent()]).state;
  const lines = [];
  for (let line = getActiveDialogue(state, data); line; line = getActiveDialogue(state, data)) {
    assert.equal(line.lineIndex, lines.length);
    lines.push(`${line.speaker}：${line.text}`);
    assert.ok(lines.length <= line.lineCount);
    state = step(state, [createAdvanceDialogueIntent()]).state;
  }
  assert.deepEqual(state.events["CH01-E009"], { status: "completed" }, "nothing of the choice stays");
  assert.equal(state.flags.ch01_epilogue_talk_done, true);
  return lines;
}
const linesOf = (id) => data.dialogues[id].lines.map(({ speaker, text }) => `${speaker}：${text}`);

test("Eve takes up what the player saw: of each group the first, before Lan's answer", () => {
  const usual = linesOf("CH01-DLG-002");
  const talk = (...ids) => [...usual.slice(0, 2), ...ids.flatMap(linesOf), ...usual.slice(2)];
  assert.deepEqual(readEpilogue([]), usual, "nothing seen: as before");
  const cases = [
    [["CH01-E011"], ["CH01-DLG-005"]],
    [["CH01-E013"], ["CH01-DLG-004"]],
    [["CH01-E017"], ["CH01-DLG-003"]],
    [["CH01-E014"], ["CH01-DLG-006"]],
    [["CH01-E021"], ["CH01-DLG-007"]],
    [["CH01-E011", "CH01-E013"], ["CH01-DLG-004"]],
    [["CH01-E011", "CH01-E021"], ["CH01-DLG-005", "CH01-DLG-007"]],
    [["CH01-E011", "CH01-E013", "CH01-E014", "CH01-E017", "CH01-E021"], ["CH01-DLG-003", "CH01-DLG-006"]],
  ];
  for (const [seen, expected] of cases) assert.deepEqual(readEpilogue(seen), talk(...expected), seen.join());
});

test("replies with an unknown event or dialogue, or a wrong place, are reported", () => {
  for (const [change, message] of [
    [(c) => { c.events["CH01-E009"].replies.groups[0][0].eventId = "nope"; }, /reply nope/],
    [(c) => { c.events["CH01-E009"].replies.groups[1][0].dialogueId = "nope"; }, /-> nope is missing/],
    [(c) => { c.events["CH01-E009"].replies.afterLine = 5; }, /afterLine/],
    [(c) => { delete c.events["CH01-E009"].replies.groups; }, /need groups/],
    [(c) => { c.events["CH01-E009"].replies.groups = c.events["CH01-E009"].replies.groups.flat(); }, /need groups/],
  ]) assert.throws(() => validateGameData(withChanges(change)), (error) => message.test(error.context.problems.join("\n")));
});
