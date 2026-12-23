// 0202: what the content checks find across a chapter, that everything can be walked to, and what data files may hold.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { buildGameData } from "../../game/app/game-data.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { checkReferences, findUnfinished } from "../../game/rules/data-check-references.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const TRIALS = [null, "enemies", "boss", "puzzles", "devices", "foes", "explore"];

test("maps, quest statuses and ids that do not fit are found, and stop the game from starting", () => {
  const node = (copy, id) => copy.worldMaps.CH02.nodes.find((place) => place.id === id);
  const cases = [
    [(c) => { node(c, "road").areaIds = ["CH02-A99"]; }, /place road names a missing area/],
    [(c) => { node(c, "road").areaIds = ["CH02-A02"]; }, /area CH02-A02 belongs to more than one place/],
    [(c) => { node(c, "road").areaIds = []; }, /area CH02-A01 has no place on it/],
    [(c) => { node(c, "outskirts").marks[0].flag = "ch02_pool_opne"; }, /waits for the unknown flag ch02_pool_opne/],
    [(c) => { node(c, "outskirts").marks[0].x = 5000; }, /mark of outskirts lies outside its area/],
    [(c) => { c.worldMaps.CH02.ways[0].to = "nowhere"; }, /unknown place nowhere/],
    [(c) => { node(c, "road").x = -1; }, /place road lies outside the sheet/],
    [(c) => { c.events["CH02-E002"].requires = { quests: { "CH02-Q001": "actve" } }; }, /actve is no status of quest CH02-Q001/],
    [(c) => { c.areas["CH02-A02"].exits[0].id = c.areas["CH02-A01"].exits[0].id; }, /the id is used twice/],
    [(c) => { c.areas["CH01-A01"].obstacles[1].id = c.areas["CH01-A01"].obstacles[0].id; }, /obstacle CH01-A01\/house-01: the id is used twice/],
  ];
  for (const [change, expected] of cases) assert.throws(() => validateGameData(withChanges(change)), expected);
  for (const trial of TRIALS) assert.deepEqual(checkReferences(buildGameData({ trial })), [], String(trial));
});

test("a part of the story that cannot be finished yet is told, but the game starts", () => {
  // The first three chapters can be finished; of chapter 4 the first areas are there (0203).
  const NOT_YET = ["任务没有完成的办法 CH04-Q004", "条件不会成立 CH04-E-NEXT（ch04_next_part）"];
  assert.deepEqual(findUnfinished(loadGameData()), NOT_YET);
  const more = withChanges((c) => {
    c.quests["CH02-Q009"] = { id: "CH02-Q009", name: "x", initialStatus: "inactive" };
    c.flags.never = { ...Object.values(c.flags)[0], id: "never" };
    c.events["CH02-E002"].requires = { flags: ["never"] };
  });
  assert.deepEqual(findUnfinished(more).filter((note) => !NOT_YET.includes(note)), ["任务没有开始的办法 CH02-Q009", "任务没有完成的办法 CH02-Q009", "条件不会成立 CH02-E002（never）"]);
  assert.deepEqual(checkReferences(more), []);
});

test("what one area shows differently stands in the data: the village ground, the fields of A06", () => {
  const { areas } = loadGameData();
  assert.deepEqual(Object.values(areas).filter(({ ground }) => ground === "village").map(({ id }) => id), ["CH01-A01", "CH01-A06", "CH04-A07"]);
  const fields = areas["CH01-A06"].decor.filter(({ kind }) => /field$/.test(kind));
  assert.deepEqual(fields.filter(({ kind }) => kind === "field").map(({ hideWhenFlag }) => hideWhenFlag), ["ch01_node_stabilized", "ch01_node_stabilized"]);
  assert.deepEqual(fields.filter(({ kind }) => kind === "recoveredfield").map(({ showWhenFlag }) => showWhenFlag), ["ch01_node_stabilized", "ch01_node_stabilized"]);
});

const CELL = 8;

/** The places a player can stand on, walking from where they arrive, once every way is open. */
function walkFrom(area, starts, data) {
  const open = Object.fromEntries(Object.keys(data.flags).map((id) => [id, true]));
  const half = data.config.playerHalfSize;
  const seen = new Map();
  const queue = [];
  const add = (x, y) => {
    const key = `${x},${y}`;
    if (seen.has(key) || x < half || y < half || x > area.width - half || y > area.height - half || isBodyBlocked(x, y, half, area, open)) return;
    seen.set(key, { x, y });
    queue.push([x, y]);
  };
  for (const { x, y } of starts) add(x, y);
  while (queue.length > 0) {
    const [x, y] = queue.pop();
    for (const [dx, dy] of [[CELL, 0], [-CELL, 0], [0, CELL], [0, -CELL]]) add(x + dx, y + dy);
  }
  return [...seen.values()];
}

test("everything that can be used, and every way out, can be walked to", () => {
  const data = loadGameData();
  const exits = Object.values(data.areas).flatMap((area) => area.exits ?? []);
  let checked = 0;
  for (const area of Object.values(data.areas)) {
    const starts = [
      ...Object.values(data.checkpoints).filter(({ areaId }) => areaId === area.id).map(({ position }) => position),
      ...exits.map(({ onReach }) => onReach?.transition).filter((move) => move?.areaId === area.id).map(({ position }) => position),
    ];
    const places = walkFrom(area, starts, data);
    assert.ok(places.length > 500, `${area.id}: ${places.length} places`);
    for (const target of Object.values(data.interactables).filter(({ areaId }) => areaId === area.id)) {
      const marker = area.markers.find(({ id }) => id === target.markerId);
      assert.ok(places.some(({ x, y }) => Math.hypot(x - marker.x, y - marker.y) <= target.interactRadius), `${target.id} cannot be reached`);
      checked += 1;
    }
    for (const { id, trigger: t } of (area.exits ?? []).filter((exit) => exit.trigger)) {
      assert.ok(places.some(({ x, y }) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h), `${id} cannot be reached`);
    }
  }
  assert.equal(checked, Object.keys(data.interactables).length);
});

test("data files import nothing and hand out only plain data (standard 6.1)", async () => {
  const folder = new URL("../../game/data/", import.meta.url);
  const files = readdirSync(folder, { recursive: true }).map((name) => name.replaceAll("\\", "/")).filter((name) => name.endsWith(".js"));
  assert.ok(files.length > 30);
  const checkPlain = (value, where) => {
    if (value === null || typeof value !== "object") {
      assert.ok(["string", "number", "boolean", "undefined"].includes(typeof value) || value === null, `${where} is a ${typeof value}`);
      return;
    }
    assert.ok(Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype, `${where} is no plain object`);
    for (const [key, part] of Object.entries(value)) checkPlain(part, `${where}.${key}`);
  };
  for (const name of files) {
    assert.doesNotMatch(readFileSync(new URL(name, folder), "utf8"), /^import\s*["{*\w]|\bimport\(|^export\b.*\bfrom\s+"/m, name);
    for (const [key, value] of Object.entries(await import(new URL(name, folder)))) checkPlain(value, `${name} ${key}`);
  }
});
