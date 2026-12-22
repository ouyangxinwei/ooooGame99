import test from "node:test";
import assert from "node:assert/strict";
import { buildGameData } from "../../game/app/game-data.js";
import { RULE_EVENT } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createInteractIntent, createTradeIntent } from "../../game/rules/intents.js";
import { getInteractionPrompt } from "../../game/rules/queries.js";
import { getShopView } from "../../game/rules/shops.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { readSaveText, saveToText, serializeSave } from "../../game/save/save-codec.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const data = buildGameData({ trial: "shop" });
const SHOP = "shop.village";
const HERB = "item.herb-pouch";
const COIN = "item.coin";
const POLE = "weapon.gauging-pole";

function atEve({ items = { [COIN]: 10 }, talked = true, far = false } = {}) {
  const state = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
  const eve = data.areas["CH01-A01"].markers.find((m) => m.id === "CH01-A01-NPC-EVE");
  Object.assign(state.player, { x: eve.x + (far ? 200 : 20), y: eve.y, items });
  if (talked) state.events["CH01-E002"] = { status: "completed" };
  return state;
}
const step = (state, intent) => stepGame(state, { intents: [intent], autopilot: state.autopilot }, data);
const of = (events, type) => events.find((e) => e.type === type)?.context;

test("a merchant tells their story first and trades afterwards", () => {
  const before = step(atEve({ talked: false }), createInteractIntent());
  assert.equal(of(before.events, RULE_EVENT.SHOP_OPENED), undefined);
  assert.equal(before.state.events["CH01-E002"].status, "in_progress");
  const after = atEve();
  assert.equal(getInteractionPrompt(after, data).kind, "shop");
  assert.equal(of(step(after, createInteractIntent()).events, RULE_EVENT.SHOP_OPENED).shopId, SHOP);
});

test("buying and selling move the goods and the coins together", () => {
  const bought = step(atEve(), createTradeIntent("buy", SHOP, HERB)).state.player.items;
  assert.deepEqual(bought, { [COIN]: 8, [HERB]: 1 });
  const sold = step(atEve({ items: { "item.raider-bark": 1 } }), createTradeIntent("sell", SHOP, "item.raider-bark")).state.player.items;
  assert.deepEqual(sold, { [COIN]: 3 });
});

test("a refused trade changes nothing", () => {
  const holding = atEve({ items: { [POLE]: 1 } });
  holding.player.build.weaponId = POLE;
  for (const [state, side, shopId, itemId, reason] of [
    [atEve({ items: { [COIN]: 1 } }), "buy", SHOP, HERB, "too_expensive"],
    [atEve(), "buy", SHOP, "item.raider-bark", "not_traded"],
    [atEve(), "buy", SHOP, "__proto__", "not_traded"],
    [atEve(), "sell", SHOP, "item.raider-bark", "not_owned"],
    [holding, "sell", SHOP, POLE, "in_use"],
    [atEve({ far: true }), "buy", SHOP, HERB, "not_at_shop"],
    [atEve({ talked: false }), "buy", SHOP, HERB, "not_at_shop"],
    [atEve(), "buy", "shop.none", HERB, "not_at_shop"],
  ]) {
    const result = step(state, createTradeIntent(side, shopId, itemId));
    assert.equal(of(result.events, RULE_EVENT.TRADE_REJECTED)?.reason, reason);
    assert.deepEqual(result.state.player.items, state.player.items);
  }
});

test("an upgraded weapon cannot be sold, held or not, and the window says why", () => {
  for (const weaponId of ["weapon.basic", POLE]) {
    const state = atEve({ items: { [POLE]: 1 } });
    Object.assign(state.player.build, { weaponId, weaponLevels: { [POLE]: 1 } });
    const result = step(state, createTradeIntent("sell", SHOP, POLE));
    assert.equal(of(result.events, RULE_EVENT.TRADE_REJECTED).reason, "upgraded");
    assert.equal(result.state.player.items[POLE], 1);
    assert.equal(getShopView(state, SHOP, data).sell.find((row) => row.itemId === POLE).reason, "upgraded");
  }
  assert.ok(data.text.shop.reasons.upgraded);
});

test("the shop window lists goods with prices and says what is not possible", () => {
  const view = getShopView(atEve({ items: { [COIN]: 3, "item.raider-bark": 1 } }), SHOP, data);
  assert.deepEqual(view.buy.map((r) => [r.itemId, r.reason]), [[HERB, null], ["equipment.tooth-charm", "too_expensive"]]);
  assert.deepEqual(view.sell.map((r) => r.itemId), ["item.raider-bark"]);
});

test("the trial is off in the real game, and its saves load there", () => {
  const real = loadGameData();
  assert.ok(Object.values(real.interactables).filter(({ areaId }) => areaId.startsWith("CH01")).every((t) => t.shopId === undefined));
  assert.deepEqual(real.config.startItems, {});
  assert.deepEqual(buildGameData({ trial: "__proto__" }), real);
  assert.doesNotThrow(() => validateGameData(data));
  const state = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
  const text = saveToText(serializeSave(state, { createdAt: "2026-12-22T00:00:00.000Z", gameVersion: "test" }));
  assert.deepEqual(readSaveText(text, real).state, state);
});

test("wrong shop data is reported at startup", () => {
  for (const [change, message] of [
    [(c) => { c.shops[SHOP].stock.none = 1; }, "item none is missing"],
    [(c) => { c.shops[SHOP].stock[HERB] = 0; }, "price of item.herb-pouch"],
    [(c) => { c.shops[SHOP].buys[HERB] = 9; }, "for more than it sells it"],
    [(c) => { c.interactables["CH01-NPC-EVE"].shopId = "none"; }, "shop none is missing"],
    [(c) => { c.config.currencyItemId = "none"; }, "currencyItemId"],
    [(c) => { c.config.startItems = { none: 1 }; }, "config.startItems"],
  ]) assert.throws(() => validateGameData(withChanges(change)), (e) => e.context.problems.some((p) => p.includes(message)), message);
});
