import test from "node:test";
import assert from "node:assert/strict";
import { AREA_CH01_A01 } from "../../game/data/areas/ch01-a01-border-village.js";
import { AUTOPILOT_ROUTES } from "../../game/data/autopilot-routes.js";
import { buildGameData } from "../../game/app/game-data.js";
import { isBodyBlocked } from "../../game/rules/movement.js";

const routeById = (id) => AUTOPILOT_ROUTES.find((route) => route.id === id);
const routeR01 = routeById("CH01-A01-R01");
const routeR02 = routeById("CH01-A01-R02");
const halfSize = 8;

// CP01 is the A01 start/checkpoint anchor. R01 ends within Eve's interaction radius;
// the player then continues from that same position into R02.
const nominalMainline = [
  { x: 30, y: 315, label: "CP01" },
  ...routeR01.waypoints.map((point, index) => ({ ...point, label: `R01-${index + 1}` })),
  ...routeR02.waypoints.map((point, index) => ({ ...point, label: `R02-${index + 1}` })),
];

test("A01 R01 and R02 nominal centerline stays clear for the 16x16 player body", () => {
  assert.ok(routeR01, "A01 R01 route must exist");
  assert.ok(routeR02, "A01 R02 route must exist");

  for (let segment = 0; segment < nominalMainline.length - 1; segment += 1) {
    const from = nominalMainline[segment];
    const to = nominalMainline[segment + 1];
    assert.ok(from.x === to.x || from.y === to.y, `${from.label} to ${to.label} must be axis-aligned`);

    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const samples = Math.ceil(distance * 4);
    for (let step = 0; step <= samples; step += 1) {
      const ratio = samples === 0 ? 0 : step / samples;
      const x = from.x + (to.x - from.x) * ratio;
      const y = from.y + (to.y - from.y) * ratio;
      assert.equal(
        isBodyBlocked(x, y, halfSize, AREA_CH01_A01),
        false,
        `16x16 body blocked on ${from.label} -> ${to.label} at (${x.toFixed(2)}, ${y.toFixed(2)})`,
      );
    }
  }
});

test("A01 R01 endpoint remains inside Eve's interaction radius", () => {
  const eve = AREA_CH01_A01.markers.find((marker) => marker.id === "CH01-A01-NPC-EVE");
  const end = routeR01.waypoints.at(-1);
  assert.ok(eve, "Eve marker must exist");
  assert.ok(Math.hypot(end.x - eve.x, end.y - eve.y) <= 40);
});

test("A01 R02 final waypoint is inside the gated A02 exit trigger", () => {
  const exit = AREA_CH01_A01.exits.find((item) => item.id === "CH01-A01-EXIT-FOREST");
  const end = routeR02.waypoints.at(-1);
  assert.ok(exit, "A01 forest exit must exist");
  assert.ok(end.x >= exit.trigger.x && end.x <= exit.trigger.x + exit.trigger.w);
  assert.ok(end.y >= exit.trigger.y && end.y <= exit.trigger.y + exit.trigger.h);
  assert.deepEqual(exit.requiresFlags, ["ch01_investigation_started"]);
  assert.equal(exit.onReach.transition.areaId, "CH01-A02");
});

test("A06 continues to share A01 obstacles without changing A01 route assumptions", () => {
  const data = buildGameData();
  assert.strictEqual(data.areas["CH01-A06"].obstacles, data.areas["CH01-A01"].obstacles);
});
