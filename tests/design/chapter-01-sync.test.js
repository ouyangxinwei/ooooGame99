import test from "node:test";
import assert from "node:assert/strict";
import { loadGameData, withChanges } from "../fixtures/game-data.js";
import * as sync from "./chapter-01-sync.js";

// 0163: chapter 1 of the design and the game data must say the same. When one of these fails, decide which
// side is right by the collaboration standard section 4, then change the other side in the same commit.
const design = sync.readDesign();
const all = loadGameData();
const data = sync.ofChapter(all, "CH01");
const CHECKS = {
  "dialogue and observation lines": sync.checkDialogues,
  objectives: sync.checkObjectives,
  "item descriptions": sync.checkItems,
  "names and hints in the scenes": sync.checkSceneTexts,
  "the hints for the diversion puzzle": sync.checkPuzzleHints,
  "quests, events and flags": sync.checkRegistry,
  "event rewards": sync.checkRewards,
  checkpoints: sync.checkCheckpoints,
  "weapons, skills, equipment, levels and shop": sync.checkBuild,
};

for (const [name, check] of Object.entries(CHECKS)) {
  test(`design and game agree on ${name}`, () => assert.deepEqual(check(design, data), []));
}

// 0186: the same for the later chapters, whose files mark what the game does not have yet.
for (const number of ["02", "03", "04"]) for (const [name, check] of Object.entries({ "dialogue and observation lines": sync.checkDialogues, objectives: sync.checkObjectives, "names and hints in the scenes": sync.checkSceneTexts, "quests, events and flags": sync.checkRegistry, "rewards, checkpoints and puzzle hints": sync.checkLaterChapter })) {
  test(`chapter ${Number(number)}: design and game agree on ${name}`, () => assert.deepEqual(check(sync.readDesign(number), sync.ofChapter(all, `CH${number}`)), []));
}

test("a change on one side only is reported", () => {
  const changed = sync.ofChapter(withChanges((copy) => {
    copy.dialogues["CH01-CLUE-001"].lines[0].text = "改过";
    copy.objectives["CH01-OBJ-TALK-EVE"].label = "改过";
    copy.items["item.coin"].description = "改过";
    copy.areas["CH01-A01"].markers[0].label = "没写进设计的名称";
    delete copy.quests["CH01-Q005"];
    copy.flags.ch01_new = { id: "ch01_new", label: "" };
    copy.rewards["CH01-E011"].items["item.herb-pouch"] = 2;
    copy.checkpoints["CH01-CP02"].name = "改过";
    copy.skills["skill.pole-shove"].staminaCost = 9;
    copy.equipment["equipment.tooth-charm"].modifiers.maxHp = 2;
    copy.puzzleHints["hints.ch01-diversion"].lines[1] = "改过";
    copy.shops["shop.village"].stock["item.herb-pouch"] = 9;
  }), "CH01");
  const count = (check) => check(design, changed).length;
  assert.equal(count(sync.checkDialogues), 1);
  assert.equal(count(sync.checkObjectives), 1);
  assert.equal(count(sync.checkItems), 1);
  assert.equal(count(sync.checkSceneTexts), 1);
  assert.equal(count(sync.checkPuzzleHints), 1);
  assert.equal(count(sync.checkRegistry), 2);
  assert.equal(count(sync.checkRewards), 1);
  assert.equal(count(sync.checkCheckpoints), 1);
  assert.equal(count(sync.checkBuild), 3);
});

test("a planned row may be missing, but must lose its mark once the game has it", () => {
  const planned = { ...design, registry: design.registry.replace("| CH01-E021 |", "| CH01-E099 | 例子（未实现） | | | |\n| CH01-E021 |") };
  assert.deepEqual(sync.checkRegistry(planned, data), []);
  const done = sync.ofChapter(withChanges((copy) => {
    copy.events["CH01-E099"] = { id: "CH01-E099" };
  }), "CH01");
  assert.deepEqual(sync.checkRegistry(planned, done), ["事件 CH01-E099: 游戏已有，请去掉设计里的“未实现”"]);
});

test("every design file and code file has a row in the coverage table", () => {
  assert.deepEqual(sync.checkCoverage(), []);
  assert.ok(sync.checkCoverage("").length > 100);
});
