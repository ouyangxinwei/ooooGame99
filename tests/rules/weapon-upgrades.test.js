// 0152: weapon upgrades (character build design section 12.1).
import assert from "node:assert/strict";
import test from "node:test";
import { RULE_EVENT } from "../../game/rules/constants.js";
import { createUpgradeIntent } from "../../game/rules/intents.js";
import { getBagView } from "../../game/rules/player-build.js";
import { getPlayerStats } from "../../game/rules/player-stats.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { getUpgradeView } from "../../game/rules/weapon-upgrades.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const BASIC = "weapon.basic";
const POLE = "weapon.gauging-pole";
const [COIN, BARK] = ["item.coin", "item.raider-bark"];

function stateWith(items, build = {}) {
  const state = createInitialState({ data, checkpointId: "CH01-CP04", seed: 1 });
  state.player.items = items;
  Object.assign(state.player.build, build);
  return state;
}
function upgrade(state, weaponId) {
  const result = stepGame(state, { intents: [createUpgradeIntent(weaponId)], autopilot: state.autopilot }, data);
  return { player: result.state.player, event: result.events.find((e) => [RULE_EVENT.WEAPON_UPGRADED, RULE_EVENT.UPGRADE_REJECTED].includes(e.type)) };
}
const times = (player) => {
  const { attackWindupSteps, attackRecoverySteps, attackDamage } = getPlayerStats(player, data);
  return [attackWindupSteps, attackRecoverySteps, attackDamage];
};

test("both weapons get what the design says, level by level, for its price", () => {
  for (const [weaponId, found, first, second] of [[BASIC, [6, 14, 1], [6, 10, 1], [6, 10, 2]], [POLE, [9, 18, 1], [7, 14, 1], [7, 14, 2]]]) {
    let state = stateWith({ [POLE]: 1, [COIN]: 30, [BARK]: 4 }, { weaponId });
    assert.deepEqual(times(state.player), found);
    let result = upgrade(state, weaponId);
    assert.deepEqual(result.event.context, { weaponId, level: 1 });
    assert.deepEqual(times(result.player), first);
    assert.deepEqual(result.player.items, { [POLE]: 1, [COIN]: 25, [BARK]: 3 });
    state = { ...state, player: result.player };
    result = upgrade(state, weaponId);
    assert.deepEqual(times(result.player), second);
    assert.deepEqual(result.player.items, { [POLE]: 1, [COIN]: 5, [BARK]: 1 });
    assert.equal(upgrade({ ...state, player: result.player }, weaponId).event.context.reason, "highest_level");
  }
});

test("each weapon keeps its own level, also while the other is held", () => {
  const { player } = upgrade(stateWith({ [POLE]: 1, [COIN]: 5, [BARK]: 1 }), POLE);
  assert.deepEqual(player.build.weaponLevels, { [POLE]: 1 });
  assert.deepEqual(times(player), [6, 14, 1], "the held one is unchanged");
  assert.deepEqual(times({ ...player, build: { ...player.build, weaponId: POLE } }), [7, 14, 1]);
});

test("a refused upgrade takes nothing and says why", () => {
  const fighting = stateWith({ [COIN]: 5, [BARK]: 1 });
  fighting.world = { encounter: { id: "CH01-ENC-FOREST", status: "failed" } };
  for (const [state, weaponId, reason] of [
    [stateWith({ [COIN]: 4, [BARK]: 1 }), BASIC, "too_few_items"],
    [stateWith({ [COIN]: 50 }), BASIC, "too_few_items"],
    [stateWith({ [COIN]: 5, [BARK]: 1 }), POLE, "not_owned"],
    [stateWith({ [COIN]: 5, [BARK]: 1 }), "__proto__", "not_owned"],
    [fighting, BASIC, "encounter_active"],
  ]) {
    const result = upgrade(state, weaponId);
    assert.deepEqual(result.event.context, { weaponId, reason });
    assert.deepEqual(result.player.items, state.player.items);
    assert.deepEqual(result.player.build, state.player.build);
  }
});

test("the reward of the forest raider is exactly the first upgrade, and the bag shows each owned weapon", () => {
  const { items } = data.rewards["CH01-ENEMY-MELEE"];
  const { next } = getUpgradeView(stateWith(items).player, BASIC, data);
  assert.deepEqual(next.cost.map(({ missing }) => missing), [0, 0]);
  assert.deepEqual(upgrade(stateWith(items), BASIC).player.items, {});
  const view = getBagView(stateWith({ [POLE]: 1, [COIN]: 3 }), data);
  assert.deepEqual(view.weapons.map(({ weaponId, level }) => [weaponId, level]), [[BASIC, 0], [POLE, 0]]);
  assert.deepEqual(view.weapons[0].next.cost, [{ name: "旧铜钱", count: 5, missing: 2 }, { name: "硬树皮", count: 1, missing: 1 }]);
});
