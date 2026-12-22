// 0184: a commission, a hidden place, a shortcut and walking back (gameplay decisions section 4.4), tried in ?trial=explore.
import assert from "node:assert/strict";
import test from "node:test";
import { buildGameData } from "../../game/app/game-data.js";
import { createController } from "../../game/app/controller.js";
import { createPageMenus } from "../../game/app/page-menus.js";
import { createPageScreens } from "../../game/app/page-screens.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { STEP_MS } from "../../game/rules/constants.js";
import { getOpenCommissions } from "../../game/rules/commissions.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createAdvanceDialogueIntent, createAnswerIntent, createInteractIntent, createLeaveIntent, createMoveIntent } from "../../game/rules/intents.js";
import { getInteractionPrompt } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { getMapView } from "../../game/rules/world-map.js";
import { createFakeDocument, findButton } from "../fixtures/fake-dom.js";
import { createFakeStorage, createRecordingLogger, loadGameData } from "../fixtures/game-data.js";

const data = buildGameData({ trial: "explore" });
const [FIELD, CANAL] = Object.keys(data.areas);
const QUEST = "TRIAL-EXPLORE-Q1";
const TAKEN = "trial_explore_commission_taken";

/** A player at the controls: walks, looks and answers, and remembers what happened. */
function createPlayer(from = createInitialState({ data, checkpointId: "TRIAL-EXPLORE-CP1", seed: 1 })) {
  let state = deepFreeze(from);
  let steps = 0;
  const events = [];
  const send = (...intents) => {
    const result = stepGame(state, { intents, autopilot: state.autopilot }, data);
    state = deepFreeze(result.state);
    steps += 1;
    events.push(...result.events);
    return result.events;
  };
  const walk = (...points) => {
    for (const [x, y] of points) {
      const { areaId } = state.progress;
      for (let i = 0; i < 1500; i += 1) {
        const [dx, dy] = [x - state.player.x, y - state.player.y];
        if (Math.hypot(dx, dy) < 2 || state.progress.areaId !== areaId) break;
        send(createMoveIntent(dx / Math.hypot(dx, dy), dy / Math.hypot(dx, dy)));
      }
    }
  };
  const talk = (answer = true) => {
    send(createInteractIntent());
    for (let i = 0; i < 9 && Object.values(state.events).some(({ status }) => status === "in_progress"); i += 1) {
      if (send(createAdvanceDialogueIntent()).some(({ type }) => type === "offer.asked")) send(createAnswerIntent(answer));
    }
  };
  return { send, walk, talk, events, get state() { return state; }, get steps() { return steps; }, count: (type) => events.filter((event) => event.type === type).length };
}

const GIVER = [[100, 270], [230, 312]];
const TO_CANAL = [[540, 270], [540, 160], [606, 160], [660, 270], [945, 270]];
const TO_END = [[160, 270], [220, 156], [290, 156], [350, 270], [945, 270]];

test("the demo does everything once, and every save on its way can be loaded and played on", () => {
  validateGameData(data);
  const storage = createFakeStorage();
  const saves = new Set();
  let counted = 0;
  const start = () => createController({ data, checkpointId: data.config.startCheckpointId, seed: 1, logger: createRecordingLogger(), saveStore: createSaveStore(storage), now: () => "2026-12-22T00:00:00.000Z" });
  const run = (controller, watch = () => {}) => {
    for (let i = 0; i < 6000 && !["completed", "stuck"].includes(controller.getSnapshot().state.autopilot.phase); i += 1) {
      controller.advance(STEP_MS);
      watch();
    }
    return controller.getSnapshot().state;
  };
  const controller = start();
  controller.start();
  const state = run(controller, () => {
    const { autoSaveCount } = controller.getSnapshot();
    if (autoSaveCount !== counted) saves.add(controller.exportSave().text);
    counted = autoSaveCount;
  });
  assert.equal(state.autopilot.phase, "completed", String(state.autopilot.stuckReason));
  assert.equal(state.progress.stage, "explore_done");
  assert.equal(state.progress.quests[QUEST], "completed");
  assert.deepEqual(["trial_explore_room_found", "trial_explore_door_open", "trial_explore_sluice_open"].map((id) => state.flags[id]), [true, true, true]);
  const ids = [...saves].map((save) => JSON.parse(save).checkpointId);
  assert.deepEqual(ids, ["CP2", "CP3", "CP4", "CP4", "CP5"].map((id) => `TRIAL-EXPLORE-${id}`));
  for (const save of saves) {
    const again = start();
    assert.deepEqual(again.importSave(save), { ok: true, persisted: true }, JSON.parse(save).checkpointId);
    again.resume();
    const end = run(again);
    assert.equal(end.progress.stage, "explore_done", `${JSON.parse(save).checkpointId}: ${end.autopilot.stuckReason}`);
  }
});

test("everything can be left out: the road leads to the end without a question", () => {
  const player = createPlayer();
  player.walk(...TO_CANAL, ...TO_END);
  assert.equal(player.state.progress.stage, "explore_done");
  assert.equal(player.count("exit.asked"), 0);
  assert.deepEqual(player.state.progress.quests, {});
});

test("a commission can be refused, taken later, and shows what is to be done", () => {
  const player = createPlayer();
  player.walk(...GIVER);
  player.talk(false);
  assert.equal(player.count("offer.declined"), 1);
  assert.equal(player.state.events["TRIAL-EXPLORE-E-ASKS"], undefined);
  assert.deepEqual([player.state.progress.quests, getOpenCommissions(player.state, data)], [{}, []]);
  player.talk();
  const open = getOpenCommissions(player.state, data);
  assert.deepEqual(open.map(({ name, step }) => [name, step]), [["让菜地有水", "打开东边旧渠上的小闸门"]]);
  assert.equal(player.state.progress.objectiveId, data.config.startObjectiveId, "the goal on screen stays the main one");
  // Spoken to again they say where it is, and ask nothing.
  assert.equal(getInteractionPrompt(player.state, data).kind, "npc");
  player.send(createInteractIntent());
  assert.equal(player.state.events["TRIAL-EXPLORE-E-ASKS"].dialogueId, "TRIAL-EXPLORE-D-WAITS");
  player.send(createAdvanceDialogueIntent());
  assert.equal(player.count("offer.asked"), 2);
  assert.equal(player.state.progress.quests[QUEST], "active");
});

test("an answer counts only when somebody has asked", () => {
  const player = createPlayer();
  player.walk(...GIVER);
  player.send(createAnswerIntent(true), createLeaveIntent());
  player.send(createInteractIntent());
  player.send(createAnswerIntent(true));
  assert.deepEqual([player.state.progress.quests, player.state.flags[TAKEN]], [{}, undefined]);
  assert.equal(player.state.events["TRIAL-EXPLORE-E-ASKS"].status, "in_progress");
});

/** Take the commission, open the water and the door, and stand north of the road in the canal area. */
function workDone() {
  const player = createPlayer();
  player.walk(...GIVER);
  player.talk();
  player.walk([230, 270], ...TO_CANAL, ...TO_END.slice(0, 4), [712, 396]);
  player.send(createInteractIntent());
  player.walk([712, 270], [880, 270], [895, 82]);
  player.send(createInteractIntent());
  return player;
}

test("done: the field has water, there are new words and a reward, and the shortcut stays open", () => {
  const player = workDone();
  assert.equal(getOpenCommissions(player.state, data)[0].step, "回去告诉看菜地的人");
  player.walk([880, 66], [880, 10]);
  assert.equal(player.state.progress.areaId, FIELD);
  assert.equal(player.state.progress.stage, "explore_canal", "walking back changes neither stage nor goal");
  assert.equal(player.state.progress.objectiveId, "TRIAL-EXPLORE-OBJ-END");
  player.walk([70, 270], [230, 312]);
  const { items } = player.state.player;
  player.talk();
  assert.equal(player.state.progress.quests[QUEST], "completed");
  assert.equal(player.state.player.items["item.coin"], (items["item.coin"] ?? 0) + 5);
  assert.deepEqual(getOpenCommissions(player.state, data), []);
  player.send(createInteractIntent());
  assert.equal(player.state.events["TRIAL-EXPLORE-E-THANKS"].dialogueId, "TRIAL-EXPLORE-D-LATER");
  player.send(createAdvanceDialogueIntent());
  assert.equal(player.state.player.items["item.coin"], (items["item.coin"] ?? 0) + 5, "the reward is given once");
  // By the road and back in at the other side, as often as one likes.
  player.walk([230, 270], ...TO_CANAL);
  assert.equal(player.state.progress.areaId, CANAL);
  player.walk([14, 270]);
  assert.equal(player.state.progress.areaId, FIELD);
  assert.equal(player.count("quest.completed"), 1);
});

test("the shortcut opens only from the far side and saves about twenty seconds", () => {
  const near = createPlayer();
  near.walk([70, 270], [70, 58]);
  assert.equal(getInteractionPrompt(near.state, data).name, "关着的木门");
  near.walk([70, 10]);
  assert.equal(near.state.progress.areaId, FIELD);
  const player = workDone();
  const seconds = (points) => {
    const from = player.steps;
    player.walk(...points);
    return (player.steps - from) / 60;
  };
  player.walk([880, 64]);
  const short = seconds([[880, 10]]);
  player.walk([70, 64]);
  const long = seconds([[70, 270], ...TO_CANAL, ...TO_END.slice(0, 4), [880, 270], [880, 64]]);
  assert.ok(long - short >= 20, `${long} - ${short}`);
});

test("leaving with it unfinished asks first; then it is over", () => {
  const player = createPlayer();
  player.walk(...GIVER);
  player.talk();
  player.walk([230, 270], ...TO_CANAL, ...TO_END);
  assert.deepEqual([player.count("exit.asked"), player.state.progress.stage], [1, "explore_canal"]);
  for (let i = 0; i < 30; i += 1) player.send();
  assert.equal(player.count("exit.asked"), 1, "standing there it is asked once");
  player.send(createMoveIntent(-1, 0));
  player.send();
  assert.equal(player.count("exit.asked"), 1, "turning back asks nothing");
  player.send(createMoveIntent(1, 0));
  assert.equal(player.count("exit.asked"), 2, "going on asks again");
  player.walk([900, 270], [945, 270]);
  assert.equal(player.count("exit.asked"), 3);
  player.send(createLeaveIntent());
  assert.equal(player.state.progress.stage, "explore_done");
  assert.deepEqual(getOpenCommissions(player.state, data), []);
  player.walk([712, 270], [712, 396]);
  player.send(createInteractIntent());
  assert.equal(player.state.flags.trial_explore_sluice_open, true, "the sluice itself can still be opened");
  player.walk([712, 270], [350, 270], [290, 156], [220, 156], [160, 270], [10, 270]);
  player.walk([660, 270], [606, 160], [540, 160], [540, 270], [230, 312]);
  assert.equal(getInteractionPrompt(player.state, data), null, "nothing more to talk about");
});

test("the demo goes on from a save of a player who opened the door but not the water", () => {
  const player = createPlayer();
  player.walk(...GIVER);
  player.talk();
  player.walk([230, 270], ...TO_CANAL, ...TO_END.slice(0, 4), [880, 270], [895, 82]);
  player.send(createInteractIntent());
  player.walk([880, 66], [880, 10], [70, 106]);
  const { state } = player;
  assert.equal(state.progress.checkpointId, "TRIAL-EXPLORE-CP4");
  const { autopilot } = createInitialState({ data, checkpointId: "TRIAL-EXPLORE-CP4", seed: 1 });
  let now = { ...state, autopilot };
  for (let i = 0; i < 4000 && !["completed", "stuck"].includes(now.autopilot.phase); i += 1) now = stepGame(now, planAutopilot(now, data), data).state;
  assert.deepEqual([now.autopilot.phase, now.autopilot.stuckReason, now.progress.stage], ["completed", null, "explore_done"]);
});

test("the hidden room is seen from outside, opens with the interact key and is on the map only then", () => {
  const player = createPlayer();
  player.walk(...TO_CANAL, ...TO_END.slice(0, 3), [510, 158]);
  const marks = () => getMapView(player.state, data).places.flatMap((place) => place.marks.map(({ label }) => label));
  assert.deepEqual(marks(), []);
  player.walk([510, 60]);
  assert.ok(player.state.player.y > 130, "the wall is solid");
  assert.equal(getInteractionPrompt(player.state, data).name, "渗水的石缝");
  player.talk();
  player.walk([510, 60]);
  assert.ok(player.state.player.y < 64);
  assert.deepEqual(marks(), ["石室"]);
  player.talk();
  assert.equal(player.count("item.gained"), 1);
});

test("what someone asks for is answered in a window; the pause menu lists it only while it is open", () => {
  const doc = createFakeDocument();
  const host = () => doc.createElement("div");
  const shell = { bagHost: host(), shopHost: host(), confirmHost: host(), menuHost: host() };
  const requests = [];
  let state = createPlayer().state;
  const controller = { getSnapshot: () => ({ state, runStatus: "paused", controlMode: "manual", runCount: 1, save: null }), pause: () => false };
  const menus = createPageMenus({ shell, data, controller, menu: { request: (intent) => requests.push(intent) }, releaseInputs() {} });
  menus.askInRun("offer", createAnswerIntent(true), createAnswerIntent(false));
  assert.equal(doc.activeElement.textContent, "先不接");
  findButton(shell.confirmHost, "接下").click();
  menus.askInRun("offer", createAnswerIntent(true), createAnswerIntent(false));
  menus.dialog.cancel();
  menus.askInRun("leaveUnfinished", createLeaveIntent());
  findButton(shell.confirmHost, "先留下").click();
  assert.deepEqual(requests, [createAnswerIntent(true), createAnswerIntent(false)]);
  const screens = createPageScreens({ host: shell.menuHost, data, controller, commands: {}, slots: { list: () => [] }, settings: { get: () => ({}) }, getDevice: () => "keyboard", getPixelRatio: () => 1 });
  screens.render();
  assert.equal(findButton(shell.menuHost, "委托"), null);
  const player = createPlayer();
  player.walk(...GIVER);
  player.talk();
  state = player.state;
  screens.render();
  findButton(shell.menuHost, "委托").click();
  assert.match(shell.menuHost.textContent, /让菜地有水.*打开东边旧渠上的小闸门.*看菜地的人/);
});

test("the check finds a commission nobody offers, and chapter 1 has none", () => {
  const broken = (change) => {
    const copy = structuredClone(data);
    change(copy);
    try {
      validateGameData(copy);
      return "";
    } catch (error) {
      return error.message;
    }
  };
  assert.match(broken((c) => { delete c.events["TRIAL-EXPLORE-E-ASKS"].offers; }), /nobody offers it/);
  assert.match(broken((c) => { c.quests[QUEST].commission.steps.reverse(); }), /last step does not complete it/);
  assert.match(broken((c) => { c.areas[CANAL].exits[0].onReach.objectiveId = "TRIAL-EXPLORE-OBJ-END"; }), /only moves the player/);
  assert.match(broken((c) => { delete c.stageInfo.explore_canal.alsoAreaIds; }), /alsoAreaIds needs TRIAL-EXPLORE-FIELD/);
  assert.match(broken((c) => { c.events["TRIAL-EXPLORE-E-BAR"].onComplete = { objectiveId: "TRIAL-EXPLORE-OBJ-END" }; }), /walks back to/);
  assert.match(broken((c) => { c.stageInfo.explore_canal.alsoAreaIds = ["NOWHERE"]; }), /NOWHERE is missing/);
  const chapter = loadGameData();
  assert.deepEqual(Object.values(chapter.quests).filter(({ id, commission }) => commission && id.startsWith("CH01")), []);
  assert.deepEqual(Object.values(chapter.areas).filter(({ id }) => id.startsWith("CH01")).flatMap(({ exits = [] }) => exits).filter(({ onReach }) => onReach.stage === undefined), []);
});
