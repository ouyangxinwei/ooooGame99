/**
 * @module rules/data-check
 * Responsibility: verify that static game data is complete and consistent before a session starts.
 * Owns state: none.
 * Public API: validateGameData(data) -> void
 * Depends on: core/errors, rules/checkpoints, rules/data-check-combat, rules/data-check-story, rules/movement
 *
 * Called once at startup by app/ and by tests/data; never per frame (standard 6.6).
 */
import { FatalError } from "../core/errors.js";
import { isInsideRect } from "./checkpoints.js";
import { checkCombatData } from "./data-check-combat.js";
import { checkStoryData } from "./data-check-story.js";
import { isBodyBlocked, isObstacleOpen } from "./movement.js";

/**
 * @param {object} data Assembled game data.
 * @throws {FatalError} Listing every problem found.
 */
export function validateGameData(data) {
  const problems = [];
  const config = data?.config;
  if (!config) {
    throw new FatalError("Game data has no config", { code: "data.invalid" });
  }
  for (const key of ["playerSpeed", "playerHalfSize", "logicalWidth", "logicalHeight"]) {
    if (!(config[key] > 0)) problems.push(`config.${key} must be positive`);
  }
  if (config.logicalWidth * 9 !== config.logicalHeight * 16) {
    problems.push("config logical size must be 16:9");
  }
  if (!(config.autopilot?.stallStepLimit > 0)) problems.push("config.autopilot.stallStepLimit must be positive");
  if (!(config.autopilot?.progressEpsilon > 0)) problems.push("config.autopilot.progressEpsilon must be positive");
  const { dialogueReadSteps, dialogueStuckSteps } = config.autopilot ?? {};
  if (!(Number.isInteger(dialogueReadSteps) && dialogueReadSteps > 0 && dialogueStuckSteps > dialogueReadSteps)) {
    problems.push("config.autopilot dialogue steps: read must be a positive integer below the stuck limit");
  }
  if (!data.checkpoints?.[config.startCheckpointId]) {
    problems.push(`start checkpoint ${config.startCheckpointId} is missing`);
  }

  const half = config.playerHalfSize;
  for (const checkpoint of Object.values(data.checkpoints ?? {})) {
    const area = data.areas?.[checkpoint.areaId];
    if (!area) {
      problems.push(`checkpoint ${checkpoint.id}: area ${checkpoint.areaId} is missing`);
      continue;
    }
    if (isBodyBlocked(checkpoint.position.x, checkpoint.position.y, half, area)) {
      problems.push(`checkpoint ${checkpoint.id}: start position is blocked`);
    }
    const plan = data.autopilotPlans?.[checkpoint.planId];
    const step = plan?.steps[checkpoint.planStepIndex];
    if (!plan || !step) {
      problems.push(`checkpoint ${checkpoint.id}: plan step ${checkpoint.planId}#${checkpoint.planStepIndex} is missing`);
    } else if (step.kind !== "walk") {
      problems.push(`checkpoint ${checkpoint.id}: plan step ${checkpoint.planStepIndex} must be a walk step`);
    } else if (step.detour) {
      // 0093: the main route skips detours, so it would never take this checkpoint's save.
      problems.push(`checkpoint ${checkpoint.id}: plan step ${checkpoint.planStepIndex} must not be a detour`);
    } else if (plan.areaId !== checkpoint.areaId) {
      problems.push(`plan ${plan.id} belongs to ${plan.areaId}, not ${checkpoint.areaId}`);
    }
    if (checkpoint.trigger && step?.kind === "walk") {
      problems.push(...checkTrigger(checkpoint, area, plan, data));
    }
  }

  for (const route of Object.values(data.autopilotRoutes ?? {})) {
    const area = data.areas?.[route.areaId];
    if (!area) {
      problems.push(`route ${route.id}: area ${route.areaId} is missing`);
      continue;
    }
    if (!Array.isArray(route.waypoints) || route.waypoints.length === 0) {
      problems.push(`route ${route.id}: has no waypoints`);
      continue;
    }
    if (!area.markers.some((marker) => marker.id === route.targetMarkerId)) {
      problems.push(`route ${route.id}: target marker ${route.targetMarkerId} is missing`);
    }
    route.waypoints.forEach((waypoint, index) => {
      if (!(waypoint.tolerance > 0)) problems.push(`route ${route.id} waypoint ${index}: tolerance must be positive`);
      if (isBodyBlocked(waypoint.x, waypoint.y, half, area)) {
        problems.push(`route ${route.id} waypoint ${index}: position is blocked`);
      }
      const previous = route.waypoints[index - 1];
      // Obstacles that open on a flag are checked per plan step in data-check-story (0035).
      const solid = area.obstacles.filter((o) => o.openWhenFlag === undefined);
      if (previous && solid.some((o) => segmentIntersectsRect(previous, waypoint, grow(o, half)))) {
        problems.push(`route ${route.id} waypoints ${index - 1}-${index}: path crosses an obstacle`);
      }
    });
  }

  problems.push(...checkRouteJoins(data, half));
  problems.push(...checkStoryData(data, (route, rect) => routeCrosses(route, rect), (rect) => grow(rect, half)));
  problems.push(...checkCombatData(data));

  if (problems.length > 0) {
    throw new FatalError(`Invalid game data: ${problems.join("; ")}`, {
      code: "data.invalid",
      context: { problems },
    });
  }
}

function checkTrigger(checkpoint, area, plan, data) {
  const route = data.autopilotRoutes?.[plan.steps[checkpoint.planStepIndex].routeId];
  const problems = [];
  const t = checkpoint.trigger;
  if (!(t.w > 0 && t.h > 0) || t.x < 0 || t.y < 0 || t.x + t.w > area.width || t.y + t.h > area.height) {
    problems.push(`checkpoint ${checkpoint.id}: trigger must be a non-empty rect inside the area`);
  }
  if (!isInsideRect(checkpoint.position.x, checkpoint.position.y, t)) {
    problems.push(`checkpoint ${checkpoint.id}: position must lie inside its trigger`);
  }
  // Otherwise the autopilot would never reach the checkpoint and never save.
  if (route && !routeCrosses(route, t)) {
    problems.push(`checkpoint ${checkpoint.id}: route ${route.id} does not cross its trigger`);
  }
  // A save taken on another walk step would not match the checkpoint's bound plan step.
  plan.steps.forEach((step, index) => {
    if (index === checkpoint.planStepIndex || step.kind !== "walk") return;
    const other = data.autopilotRoutes?.[step.routeId];
    if (other && routeCrosses(other, t)) {
      problems.push(`checkpoint ${checkpoint.id}: plan step ${index} (${other.id}) also crosses its trigger`);
    }
  });
  return problems;
}

/**
 * The straight moves between routes are walked too: from a checkpoint to its route, from one walk step's
 * end to the next one's start, and from an area transition's spawn to the next plan's first route (0032).
 */
function checkRouteJoins(data, half) {
  const problems = [];
  // Without flags (checkpoints, spawns) an obstacle that opens on a flag counts as closed.
  const crosses = (from, to, areaId, flags = {}) =>
    from && to && (data.areas?.[areaId]?.obstacles ?? []).some((o) => !isObstacleOpen(o, flags) && segmentIntersectsRect(from, to, grow(o, half)));
  const firstWalk = (plan, fromIndex) => (plan?.steps ?? []).slice(fromIndex).find((step) => step.kind === "walk");
  const routeOf = (step) => data.autopilotRoutes?.[step?.routeId];
  for (const checkpoint of Object.values(data.checkpoints ?? {})) {
    const route = routeOf(firstWalk(data.autopilotPlans?.[checkpoint.planId], checkpoint.planStepIndex));
    if (route && crosses(checkpoint.position, route.waypoints?.[0], checkpoint.areaId)) {
      problems.push(`checkpoint ${checkpoint.id}: the move to route ${route.id} crosses an obstacle`);
    }
  }
  // 0093: both routes are walked: every step (full), and the main line with the detours left out.
  const routesOf = (plan) => [plan.steps ?? [], (plan.steps ?? []).filter((step) => !step.detour)];
  for (const [plan, steps] of Object.values(data.autopilotPlans ?? {}).flatMap((p) => routesOf(p).map((s) => [p, s]))) {
    let end = null;
    // Same rule as the plan's walks in data-check-story: an obstacle opened by an earlier step's flag is passable.
    const flagsSoFar = {};
    for (const step of steps) {
      if (step.kind === "interact") {
        for (const flagId of data.events?.[step.eventId]?.onComplete?.setFlags ?? []) flagsSoFar[flagId] = true;
      }
      const route = step.kind === "walk" ? routeOf(step) : null;
      if (!route?.waypoints?.length) continue;
      const message = `plan ${plan.id}: the move into route ${route.id} crosses an obstacle`;
      if (crosses(end, route.waypoints[0], plan.areaId, flagsSoFar) && !problems.includes(message)) problems.push(message);
      end = route.waypoints.at(-1);
    }
    const next = data.autopilotPlans?.[plan.next];
    const lastStep = plan.steps?.at(-1);
    const exit = Object.values(data.areas ?? {}).flatMap((a) => a.exits ?? []).find((e) => e.onReach?.stage === lastStep?.untilStage);
    const transition = exit?.onReach?.transition;
    const nextRoute = routeOf(firstWalk(next, 0));
    if (steps !== plan.steps) continue;
    if (transition && nextRoute && crosses(transition.position, nextRoute.waypoints?.[0], transition.areaId)) {
      problems.push(`plan ${next.id}: the move from the ${exit.id} spawn to route ${nextRoute.id} crosses an obstacle`);
    }
  }
  return problems;
}

function routeCrosses(route, rect) {
  const w = route.waypoints ?? [];
  return w.slice(1).some((to, i) => segmentIntersectsRect(w[i], to, rect));
}

function grow(rect, by) {
  return { x: rect.x - by, y: rect.y - by, w: rect.w + 2 * by, h: rect.h + 2 * by };
}

/** Liang-Barsky clipping: does the segment from a to b touch the rect? */
function segmentIntersectsRect(a, b, rect) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  const edges = [
    [-dx, a.x - rect.x],
    [dx, rect.x + rect.w - a.x],
    [-dy, a.y - rect.y],
    [dy, rect.y + rect.h - a.y],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
      if (t0 > t1) return false;
    }
  }
  return true;
}
