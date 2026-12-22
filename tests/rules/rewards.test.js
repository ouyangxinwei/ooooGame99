import test from "node:test";
import assert from "node:assert/strict";
import { describeRewards } from "../../game/app/reward-notice.js";
import { RULE_EVENT } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { getPlayerStats } from "../../game/rules/player-stats.js";
import { grantRewards } from "../../game/rules/rewards.js";
import { createInitialState } from "../../game/rules/state.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const data = withChanges((c) => {
  c.levels = [{ level: 1, exp: 0, modifiers: {} }, { level: 2, exp: 10, modifiers: { maxHp: 1 } }, { level: 3, exp: 30, modifiers: { maxHp: 2 } }];
  c.items["item.test"] = { id: "item.test", name: "测试物品", description: "测试" };
  c.rewards = {
    "CH01-E001": { id: "CH01-E001", exp: 4, items: { "item.test": 2 } },
    "CH01-ENEMY-MELEE": { id: "CH01-ENEMY-MELEE", exp: 40 },
  };
});
const player = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 }).player;
const completed = (eventId) => ({ type: RULE_EVENT.EVENT_COMPLETED, context: { eventId } });
const defeated = { type: RULE_EVENT.ENCOUNTER_COMPLETED, context: { encounterId: "CH01-ENC-FOREST" } };

test("a completed event gives its items and experience, and the notice names them", () => {
  const { player: after, events } = grantRewards(player, [completed("CH01-E001")], data);
  assert.deepEqual(after.items, { "item.test": 2 });
  assert.equal(after.build.exp, 4);
  assert.equal(after.build.level, 1);
  assert.equal(describeRewards(events, data), "获得：测试物品 ×2、经验 +4");
  assert.deepEqual(player.items, {}, "the player before is untouched");
  assert.equal(grantRewards(after, [completed("CH01-E001")], data).player.items["item.test"], 4, "counts add up");
});

test("a defeated enemy can raise several levels at once, which count in the stats", () => {
  const { player: after, events } = grantRewards(player, [defeated], data);
  assert.deepEqual([after.build.level, after.build.exp], [3, 40]);
  assert.deepEqual(events.at(-1).context, { from: 1, to: 3 });
  assert.equal(getPlayerStats(after, data).maxHp, getPlayerStats(player, data).maxHp + 2);
  assert.match(describeRewards(events, data), /升到等级 3，得到技能点/);
});

test("a step that gives nothing leaves the player and the notice alone", () => {
  const result = grantRewards(player, [completed("CH01-E002"), { type: RULE_EVENT.COMBAT_HIT, context: {} }], data);
  assert.equal(result.player, player);
  assert.equal(describeRewards(result.events, data), null);
});

test("a level is never lost, even if its threshold is raised later", () => {
  const veteran = { ...player, build: { ...player.build, level: 3, exp: 5 } };
  assert.equal(grantRewards(veteran, [completed("CH01-E001")], data).player.build.level, 3);
});

test("wrong reward, item and level data is reported at startup", () => {
  const cases = [
    [(c) => { c.rewards.x = { id: "x", exp: 1 }; }, "reward x: no event or enemy type has this id"],
    [(c) => { c.rewards["CH01-E001"] = { id: "CH01-E001", items: { none: 1 } }; }, "item none is missing"],
    [(c) => { c.rewards["CH01-E001"] = { id: "CH01-E001", items: { "item.raider-bark": 0 } }; }, "count of item.raider-bark"],
    [(c) => { c.rewards["CH01-E001"] = { id: "CH01-E001", exp: -1 }; }, "exp must be a positive"],
    [(c) => { c.items["weapon.basic"] = { id: "weapon.basic", name: "a", description: "a" }; }, "id is also a weapon"],
    [(c) => { c.levels[1].exp = 0; }, "level 2: exp must be 0 for level 1 and rise"],
  ];
  for (const [change, message] of cases) {
    assert.throws(() => validateGameData(withChanges(change)), (error) => JSON.stringify([error.message, error.context]).includes(message), message);
  }
  assert.doesNotThrow(() => validateGameData(loadGameData()));
});
