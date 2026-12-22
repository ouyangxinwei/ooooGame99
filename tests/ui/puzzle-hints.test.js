// Hints for puzzles (0185): when they are offered, how far they are told, and the one reminder.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bootstrap } from "../../game/app/bootstrap.js";
import { buildGameData } from "../../game/app/game-data.js";
import { createPuzzleReminder } from "../../game/app/puzzle-reminder.js";
import { createSettings } from "../../game/app/settings.js";
import { checkPuzzleHints, getOpenHint } from "../../game/rules/puzzle-hints.js";
import { createInitialState } from "../../game/rules/state.js";
import { createControlHints } from "../../game/ui/control-hints.js";
import { allElements, createFakeDocument, findButton } from "../fixtures/fake-dom.js";
import { createFakeWindow } from "../fixtures/fake-window.js";
import { createFakeStorage, currentSave, loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const saveText = readFileSync(new URL("../fixtures/saves/v2-ch01-cp06.json", import.meta.url), "utf8");
const CP06 = currentSave(saveText).state;
const AT_VALVE = { ...CP06, player: { ...CP06.player, x: 560, y: 340 }, flags: { ...CP06.flags, ch01_a04_guardian_stopped: true }, events: { ...CP06.events, "CH01-E018": { status: "completed" } } };
const { setInterval: realSetInterval } = globalThis;
globalThis.setInterval = (...args) => realSetInterval(...args).unref();

test("a hint is offered near an unsolved puzzle only, and not before the guardian stopped or in a fight", () => {
  assert.equal(getOpenHint(AT_VALVE, data)?.id, "hints.ch01-diversion");
  assert.equal(getOpenHint({ ...AT_VALVE, player: { ...AT_VALVE.player, x: 100 } }, data), null);
  assert.equal(getOpenHint({ ...AT_VALVE, flags: {} }, data), null);
  assert.equal(getOpenHint({ ...AT_VALVE, world: { encounter: {} } }, data), null);
  assert.equal(getOpenHint({ ...AT_VALVE, events: { ...AT_VALVE.events, "CH01-E006": { status: "completed" } } }, data), null);
});

test("every trial puzzle has its own hints, and missing or broken ones are reported", () => {
  const trial = buildGameData({ trial: "puzzles" });
  assert.equal(Object.keys(trial.puzzleHints).length, Object.keys(trial.puzzles).length);
  assert.deepEqual(checkPuzzleHints(trial), []);
  assert.equal(checkPuzzleHints({ ...trial, puzzleHints: {} }).length, 5);
  const broken = withChanges((copy) => Object.assign(copy.puzzleHints["hints.ch01-diversion"], { lines: ["一"], markerIds: ["x"], eventId: "x", afterFlag: "x" }));
  assert.equal(checkPuzzleHints(broken).length, 4);
});

test("the reminder comes once, after long at the puzzle or after putting it back three times", () => {
  const { remindSteps } = data.config.puzzleHints;
  const reminder = createPuzzleReminder(data);
  for (let i = 0; i < remindSteps - 1; i += 1) reminder.step(AT_VALVE, []);
  assert.equal(reminder.isShown(), false);
  reminder.step(AT_VALVE, []);
  assert.equal(reminder.isShown(), true);
  for (let i = 0; i < 300; i += 1) reminder.step(AT_VALVE, []);
  assert.equal(reminder.isShown(), false, "five seconds");
  for (let i = 0; i < remindSteps; i += 1) reminder.step(AT_VALVE, []);
  assert.equal(reminder.isShown(), false, "only once");

  const trial = buildGameData({ trial: "puzzles" });
  const state = createInitialState({ data: trial, checkpointId: trial.config.startCheckpointId, seed: 1 });
  const [hint] = Object.values(trial.puzzleHints);
  const marker = trial.areas[hint.areaId].markers.find(({ id }) => id === hint.markerIds[0]);
  const there = { ...state, player: { ...state.player, x: marker.x, y: marker.y } };
  const other = createPuzzleReminder(trial);
  const reset = [{ type: "puzzle.reset", context: { puzzleId: "puzzle.trial-split" } }];
  other.step(there, reset);
  other.step(there, reset);
  assert.equal(other.isShown(), false);
  other.step(there, reset);
  assert.equal(other.isShown(), true);
  other.step({ ...there, player: { ...there.player, x: -900 } }, []);
  assert.equal(other.isShown(), false, "gone with the puzzle");
});

test("time in the bag does not count, and nothing is used up behind it", () => {
  const save = currentSave(saveText);
  const at = { ...save, state: { ...save.state, player: { ...save.state.player, x: 560, y: 340 }, flags: AT_VALVE.flags, events: AT_VALVE.events } };
  const win = createFakeWindow({ storage: createFakeStorage({ "silent-realm.save": JSON.stringify(at) }) });
  bootstrap(win);
  win.frame();
  const reminded = () => allElements(win.root).some((element) => !element.hidden && element.textContent.startsWith("想要提示"));
  findButton(win.root, "继续游戏").click();
  win.key("KeyB");
  let seen = false;
  for (let i = 0; i < 5700; i += 1) { win.frame(); seen ||= reminded(); }
  assert.equal(seen, false);
  win.key("KeyB");
  for (let i = 0; i < 5500; i += 1) { win.frame(); seen ||= reminded(); }
  assert.equal(seen, true);
});

test("the line over the view says it beside what can be done", () => {
  const host = createFakeDocument().createElement("div");
  const hints = createControlHints(host, data);
  const show = (extra) => { hints.update({ state: AT_VALVE, runStatus: "running", controlMode: "manual", ...extra }, "keyboard"); return host.textContent; };
  assert.equal(show({ puzzleReminder: true }), "想要提示，可以打开暂停菜单。　E 操作：导流阀");
  assert.equal(show({ puzzleReminder: false }), "E 操作：导流阀");
});

test("the setting is kept, and on for those who never chose", () => {
  const storage = createFakeStorage({ "silent-realm.settings": JSON.stringify({ volume: 60 }) });
  const settings = createSettings(storage);
  assert.equal(settings.get().puzzleReminder, true);
  settings.set({ puzzleReminder: false });
  assert.equal(createSettings(storage).get().puzzleReminder, false);
});

test("the pause menu tells one line more each time, and begins again after a save is read", () => {
  const save = currentSave(saveText);
  const at = { ...save, state: { ...save.state, player: { ...save.state.player, x: 560, y: 340 }, flags: AT_VALVE.flags, events: AT_VALVE.events } };
  const win = createFakeWindow({ storage: createFakeStorage({ "silent-realm.save": JSON.stringify(at) }) });
  bootstrap(win);
  win.frame();
  const menu = () => allElements(win.root).find((element) => element.classList.contains("menu"));
  const press = (text, host = menu()) => { const button = findButton(host, text); assert.ok(button && !button.disabled, text); button.click(); win.frame(); };
  press("继续游戏");
  win.key("Escape");
  if (!findButton(menu(), "提示")) return assert.fail(menu().textContent);
  press("提示");
  const { lines } = data.puzzleHints["hints.ch01-diversion"];
  const told = () => lines.filter((line) => menu().textContent.includes(line)).length;
  assert.equal(told(), 1);
  press("再说一点");
  press("再说一点");
  assert.equal(told(), 3);
  assert.equal(findButton(menu(), "再说一点").disabled, true);
  press("返回");
  press("提示");
  assert.equal(told(), 3, "what was told can be read again");
  press("返回");
  press("存档");
  allElements(menu()).find((element) => element.tagName === "BUTTON" && element.textContent === "读取").click();
  press("确定", allElements(win.root).find((element) => element.classList.contains("confirm")));
  win.key("Escape");
  press("提示");
  assert.equal(told(), 1);
});
