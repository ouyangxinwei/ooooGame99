// 0203: from the end of chapter 3 into chapter 4, and chapter 4's demo from there.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { STEP_MS } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { getOpenCommissions } from "../../game/rules/commissions.js";
import { getActiveDialogue, getNextChapter } from "../../game/rules/queries.js";
import { createInteractIntent } from "../../game/rules/intents.js";
import { getShopInReach } from "../../game/rules/shops.js";
import { createRecordingLogger, withChanges } from "../fixtures/game-data.js";
import { createPlayerFrom, data, enterNextChapter, newController, runToEnd, standIn, storyLog } from "../fixtures/playthrough.js";

/** Every save of chapter 3's demo, written by the version before chapter 4. */
const OLD_SAVES = JSON.parse(readFileSync(new URL("../fixtures/saves/v4-ch03-0.1.80.json", import.meta.url), "utf8")).map((save) => JSON.stringify(save));
const enterChapterFour = (logger = createRecordingLogger()) => enterNextChapter(OLD_SAVES.at(-1), { logger });
const createPlayer = (change = (state) => state) => createPlayerFrom(change(enterChapterFour().getSnapshot().state));
const withFlags = (state, ...flags) => ({ ...state, flags: { ...state.flags, ...Object.fromEntries(flags.map((flag) => [flag, true])) } });

test("chapter 3 ends as before from each of its old saves; going on keeps what the player has and saves at once", () => {
  for (const old of OLD_SAVES) {
    const controller = newController();
    assert.equal(controller.importSave(old).ok, true);
    controller.resume();
    const end = runToEnd(controller);
    assert.equal(end.progress.stage, "ch03_complete", "never on its own");
    assert.equal(getNextChapter(end, data), "CH04");
    assert.equal(controller.goToNextChapter(), true);
    controller.advance(STEP_MS);
    const { state, save } = controller.getSnapshot();
    assert.deepEqual([state.progress.chapterId, state.progress.areaId, state.progress.stage, state.progress.objectiveId, save.checkpointId], ["CH04", "CH04-A01", "ch04_outskirts", "CH04-OBJ-OUTSKIRTS", "CH04-CP01"]);
    assert.equal(state.progress.quests["CH04-Q001"], "active");
    for (const key of ["build", "items"]) assert.deepEqual(state.player[key], end.player[key], key);
    assert.equal(newController().importSave(controller.exportSave().text).ok, true);
  }
});

test("a commission of chapter 3 that was not finished is over in chapter 4", () => {
  const open = (stage) => getOpenCommissions({ progress: { stage, quests: { "CH03-Q005": "active" } }, events: {} }, data).length;
  assert.deepEqual([open("ch03_second"), open("ch03_complete"), open("ch04_outskirts")], [1, 0, 0]);
});

const ORDER = [
  "quest.started:CH04-Q001",
  "area.entered:CH04-A01",
  "event.completed:CH04-E001",
  "encounter.completed:CH04-E002",
  "event.completed:CH04-E002",
  "event.completed:CH04-E003",
  "area.entered:CH04-A02",
  "event.completed:CH04-E004",
];
const LAST = { areaId: "CH04-A02", stage: "ch04_camp", objectiveId: "CH04-OBJ-UPKEEP", checkpoints: ["CH04-CP01", "CH04-CP02"] };

test("the demo goes through chapter 4 as far as it is made, and every save on its way plays on to the same end", () => {
  const logger = createRecordingLogger();
  const controller = enterChapterFour(logger);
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

test("the outskirts by hand: the wall waits for the fight, the way on for both, and each says what comes first", () => {
  const player = createPlayer();
  player.walk([250, 172]);
  player.interact();
  assert.deepEqual([player.said, player.state.flags.ch04_wall_seen], [["敌人还在附近，先别分心。"], undefined]);
  player.walk([0, 300]);
  assert.equal(player.state.progress.areaId, "CH04-A01", "no way back to chapter 3");
  // Along both walls the fight starts too.
  for (const y of [140, 470]) {
    const other = createPlayer((state) => ({ ...state, player: { ...state.player, x: 350, y } }));
    other.walk([400, y]);
    assert.equal(other.state.world.encounter?.id, "CH04-ENC-OUTSKIRTS", `along y ${y}`);
  }
  const during = createPlayer((state) => ({ ...state, player: { ...state.player, x: 860, y: 300, hp: 99 } }));
  during.walk([940, 300]);
  assert.ok(during.state.player.x < 910);
  assert.deepEqual(during.said, ["一个要冲，一个要扑。先看清楚往哪边躲。", "路还被挡着。"]);
  const after = createPlayer((state) => ({ ...withFlags(state, "ch04_outskirts_fight_done"), events: { ...state.events, "CH04-E002": { status: "completed" } }, player: { ...state.player, x: 860, y: 300 } }));
  after.walk([940, 300]);
  assert.ok(after.state.player.x < 910);
  after.walk([300, 300], [250, 172]);
  after.interact();
  assert.deepEqual([after.state.flags.ch04_wall_seen, after.state.progress.objectiveId], [true, "CH04-OBJ-CAMP"]);
  after.walk([300, 300], [946, 300]);
  assert.deepEqual([after.said, after.state.progress.areaId, after.state.progress.stage], [["先和维恩看看石壁。"], "CH04-A02", "ch04_camp"]);
});

test("the camp in every order: only those who wait open the way on, and everybody else can be asked before or after", () => {
  const AT = { WAITING: [516, 280], REPAIRER: [680, 280], MERCHANT: [330, 366], LETTER: [396, 382] };
  const TALKS = { WAITING: "CH04-DLG-002", REPAIRER: "CH04-DLG-019", MERCHANT: "CH04-DLG-018", LETTER: "CH04-DLG-017" };
  const orders = (names) => (names.length === 0 ? [[]] : names.flatMap((name) => orders(names.filter((other) => other !== name)).map((rest) => [name, ...rest])));
  for (const order of orders(Object.keys(AT))) {
    const player = createPlayer((state) => standIn("CH04-A02", { x: 50, y: 300 }, { stage: "ch04_camp", objectiveId: "CH04-OBJ-CAMP" })({ ...withFlags(state, "ch04_outskirts_fight_done", "ch04_wall_seen"), events: { ...state.events, "CH04-E002": { status: "completed" } } }));
    for (const name of order) {
      const wasOpen = player.state.flags.ch04_waiting_talked === true;
      player.walk([500, 300], [890, 300]);
      assert.equal(player.said.includes("先和等水的人谈谈。"), !wasOpen, order.join());
      player.said.length = 0;
      player.walk([500, 300], AT[name]);
      player.send(createInteractIntent());
      assert.equal(getActiveDialogue(player.state, data)?.dialogueId ?? Object.values(player.state.events).find(({ status }) => status === "in_progress")?.dialogueId, TALKS[name]);
      player.interact();
    }
    assert.deepEqual([player.state.flags.ch04_waiting_talked, player.state.progress.objectiveId], [true, "CH04-OBJ-UPKEEP"]);
    player.walk([330, 366]);
    assert.equal(getShopInReach({ story: player.state, world: player.state.world, player: player.state.player }, data)?.id, "shop.quarter");
    player.walk([500, 300], [930, 300]);
    player.interact();
    assert.deepEqual(player.said, ["第四章做到这里。前面的路会在以后的版本里打开。"]);
    // Back to the wall and here again: nothing is lost or asked twice.
    player.walk([10, 300]);
    assert.deepEqual([player.state.progress.areaId, player.state.progress.stage, player.state.world.encounter ?? null], ["CH04-A01", "ch04_camp", null]);
    player.walk([800, 300], [500, 300], [946, 300]);
    assert.deepEqual([player.state.progress.areaId, player.state.progress.objectiveId], ["CH04-A02", "CH04-OBJ-UPKEEP"]);
  }
});

test("the check finds what comes before a closed way without its flag or its words", () => {
  const check = (first) => validateGameData(withChanges((copy) => { copy.areas["CH04-A01"].closedWays[0].first = first; }));
  const found = (first) => { try { return (check(first) ?? []).join("\n"); } catch (error) { return `${error.message} ${JSON.stringify(error.context ?? {})}`; } };
  assert.match(found([{ flag: "ch04_none", text: "x" }]), /flag ch04_none is missing/);
  assert.match(found([{ flag: "ch04_outskirts_fight_done", text: " " }]), /has no text/);
  assert.match(found([{ flag: "ch04_wall_seen", text: "x" }]), /ch04_wall_seen is missing, or the way's own/);
});
