// The parts of the page a player touches or reads all the time: stick, touch buttons, dialogue box, shop.
import test from "node:test";
import assert from "node:assert/strict";
import { deepFreeze } from "../../game/core/freeze.js";
import { createTouchInput } from "../../game/input/touch.js";
import { createAdvanceDialogueIntent, createInteractIntent } from "../../game/rules/intents.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { createShopPanel } from "../../game/ui/shop-panel.js";
import { createStoryOverlay } from "../../game/ui/story-overlay.js";
import { createTouchControls } from "../../game/ui/touch-controls.js";
import { allElements, createFakeDocument, findButton } from "../fixtures/fake-dom.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const step = (state, intents) => stepGame(state, { intents, autopilot: state.autopilot }, data).state;
const START = step(createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 }), []);
const BESIDE_EVE = deepFreeze({ ...START, player: { ...START.player, x: 512, y: 350 } });
const TALKING = step(BESIDE_EVE, [createInteractIntent()]);
const snapshot = (state, changes = {}) => ({ state, runStatus: "running", controlMode: "manual", ...changes });

function openTouch() {
  const doc = createFakeDocument();
  const [host, storyHost] = [doc.createElement("div"), doc.createElement("div")];
  host.hidden = true;
  const touch = createTouchInput({ isActive: () => true });
  const controls = createTouchControls(host, storyHost, touch, data);
  const byClass = (name) => allElements(host).find((element) => element.classList.contains(name));
  Object.assign(byClass("touch-zone"), { setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0 }) });
  return { host, storyHost, touch, controls, byClass };
}

test("the stick follows one thumb, keeps its direction outside the circle and stops when let go", () => {
  const { touch, byClass } = openTouch();
  const zone = byClass("touch-zone");
  const move = (pointerId, clientX, clientY) => zone.dispatch("pointermove", { pointerId, clientX, clientY });
  zone.dispatch("pointerdown", { pointerId: 1, clientX: 100, clientY: 200 });
  assert.deepEqual(touch.takeIntents(), [], "resting");
  move(1, 105, 200);
  assert.deepEqual(touch.takeIntents(), [], "within the dead zone");
  move(1, 400, 200);
  const [walk] = touch.takeIntents();
  assert.deepEqual([walk.dx, walk.dy], [1, 0]);
  assert.match(byClass("touch-knob").style.transform, /^translate\(50px, 0px\)$/, "the knob stays on its circle");
  zone.dispatch("pointerdown", { pointerId: 2, clientX: 10, clientY: 10 });
  move(2, 10, 300);
  zone.dispatch("pointerup", { pointerId: 2 });
  assert.equal(touch.takeIntents()[0].dx, 1, "a second finger changes nothing");
  zone.dispatch("pointercancel", { pointerId: 1 });
  assert.deepEqual(touch.takeIntents(), []);
  assert.equal(byClass("touch-stick").classList.contains("touch-held"), false);
});

test("the action button does what fits now, and a pause lets the stick go", () => {
  const { host, storyHost, touch, controls, byClass } = openTouch();
  const button = byClass("touch-action");
  const press = (element, event) => {
    element.dispatch("pointerdown", event);
    return touch.takeIntents().map(({ type }) => type);
  };
  controls.update(snapshot(START), true);
  assert.equal(host.hidden, false);
  assert.equal(button.classList.contains("touch-ready"), false, "nothing near");
  assert.deepEqual(press(storyHost, { pointerType: "touch" }), [], "no dialogue to go on with");
  controls.update(snapshot(BESIDE_EVE), true);
  assert.equal(button.classList.contains("touch-ready"), true);
  assert.deepEqual(press(button), ["interact"]);
  assert.equal(button.textContent, data.text.hints.interact.npc);
  controls.update(snapshot(TALKING), true);
  assert.deepEqual(press(button), ["advance_dialogue"]);
  assert.deepEqual(press(storyHost, { pointerType: "touch" }), ["advance_dialogue"]);
  assert.deepEqual(press(storyHost, { pointerType: "mouse" }), []);
  assert.deepEqual(press(byClass("touch-attack")), ["attack"]);

  byClass("touch-zone").dispatch("pointerdown", { pointerId: 1, clientX: 0, clientY: 0 });
  byClass("touch-zone").dispatch("pointermove", { pointerId: 1, clientX: 90, clientY: 0 });
  controls.update(snapshot(TALKING, { runStatus: "paused" }), true);
  assert.equal(host.hidden, true);
  assert.deepEqual(touch.takeIntents(), []);
  controls.update(snapshot(START, { controlMode: "autopilot" }), true);
  assert.equal(host.hidden, true);
});

test("the dialogue box shows who says what, which line it is and the control to go on, then goes away", () => {
  const host = createFakeDocument().createElement("div");
  const story = createStoryOverlay(host, data);
  const { lines } = data.dialogues["CH01-DLG-001"];
  let state = TALKING;
  for (const [i, { speaker, text }] of lines.entries()) {
    story.update(snapshot(state), "touch");
    assert.equal(host.hidden, false);
    assert.deepEqual(host.children.filter(({ hidden }) => !hidden).map((child) => child.textContent), [speaker, text, `${i + 1}/${lines.length} · ${data.text.hints.touch.advance}`]);
    state = step(state, [createAdvanceDialogueIntent()]);
  }
  story.update(snapshot(state), "touch");
  assert.equal(host.hidden, true);
  story.update(snapshot(TALKING, { controlMode: "autopilot" }));
  assert.equal(host.children[2].textContent, `1/${lines.length}`, "nothing to press on the demo");
});

test("the end of the chapter stays in the box as a result", () => {
  const host = createFakeDocument().createElement("div");
  const state = { ...START, progress: { ...START.progress, areaId: "CH01-A06", stage: "chapter_complete", objectiveId: "CH01-OBJ-CHAPTER-DONE" } };
  createStoryOverlay(host, data).update(snapshot(state));
  assert.equal(host.hidden, false);
  assert.equal(host.classList.contains("story-result"), true);
  assert.equal(host.children[1].textContent, data.objectives["CH01-OBJ-CHAPTER-DONE"].label);
});

test("the shop offers what can be paid for, says why not otherwise, and follows the player's things", () => {
  const host = createFakeDocument().createElement("div");
  const trades = [];
  let closed = 0;
  const panel = createShopPanel(host, data, { onTrade: (...trade) => trades.push(trade), onClose: () => { closed += 1; } });
  const withItems = (items) => snapshot({ ...START, player: { ...START.player, items } });
  panel.update(withItems({}));
  assert.equal(host.children.length, 0, "no shop open");
  panel.open("shop.village");
  assert.equal(host.hidden, false);
  panel.update(withItems({}));
  const herbs = data.items["item.herb-pouch"].name;
  assert.equal(findButton(host, herbs).disabled, true);
  assert.ok(host.textContent.includes(data.text.shop.reasons.too_expensive));
  panel.update(withItems({ [data.config.currencyItemId]: 5, "item.raider-bark": 1 }));
  findButton(host, `${data.text.shop.buy} ${herbs}`).click();
  findButton(host, `${data.text.shop.sell} ${data.items["item.raider-bark"].name}`).click();
  assert.deepEqual(trades, [["buy", "shop.village", "item.herb-pouch"], ["sell", "shop.village", "item.raider-bark"]]);
  findButton(host, data.text.shop.close).click();
  assert.equal(closed, 1);
  panel.close();
  assert.deepEqual([host.hidden, panel.isOpen()], [true, false]);
});
