// 0208: the place where the waters meet, its two tables, and the choice that is never saved.
import assert from "node:assert/strict";
import test from "node:test";
import { createChooseIntent, createInteractIntent, createMoveIntent } from "../../game/rules/intents.js";
import { getOpenCommissions } from "../../game/rules/commissions.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { getPerceivedPaths, perceive } from "../../game/rules/perception.js";
import { getActiveDialogue, getInteractionPrompt, isDecorShown } from "../../game/rules/queries.js";
import { readFileSync } from "node:fs";
import { createPageMenus } from "../../game/app/page-menus.js";
import { createFakeDocument, findButton } from "../fixtures/fake-dom.js";
import { saveToText, serializeSave } from "../../game/save/save-codec.js";
import { withChanges } from "../fixtures/game-data.js";
import { createPlayerFrom, data, newController, runToEnd } from "../fixtures/playthrough.js";

const STEP = 1000 / 60;
const OLD_SAVE = JSON.stringify(JSON.parse(readFileSync(new URL("../fixtures/saves/v4-ch04-0.1.83.json", import.meta.url), "utf8")).at(-1));
/** The save at the entrance of the place, from the demo. */
const ARRIVED = (() => {
  const controller = newController();
  controller.importSave(OLD_SAVE);
  controller.resume();
  for (let i = 0; i < 40000 && controller.getSnapshot().save?.checkpointId !== "CH04-CP08"; i += 1) controller.advance(STEP);
  return controller.exportSave().text;
})();
const load = (more = {}) => {
  const controller = newController(more);
  assert.equal(controller.importSave(ARRIVED).ok, true);
  return controller;
};
const arrive = (change = (state) => state) => createPlayerFrom(change(load().getSnapshot().state));
const TABLE = { link: [[200, 360], [200, 300]], apart: [[760, 360], [760, 300]] };
const NAME = { link: "LINK", apart: "APART" };
const READ = { link: "ch04_link_desk_read", apart: "ch04_apart_desk_read" };
const ENDING = { link: "ch04_ending_link", apart: "ch04_ending_apart" };
const meet = (player) => { player.walk([450, 360]); player.interact(); };
const goTo = (player, side) => player.walk([player.state.player.x, 360], ...TABLE[side]);
/** What pressing the key says of a choice. */
const ask = (player) => player.send(createInteractIntent()).find(({ type }) => type === "choice.asked")?.context;
const ready = (side, change) => { const player = arrive(change); meet(player); goTo(player, side); player.interact(); return player; };

test("the tables wait for Vayne, are read once, and only then ask; asking changes nothing", () => {
  const player = arrive();
  assert.equal(player.state.progress.objectiveId, "CH04-OBJ-CONFLUENCE");
  for (const side of ["link", "apart"]) {
    goTo(player, side);
    player.interact();
  }
  assert.deepEqual([player.said, player.state.events["CH04-E014"], player.state.events["CH04-E015"]], [["先和维恩看看这里。", "先和维恩看看这里。"], undefined, undefined]);
  player.walk([760, 360]);
  meet(player);
  assert.deepEqual([player.state.progress.objectiveId, player.state.progress.quests["CH04-Q004"]], ["CH04-OBJ-CHOICE", "active"]);
  for (const side of ["link", "apart"]) {
    goTo(player, side);
    assert.equal(getInteractionPrompt(player.state, data).kind, "observable");
    assert.equal(ask(player), undefined, "the first press only opens the words on the table");
    assert.equal(getActiveDialogue(player.state, data).eventId, side === "link" ? "CH04-E014" : "CH04-E015");
    player.interact();
    assert.equal(player.state.flags[READ[side]], true);
    assert.equal(getInteractionPrompt(player.state, data).action, "确认选择");
    const before = player.state;
    const { text, targetId } = ask(player);
    assert.equal(targetId, `CH04-A06-${NAME[side]}`);
    assert.match(text, /^再按一次就决定了。/);
    assert.ok(text.includes(side === "link" ? "选“各地自守”，缺水的地方要等更久。" : "选“分散连接”，就要一直有人巡检和商量。"), "the price of the other one too");
    for (const key of ["flags", "events", "progress"]) assert.deepEqual(player.state[key], before[key], key);
    // Pressed again and again: it asks again, and never decides by itself.
    for (let i = 0; i < 20; i += 1) assert.ok(ask(player));
    assert.deepEqual(player.state.events, before.events);
  }
});

test("yes decides: the pool shows it, then it is spring; either side, whatever else was done, and only one of them", () => {
  for (const side of ["link", "apart"]) {
    const other = side === "link" ? "apart" : "link";
    const player = ready(side);
    assert.equal(player.state.flags[READ[other]], undefined, "one table is enough");
    const events = player.send(createChooseIntent(`CH04-A06-${NAME[side]}`));
    assert.ok(events.some(({ type, context }) => type === "flag.set" && context.flagId === ENDING[side]));
    assert.deepEqual([player.state.flags[ENDING[side]], player.state.flags[ENDING[other]]], [true, undefined]);
    const scenes = data.areas["CH04-A06"].decor.filter((item) => item.kind === "poolScenes" && isDecorShown(item, player.state.flags));
    assert.deepEqual(scenes.map(({ linked }) => linked), [side === "link"], "seen while its lines are read");
    assert.equal(player.state.progress.areaId, "CH04-A06");
    player.interact();
    assert.deepEqual([player.state.progress.areaId, player.state.progress.stage, player.state.progress.objectiveId, player.state.events["CH04-E016"].status], ["CH04-A07", "ch04_home", "CH04-OBJ-HOME", "completed"]);
    player.send(createChooseIntent(`CH04-A06-${NAME[other]}`));
    assert.equal(player.state.flags[ENDING[other]], undefined);
  }
});

test("a yes that does not fit where the player stands does nothing", () => {
  const unread = arrive();
  meet(unread);
  goTo(unread, "link");
  const far = ready("link");
  far.walk([200, 360], [400, 360]);
  const beside = ready("link");
  for (const [player, targetId] of [[unread, "CH04-A06-LINK"], [far, "CH04-A06-LINK"], [beside, "CH04-A06-APART"], [beside, "CH04-A06-LINK-READ"], [beside, "CH04-A06-VAYNE"], [beside, "nothing"]]) {
    const { events, flags } = player.state;
    assert.deepEqual(player.send(createChooseIntent(targetId)), [], targetId);
    assert.deepEqual([player.state.events, player.state.flags], [events, flags]);
  }
  // While its lines are read a second yes changes nothing either.
  beside.send(createChooseIntent("CH04-A06-LINK"));
  const { events } = beside.state;
  beside.send(createChooseIntent("CH04-A06-LINK"));
  assert.deepEqual(beside.state.events, events);
});

test("an unfinished commission is named before the choice and is over after it; one never taken is not", () => {
  const LOST = "石湾的名字还没有刻回去。现在决定，就来不及了。";
  const taken = (state) => ({ ...state, flags: { ...state.flags, ch04_commission_taken: true }, events: { ...state.events, "CH04-E018": { status: "completed" } }, progress: { ...state.progress, quests: { ...state.progress.quests, "CH04-Q005": "active" } } });
  const player = ready("apart", taken);
  assert.ok(ask(player).text.startsWith(`${LOST}再按一次就决定了。`));
  assert.equal(getOpenCommissions(player.state, data).length, 1);
  player.send(createChooseIntent("CH04-A06-APART"));
  player.interact();
  assert.deepEqual([player.state.progress.areaId, getOpenCommissions(player.state, data)], ["CH04-A07", []]);
  assert.ok(!ask(ready("apart")).text.includes("就来不及了"));
  // The name is back, only the one who waits does not know yet (review of 0208).
  const carved = ready("link", (state) => { const next = taken(state); return { ...next, flags: { ...next.flags, ch04_name_carved: true } }; });
  assert.ok(ask(carved).text.startsWith("还没有告诉等水的人，名字已经刻回去了。现在决定，就来不及了。再按一次就决定了。"));
});

test("nothing is saved from the choice on: the save leads back to it, and the other side can be chosen", () => {
  for (const route of ["main", "full"]) {
    const controller = load({ autopilotRoute: route });
    const side = route === "main" ? "link" : "apart";
    controller.resume();
    let last = null;
    const end = runToEnd(controller, ({ state, save, autoSaveCount }) => {
      if (state.events["CH04-E016"]) assert.equal(autoSaveCount, last, "no save after it");
      last = autoSaveCount;
      assert.equal(save.checkpointId, "CH04-CP08");
    });
    assert.deepEqual([end.progress.areaId, end.flags[ENDING[side]], end.flags[ENDING[side === "link" ? "apart" : "link"]]], ["CH04-A07", true, undefined], route);
    const again = newController();
    assert.equal(again.importSave(controller.exportSave().text).ok, true);
    const { state } = again.getSnapshot();
    assert.deepEqual([state.progress.areaId, state.events["CH04-E016"], state.flags.ch04_ending_link, state.flags.ch04_ending_apart], ["CH04-A06", undefined, undefined, undefined]);
  }
});

test("a save that holds a choice is refused, and a checkpoint passed after one saves nothing", () => {
  const save = JSON.parse(ARRIVED);
  save.state.events["CH04-E016"] = { status: "completed" };
  save.state.flags.ch04_ending_link = true;
  assert.equal(newController().importSave(JSON.stringify(save)).ok, false);
  // One that is right in all other things is refused for the choice alone.
  const made = ready("link");
  const write = (events = {}) => saveToText(serializeSave({ ...made.state, events: { ...made.state.events, ...events } }, { createdAt: "2026-12-23T00:00:00.000Z", gameVersion: "0.1.86" }));
  assert.equal(newController().importSave(write()).ok, true);
  made.send(createChooseIntent("CH04-A06-LINK"));
  assert.equal(newController().importSave(write({ "CH04-E016": { status: "completed" } })).ok, false);
  const chosen = arrive((state) => ({ ...state, player: { ...state.player, x: 80, y: 360 }, events: { ...state.events, "CH04-E016": { status: "in_progress" } } }));
  const passed = [];
  for (let i = 0; i < 25; i += 1) passed.push(...chosen.send(createMoveIntent(-1, 0)).filter(({ type }) => type === "checkpoint.reached"));
  assert.ok(chosen.state.player.x < 56);
  assert.deepEqual(passed, []);
});

test("perception: what comes in goes round once and out again; nothing breaks off", () => {
  const { state } = arrive();
  const { world } = perceive({ story: state, world: state.world, player: state.player }, data);
  assert.deepEqual(getPerceivedPaths({ ...state, world }, data).paths.map(({ end }) => end).sort(), ["flows", "flows", "flows", "flows", "flows", "swirls"]);
});

test("the page asks with the words of the table; the hasty answer changes nothing, and yes names what was asked", () => {
  const doc = createFakeDocument();
  const host = () => doc.createElement("div");
  const shell = { bagHost: host(), shopHost: host(), confirmHost: host(), menuHost: host() };
  const requests = [];
  const player = ready("link");
  const { text, targetId } = ask(player);
  const controller = { getSnapshot: () => ({ state: player.state, runStatus: "running", controlMode: "manual", runCount: 1, save: null }), pause: () => false };
  const menus = createPageMenus({ shell, data, controller, menu: { request: (intent) => requests.push(intent) }, releaseInputs() {} });
  menus.askInRun("choice", createChooseIntent(targetId), null, text);
  assert.ok(shell.confirmHost.textContent.includes(text));
  assert.equal(doc.activeElement.textContent, "再想想");
  doc.activeElement.click();
  assert.deepEqual([requests, shell.confirmHost.hidden], [[], true]);
  menus.askInRun("choice", createChooseIntent(targetId), null, text);
  findButton(shell.confirmHost, "确认选择").click();
  assert.deepEqual(requests, [{ type: "choose", targetId: "CH04-A06-LINK" }]);
});

test("nothing can be chosen at a table that was not read", () => {
  const player = arrive();
  const choose = () => { player.send(createChooseIntent("CH04-A06-LINK")); return player.state.events["CH04-E016"]; };
  player.walk(...TABLE.link);
  assert.equal(choose(), undefined);
  meet(player);
  player.walk(...TABLE.link);
  assert.equal(choose(), undefined);
  player.interact();
  assert.equal(choose().status, "in_progress");
});

test("what is asked stands in the design word for word", () => {
  const design = readFileSync(new URL("../../design/03-level-design/chapter-04/chapter-04-texts-v1.0.md", import.meta.url), "utf8");
  const { unfinished, unfinishedVariants, options } = data.events["CH04-E016"];
  for (const words of [unfinished, unfinishedVariants[0].text, "再按一次就决定了", ...Object.values(options).map(({ ask: all }) => all.replace("再按一次就决定了。", ""))]) assert.ok(design.includes(words), words);
});

test("the check finds a choice that cannot work", () => {
  const event = (c) => c.events["CH04-E016"];
  const area = (c) => c.areas["CH04-A06"];
  const plan = (c) => c.autopilotPlans["CH04-A06-PLAN"];
  for (const [change, problem] of [
    [(c) => { delete event(c).options.apart; }, /needs two options or more|is no option of/],
    [(c) => { delete event(c).unfinished; }, /the words for an unfinished commission/],
    [(c) => { event(c).unfinishedVariants[0].flag = "nope"; }, /wait for the unknown flag nope/],
    [(c) => { event(c).requires = { flags: ["nope"] }; }, /required flag nope is missing/],
    [(c) => { event(c).requires = { quests: { nope: "active" } }; }, /required quest nope is missing/],
    [(c) => { area(c).exits.at(-1).requiresFlags = ["ch04_ending_apart"]; }, /CH04-A06-HOME: needs an event of its area/],
    [(c) => { event(c).options.link.ask = ""; }, /option link needs a question and a dialogue/],
    [(c) => { event(c).options.link.setFlags = []; }, /option link sets no known flag/],
    [(c) => { event(c).options.link.setFlags = ["ch04_ending_apart"]; }, /must not share a flag/],
    [(c) => { c.interactables["CH04-A06-LINK"].option = "other"; }, /CH04-A06-LINK: is no option of/],
    [(c) => { c.interactables["CH04-A06-LINK"].option = "apart"; }, /option link needs one thing/],
    [(c) => { area(c).exits.at(-1).afterEvent = "CH04-E012"; }, /CH04-A06-HOME: needs an event of its area/],
    [(c) => { area(c).exits.at(-1).trigger = { x: 0, y: 0, w: 9, h: 9 }; }, /CH04-A06-HOME: needs an event of its area/],
    [(c) => { plan(c).steps[0].mainOnly = true; }, /mainOnly is for a later step/],
    [(c) => { plan(c).steps = plan(c).steps.filter((step) => !step.mainOnly); }, /the last step must not be a detour/],
  ]) assert.throws(() => validateGameData(withChanges(change)), problem);
});
