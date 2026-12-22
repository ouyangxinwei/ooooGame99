import test from "node:test";
import assert from "node:assert/strict";
import { validateGameData } from "../../game/rules/data-check.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

test("the real build data passes and leaves the game's numbers alone", () => {
  const data = loadGameData();
  assert.doesNotThrow(() => validateGameData(data));
  assert.deepEqual(data.config.startBuild, { weaponId: "weapon.basic", equipment: {}, level: 1, exp: 0, weaponLevels: {}, learnedSkills: [], carriedSkillId: null });
  assert.deepEqual(data.levels[0].modifiers, {});
});

test("data checks find bad equipment, levels and starting builds", () => {
  const piece = (over) => (c) => { c.equipment.x = { id: "x", name: "测试", slot: "body", modifiers: { maxHp: 1 }, ...over }; };
  const cases = [
    [piece({ slot: "tail" }), "unknown slot tail"],
    [piece({ modifiers: { luck: 1 } }), "modifier luck must be a known stat"],
    [piece({ modifiers: { maxHp: 0.5 } }), "modifier maxHp must be a known stat with a whole number"],
    [piece({ name: "" }), "equipment x: name is missing"],
    [(c) => { c.levels.push({ level: 9, exp: 99, modifiers: {} }); }, "levels must count up from 1"],
    [(c) => { c.weapons["weapon.basic"].upgrades[0].cost = { "item.none": 1 }; }, "weapon.basic upgrade 1: cost must name known items"],
    [(c) => { c.weapons["weapon.basic"].upgrades[1].cost = {}; }, "weapon.basic upgrade 2: cost must name known items"],
    [(c) => { c.weapons["weapon.basic"].upgrades[0].modifiers = { luck: 1 }; }, "modifier luck must be a known stat"],
    [(c) => { c.config.startBuild.level = 9; }, "level 9 is missing"],
    [(c) => { c.config.startBuild.equipment = { body: "none" }; }, "equipment none does not fit slot body"],
    [(c) => { piece({})(c); c.config.startBuild.equipment = { charm: "x" }; }, "equipment x does not fit slot charm"],
  ];
  for (const [mutate, expected] of cases) {
    assert.throws(() => validateGameData(withChanges(mutate)), (error) => error.context.problems.some((p) => p.includes(expected)), expected);
  }
});
