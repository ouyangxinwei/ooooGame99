// The whole page on a stand-in window (0170): menus, map, saves, settings and the gamepad.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bootstrap } from "../../game/app/bootstrap.js";
import { getMapView } from "../../game/rules/world-map.js";
import { allElements, findButton } from "../fixtures/fake-dom.js";
import { createFakeWindow } from "../fixtures/fake-window.js";
import { createFakeStorage, currentSave, loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const fixture = (name) => readFileSync(new URL(`../fixtures/saves/${name}.json`, import.meta.url), "utf8");
const CP07 = fixture("v2-ch01-cp07");
const KEY = "silent-realm.save";

// The debug panel's timer must not keep the test process waiting.
const { setInterval: realSetInterval } = globalThis;
globalThis.setInterval = (...args) => realSetInterval(...args).unref();

function openPage(options) {
  const win = createFakeWindow(options);
  bootstrap(win);
  win.frame();
  const byClass = (name) => allElements(win.root).find((element) => element.classList.contains(name));
  const press = (text, host = byClass("menu")) => {
    const button = findButton(host, text);
    assert.ok(button && !button.disabled, `button ${text}`);
    button.click();
    win.frame();
  };
  return { win, press, menu: () => byClass("menu"), confirm: () => byClass("confirm"), bar: () => byClass("controls"), title: () => (byClass("menu").hidden ? null : byClass("menu").getAttribute("aria-label")) };
}

test("the start menu offers to go on only with a save, and a new game asks before it can replace one", () => {
  const fresh = openPage();
  assert.equal(fresh.title(), "沉寂之境");
  assert.equal(findButton(fresh.menu(), "继续游戏").disabled, true);
  fresh.press("新游戏");
  assert.equal(fresh.title(), null, "nothing to lose: it starts at once");
  const { press, title, confirm } = openPage({ storage: createFakeStorage({ [KEY]: CP07 }) });
  press("新游戏");
  assert.equal(confirm().hidden, false);
  press("取消", confirm());
  assert.equal(title(), "沉寂之境");
  press("继续游戏");
  assert.equal(title(), null);
});

test("Esc opens the pause menu and leads back through it, one window at a time", () => {
  const { win, press, title } = openPage();
  press("新游戏");
  win.key("Escape");
  assert.equal(title(), "已暂停");
  press("设置");
  assert.equal(title(), "设置");
  win.key("Escape");
  assert.equal(title(), "已暂停");
  win.key("Escape");
  assert.equal(title(), null);
});

test("the map holds the game still and goes back to playing or to the pause menu, as it was", () => {
  const { win, press, title } = openPage();
  press("新游戏");
  win.key("KeyM");
  assert.equal(title(), "地图");
  win.key("KeyM");
  assert.equal(title(), null);
  win.key("Escape");
  press("地图");
  press("返回");
  assert.equal(title(), "已暂停");
});

test("a manual slot keeps the last automatic save, asks before it is replaced, and loads again", () => {
  const storage = createFakeStorage({ [KEY]: CP07 });
  const { win, press, menu, confirm, title } = openPage({ storage });
  press("读取存档");
  assert.match(menu().textContent, /自动存档　第一章 · 节点恢复前/);
  assert.match(menu().textContent, /手动存档 1　空/);
  press("存到这里");
  assert.match(menu().textContent, /手动存档 1　第一章 · 节点恢复前/);
  assert.equal(JSON.parse(storage.getItem(`${KEY}.slot-1`)).checkpointId, "CH01-CP07");
  press("存到这里");
  assert.match(confirm().textContent, /已有存档/);
  press("取消", confirm());
  storage.setItem(`${KEY}.slot-2`, "{broken");
  storage.setItem(`${KEY}.slot-3`, fixture("v2-ch01-cp03"));
  press("返回");
  press("读取存档");
  assert.match(menu().textContent, /手动存档 2　无法使用/);
  const reads = allElements(menu()).filter((element) => element.tagName === "BUTTON" && element.textContent === "读取");
  assert.deepEqual(reads.map((button) => button.disabled), [false, false, true, false]);
  reads[3].click();
  press("确定", confirm());
  assert.equal(title(), null, "it plays on at once");
  assert.equal(JSON.parse(storage.getItem(KEY)).checkpointId, "CH01-CP03", "an old save is upgraded and becomes the automatic one");
  win.frame(5);
});

test("the bag asks before an upgrade; the question goes with the bag, and nothing is upgraded behind it", () => {
  const save = JSON.parse(fixture("v4-ch01-cp06-upgraded"));
  Object.assign(save.state.player.items, { "item.coin": 5, "item.raider-bark": 1, "weapon.gauging-pole": 1 });
  const { win, press, confirm } = openPage({ storage: createFakeStorage({ [KEY]: JSON.stringify(save) }) });
  const bag = () => allElements(win.root).find((element) => element.classList.contains("bag"));
  const ask = () => allElements(bag()).find((element) => element.tagName === "BUTTON" && element.textContent.startsWith("升级") && !element.disabled).click();
  press("继续游戏");
  win.key("KeyB");
  win.frame(2);
  ask();
  assert.equal(confirm().hidden, false);
  assert.match(confirm().textContent, /不能退回/);
  win.key("KeyB");
  win.frame(2);
  assert.deepEqual([bag().hidden, confirm().hidden], [false, false], "the question comes first");
  press("取消", confirm());
  assert.match(bag().textContent, /旧测水杆　已升级 0/);
  ask();
  press("关闭", bag());
  assert.deepEqual([bag().hidden, confirm().hidden], [true, true]);
  win.key("KeyB");
  win.frame(2);
  assert.match(bag().textContent, /旧测水杆　已升级 0/);
  ask();
  press("确定", confirm());
  win.frame(5);
  assert.match(bag().textContent, /旧测水杆　已升级 1/);
});

test("a full or missing storage never breaks the slots", () => {
  const storage = createFakeStorage({ [KEY]: CP07 });
  const { press, menu } = openPage({ storage });
  storage.setItem = () => { throw new Error("full"); };
  press("读取存档");
  press("存到这里");
  assert.match(menu().textContent, /手动存档 1　空/);
});

test("a slot's own message is not replaced by the note of an earlier automatic save", () => {
  const storage = createFakeStorage();
  const { win, press } = openPage({ storage });
  const note = () => allElements(win.root).find((element) => element.classList.contains("save-note")).textContent;
  press("新游戏");
  win.key("KeyD");
  for (let i = 0; i < 600 && !storage.getItem(KEY); i += 1) win.frame();
  win.keyUp("KeyD");
  assert.equal(note(), "已自动存档");
  win.key("Escape");
  press("存档");
  press("存到这里");
  win.frame(3);
  assert.equal(note(), "已存到手动存档");
  storage.setItem = () => { throw new Error("full"); };
  press("存到这里");
  press("确定", allElements(win.root).find((element) => element.classList.contains("confirm")));
  win.frame(3);
  assert.match(note(), /没有存成功/);
});

test("a storage that stops answering and a refused gamepad leave the game running", () => {
  const storage = createFakeStorage({ [KEY]: CP07, [`${KEY}.slot-1`]: CP07 });
  const { win, press, title, menu, confirm } = openPage({ storage });
  win.navigator.getGamepads = () => { throw new Error("SecurityError"); };
  win.frame(2);
  press("读取存档");
  storage.getItem = () => { throw new Error("gone"); };
  allElements(menu()).filter((element) => element.textContent === "读取" && element.tagName === "BUTTON")[1].click();
  press("确定", confirm());
  win.frame(2);
  assert.equal(title(), "存档");
});

test("the map goes back to the window it was opened over", () => {
  const { win, press, title } = openPage();
  press("新游戏");
  win.key("Escape");
  press("设置");
  win.key("KeyM");
  assert.equal(title(), "地图");
  win.key("KeyM");
  assert.equal(title(), "设置");
});

test("a stick held while the menu opens does not move in it, and an idle pad does not block another", () => {
  const { win, press } = openPage();
  press("新游戏");
  const { pad, tap } = createPad();
  win.pads = [createPad().pad, pad];
  pad.axes = [0, 1];
  win.frame(3);
  tap(win, 9);
  win.frame(3);
  assert.equal(win.document.activeElement.textContent, "继续");
  pad.axes = [0, 0];
  win.frame();
  pad.axes = [0, 1];
  win.frame();
  assert.equal(win.document.activeElement.textContent, "地图");
});

test("a button at its limit passes the focus on", () => {
  const { win, press, menu } = openPage();
  press("设置");
  for (let i = 0; i < 4; i += 1) {
    findButton(menu(), "小一点").focus();
    press("小一点");
  }
  assert.equal(findButton(menu(), "小一点").disabled, true);
  assert.equal(win.document.activeElement.textContent, "大一点");
});

test("settings are kept for the next visit, and unreadable ones fall back", () => {
  const storage = createFakeStorage({ "silent-realm.settings": "{broken" });
  const { win, press, menu } = openPage({ storage });
  press("设置");
  assert.match(menu().textContent, /音量 100%/);
  press("小一点");
  press("大", menu().children.find((row) => row.textContent.startsWith("文字")));
  press("关");
  assert.equal(win.root.children.some((element) => element.classList.contains("text-large")), true);
  const again = openPage({ storage });
  again.press("设置");
  assert.match(again.menu().textContent, /总音量 80%/);
  assert.match(again.menu().textContent, /音效 100%/);
  assert.equal(findButton(again.menu(), "关").getAttribute("aria-pressed"), "true");
});

/** A pad with the standard layout. */
function createPad() {
  const pad = { connected: true, mapping: "standard", axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
  const tap = (win, index) => {
    pad.buttons[index].pressed = true;
    win.frame();
    pad.buttons[index].pressed = false;
    win.frame();
  };
  return { pad, tap };
}

test("a gamepad starts, walks, pauses and moves through the menus", () => {
  const { win, title, menu } = openPage();
  const { pad, tap } = createPad();
  win.pads = [null, pad];
  win.document.activeElement = null;
  tap(win, 0);
  assert.equal(title(), "沉寂之境", "the first press only finds the first button");
  assert.match(menu().textContent, /左摇杆/, "the menu names the pad's controls");
  tap(win, 0);
  assert.equal(title(), null, "新游戏 is the first button that can be pressed without a save");
  const line = () => allElements(win.root).find((element) => element.classList.contains("hints")).textContent;
  assert.match(line(), /A 交互/);
  pad.axes = [1, 0];
  win.frame(30);
  pad.axes = [0, 0];
  tap(win, 9);
  assert.equal(title(), "已暂停");
  const focused = win.document.activeElement.textContent;
  tap(win, 13);
  assert.notEqual(win.document.activeElement.textContent, focused);
  tap(win, 1);
  assert.equal(title(), null, "B goes back");
  tap(win, 8);
  assert.equal(title(), "地图");
  tap(win, 8);
  assert.equal(title(), null);
});

test("on a gamepad B is the learned skill in a fight; without enough stamina the page says so once", () => {
  const save = JSON.parse(fixture("v4-ch01-cp06-upgraded"));
  const { state } = save;
  Object.assign(state.player.build, { level: 3, exp: 30, learnedSkills: ["talent.steady-breath", "skill.brace"], carriedSkillId: "skill.brace" });
  const { win, press } = openPage({ storage: createFakeStorage({ [KEY]: JSON.stringify(save) }) });
  const byClass = (name) => allElements(win.root).find((element) => element.classList.contains(name));
  const { pad, tap } = createPad();
  win.pads = [pad];
  press("继续游戏");
  // East, to the guardian.
  pad.axes = [1, 0];
  for (let i = 0; i < 900 && !byClass("hints").textContent.includes("B 稳住"); i += 1) win.frame();
  pad.axes = [0, 0];
  win.frame();
  assert.match(byClass("hints").textContent, /B 稳住$/);
  tap(win, 1);
  win.frame(70);
  assert.match(byClass("hints").textContent, /B 稳住（气力不足）/);
  tap(win, 1);
  assert.match(byClass("notice").textContent, /等它砸空/, "what the fight began with can still be read");
  win.frame(330);
  tap(win, 1);
  win.frame(70);
  tap(win, 1);
  assert.equal(byClass("notice").textContent, "气力不足");
});

test("the map shows explored places, the next one as unknown, and never more", () => {
  const view = (name) => getMapView(currentSave(fixture(name)).state, data);
  const names = ({ places }) => places.map((place) => place.name);
  assert.deepEqual(names(view("v2-ch01-cp03")), ["边境村庄", "枯溪小径", null]);
  const node = view("v2-ch01-cp07");
  assert.deepEqual(names(node), ["边境村庄", "枯溪小径", "枯溪森林", "旧水道遗迹", "源流节点"]);
  assert.equal(node.places.at(-1).marks[0].label, "未恢复");
  assert.equal(node.places.filter((place) => place.player).length, 1);
  for (const { name, w, h, areaId } of node.places) assert.equal(w / h > 1.7 && w / h < 1.8, true, `${name} ${areaId}: the shape of its area`);
});

test("the note about an old page asks during a run, then stops the game and loads fresh files once", async () => {
  const win = createFakeWindow();
  let reloads = 0;
  win.fetch = async () => ({ ok: true, text: async () => 'export const GAME_VERSION = "9.9.9";' });
  bootstrap(win, { reload: () => { reloads += 1; } });
  await new Promise((resolve) => { setImmediate(resolve); });
  const byClass = (name) => allElements(win.root).find((element) => element.classList.contains(name));
  findButton(byClass("menu"), "新游戏").click();
  win.frame();
  findButton(byClass("version-note"), "刷新").click();
  assert.equal(reloads, 0, "asks first");
  findButton(byClass("confirm"), "确定").click();
  assert.equal(reloads, 1);
  assert.match(byClass("version-note").textContent, /正在取得新文件/);
  win.key("Escape");
  win.frame(3);
  assert.equal(byClass("menu").getAttribute("aria-label"), "已暂停", "the run stays paused");
  assert.equal(byClass("menu").hidden, false);
});

test("the note to turn the phone stays closed once closed", () => {
  const { win, press } = openPage();
  const note = () => allElements(win.root).find((element) => element.classList.contains("turn-note"));
  assert.match(note().textContent, /请把手机横过来玩。如果画面没有跟着转，请关闭手机的方向锁定。/);
  assert.notEqual(note().hidden, true, "the style sheet decides when it shows");
  press("关闭", note());
  press("新游戏");
  win.frame(3);
  assert.equal(note().hidden, true);
});

test("an error while the game is put together offers the same reload", () => {
  const win = createFakeWindow();
  let reloads = 0;
  win.ResizeObserver = class { constructor() { throw new Error("broken part"); } };
  bootstrap(win, { reload: () => { reloads += 1; } });
  const button = findButton(win.root, "重新加载");
  button.click();
  assert.equal(reloads, 1);
  assert.equal(button.disabled, true);
});
