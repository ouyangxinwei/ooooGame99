// 0180: enemies walk round what stands between them and the player, so no place is safe from them.
import test from "node:test";
import assert from "node:assert/strict";
import { ENEMY_BEHAVIOURS } from "../../game/rules/enemy-behaviours.js";
import { isBodyInTelegraph } from "../../game/rules/geometry.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { getNextPoint } from "../../game/rules/pursuit.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const HALF = data.config.playerHalfSize;
const ROOM = { width: 400, height: 300, obstacles: [{ id: "rock", x: 180, y: 100, w: 40, h: 80 }, { id: "gate", x: 180, y: 0, w: 40, h: 100, openWhenFlag: "open" }] };
const options = { near: 30, halfSize: 10, area: ROOM };

test("straight on when nothing is in the way, else to the nearest corner on the way round", () => {
  assert.deepEqual(getNextPoint({ x: 50, y: 250 }, { x: 350, y: 250 }, options), { x: 350, y: 250 });
  assert.deepEqual(getNextPoint({ x: 50, y: 140 }, { x: 350, y: 140 }, options), { x: 168.5, y: 191.5 }, "the gate closes the way above");
  assert.deepEqual(getNextPoint({ x: 50, y: 120 }, { x: 350, y: 120 }, { ...options, flags: { open: true } }), { x: 168.5, y: 88.5 });
});

test("beside an obstacle, where it cannot stand itself, it goes to a free place next to the target", () => {
  const target = { x: 228, y: 140 };
  assert.deepEqual(getNextPoint({ x: 200, y: 250 }, target, options), { x: 231.5, y: 191.5 });
  assert.deepEqual(getNextPoint({ x: 231.5, y: 191.5 }, target, options), { x: 231.5, y: 140 });
  assert.deepEqual(getNextPoint({ x: 350, y: 150 }, target, options), target, "nothing in the way: straight on");
});

test("without a way, and for a target outside its bounds, it stays as near as a straight line brings it", () => {
  const closed = { ...ROOM, obstacles: [{ id: "wall", x: 180, y: 0, w: 40, h: 300 }] };
  assert.deepEqual(getNextPoint({ x: 50, y: 140 }, { x: 350, y: 140 }, { ...options, area: closed }), { x: 350, y: 140 });
  const bounds = { x: 230, y: 0, w: 170, h: 300 };
  assert.deepEqual(getNextPoint({ x: 350, y: 250 }, { x: 50, y: 250 }, { ...options, bounds }), { x: 230, y: 250 });
});

test("an enemy uses open gates and keeps its way inside its bounds", () => {
  const type = { ...data.enemyTypes["CH01-ENEMY-MELEE"], halfSize: 10 };
  const start = { typeId: type.id, x: 110, y: 150, facing: "east", hp: 3, phase: "approach", phaseSteps: 0, cooldownSteps: 0, invulnSteps: 0, flashSteps: 0, telegraph: null };
  const turnsUp = (changes) => ENEMY_BEHAVIOURS.melee(start, type, { player: { x: 350, y: 150 }, playerHalfSize: HALF, area: ROOM, flags: {}, ...changes }).enemy.y < start.y;
  assert.equal(turnsUp({ flags: { open: true } }), false, "below is shorter");
  assert.equal(turnsUp({ flags: { open: true }, bounds: { x: 0, y: 0, w: 400, h: 185 } }), true, "below lies outside");
  assert.equal(ENEMY_BEHAVIOURS.melee({ ...start, y: 120 }, type, { player: { x: 350, y: 120 }, playerHalfSize: HALF, area: ROOM, flags: { open: true } }).enemy.y < 120, true, "through the gate");
});

/** Whether the enemy of an encounter hits a player who stands still there, within 30 seconds. */
function isReached(encounter, player) {
  const type = data.enemyTypes[encounter.enemies[0].typeId];
  const area = data.areas[encounter.areaId];
  let enemy = { typeId: type.id, ...encounter.enemies[0], hp: type.hp, phase: "approach", phaseSteps: 0, cooldownSteps: 0, invulnSteps: 0, flashSteps: 0, telegraph: null };
  for (let i = 0; i < 30 * 60; i += 1) {
    const result = ENEMY_BEHAVIOURS[type.behaviour](enemy, type, { player, playerHalfSize: HALF, area, flags: {}, bounds: encounter.bounds });
    enemy = result.enemy;
    assert.equal(isBodyBlocked(enemy.x, enemy.y, type.halfSize, area, {}), false, `${type.id} in an obstacle at ${enemy.x}, ${enemy.y}`);
    if (result.strikes && isBodyInTelegraph(player, HALF, enemy.telegraph)) return true;
  }
  return false;
}

/** Every place of a grid the player can walk to from the trigger; the grid holds the edges of the map. */
function placesFrom({ areaId, trigger, bounds }, raster) {
  const area = data.areas[areaId];
  const start = [Math.round((trigger.x + trigger.w / 2) / 4) * 4, Math.round((trigger.y + trigger.h / 2) / 4) * 4];
  const seen = new Set([start.join()]);
  const queue = [start];
  for (const [x, y] of queue) {
    for (const [nx, ny] of [[x + 4, y], [x - 4, y], [x, y + 4], [x, y - 4]]) {
      if (seen.has([nx, ny].join()) || isBodyBlocked(nx, ny, HALF, area, {})) continue;
      seen.add([nx, ny].join());
      queue.push([nx, ny]);
    }
  }
  return queue.filter(([x, y]) => x % raster === 0 && y % raster === 0 && x >= (bounds?.x ?? 0)).map(([x, y]) => ({ x, y }));
}

test("no place in either fight is safe, the corners found in 0180 neither", () => {
  const found = {
    "CH01-ENC-FOREST": [[712, 352], [712, 360], [720, 152], [56, 424], [856, 448]],
    "CH01-ENC-GUARDIAN": [[472, 96], [448, 104], [728, 464], [728, 488]],
  };
  for (const [id, spots] of Object.entries(found)) {
    const encounter = data.encounters[id];
    const places = placesFrom(encounter, 32);
    assert.ok(places.length > 100, `${id}: ${places.length}`);
    for (const place of [...spots.map(([x, y]) => ({ x, y })), ...places]) assert.equal(isReached(encounter, place), true, `${id} at ${place.x}, ${place.y}`);
  }
});
