// 0194: from the end of chapter 2 into chapter 3, and chapter 3's demo from there.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { STEP_MS } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { getOpenCommissions } from "../../game/rules/commissions.js";
import { getNextChapter } from "../../game/rules/queries.js";
import { createRecordingLogger, withChanges } from "../fixtures/game-data.js";
import { createPlayerFrom, data, enterNextChapter, newController, runToEnd, storyLog } from "../fixtures/playthrough.js";

const saves = (name) => JSON.parse(readFileSync(new URL(`../fixtures/saves/${name}.json`, import.meta.url), "utf8")).map((save) => JSON.stringify(save));
/** In front of the open way at the end of chapter 2, saved long before chapter 3. */
const OLD_END = saves("v4-ch02-0.1.70").at(-1);
const enterChapterThree = (logger = createRecordingLogger()) => enterNextChapter(OLD_END, { logger });
const createPlayer = (change = (state) => state) => createPlayerFrom(change(enterChapterThree().getSnapshot().state));

test("chapter 2 ends as before; going on from its old saves keeps what the player has and saves at once", () => {
  const controller = newController();
  assert.equal(controller.importSave(OLD_END).ok, true);
  controller.resume();
  const end = runToEnd(controller);
  assert.equal(end.progress.stage, "ch02_complete", "never on its own");
  assert.equal(getNextChapter(end, data), "CH03");
  controller.pause();
  assert.equal(controller.goToNextChapter(), true, "also from the pause menu");
  controller.advance(STEP_MS);
  const { state, save } = controller.getSnapshot();
  assert.deepEqual([state.progress.chapterId, state.progress.areaId, state.progress.stage, state.progress.objectiveId, save.checkpointId], ["CH03", "CH03-A01", "ch03_gallery", "CH03-OBJ-GALLERY", "CH03-CP01"]);
  assert.equal(state.progress.quests["CH03-Q001"], "active");
  for (const key of ["build", "items"]) assert.deepEqual(state.player[key], end.player[key], key);
  assert.equal(newController().importSave(controller.exportSave().text).ok, true);
});

test("a commission of chapter 2 that was not finished is over in chapter 3", () => {
  const open = (stage) => getOpenCommissions({ progress: { stage, quests: { "CH02-Q004": "active" } }, events: {} }, data).length;
  assert.deepEqual([open("ch02_hall"), open("ch02_complete"), open("ch03_gallery")], [1, 0, 0]);
});

const ORDER = [
  "quest.started:CH03-Q001",
  "area.entered:CH03-A01",
  "event.completed:CH03-E001",
  "event.completed:CH03-E002",
  "encounter.completed:CH03-E003",
  "event.completed:CH03-E003",
];
const LAST = { areaId: "CH03-A01", stage: "ch03_gallery", objectiveId: "CH03-OBJ-GALLERY", checkpoints: ["CH03-CP01"] };

test("the demo goes through chapter 3, and every save on its way plays on to the same end", () => {
  const logger = createRecordingLogger();
  const controller = enterChapterThree(logger);
  const kept = new Map();
  let counted = 0;
  const keep = ({ autoSaveCount }) => {
    if (autoSaveCount !== counted) kept.set(controller.exportSave().text, JSON.parse(controller.exportSave().text).checkpointId);
    counted = autoSaveCount;
  };
  keep(controller.getSnapshot());
  const end = runToEnd(controller, keep);
  assert.deepEqual([...kept.values()], LAST.checkpoints);
  assert.deepEqual(storyLog(logger), ORDER, "what happens, in this order");
  assert.deepEqual([end.progress.areaId, end.progress.stage, end.progress.objectiveId], [LAST.areaId, LAST.stage, LAST.objectiveId]);
  for (const [text, id] of kept) {
    const again = newController();
    assert.deepEqual(again.importSave(text), { ok: true, persisted: true }, id);
    again.resume();
    const other = runToEnd(again);
    assert.deepEqual([other.progress, other.flags, other.events], [end.progress, end.flags, end.events], id);
  }
});

test("the way to the guard is closed until the branch was looked at, and says so once each time", () => {
  const player = createPlayer();
  player.walk([465, 280]);
  assert.ok(player.state.player.x < 470);
  assert.deepEqual(player.said, ["先和维恩看看那条被封的支路。"]);
  player.walk([400, 280], [465, 280]);
  assert.equal(player.said.length, 2);
  player.walk([312, 280], [312, 110]);
  player.interact();
  player.walk([312, 280], [560, 280]);
  assert.equal(player.state.world.encounter?.id, "CH03-ENC-GALLERY");
  assert.deepEqual(player.said.slice(2), ["它举着盾，正面打不进去。绕到旁边去。"], "nothing more in the open way");
});

test("nobody gets round the guard: along the walls the fight starts too, and its doors hold", () => {
  const seen = (state) => ({ ...state, player: { ...state.player, x: 500, y: 280 }, flags: { ...state.flags, ch03_sealed_branch_seen: true } });
  for (const y of [68, 472]) {
    const player = createPlayer(seen);
    player.walk([500, y], [560, y]);
    assert.equal(player.state.world.encounter?.id, "CH03-ENC-GALLERY", `along y ${y}`);
  }
  // The guard hits nobody here, so that the door can be reached with it still standing.
  const player = createPlayer((state) => ({ ...seen(state), player: { ...state.player, x: 860, y: 280, hp: 99 } }));
  player.walk([940, 280]);
  assert.ok(player.state.player.x < 910);
  assert.ok(player.said.includes("举盾的守卫还挡在前面。"));
  const west = createPlayer();
  west.walk([0, 280]);
  assert.equal(west.state.progress.areaId, "CH03-A01", "no way back to chapter 2");
});

test("with a commission unfinished the next chapter is offered only once this one is over", () => {
  const end = enterNextChapterState();
  assert.equal(getNextChapter(end("ch02_hall", "active"), data), null);
  assert.equal(getNextChapter(end("ch02_hall", "completed"), data), "CH03");
  assert.equal(getNextChapter(end("ch02_complete", "active"), data), "CH03");
});

/** Chapter 2 with its last gate open, before or after it was walked through. */
function enterNextChapterState() {
  const controller = newController();
  controller.importSave(OLD_END);
  controller.resume();
  const state = runToEnd(controller);
  return (stage, status) => ({ ...state, progress: { ...state.progress, stage, quests: { ...state.progress.quests, "CH02-Q004": status } } });
}

test("the end of what is made so far says so", () => {
  const player = createPlayer((state) => ({ ...state, player: { ...state.player, x: 926, y: 280 }, flags: { ...state.flags, ch03_sealed_branch_seen: true, ch03_gallery_fight_done: true } }));
  player.interact();
  assert.match(player.said.at(-1), /第三章做到这里/);
});

test("the check finds a closed way that nothing opens, or that says nothing", () => {
  const broken = (change) => () => validateGameData(withChanges((copy) => change(copy.areas["CH03-A01"].closedWays[0])));
  assert.throws(broken((way) => { way.flag = "ch03_gallery_fight_dnoe"; }), /nothing opens with flag/);
  assert.throws(broken((way) => { way.text = " "; }), /has no text/);
  assert.throws(broken((way) => { way.trigger.w = 0; }), /trigger must be a non-empty rect/);
});
