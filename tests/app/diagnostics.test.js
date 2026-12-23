// 0202: what the log says about starting, failing and playing (standard 8.4, 8.5), on the whole page.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { bootstrap } from "../../game/app/bootstrap.js";
import { createPadReader } from "../../game/app/browser.js";
import { createSettings } from "../../game/app/settings.js";
import { getRecentLogs, resetLogs } from "../../game/core/logger.js";
import { createAssetStore } from "../../game/render/asset-store.js";
import { allElements, createFakeDocument, findButton } from "../fixtures/fake-dom.js";
import { createFakeWindow } from "../fixtures/fake-window.js";
import { createFakeStorage, createRecordingLogger } from "../fixtures/game-data.js";

const KEY = "silent-realm.save";
const SAVE = readFileSync(new URL("../fixtures/saves/v2-ch01-cp07.json", import.meta.url), "utf8");
// The debug panel's timer must not keep the test process waiting.
const { setInterval: realSetInterval } = globalThis;
globalThis.setInterval = (...args) => realSetInterval(...args).unref();

const events = () => getRecentLogs(500).map(({ event }) => event);
const find = (name) => getRecentLogs(500).filter(({ event }) => event === name);

function open(options) {
  resetLogs();
  const win = createFakeWindow(options);
  bootstrap(win);
  win.frame();
  const press = (text) => {
    const button = findButton(win.root, text);
    assert.ok(button && !button.disabled, `button ${text}`);
    button.click();
    win.frame();
  };
  return { win, press, text: () => win.root.textContent };
}

test("starting the page is logged from beginning to end", () => {
  open();
  const seen = events();
  assert.ok(seen.includes("app.boot.started") && seen.indexOf("app.boot.completed") > seen.indexOf("app.boot.started"), seen.join());
  assert.ok(find("app.boot.completed").every(({ level }) => level === "INFO"));
});

test("a page that cannot be built says so on the screen and in the log", () => {
  resetLogs();
  const win = createFakeWindow();
  win.ResizeObserver = class { constructor() { throw new Error("no observer"); } };
  bootstrap(win);
  assert.deepEqual(find("app.boot.failed").map(({ level, context, error }) => [level, context.stage, error.message]), [["ERROR", "page", "no observer"]]);
  assert.equal(events().includes("app.boot.completed"), false);
  assert.match(win.root.textContent, /no observer/);
});

test("a frame that cannot be drawn stops the page and is logged once", () => {
  const { win, press, text } = open();
  press("新游戏");
  const broken = allElements(win.root).find((element) => element.tagName === "CANVAS");
  Object.defineProperty(broken, "width", { get() { throw new Error("no canvas"); }, set() { throw new Error("no canvas"); } });
  win.frame(3);
  assert.deepEqual(find("loop.render.failed").map(({ level, context }) => [level, context.stage]), [["ERROR", "frame"]]);
  assert.match(text(), /no canvas/);
});

test("standing and walking write nothing into the log, also with ?log=debug", () => {
  const { win, press } = open({ search: "?log=debug" });
  press("新游戏");
  // The stand-in window has no sound, which is noticed at the first key.
  win.key("KeyD");
  win.keyUp("KeyD");
  win.frame(120);
  const before = events().length;
  win.key("KeyD");
  win.frame(30);
  win.keyUp("KeyD");
  win.frame(30);
  assert.deepEqual(events().slice(before), []);
});

test("?log=debug shows the fine entries in the console, and without it they stay out", () => {
  for (const [search, expected] of [["?log=debug", true], ["", false]]) {
    const { win } = open({ search });
    const shown = [];
    win.console.debug = (text) => shown.push(text);
    const zone = allElements(win.root).find((element) => element.children.some((child) => child.className === "touch-stick"));
    zone.setPointerCapture = () => { throw new Error("gone"); };
    zone.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
    zone.dispatch("pointerdown", { pointerId: 1, clientX: 5, clientY: 5 });
    assert.equal(shown.some((text) => text.includes("touch.capture.failed")), expected, search);
    assert.equal(find("touch.capture.failed")[0].context.message, "gone");
  }
});

test("keeping, exporting and reading a save each have their own entry", () => {
  const { win, press } = open({ storage: createFakeStorage({ [KEY]: SAVE }) });
  assert.deepEqual(find("save.migrated").map(({ level }) => level), ["INFO"]);
  assert.ok(events().includes("save.local.loaded"));
  win.URL = { createObjectURL: () => "", revokeObjectURL() {} };
  win.Blob = class {};
  press("存档");
  press("存到这里");
  assert.ok(events().includes("save.slot.written"));
  assert.equal(events().includes("save.exported"), false, "keeping a copy is no export");
  press("导出存档");
  assert.equal(find("save.exported").length, 1);
});

test("a mistyped trial plays the normal game with its save, and says so in the log", () => {
  const { win } = open({ search: "?trial=bosss", storage: createFakeStorage({ [KEY]: SAVE }) });
  assert.deepEqual(find("app.trial.unknown").map(({ level, context }) => [level, context.trial]), [["WARN", "bosss"]]);
  assert.equal(findButton(win.root, "继续游戏").disabled, false);
  open({ search: "?trial=boss" });
  assert.equal(events().includes("app.trial.unknown"), false);
});

test("a picture that is missing or too small is named in the log", () => {
  resetLogs();
  const images = [];
  const ownerDocument = { baseURI: "http://localhost/game/", createElement: () => { const image = createFakeDocument().createElement("img"); images.push(image); return image; } };
  const store = createAssetStore({ ownerDocument }, { a: { id: "a", file: "a.png", width: 10, height: 10 }, b: { id: "b", file: "b.png", width: 10, height: 10 }, c: { id: "c", file: "c.png", width: 10, height: 10 } });
  images[0].dispatch("error");
  Object.assign(images[1], { complete: true, naturalWidth: 5, naturalHeight: 10 }).dispatch("load");
  Object.assign(images[2], { complete: true, naturalWidth: 10, naturalHeight: 10 }).dispatch("load");
  assert.deepEqual(getRecentLogs(10).map(({ level, event, context }) => [level, event, context.assetId]), [["WARN", "asset.load.failed", "a"], ["WARN", "asset.size.wrong", "b"]]);
  assert.deepEqual([store.get("a"), store.get("b"), store.get("c") !== null], [null, null, true]);
});

test("settings that cannot be read or kept are logged, a refused write only once", () => {
  const logger = createRecordingLogger();
  const storage = createFakeStorage({ "silent-realm.settings": "{broken" });
  const settings = createSettings(storage, logger);
  assert.equal(settings.get().volume, 100);
  storage.failWrites = true;
  settings.set({ volume: 60 });
  settings.set({ volume: 40 });
  assert.equal(settings.get().volume, 40, "the choice holds for this page");
  storage.failReads = true;
  createSettings(storage, logger);
  assert.deepEqual(logger.entries.map(({ level, event }) => `${level} ${event}`), ["WARN settings.invalid", "WARN settings.write.failed", "WARN settings.read.failed", "WARN settings.read.failed"]);
});

test("refused gamepads are logged once, though they are asked for in every frame", () => {
  const logger = createRecordingLogger();
  const read = createPadReader({ navigator: { getGamepads() { throw new Error("not allowed"); } } }, logger);
  assert.deepEqual([read(), read()], [[], []]);
  assert.deepEqual(logger.entries.map(({ event }) => event), ["input.gamepads.refused"]);
});

test("the start menu explains the touch controls after a tap", () => {
  const { win } = open();
  assert.match(win.root.textContent, /WASD/);
  win.emit("pointerdown", { pointerType: "touch" });
  assert.match(win.root.textContent, /WASD/, "the button under the finger stays until it is pressed");
  win.emit("click", {});
  assert.doesNotMatch(allElements(win.root).find((element) => element.classList.contains("menu")).textContent, /WASD/);
});

test("the preview of new pictures has a save of its own", () => {
  const real = createFakeStorage({ [KEY]: SAVE });
  const { win } = open({ search: "?art=1", storage: real });
  assert.equal(findButton(win.root, "继续游戏").disabled, true);
  assert.equal(real.getItem(KEY), SAVE);
  assert.ok(events().includes("app.art.preview"));
});
