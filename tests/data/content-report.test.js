import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createNumberTable, findProblems, findUnused } from "../../scripts/content-report.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const TABLE = new URL("../../production/06-engineering/content-number-table.md", import.meta.url);

test("the table of numbers is the one of the current data", () => {
  assert.equal(readFileSync(TABLE, "utf8").replaceAll("\r\n", "\n"), createNumberTable(data), "run: npm run check -- --write");
});

test("the table follows the data and has no unknown names or numbers", () => {
  const table = createNumberTable(withChanges((copy) => { copy.enemyTypes["CH01-ENEMY-MELEE"].hp = 47; }));
  assert.match(table, /林间袭击者 \| 47 \|/);
  assert.doesNotMatch(createNumberTable(data), /undefined|NaN|null|\[object/);
});

test("the check finds nothing wrong now, and lists every problem it meets", () => {
  assert.deepEqual(findProblems(data, () => true), []);
  const broken = withChanges((copy) => {
    copy.weapons["weapon.basic"].attackDamage = 0;
    copy.soundLoops["sound.water-near"].range = 0;
  });
  const problems = findProblems(broken, (file) => !file.includes("player-sprite"));
  assert.ok(problems.some((problem) => problem.includes("weapon.basic")));
  assert.ok(problems.some((problem) => problem.includes("sound.water-near")));
  assert.ok(problems.some((problem) => problem.startsWith("player.hero: file")));
});

test("content nobody can meet is noted", () => {
  assert.ok(findUnused(data).some((note) => note.includes("shop.village")), "the first chapter has no merchant yet");
  const more = withChanges((copy) => { copy.items["item.lost"] = { id: "item.lost", name: "丢失", description: "丢失。" }; });
  assert.ok(findUnused(more).some((note) => note.includes("item.lost")));
});
