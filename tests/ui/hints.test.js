// What the player reads and can press: the line of ui/control-hints, the buttons of ui/touch-controls and the
// notices of ui/notice-banner, on a stand-in for the page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TOUCH_ACTION } from "../../game/input/touch.js";
import { createControlHints } from "../../game/ui/control-hints.js";
import { createNoticeBanner } from "../../game/ui/notice-banner.js";
import { createTouchControls } from "../../game/ui/touch-controls.js";
import { createFakeDocument, findButton } from "../fixtures/fake-dom.js";
import { currentSave, loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const CP06 = currentSave(readFileSync(new URL("../fixtures/saves/v2-ch01-cp06.json", import.meta.url), "utf8")).state;
const LEARNED = { ...CP06.flags, ch01_perception_tutorial_done: true, ch01_a04_guardian_stopped: true };
const DONE = { ...CP06.events, "CH01-E018": { status: "completed" } };
const host = () => createFakeDocument().createElement("div");
const snapshot = (place, extra = {}) => ({ runStatus: "running", controlMode: "manual", state: { ...CP06, player: { ...CP06.player, ...place }, flags: LEARNED, events: DONE, ...extra } });

test("the hint line offers F only near water, beside whatever else can be done", () => {
  const line = host();
  const hints = createControlHints(line, data);
  hints.update(snapshot({ x: 100, y: 330 }), "keyboard");
  assert.ok(!line.textContent.includes("F 感知"));
  hints.update(snapshot({ x: 660, y: 340 }), "keyboard");
  assert.match(line.textContent, /^目标：.*F 感知/);
  hints.update(snapshot({ x: 560, y: 340 }), "keyboard");
  assert.match(line.textContent, /^E 操作：导流阀　F 感知$/);
  hints.update(snapshot({ x: 560, y: 340 }), "touch");
  assert.equal(line.textContent, "操作：导流阀", "on a touch screen the button says it");
  hints.update(snapshot({ x: 240, y: 236 }, { events: { ...DONE, "CH01-E003": { status: "completed" } } }), "keyboard");
  assert.equal(line.textContent, "E 再看一次：源流核心");
});

test("the touch button for perceiving exists only while it can be used", () => {
  const layer = host();
  const pressed = [];
  const controls = createTouchControls(layer, host(), { press: (action) => pressed.push(action), startStick() {}, endStick() {}, moveStick() {} }, data);
  const button = () => findButton(layer, "感知");
  controls.update(snapshot({ x: 660, y: 340 }), true);
  assert.equal(button().hidden, false);
  button().dispatch("pointerdown");
  assert.deepEqual(pressed, [TOUCH_ACTION.PERCEIVE]);
  controls.update(snapshot({ x: 660, y: 340 }, { world: { perception: { stepsLeft: 5 } } }), true);
  assert.equal(button().hidden, true);
});

test("the notice about perceiving names the controls in use", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const box = host();
  const banner = createNoticeBanner(box, data.text);
  banner.show({ id: 1, kind: "perceive_hint", code: null }, "keyboard");
  assert.equal(box.textContent, "按 F 感知附近的水流。");
  banner.show({ id: 2, kind: "perceive_hint", code: null }, "touch");
  assert.equal(box.textContent, "点“感知”，感知附近的水流。");
  assert.equal(box.classList.contains("notice-warn"), false);
  t.mock.timers.tick(5000);
  assert.equal(box.hidden, true);
});
