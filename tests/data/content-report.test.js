import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checkContent, createFileFinder } from "../../scripts/check-content.js";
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

test("effects in the table come from the numbers, and every number of a fight shows", () => {
  const before = createNumberTable(data);
  const changes = {
    heal: (copy) => { copy.items["item.herb-pouch"].use.amount = 7; },
    push: (copy) => { copy.skills["skill.pole-shove"].effect.distance = 77; },
    late: (copy) => { copy.enemyTypes["CH01-BOSS-GUARDIAN"].lateHp = 7; },
    opening: (copy) => { copy.enemyTypes["CH01-BOSS-GUARDIAN"].hitRecoverySteps = 77; },
    start: (copy) => { copy.enemyTypes["CH01-ENEMY-MELEE"].attackStartDistance = 77; },
    strike: (copy) => { copy.enemyTypes["CH01-BOSS-GUARDIAN"].attacks.quake.strikeSteps = 77; },
  };
  for (const [name, change] of Object.entries(changes)) assert.notEqual(createNumberTable(withChanges(change)), before, name);
});

test("notes: worn from the start is owned, an absent enemy gives nothing, and a covered cue is never heard", () => {
  const charm = Object.keys(data.equipment)[0];
  const strip = (copy) => { for (const reward of Object.values(copy.rewards)) delete reward.items?.[charm]; delete copy.shops["shop.quarter"].stock[charm]; };
  assert.ok(findUnused(withChanges(strip)).some((note) => note.includes(charm)));
  assert.ok(!findUnused(withChanges((copy) => { strip(copy); copy.config.startBuild.equipment = { charm }; })).some((note) => note.includes(charm)));
  const absent = findUnused(withChanges((copy) => { for (const id of ["CH01-ENC-FOREST", "CH02-ENC-ROAD", "CH02-ENC-CORRIDOR", "CH03-ENC-PROVING", "CH04-ENC-OUTSKIRTS", "CH04-ENC-UPKEEP"]) delete copy.encounters[id]; delete copy.rewards["CH03-E034"]; }));
  assert.ok(absent.some((note) => note.includes("item.raider-bark")));
  const covered = withChanges((copy) => { copy.soundCues.unshift({ event: copy.soundCues[0].event, sound: copy.soundCues[0].sound }); });
  assert.ok(findUnused(covered).some((note) => note.startsWith("声音条件轮不到")));
});

test("the command fails on a wrong shop, also one only a trial uses, and then leaves the table alone", () => {
  const folder = mkdtempSync(join(tmpdir(), "content-check-"));
  try {
    const tableFile = pathToFileURL(join(folder, "table.md"));
    writeFileSync(tableFile, "old");
    const run = (options) => checkContent({ hasFile: () => true, tableFile, ...options });
    const noStock = withChanges((copy) => { delete copy.shops["shop.village"].stock; });
    assert.ok(run({ load: () => noStock, write: true }).problems.some((problem) => problem.includes("stock is missing")));
    const badTrial = withChanges((copy) => { copy.interactables["CH01-NPC-EVE"].shopId = "shop.none"; });
    assert.ok(run({ load: (options) => (options?.trial ? badTrial : data), write: true }).problems.some((problem) => problem.startsWith("?trial=shop: ")));
    assert.equal(readFileSync(tableFile, "utf8"), "old");
    assert.equal(run({ load: () => data }).problems.length, 1, "an old table is a problem");
    assert.deepEqual(run({ load: () => data, write: true }).problems, []);
    assert.equal(readFileSync(tableFile, "utf8"), createNumberTable(data));
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test("a file counts only under its exact name", () => {
  const hasFile = createFileFinder(new URL("../../game/", import.meta.url));
  assert.equal(hasFile("core/version.js"), true);
  assert.equal(hasFile("core/Version.js"), false);
  assert.equal(hasFile("Core/version.js"), false);
});

test("npm run check ends well here, and with an error where the pictures are missing", () => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const run = (cwd) => spawnSync(process.execPath, ["scripts/check-content.js"], { cwd, encoding: "utf8" });
  assert.equal(run(root).status, 0);
  const folder = mkdtempSync(join(tmpdir(), "content-check-"));
  try {
    cpSync(join(root, "package.json"), join(folder, "package.json"));
    cpSync(join(root, "scripts"), join(folder, "scripts"), { recursive: true });
    cpSync(join(root, "game"), join(folder, "game"), { recursive: true, filter: (source) => !source.startsWith(join(root, "game", "asset")) });
    const { status, stderr } = run(folder);
    assert.equal(status, 1);
    assert.match(stderr, /is missing/);
  } finally {
    rmSync(folder, { recursive: true });
  }
});
