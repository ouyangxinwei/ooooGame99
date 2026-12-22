// The question before something is lost, the notes about saves and versions, and states told in words (0169).
import test from "node:test";
import assert from "node:assert/strict";
import { createPageMenus } from "../../game/app/page-menus.js";
import { createController } from "../../game/app/controller.js";
import { TRIAL_STORAGE_KEY, createSaveStore } from "../../game/app/save-store.js";
import { STEP_MS } from "../../game/rules/constants.js";
import { createBagPanel } from "../../game/ui/bag-panel.js";
import { createControlHints } from "../../game/ui/control-hints.js";
import { createVersionNote } from "../../game/ui/version-note.js";
import { createFakeDocument, findButton } from "../fixtures/fake-dom.js";
import { createFakeStorage, loadGameData, createRecordingLogger } from "../fixtures/game-data.js";

const data = loadGameData();
const doc = createFakeDocument();
const host = () => doc.createElement("div");

function newController(storage = createFakeStorage()) {
  return createController({ data, checkpointId: "CH01-CP01", seed: 1, logger: createRecordingLogger(), saveStore: createSaveStore(storage), now: () => "2026-12-22T00:00:00.000Z" });
}

test("a question holds the game still; no goes on at the same place, yes does it", () => {
  const controller = newController();
  controller.start();
  const shell = { bagHost: host(), shopHost: host(), confirmHost: host() };
  const menus = createPageMenus({ shell, data, controller, menu: { request() {} }, releaseInputs() {}, onAnswered() {} });
  let done = 0;
  menus.confirm("restart", () => { done += 1; });
  assert.equal(controller.getSnapshot().runStatus, "paused");
  assert.ok(shell.confirmHost.textContent.startsWith("从头重新开始？"));
  assert.equal(doc.activeElement.textContent, "取消", "a hasty key press loses nothing");
  findButton(shell.confirmHost, "取消").click();
  assert.equal(controller.getSnapshot().runStatus, "running");
  assert.equal(done, 0);
  assert.equal(shell.confirmHost.hidden, true);
  controller.pause();
  menus.confirm("restore", () => { done += 1; });
  menus.dialog.cancel();
  assert.equal(controller.getSnapshot().runStatus, "paused", "it was paused before the question");
  menus.confirm("restore", () => { done += 1; });
  findButton(shell.confirmHost, "确定").click();
  assert.equal(done, 1);
  assert.equal(menus.dialog.isOpen(), false);
});

test("every checkpoint save that reached the disk is counted for the small note; a failed one is not", () => {
  const run = (storage) => {
    const controller = newController(storage);
    controller.start();
    for (let i = 0; i < 60 * 20 && !controller.getSnapshot().save; i += 1) controller.advance(STEP_MS);
    return controller.getSnapshot();
  };
  assert.equal(run(createFakeStorage()).autoSaveCount, 1);
  const full = createFakeStorage();
  full.setItem = () => { throw new Error("full"); };
  const failed = run(full);
  assert.equal(failed.autoSaveCount, 0);
  assert.equal(failed.notice.kind, "write_failed");
});

test("a trial has a save of its own", () => {
  const storage = createFakeStorage();
  createSaveStore(storage).write("real");
  createSaveStore(storage, TRIAL_STORAGE_KEY).write("trial");
  assert.equal(createSaveStore(storage).read(), "real");
  assert.equal(createSaveStore(storage, TRIAL_STORAGE_KEY).read(), "trial");
});

test("the note about an old page stays until it is closed, and only for a real difference", () => {
  const box = host();
  let reloads = 0;
  const note = createVersionNote(box, data.text.versionNote, { onReload: () => { reloads += 1; } });
  note.show({ status: "unknown" });
  assert.equal(box.hidden, true);
  note.show({ status: "mismatch" });
  assert.equal(box.hidden, false);
  findButton(box, "刷新").click();
  assert.equal(reloads, 1);
  findButton(box, "关闭").click();
  note.show({ status: "mismatch" });
  assert.equal(box.hidden, true);
});

test("the bag says in words what is in use and why nothing can be changed", () => {
  const box = host();
  const bag = createBagPanel(box, data, { onChoose() {}, onClose() {} });
  const { state } = newController().getSnapshot();
  bag.setOpen(true);
  bag.update({ state, controlMode: "manual" });
  assert.ok(findButton(box, "✓ 使用中"));
  assert.ok(!box.textContent.includes("不能更换"));
  bag.setOpen(true);
  bag.update({ state, controlMode: "autopilot" });
  assert.ok(box.textContent.includes("自动演示时不能更换装备"));
  assert.equal(findButton(box, "✓ 使用中").disabled, true);
});

test("the start screen says which demo will run", () => {
  const box = host();
  const hints = createControlHints(box, data);
  const { state } = newController().getSnapshot();
  const line = (autopilotRoute) => {
    hints.update({ state, runStatus: "not_started", controlMode: "autopilot", autopilotRoute }, false);
    return box.textContent;
  };
  assert.match(line("main"), /主线路线/);
  assert.match(line("full"), /全部可选内容/);
});
