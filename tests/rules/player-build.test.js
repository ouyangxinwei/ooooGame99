import test from "node:test";
import assert from "node:assert/strict";
import { createMenuInput } from "../../game/input/menu-input.js";
import { RULE_EVENT } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createEquipIntent } from "../../game/rules/intents.js";
import { WEAPON_SLOT, getBagView } from "../../game/rules/player-build.js";
import { getPlayerStats } from "../../game/rules/player-stats.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const POLE = "weapon.gauging-pole";
const CHARM = "equipment.tooth-charm";

function stateWith(items, checkpointId = "CH01-CP01") {
  const state = createInitialState({ data, checkpointId, seed: 1 });
  state.player.items = items;
  return state;
}
function equipStep(state, slot, itemId) {
  const result = stepGame(state, { intents: [createEquipIntent(slot, itemId)], autopilot: state.autopilot }, data);
  return { state: result.state, events: result.events.filter((e) => [RULE_EVENT.EQUIPMENT_CHANGED, RULE_EVENT.EQUIP_REJECTED].includes(e.type)) };
}

test("the player can hold an owned weapon and wear an owned piece, and take both off again", () => {
  let { state, events } = equipStep(stateWith({ [POLE]: 1, [CHARM]: 1 }), WEAPON_SLOT, POLE);
  assert.deepEqual(events[0].context, { slot: "weapon", from: "weapon.basic", to: POLE });
  ({ state } = equipStep(state, "charm", CHARM));
  assert.deepEqual(state.player.build, { weaponId: POLE, equipment: { charm: CHARM }, level: 1, exp: 0, weaponLevels: {}, learnedSkills: [], carriedSkillId: null });
  assert.equal(getPlayerStats(state.player, data).maxHp, 4);
  assert.equal(getPlayerStats(state.player, data).attackReach, 40);
  assert.deepEqual(state.player.items, { [POLE]: 1, [CHARM]: 1 }, "worn things stay owned");
  ({ state } = equipStep(state, "charm", null));
  ({ state } = equipStep(state, WEAPON_SLOT, null));
  assert.deepEqual(state.player.build, data.config.startBuild);
});

test("what is not owned, does not fit or does not exist is refused and changes nothing", () => {
  for (const [items, slot, itemId, reason] of [
    [{}, WEAPON_SLOT, POLE, "not_owned"],
    [{}, "charm", CHARM, "not_owned"],
    [{ [CHARM]: 1 }, "body", CHARM, "wrong_slot"],
    [{ [CHARM]: 1 }, WEAPON_SLOT, CHARM, "wrong_slot"],
    [{ "item.raider-bark": 1 }, "charm", "item.raider-bark", "wrong_slot"],
    [{}, "charm", "__proto__", "wrong_slot"],
    [{}, "tail", null, "unknown_slot"],
  ]) {
    const before = stateWith(items);
    const { state, events } = equipStep(before, slot, itemId);
    assert.equal(events[0].context.reason, reason);
    assert.deepEqual(state.player.build, before.player.build);
  }
});

test("nothing can be changed during a fight", () => {
  const before = stateWith({ [CHARM]: 1 }, "CH01-CP04");
  Object.assign(before.player, { x: 300, y: 300 });
  const fighting = stepGame(before, { intents: [], autopilot: before.autopilot }, data).state;
  assert.ok(fighting.world.encounter);
  const { state, events } = equipStep(fighting, "charm", CHARM);
  assert.equal(events[0].context.reason, "encounter_active");
  assert.deepEqual(state.player.build.equipment, {});
});

test("the bag lists every slot with what it would change, and only real items as items", () => {
  const view = getBagView(stateWith({ [POLE]: 1, [CHARM]: 1, "item.raider-bark": 2 }), data);
  assert.deepEqual(view.slots.map((s) => s.slot), ["weapon", "body", "charm"]);
  assert.deepEqual(view.slots[0].options.map((o) => [o.itemId, o.worn]), [["weapon.basic", true], [POLE, false]]);
  assert.deepEqual(view.slots[2].options[1].changes, { maxHp: 1 });
  assert.deepEqual(view.slots[1].options.map((o) => o.itemId), [null]);
  assert.deepEqual(view.items.map((i) => [i.id, i.count]), [["item.raider-bark", 2]]);
  assert.deepEqual([view.level, view.exp, view.nextLevelExp], [1, 0, 10]);
});

test("every stat and slot has a name to show", () => {
  const view = getBagView(stateWith({}), data);
  for (const key of Object.keys(view.stats)) assert.ok(data.text.bag.stats[key], key);
  for (const { slot } of view.slots) assert.ok(data.text.bag.slots[slot], slot);
});

test("an equipment slot may not take the weapon's name", () => {
  assert.throws(() => validateGameData(withChanges((c) => c.equipmentSlots.push("weapon"))), (e) => JSON.stringify(e.context).includes("weapon's own"));
});

test("a menu choice reaches exactly one step, and none after a clear", () => {
  const menu = createMenuInput();
  menu.request(createEquipIntent("charm", CHARM));
  assert.equal(menu.takeIntents().length, 1);
  assert.deepEqual(menu.takeIntents(), []);
  menu.request(createEquipIntent("charm", null));
  menu.clear();
  assert.deepEqual(menu.takeIntents(), []);
});
