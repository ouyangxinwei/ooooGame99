// 0206 on: the second half of chapter 4, from the control room, by hand and from older saves.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getActiveDialogue, getInteractionPrompt } from "../../game/rules/queries.js";
import { createInteractIntent } from "../../game/rules/intents.js";
import { getPerceivedPaths, perceive } from "../../game/rules/perception.js";
import { isDecorShown } from "../../game/rules/queries.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { stepGame } from "../../game/rules/step.js";
import { readSaveText } from "../../game/save/save-codec.js";
import { createPlayerFrom, data, newController, runToEnd, standIn } from "../fixtures/playthrough.js";

/** Every save of chapter 4's demo, written by the version that ended before the control room. */
const OLD_SAVES = JSON.parse(readFileSync(new URL("../fixtures/saves/v4-ch04-0.1.83.json", import.meta.url), "utf8")).map((save) => JSON.stringify(save));
const load = (text) => {
  const controller = newController();
  assert.equal(controller.importSave(text).ok, true);
  return controller;
};
/** The state at the end of the works: the lock is open. */
const start = (() => {
  const controller = load(OLD_SAVES.at(-1));
  controller.resume();
  for (let i = 0; i < 20000 && controller.getSnapshot().state.progress.areaId !== "CH04-A04"; i += 1) controller.advance(1000 / 60);
  return controller.getSnapshot().state;
})();
/** Standing before the guardian's hall, with its own plan to follow. */
const BEFORE_GUARDIAN = (() => {
  const controller = load(OLD_SAVES.at(-1));
  controller.resume();
  for (let i = 0; i < 30000 && controller.getSnapshot().save?.checkpointId !== "CH04-CP05"; i += 1) controller.advance(1000 / 60);
  return controller.exportSave().text;
})();
const newState = (weaponId, level) => {
  const { state } = readSaveText(BEFORE_GUARDIAN, data);
  const build = { ...state.player.build, weaponId, weaponLevels: level > 1 ? { [weaponId]: level } : {} };
  return { ...state, player: { ...state.player, build, items: { ...state.player.items, [weaponId]: 1 } } };
};
const done = (state, events, flags) => ({
  ...state,
  events: { ...state.events, ...Object.fromEntries(events.map((id) => [`CH04-${id}`, { status: "completed" }])) },
  flags: { ...state.flags, ...Object.fromEntries(flags.map((id) => [`ch04_${id}`, true])) },
});
const inControlRoom = (position = { x: 50, y: 300 }) => createPlayerFrom(standIn("CH04-A04", position, {})(start));
const inHall = (position, stopped = false) => {
  const state = standIn("CH04-A05", position, { stage: "ch04_guardian", objectiveId: stopped ? "CH04-OBJ-RETURN" : "CH04-OBJ-GUARDIAN" })(done(start, ["E008"], ["plan_seen"]));
  return createPlayerFrom(stopped ? done(state, ["E009"], ["guardian_stopped"]) : state);
};

test("every save made before the control room was there plays on, now into it and past the guardian", () => {
  for (const text of OLD_SAVES) {
    const controller = load(text);
    controller.resume();
    const end = runToEnd(controller);
    assert.equal(end.flags.ch04_guardian_stopped, true);
    assert.equal(newController().importSave(controller.exportSave().text).ok, true);
  }
});

test("the control room by hand: the way down waits for the console, the way on is locked, the record comes after", () => {
  const player = inControlRoom();
  player.walk([480, 340], [480, 470]);
  assert.deepEqual([player.said, player.state.player.y < 480], [["先看看控制台上的方案。"], true]);
  player.said.length = 0;
  player.walk([480, 340], [172, 396]);
  player.interact();
  assert.equal(player.state.events["CH04-E030"], undefined, "what is on his desk only after he has spoken");
  player.walk([890, 330], [890, 300]);
  player.interact();
  assert.deepEqual(player.said, ["门锁着，守卫不让任何人过去。"]);
  // The console can be read from where Theron stands as well.
  player.walk([540, 330]);
  assert.equal(getInteractionPrompt(player.state, data)?.targetId, "CH04-A04-CONSOLE");
  player.send(createInteractIntent());
  assert.equal(getActiveDialogue(player.state, data).text, "你来了。我没有让人拦你。");
  player.interact();
  assert.deepEqual([player.state.flags.ch04_plan_seen, player.state.progress.objectiveId, player.state.progress.quests["CH04-Q002"]], [true, "CH04-OBJ-GUARDIAN", "active"]);
  player.walk([480, 340], [172, 396]);
  player.interact();
  assert.equal(player.state.events["CH04-E030"].status, "completed");
  player.walk([480, 340], [480, 530]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.stage, player.state.progress.objectiveId], ["CH04-A05", "ch04_guardian", "CH04-OBJ-GUARDIAN"]);
  // One may turn back before the fight, and all the way to the camp.
  player.walk([480, 8]);
  assert.equal(player.state.progress.areaId, "CH04-A04");
  player.walk([480, 340], [10, 300]);
  player.walk([866, 300], [10, 300]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.objectiveId], ["CH04-A02", "CH04-OBJ-GUARDIAN"]);
  player.walk([600, 470], [600, 530]);
  assert.deepEqual([player.state.progress.areaId, player.state.player.y < 480], ["CH04-A02", true], "the door in the south opens from the other side");
});

test("the demo beats the guardian unhurt with either weapon, as it is and at level 2", () => {
  for (const weaponId of Object.keys(data.weapons)) for (const level of [1, 2]) {
    let state = newState(weaponId, level);
    for (let i = 0; i < 8000 && !state.flags.ch04_guardian_stopped; i += 1) {
      const plan = planAutopilot(state, data);
      assert.notEqual(plan.autopilot.phase, "stuck", `${weaponId} ${level}: ${plan.autopilot.stuckReason}`);
      const result = stepGame(state, plan, data);
      state = result.state;
      assert.equal(result.events.some(({ type, context }) => type === "combat.hit" && context.target === "player"), false, `${weaponId} ${level}: hit`);
    }
    assert.equal(state.flags.ch04_guardian_stopped, true, `${weaponId} ${level}`);
  }
});

test("the hall while the guardian is awake: no way out, by the passage or the side door", () => {
  const before = inHall({ x: 480, y: 134 });
  before.walk([150, 136], [150, 176], [110, 180], [108, 310]);
  assert.equal(before.state.world.encounter ?? null, null);
  before.interact();
  assert.deepEqual([before.said, before.state.flags.ch04_shortcut_open], [["守卫还在动，出不去。"], undefined]);
  const during = inHall({ x: 480, y: 150 });
  during.walk([480, 172]);
  assert.equal(during.state.world.encounter?.id, "CH04-ENC-CORE-GUARDIAN");
  during.walk([480, 8]);
  assert.deepEqual([during.said, during.state.progress.areaId], [["石环转了起来。它不许任何人改动指令。", "守卫还在动，出不去。"], "CH04-A05"]);
  for (const [from, to] of [[{ x: 170, y: 136 }, [170, 180]], [{ x: 110, y: 440 }, [170, 440]], [{ x: 800, y: 300 }, [750, 300]]]) {
    const other = inHall(from);
    other.walk(to);
    assert.equal(other.state.world.encounter?.id, "CH04-ENC-CORE-GUARDIAN", JSON.stringify(from));
  }
});

test("afterwards: the side door leads straight to the camp and back, the control room fills with people", () => {
  const player = inHall({ x: 480, y: 200 }, true);
  assert.equal(player.state.world.encounter ?? null, null);
  // Over the rings on the floor and past the pillar.
  const area = data.areas["CH04-A05"];
  for (const { x, y } of [{ x: 420, y: 220 }, { x: 610, y: 400 }, { x: 690, y: 250 }]) assert.equal(isBodyBlocked(x, y, data.config.playerHalfSize, area, player.state.flags), false);
  player.walk([108, 310]);
  player.interact();
  assert.equal(player.state.flags.ch04_shortcut_open, true);
  player.walk([8, 310]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.objectiveId], ["CH04-A02", "CH04-OBJ-RETURN"]);
  player.walk([600, 440], [600, 530]);
  assert.equal(player.state.progress.areaId, "CH04-A05");
  player.walk([480, 310], [480, 8]);
  assert.equal(player.state.progress.areaId, "CH04-A04");
  assert.equal(player.state.progress.objectiveId, "CH04-OBJ-RETURN");
  const room = data.areas["CH04-A04"];
  const carried = (flags) => [...room.decor, ...room.markers].filter((item) => item.showWhenFlag === "ch04_guardian_stopped" && isDecorShown(item, flags)).length;
  assert.deepEqual([carried({}), carried(player.state.flags)], [0, 4]);
  player.said.length = 0;
  player.walk([480, 340], [890, 330], [890, 300]);
  player.interact();
  assert.deepEqual(player.said, ["第四章做到这里。前面的路会在以后的版本里打开。"]);
});

test("perception: beside the pillar nothing moves, and in the control room the water stands", () => {
  for (const [player, at] of [[inHall({ x: 480, y: 134 }), "CH04-A05"], [inControlRoom(), "CH04-A04"]]) {
    const { world } = perceive({ story: player.state, world: player.state.world, player: player.state.player }, data);
    const { paths } = getPerceivedPaths({ ...player.state, world }, data);
    assert.ok(paths.length > 0, at);
    assert.ok(paths.every(({ end }) => end === "still"), at);
  }
  const { x, y } = data.encounters["CH04-ENC-CORE-GUARDIAN"].enemies[0];
  for (const { points } of data.areas["CH04-A05"].waterways.paths) for (const [px, py] of points) assert.ok(Math.hypot(px - x, py - y) > 200);
});
