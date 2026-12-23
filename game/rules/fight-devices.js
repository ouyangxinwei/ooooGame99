/**
 * @module rules/fight-devices
 * Responsibility: the devices that can be operated during a fight (0182, combat design section 4.1): a valve lets water
 *   run down a dry channel; it carries off every body in it and leaves enemies open for a moment. It never hurts.
 * Owns state: none (pure functions; the devices live in the running encounter and are never saved).
 * Public API: DEVICE_PHASE, startDevices(encounter), findDeviceInReach({ running, player }, data) -> index|-1,
 *   isDeviceReady(device), useDevice(devices, index), advanceDevices(devices, config), getFlood(body, halfSize, running,
 *   encounter, config) -> sweep|null, moveSwept(body, sweep, options), touches, checkFightDevices(encounter, data) -> string[]
 * Depends on: rules/movement
 *
 * encounter.devices of the data: [{ id, markerId, channel: rect, basin: rect with the water upstream, flow: "north"|"south"|"east"|"west" }].
 * running.devices: [{ phase, steps }] in the same order: ready -> warning -> flowing -> refilling -> ready.
 * A sweep is { dx, dy, left, channel }: the direction, for how many more steps, and the channel it stays in.
 */
import { moveBody } from "./movement.js";

export const DEVICE_PHASE = Object.freeze({ READY: "ready", WARNING: "warning", FLOWING: "flowing", REFILLING: "refilling" });

const FLOWS = Object.freeze({ north: { dx: 0, dy: -1 }, south: { dx: 0, dy: 1 }, east: { dx: 1, dy: 0 }, west: { dx: -1, dy: 0 } });
const NUMBERS = ["reach", "useSteps", "useEndSteps", "warningSteps", "flowSteps", "pushDistance", "stunSteps", "refillSteps"];

/** Every fight begins with all devices ready. @returns {{ devices?: object[] }} Nothing for a fight without any. */
export function startDevices(encounter) {
  return encounter.devices ? { devices: encounter.devices.map(() => ({ phase: DEVICE_PHASE.READY, steps: 0 })) } : {};
}

/** The device next to the player, whatever it is doing; -1 without one. */
export function findDeviceInReach({ running, player }, data) {
  const { devices = [], areaId } = data.encounters[running?.id] ?? {};
  const { reach } = data.config.fightDevices;
  return devices.findIndex(({ markerId }) => {
    const marker = data.areas[areaId].markers.find(({ id }) => id === markerId);
    return Math.hypot(marker.x - player.x, marker.y - player.y) <= reach;
  });
}

/**
 * @param {{ phase: string }} device A device of the running encounter.
 * @returns {boolean} Whether its water can be let out now.
 */
export function isDeviceReady(device) {
  return device.phase === DEVICE_PHASE.READY;
}

/** The water is let go: from now on the channel is marked. */
export function useDevice(devices, index) {
  return devices.map((device, i) => (i === index ? { phase: DEVICE_PHASE.WARNING, steps: 0 } : device));
}

/** One step later. */
export function advanceDevices(devices, { warningSteps, flowSteps, refillSteps }) {
  const lengths = { warning: [warningSteps, DEVICE_PHASE.FLOWING], flowing: [flowSteps, DEVICE_PHASE.REFILLING], refilling: [refillSteps, DEVICE_PHASE.READY] };
  return devices.map((device) => {
    if (isDeviceReady(device)) return device;
    const [length, next] = lengths[device.phase];
    const steps = device.steps + 1;
    return steps >= length ? { phase: next, steps: 0 } : { ...device, steps };
  });
}

/** What running water does to a body now: the sweep it begins, or null when no water reaches it. */
export function getFlood({ x, y }, halfSize, running, encounter, { flowSteps }) {
  const index = (running.devices ?? []).findIndex(({ phase }, i) => phase === DEVICE_PHASE.FLOWING && touches(x, y, halfSize, encounter.devices[i].channel));
  if (index < 0) return null;
  const { channel, flow } = encounter.devices[index];
  return { ...FLOWS[flow], left: flowSteps - running.devices[index].steps, channel };
}

/** The body one step further down the channel; it stops at its end or at a wall. */
export function moveSwept(body, { dx, dy, channel }, { halfSize, area, flags, config }) {
  const speed = config.pushDistance / config.flowSteps;
  // How far its front is from the end of the channel.
  const rest = dx + dy > 0 ? dx * (channel.x + channel.w - body.x) + dy * (channel.y + channel.h - body.y) : -dx * (body.x - channel.x) - dy * (body.y - channel.y);
  const step = Math.min(speed, rest - halfSize);
  if (step <= 0) return body;
  const { x, y } = moveBody(body, { dx, dy }, { speed: step, stepSeconds: 1, halfSize, area, flags });
  return { ...body, x, y };
}

/** Whether a body stands in the channel. */
export function touches(x, y, halfSize, channel) {
  return x - halfSize < channel.x + channel.w && x + halfSize > channel.x && y - halfSize < channel.y + channel.h && y + halfSize > channel.y;
}

function isRectInside(rect, { width, height }) {
  if (!rect || !["x", "y", "w", "h"].every((key) => Number.isFinite(rect[key]))) return false;
  return rect.w > 0 && rect.h > 0 && rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= width && rect.y + rect.h <= height;
}

/** The devices of one encounter: placed beside their channel, and time enough to see the water come and walk out. */
export function checkFightDevices(encounter, data) {
  if (encounter.devices === undefined) return [];
  const where = `encounter ${encounter.id}`;
  if (!Array.isArray(encounter.devices) || encounter.devices.length === 0) return [`${where}: devices must be a list with one or more`];
  const config = data.config.fightDevices ?? {};
  const problems = NUMBERS.filter((key) => !(Number.isInteger(config[key]) && config[key] > 0)).map((key) => `config.fightDevices.${key} must be a positive integer`);
  if (problems.length > 0) return problems;
  const area = data.areas[encounter.areaId];
  const half = data.config.playerHalfSize;
  const perStep = data.config.playerSpeed / 60;
  for (const { id, markerId, channel, basin, flow } of encounter.devices) {
    const name = `${where} device ${id}`;
    if (!Object.hasOwn(FLOWS, String(flow))) problems.push(`${name}: unknown flow ${flow}`);
    if (!isRectInside(basin, area)) problems.push(`${name}: basin must be a rect inside the area, for water has to come from somewhere`);
    if (!isRectInside(channel, area)) {
      problems.push(`${name}: channel must be a rect inside the area`);
      continue;
    }
    const marker = area.markers.find((one) => one.id === markerId);
    if (!marker) problems.push(`${name}: marker ${markerId} is missing`);
    else {
      const gap = Math.hypot(Math.max(channel.x - marker.x, 0, marker.x - channel.x - channel.w), Math.max(channel.y - marker.y, 0, marker.y - channel.y - channel.h));
      if (gap < half || gap > config.reach + half) problems.push(`${name}: the valve must stand beside its channel`);
    }
    // From the middle to either side.
    if (config.warningSteps * perStep < Math.min(channel.w, channel.h) / 2 + half) problems.push(`${name}: the warning is too short to walk out of the channel`);
  }
  return problems;
}
