// 0209: the village after the choice, its two ends, and the end of the whole story.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createAdvanceDialogueIntent, createChooseIntent, createInteractIntent } from "../../game/rules/intents.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { getActiveDialogue, getInteractionPrompt, getNextChapter, getObjective, isDecorShown, isResultStage } from "../../game/rules/queries.js";
import { withPuzzleFlags } from "../../game/rules/puzzles.js";
import { drawObstacleBlock } from "../../game/render/greybox-layer.js";
import { createStoryOverlay } from "../../game/ui/story-overlay.js";
import { createFakeDocument } from "../fixtures/fake-dom.js";
import { withChanges } from "../fixtures/game-data.js";
import { createPlayerFrom, data, newController, runToEnd } from "../fixtures/playthrough.js";

const STEP = 1000 / 60;
const OLD_SAVE = JSON.stringify(JSON.parse(readFileSync(new URL("../fixtures/saves/v4-ch04-0.1.83.json", import.meta.url), "utf8")).at(-1));
const load = (text, more = {}) => {
  const controller = newController(more);
  assert.equal(controller.importSave(text).ok, true);
  return controller;
};
/** The save at the place where the waters meet, from the demo. */
const ARRIVED = (() => {
  const controller = load(OLD_SAVE);
  controller.resume();
  for (let i = 0; i < 40000 && controller.getSnapshot().save?.checkpointId !== "CH04-CP08"; i += 1) controller.advance(STEP);
  return controller.exportSave().text;
})();
const SIDES = {
  link: { table: [200, 300], id: "CH04-A06-LINK", end: "CH04-OBJ-END-LINK", ended: "各地的水，慢慢地连在了一起。全作完。" },
  apart: { table: [760, 300], id: "CH04-A06-APART", end: "CH04-OBJ-END-APART", ended: "各地的水，慢慢地回到了自己的路上。全作完。" },
};
/** Someone who has just come home after this choice; change is made to the state before it. */
function comeHome(side, change = (state) => state) {
  const player = createPlayerFrom(change(load(ARRIVED).getSnapshot().state));
  const { table, id } = SIDES[side];
  player.walk([450, 360]);
  player.interact();
  player.walk([table[0], 360], table);
  player.interact();
  player.send(createChooseIntent(id));
  player.interact();
  assert.deepEqual([player.state.progress.areaId, player.state.progress.objectiveId], ["CH04-A07", "CH04-OBJ-HOME"]);
  return player;
}
/** What is said, from the start to the end of the talk with the thing in reach. */
function hear(player, targetId) {
  assert.equal(getInteractionPrompt(player.state, data)?.targetId, targetId);
  const lines = [];
  player.send(createInteractIntent());
  for (let said = getActiveDialogue(player.state, data); said; said = getActiveDialogue(player.state, data)) {
    lines.push(said.text);
    player.send(createAdvanceDialogueIntent());
  }
  return lines;
}
const linesOf = (...ids) => ids.flatMap((id) => data.dialogues[`CH04-${id}`].lines.map(({ text }) => text));
const WAY = [[822, 160], [785, 160], [785, 205], [712, 205]];
const PLACES = { STONEBAY: [[712, 262]], LETTER: [[712, 326], [640, 350], [470, 350]], VILLAGER: [[414, 350]], GAUGE: [[600, 350], [612, 362]], RESERVOIR: [[414, 350], [414, 470], [466, 480]], EVE: [[568, 350]] };

test("both ends by the demo: each side ends with its own words, and the save from before leads to the other", () => {
  for (const [autopilotRoute, side] of [["main", "link"], ["full", "apart"]]) {
    const controller = load(ARRIVED, { autopilotRoute });
    controller.resume();
    const end = runToEnd(controller);
    assert.deepEqual([end.progress.areaId, end.progress.stage, end.progress.objectiveId, end.progress.quests["CH04-Q004"], end.flags.ch04_completed], ["CH04-A07", "ch04_complete", SIDES[side].end, "completed", true], autopilotRoute);
    assert.ok(getObjective(end, data).label.startsWith(SIDES[side].ended));
    assert.equal(controller.getSnapshot().save.checkpointId, "CH04-CP08");
    assert.equal(load(controller.exportSave().text).getSnapshot().state.progress.areaId, "CH04-A06");
  }
});

test("the village of each side: its own things, people and words, all within reach", () => {
  const own = { link: ["GAUGE", "LEARNER-A", "LEARNER-B"], apart: ["RESERVOIR", "WATCHER-A", "WATCHER-B"] };
  const words = {
    link: { LETTER: ["DLG-024"], VILLAGER: ["DLG-026"], GAUGE: ["CLUE-014"], EVE: ["DLG-011"] },
    apart: { LETTER: ["DLG-025"], VILLAGER: ["DLG-027"], RESERVOIR: ["CLUE-016"], EVE: ["DLG-012"] },
  };
  for (const side of ["link", "apart"]) {
    const player = comeHome(side);
    const shown = data.areas["CH04-A07"].markers.filter((marker) => isDecorShown(marker, player.state.flags)).map(({ id }) => id.replace("CH04-A07-", ""));
    assert.deepEqual(shown.filter((id) => [...own.link, ...own.apart, "STONEBAY"].includes(id)), own[side]);
    player.walk(...WAY);
    for (const [name, ids] of Object.entries(words[side])) {
      if (name === "EVE" && side === "apart") player.walk([414, 470], [414, 350]);
      player.walk(...PLACES[name]);
      assert.deepEqual(hear(player, `CH04-A07-${name}`), linesOf(...ids), `${side} ${name}`);
    }
    assert.equal(player.state.progress.stage, "ch04_complete");
    // The game goes on: she can be talked to again, and the end stays.
    assert.deepEqual(hear(player, "CH04-A07-EVE"), linesOf(...words[side].EVE));
    player.walk(...PLACES.LETTER.slice(1));
    assert.deepEqual([isResultStage(player.state, data), player.state.progress.objectiveId, getNextChapter(player.state, data)], [true, SIDES[side].end, null]);
  }
});

test("the basin is in the way only where it was dug", () => {
  const area = data.areas["CH04-A07"];
  const blocked = (flags) => isBodyBlocked(550, 490, data.config.playerHalfSize, area, flags);
  assert.deepEqual([blocked({ ch04_ending_apart: true }), blocked({ ch04_ending_link: true })], [true, false]);
  // It is drawn just as rarely: without the picture nothing stands where the player can walk.
  const basin = area.obstacles.find(({ id }) => id === "reservoir");
  for (const open of [true, false]) {
    let drawn = 0;
    drawObstacleBlock({ fillRect() { drawn += 1; }, strokeRect() {} }, basin, open, Number(open));
    assert.equal(drawn, open ? 0 : 1);
  }
  // And there is a way round it.
  const player = comeHome("apart");
  player.walk(...WAY, [712, 326], [640, 350], ...PLACES.RESERVOIR.slice(0, 2), [466, 465], [612, 465], [612, 500]);
  assert.ok(Math.hypot(player.state.player.x - 612, player.state.player.y - 500) < 3);
});

test("a link paused in chapter 3 is open again: one more line at the gauge, only then", () => {
  const paused = (state) => {
    const puzzles = { ...state.puzzles, "puzzle.ch03-link": { ...state.puzzles["puzzle.ch03-link"], link: 1 } };
    return { ...state, puzzles, flags: withPuzzleFlags(state.flags, puzzles, data, "CH04") };
  };
  for (const [change, ids] of [[paused, ["CLUE-014", "CLUE-015"]], [undefined, ["CLUE-014"]]]) {
    const player = comeHome("link", change);
    player.walk(...WAY, [712, 326], [640, 350], ...PLACES.GAUGE);
    assert.deepEqual(hear(player, "CH04-A07-GAUGE"), linesOf(...ids));
  }
});

test("whoever put the name back finds someone from Stone Bay, on both sides", () => {
  const thanked = (state) => ({ ...state, flags: { ...state.flags, ch04_commission_taken: true, ch04_name_carved: true, ch04_commission_thanked: true } });
  for (const side of ["link", "apart"]) {
    const player = comeHome(side, thanked);
    player.walk(...WAY, ...PLACES.STONEBAY);
    assert.deepEqual(hear(player, "CH04-A07-STONEBAY"), linesOf("DLG-028"));
  }
});

test("the end is said in the text box, with the way back to the choice and no further chapter", () => {
  const player = comeHome("apart");
  player.walk(...WAY, [712, 326], ...PLACES.EVE);
  player.interact();
  const doc = createFakeDocument();
  const host = doc.createElement("div");
  const overlay = createStoryOverlay(host, data, {});
  overlay.update({ state: player.state, runStatus: "running", controlMode: "manual" });
  assert.equal(host.hidden, false);
  assert.ok(host.textContent.includes(`${SIDES.apart.ended}从“继续游戏”可以回到选择之前。`));
  assert.ok(!host.textContent.includes("继续第"));
});

test("the check finds an end that cannot be told, and a reply that waits for nothing", () => {
  const exitOf = (c) => c.areas["CH04-A07"].exits[0];
  const cases = [
    [(c) => { exitOf(c).onReach.objectiveVariants[0].objectiveId = "nowhere"; }, /objective variant ch04_ending_apart -> nowhere is missing/],
    [(c) => { exitOf(c).onReach.objectiveVariants[0].flag = "ch04_completed"; }, /objective variant ch04_completed is not set by a choice/],
    [(c) => { delete c.stageInfo.ch04_complete.result; }, /CH04-A07-END: needs an event of its area, a stage with another place or a result/],
    [(c) => { c.events["CH04-E035"].replies.groups[0][0].eventId = "CH04-E017"; }, /reply CH04-E017 -> CH04-CLUE-015 is missing/],
    [(c) => { c.events["CH04-E035"].replies.groups[0][0].flag = "nothing"; }, /reply nothing -> CH04-CLUE-015 is missing/],
  ];
  for (const [change, expected] of cases) assert.throws(() => validateGameData(withChanges(change)), expected);
});
