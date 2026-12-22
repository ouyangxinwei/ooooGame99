// The question before something is lost, the notes about saves and versions, and states told in words (0169).
import test from "node:test";
import assert from "node:assert/strict";
import { createPageMenus } from "../../game/app/page-menus.js";
import { createController } from "../../game/app/controller.js";
import { createSaveStore, getTrialStorageKey } from "../../game/app/save-store.js";
import { STEP_MS } from "../../game/rules/constants.js";
import { createBagPanel } from "../../game/ui/bag-panel.js";
import { createVersionNote } from "../../game/ui/version-note.js";
import { createFakeDocument, findButton } from "../fixtures/fake-dom.js";
import { createFakeStorage, loadGameData, createRecordingLogger } from "../fixtures/game-data.js";

const data = loadGameData();
const doc = createFakeDocument();
const host = () => doc.createElement("div");

function newController(storage = createFakeStorage()) {
  return createController({ data, checkpointId: "CH01-CP01", seed: 1, logger: createRecordingLogger(), saveStore: createSaveStore(storage), now: () => "2026-12-22T00:00:00.000Z" });
}

test("a question starts on the harmless answer; no changes nothing, yes does it", () => {
  const controller = newController();
  controller.start();
  controller.pause();
  const shell = { bagHost: host(), shopHost: host(), confirmHost: host() };
  const menus = createPageMenus({ shell, data, controller, menu: { request() {} }, releaseInputs() {} });
  let done = 0;
  menus.confirm("restart", () => { done += 1; });
  assert.ok(shell.confirmHost.textContent.startsWith("从头重新开始？"));
  assert.equal(doc.activeElement.textContent, "取消", "a hasty key press loses nothing");
  findButton(shell.confirmHost, "取消").click();
  assert.equal(done, 0);
  assert.equal(shell.confirmHost.hidden, true);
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
  createSaveStore(storage, getTrialStorageKey("shop")).write("trial");
  createSaveStore(storage, getTrialStorageKey("enemies")).write("another");
  assert.equal(createSaveStore(storage).read(), "real");
  assert.equal(createSaveStore(storage, getTrialStorageKey("shop")).read(), "trial");
});

test("the bag offers an upgrade with its effect and price, says what is missing, and reports the choice", () => {
  const box = host();
  const chosen = [];
  const bag = createBagPanel(box, data, { onChoose() {}, onUpgrade: (id) => chosen.push(id), onClose() {} });
  const { state } = newController().getSnapshot();
  const show = (items, weaponLevels = {}) => {
    bag.setOpen(true);
    bag.update({ state: { ...state, player: { ...state.player, items, build: { ...state.player.build, weaponLevels } } }, controlMode: "manual" });
  };
  show({ "item.coin": 2 });
  assert.equal(findButton(box, "升级").disabled, true);
  assert.ok(box.textContent.includes("需要 旧铜钱 5、硬树皮 1；还差 旧铜钱 3、硬树皮 1"), box.textContent);
  assert.ok(findButton(box, "收招时间 -4"));
  show({ "item.coin": 5, "item.raider-bark": 1 });
  findButton(box, "升级").click();
  assert.deepEqual(chosen, ["weapon.basic"]);
  show({}, { "weapon.basic": 2 });
  assert.ok(box.textContent.includes("已到最高"));
  assert.ok(!findButton(box, "升级"));
});

test("the skill page shows points and paths, and reports learning, choosing and giving back", () => {
  const box = host();
  const asked = [];
  const bag = createBagPanel(box, data, { onChoose() {}, onUpgrade() {}, onSkills: (...change) => asked.push(change), onClose() {} });
  const { state } = newController().getSnapshot();
  const show = (build, controlMode = "manual") => bag.update({ state: { ...state, player: { ...state.player, build: { ...state.player.build, ...build } } }, controlMode });
  bag.setOpen(true);
  show({});
  findButton(box, "技能").click();
  show({});
  assert.ok(box.textContent.includes("技能点 0　再得 10 经验升到等级 2，多 1 点"), box.textContent);
  assert.equal(findButton(box, "学会 轻步").disabled, true);
  show({ level: 4, exp: 60, learnedSkills: ["talent.light-step", "skill.dash"], carriedSkillId: null });
  assert.ok(box.textContent.includes("✓ 已学会 轻步"));
  findButton(box, "学会 远疾步").click();
  findButton(box, "带进战斗 疾步（气力 3）").click();
  findButton(box, "全部重新分配").click();
  assert.deepEqual(asked, [["learn", "talent.long-dash"], ["carry", "skill.dash"], ["reset", null]]);
  show({ level: 4, learnedSkills: ["talent.light-step"] }, "autopilot");
  bag.setOpen(true);
  show({ level: 4, learnedSkills: ["talent.light-step"] }, "autopilot");
  assert.equal(findButton(box, "全部重新分配").disabled, true);
});

test("on the skill page the focus stays with its button and never moves on to one that spends a point", () => {
  const box = host();
  const bag = createBagPanel(box, data, { onChoose() {}, onUpgrade() {}, onSkills() {}, onClose() {} });
  const { state } = newController().getSnapshot();
  const show = (build) => bag.update({ state: { ...state, player: { ...state.player, build: { ...state.player.build, ...build } } }, controlMode: "manual" });
  const focused = () => box.ownerDocument.activeElement?.textContent;
  bag.setOpen(true);
  show({ level: 4 });
  findButton(box, "技能").click();
  show({ level: 4 });
  findButton(box, "学会 轻步").focus();
  show({ level: 4, learnedSkills: ["talent.light-step"] });
  assert.equal(focused(), "技能", "learned for good: nothing left to press there");
  findButton(box, "学会 疾步").focus();
  const learned = ["talent.light-step", "skill.dash"];
  show({ level: 4, learnedSkills: learned, carriedSkillId: "skill.brace" });
  assert.match(focused(), /^带进战斗 疾步/);
  show({ level: 4, learnedSkills: learned, carriedSkillId: "skill.dash" });
  assert.match(focused(), /^✓ 已带上 疾步/);
  findButton(box, "全部重新分配").focus();
  show({ level: 4 });
  assert.equal(focused(), "技能");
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
  assert.equal(box.hidden, true);
  note.showWorking();
  assert.equal(box.hidden, false);
  assert.match(box.textContent, /正在取得新文件/);
  assert.equal(findButton(box, "刷新"), null);
  box.hidden = true;
  note.show({ status: "mismatch" });
  assert.equal(box.hidden, true);
});

test("the bag says in words what is in use and why nothing can be changed", () => {
  const box = host();
  const bag = createBagPanel(box, data, { onChoose() {}, onUpgrade() {}, onClose() {} });
  const { state } = newController().getSnapshot();
  bag.setOpen(true);
  bag.update({ state, controlMode: "manual" });
  assert.ok(findButton(box, "✓ 使用中"));
  assert.ok(!box.textContent.includes("不能更换"));
  bag.setOpen(true);
  bag.update({ state, controlMode: "autopilot" });
  assert.ok(box.textContent.includes("自动演示时不能更换、升级和学习"));
  assert.equal(findButton(box, "✓ 使用中").disabled, true);
});
