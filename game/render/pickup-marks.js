/**
 * @module render/pickup-marks
 * Responsibility: things lying on the map that go when they are taken (0148).
 * Owns state: when each was seen to be taken on this page (presentation only).
 * Public API: PICKUP_SHAPES, createPickupMarks() -> { handleEvents(events, data, now), draw(context, area, state, now) }
 * Depends on: rules/constants, rules/queries
 *
 * Which ones are there follows from the events of the save. Drawn by the program until there are pictures: a
 * new thing needs a shape here, named by its id.
 */
import { RULE_EVENT } from "../rules/constants.js";
import { isPickupThere } from "../rules/queries.js";

const TAKEN_MS = 450;
const COLORS = Object.freeze({
  shade: "rgba(30, 26, 18, 0.35)",
  edge: "#2f2216",
  cloth: "#b98a4e",
  clothLight: "#d9b071",
  herb: "#4f8f3e",
  wood: "#8a5a2e",
  mark: "#e9dfc4",
  cord: "#6b3f2a",
  tooth: "#efe6cf",
});

/** Around the place where the thing stands or lies. */
export const PICKUP_SHAPES = Object.freeze({
  "item.herb-pouch": drawPouch,
  "weapon.gauging-pole": drawPole,
  "equipment.tooth-charm": drawCharm,
});

/**
 * @returns {{ handleEvents: Function, draw: Function }} Draws what lies there to be taken, and how it is picked up.
 */
export function createPickupMarks() {
  const takenAt = new Map();

  function handleEvents(events, data, now) {
    for (const { type, context } of events) {
      if (type !== RULE_EVENT.EVENT_COMPLETED) continue;
      for (const area of Object.values(data.areas)) for (const thing of area.pickups ?? []) if (thing.eventId === context.eventId) takenAt.set(thing.id, now);
    }
  }

  function draw(context, area, state, now) {
    for (const thing of area.pickups ?? []) {
      const there = isPickupThere(thing, state);
      const share = there ? 0 : (now - (takenAt.get(thing.id) ?? -Infinity)) / TAKEN_MS;
      if (share >= 1) continue;
      context.save();
      context.globalAlpha = 1 - share;
      // Taken things rise a little while they fade.
      context.translate(thing.x, thing.y - 12 * share);
      if (there) drawShade(context);
      PICKUP_SHAPES[thing.itemId](context);
      context.restore();
    }
  }

  return Object.freeze({ handleEvents, draw });
}

function drawShade(context) {
  context.fillStyle = COLORS.shade;
  context.beginPath();
  context.ellipse(0, 1, 8, 3, 0, 0, Math.PI * 2);
  context.fill();
}

/** A tied cloth bag with leaves sticking out. */
function drawPouch(context) {
  context.fillStyle = COLORS.herb;
  for (const [x, y, turn] of [[-3, -13, -0.5], [0, -15, 0], [3, -13, 0.5]]) fillEllipse(context, x, y, 1.8, 4, turn);
  context.fillStyle = COLORS.cloth;
  context.strokeStyle = COLORS.edge;
  context.lineWidth = 1;
  context.beginPath();
  context.ellipse(0, -5, 6.5, 5.5, 0, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = COLORS.clothLight;
  fillEllipse(context, -2, -6.5, 2.2, 1.6, 0);
  context.strokeStyle = COLORS.cord;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-3.5, -10);
  context.lineTo(3.5, -10);
  context.stroke();
}

/** Leaning, with the marks for reading the water's height. */
function drawPole(context) {
  const [tipX, tipY] = [9, -34];
  for (const [color, width] of [[COLORS.edge, 4.4], [COLORS.wood, 2.8]]) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(tipX, tipY);
    context.stroke();
  }
  context.strokeStyle = COLORS.mark;
  context.lineWidth = 1.4;
  for (let share = 0.2; share < 0.95; share += 0.18) {
    context.beginPath();
    context.moveTo(tipX * share - 1.4, tipY * share - 0.4);
    context.lineTo(tipX * share + 1.4, tipY * share + 0.4);
    context.stroke();
  }
}

/** A tooth on a cord. */
function drawCharm(context) {
  context.strokeStyle = COLORS.cord;
  context.lineWidth = 1.4;
  context.beginPath();
  context.ellipse(0, -6, 5.5, 4, 0, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = COLORS.tooth;
  context.strokeStyle = COLORS.edge;
  context.lineWidth = 0.9;
  context.beginPath();
  context.moveTo(-2.4, -3);
  context.lineTo(2.4, -3);
  context.quadraticCurveTo(2.2, 2, -0.6, 4.5);
  context.quadraticCurveTo(-0.6, 1, -2.4, -3);
  context.fill();
  context.stroke();
}

function fillEllipse(context, x, y, rx, ry, turn) {
  context.beginPath();
  context.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  context.fill();
}
