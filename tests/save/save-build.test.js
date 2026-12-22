import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createInitialState } from "../../game/rules/state.js";
import { readSaveText, saveToText, serializeSave } from "../../game/save/save-codec.js";
import { SAVE_ERROR } from "../../game/save/save-errors.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const META = { createdAt: "2026-12-22T00:00:00.000Z", gameVersion: "test" };
const FIXTURE_V2 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp04.json", import.meta.url), "utf8");
const FIXTURE_V3 = readFileSync(new URL("../fixtures/saves/v3-ch01-cp09.json", import.meta.url), "utf8");
const START = { weaponId: "weapon.basic", equipment: {}, level: 1, exp: 0 };

const data = withChanges((c) => {
  c.items["item.test"] = { id: "item.test", name: "测试物品", description: "测试" };
  c.weapons["weapon.test"] = { ...c.weapons["weapon.basic"], id: "weapon.test" };
  c.equipment["equipment.test"] = { id: "equipment.test", name: "测试护符", slot: "charm", modifiers: { maxHp: 1 } };
  while (c.levels.length < 2) c.levels.push({ level: 2, modifiers: {} });
});

/** A save of a player holding, wearing and owning something of every kind. */
function richSave(change = () => {}) {
  const state = createInitialState({ data, checkpointId: "CH01-CP01", seed: 7 });
  state.player.build = { weaponId: "weapon.test", equipment: { charm: "equipment.test" }, level: 2, exp: 12 };
  state.player.items = { "item.test": 3, "weapon.test": 1, "equipment.test": 1 };
  change(state.player);
  return saveToText(serializeSave(state, META));
}

test("a version 2 save gets the starting weapon, level 1 and no items, and keeps everything else (0132)", () => {
  const { state, migratedFrom } = readSaveText(FIXTURE_V2, loadGameData());
  assert.equal(migratedFrom, 2);
  const { build, items, ...player } = state.player;
  assert.deepEqual([build, items], [START, {}]);
  assert.deepEqual({ ...state, player }, JSON.parse(FIXTURE_V2).state);
});

test("weapon, equipment, level, experience and items survive saving and loading", () => {
  const { state, save } = readSaveText(richSave(), data);
  assert.deepEqual(state.player.build, { weaponId: "weapon.test", equipment: { charm: "equipment.test" }, level: 2, exp: 12 });
  assert.deepEqual(state.player.items, { "item.test": 3, "weapon.test": 1, "equipment.test": 1 });
  assert.deepEqual(readSaveText(saveToText(save), data).save, save);
});

const REJECTED = [
  ["an unknown item", (p) => (p.items["item.none"] = 1)],
  ["a prototype name as item", (p) => (p.items = JSON.parse('{"__proto__": 1}'))],
  ["a count of zero", (p) => (p.items["item.test"] = 0)],
  ["a count that is not whole", (p) => (p.items["item.test"] = 1.5)],
  ["items as a list", (p) => (p.items = [])],
  ["an unknown weapon", (p) => (p.build.weaponId = "weapon.none")],
  ["a weapon the player does not own", (p) => delete p.items["weapon.test"]],
  ["a worn piece the player does not own", (p) => delete p.items["equipment.test"]],
  ["a piece in the wrong slot", (p) => (p.build.equipment = { body: "equipment.test" })],
  ["an unknown level", (p) => (p.build.level = 99)],
  ["negative experience", (p) => (p.build.exp = -1)],
  ["an extra build field", (p) => (p.build.gold = 5)],
  ["a missing build field", (p) => delete p.build.exp],
];
for (const [name, change] of REJECTED) {
  test(`a save with ${name} is rejected`, () => {
    assert.throws(() => readSaveText(richSave(change), data), { code: SAVE_ERROR.BUILD_INVALID });
  });
}

test("a current save without items is incomplete, not silently filled", () => {
  assert.throws(() => readSaveText(richSave((p) => delete p.items), data), { code: SAVE_ERROR.MISSING_FIELD });
});

test("the version 3 fixture of a full run validates and restores (baseline for future migrations)", () => {
  const { state, migratedFrom } = readSaveText(FIXTURE_V3, loadGameData());
  assert.equal(migratedFrom, null);
  // 0167: the guardian and the branch board came before a diversion this save already has; no reward for them.
  const saved = JSON.parse(FIXTURE_V3).state;
  assert.deepEqual(state, {
    ...saved,
    flags: { ...saved.flags, ch01_a04_guardian_stopped: true, ch01_a04_branch_board_raised: true },
    events: { ...saved.events, "CH01-E018": { status: "completed" }, "CH01-E020": { status: "completed" } },
  });
  assert.deepEqual(state.player.items, { "weapon.gauging-pole": 1, "item.raider-bark": 1, "equipment.tooth-charm": 1 });
  assert.deepEqual([state.player.build.level, state.player.build.exp], [2, 20]);
});
