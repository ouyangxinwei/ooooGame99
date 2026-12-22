import test from "node:test";
import assert from "node:assert/strict";
import { FatalError } from "../../game/core/errors.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { loadGameData, withChanges, withExtraObstacles } from "../fixtures/game-data.js";

const data = loadGameData();

test("real game data passes validation", () => {
  assert.doesNotThrow(() => validateGameData(data));
});

test("game data is deep-frozen", () => {
  assert.ok(Object.isFrozen(data.areas["CH01-A01"].obstacles[0]));
});

test("ids inside an area are unique", () => {
  for (const area of Object.values(data.areas)) {
    const ids = [...area.obstacles.map((o) => o.id), ...area.markers.map((m) => m.id)];
    assert.equal(new Set(ids).size, ids.length, `duplicate id in ${area.id}`);
  }
});

test("markers and rectangles lie inside their area", () => {
  for (const area of Object.values(data.areas)) {
    for (const rect of [...area.decor, ...area.obstacles]) {
      assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= area.width && rect.y + rect.h <= area.height);
    }
    for (const marker of area.markers) {
      assert.ok(marker.x >= 0 && marker.y >= 0 && marker.x <= area.width && marker.y <= area.height);
    }
  }
});

test("every waypoint leaves room for the player body", () => {
  for (const route of Object.values(data.autopilotRoutes)) {
    const area = data.areas[route.areaId];
    for (const waypoint of route.waypoints) {
      assert.equal(isBodyBlocked(waypoint.x, waypoint.y, data.config.playerHalfSize, area), false);
    }
  }
});

test("the final waypoint is near Eve", () => {
  const route = data.autopilotRoutes["CH01-A01-R01"];
  const last = route.waypoints.at(-1);
  const eve = data.areas["CH01-A01"].markers.find((m) => m.id === "CH01-A01-NPC-EVE");
  assert.ok(Math.hypot(eve.x - last.x, eve.y - last.y) <= 40);
});

test("validation reports a missing route and a blocked waypoint", () => {
  const broken = withChanges((copy) => {
    copy.checkpoints["CH01-CP01"].planId = "missing-plan";
    copy.autopilotRoutes["CH01-A01-R01"].waypoints[0] = { x: 480, y: 260, tolerance: 6 };
    copy.autopilotRoutes["CH01-A01-R01"].targetMarkerId = "missing-marker";
  });
  assert.throws(() => validateGameData(broken), (error) => {
    assert.ok(error instanceof FatalError);
    assert.match(error.message, /missing-plan/);
    assert.match(error.message, /waypoint 0: position is blocked/);
    assert.match(error.message, /target marker missing-marker is missing/);
    return true;
  });
});

test("validation finds story and plan problems: route end outside the exit, unknown plan step, shared trigger", () => {
  const broken = withChanges((copy) => {
    copy.autopilotRoutes["CH01-A01-R02"].waypoints.at(-1).x = 860;
    copy.checkpoints["CH01-CP01"].planStepIndex = 9;
    copy.events["CH01-E002"].onComplete.setFlags.push("missing_flag");
    copy.interactables["CH01-NPC-EVE"].interactRadius = 10;
  });
  assert.throws(() => validateGameData(broken), (error) => {
    assert.match(error.message, /must end inside exit CH01-A01-EXIT-FOREST/);
    assert.match(error.message, /CH01-CP01: plan step CH01-A01-PLAN#9 is missing/);
    assert.match(error.message, /flag missing_flag is missing/);
    assert.match(error.message, /ends outside the interaction radius/);
    return true;
  });
  const shared = withChanges((copy) => {
    // R02 doubling back west through the plaza checkpoint would make a save there mismatch its plan step.
    copy.autopilotRoutes["CH01-A01-R02"].waypoints.unshift({ x: 370, y: 350, tolerance: 6 }, { x: 512, y: 350, tolerance: 6 });
  });
  assert.throws(() => validateGameData(shared), /plan step 2 \(CH01-A01-R02\) also crosses its trigger/);
});

test("validation finds a route segment that cuts through an obstacle", () => {
  const broken = withChanges((copy) => {
    copy.autopilotRoutes["CH01-A01-R01"].waypoints[1] = { x: 712, y: 260, tolerance: 6 };
    copy.autopilotRoutes["CH01-A01-R01"].waypoints[0] = { x: 440, y: 260, tolerance: 6 };
  });
  assert.throws(() => validateGameData(broken), /path crosses an obstacle/);
});

test("validation finds A02 transition and plan problems (0032)", () => {
  const broken = withChanges((copy) => {
    const transition = copy.areas["CH01-A01"].exits[0].onReach.transition;
    transition.position = { x: 432, y: 130 }; // inside the fallen log
    copy.autopilotPlans["CH01-A01-PLAN"].next = "CH01-A09-PLAN";
    copy.autopilotRoutes["CH01-A02-R01"].waypoints.at(-1).y = 140;
  });
  assert.throws(() => validateGameData(broken), (error) => {
    assert.match(error.message, /transition position is blocked/);
    assert.match(error.message, /next plan CH01-A09-PLAN is missing/);
    assert.match(error.message, /CH01-A02-R01 ends outside the interaction radius of CH01-OBS-CREEK-TRACE/);
    return true;
  });
  const onCheckpoint = withChanges((copy) => {
    copy.areas["CH01-A01"].exits[0].onReach.transition.position = { x: 106, y: 130 };
  });
  assert.throws(() => validateGameData(onCheckpoint), /transition position is inside checkpoint CH01-CP03/);
  const twoProducers = withChanges((copy) => {
    copy.areas["CH01-A02"].exits[0].onReach.stage = "creek_trail";
  });
  assert.throws(() => validateGameData(twoProducers), /stage creek_trail: must be set by exactly one exit/);
});

test("validation checks the moves between routes and checkpoint triggers inside a moving exit (0032)", () => {
  const blockedJoin = withExtraObstacles("CH01-A02", [{ id: "TEST-ROCK", kind: "rock", x: 330, y: 180, w: 20, h: 30, solid: true }]);
  assert.throws(() => validateGameData(blockedJoin), /plan CH01-A02-PLAN: the move into route CH01-A02-R02 crosses an obstacle/);
  const blockedSpawn = withExtraObstacles("CH01-A02", [{ id: "TEST-ROCK", kind: "rock", x: 48, y: 110, w: 12, h: 12, solid: true }]);
  assert.throws(() => validateGameData(blockedSpawn), /the move from the CH01-A01-EXIT-FOREST spawn to route CH01-A02-R01 crosses an obstacle/);
  const overlap = withChanges((copy) => {
    copy.checkpoints["CH01-CP02"].trigger = { ...copy.areas["CH01-A01"].exits[0].trigger };
  });
  assert.throws(() => validateGameData(overlap), /exit CH01-A01-EXIT-FOREST: trigger overlaps checkpoint CH01-CP02/);
});
