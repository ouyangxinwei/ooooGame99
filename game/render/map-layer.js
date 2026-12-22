/**
 * @module render/map-layer
 * Responsibility: draw the map window's sheet (0170): explored places in outline with their roads and walls,
 *   the way between them, unknown ones as an empty frame, and where the player stands.
 * Owns state: none.
 * Public API: drawMap(canvas, view, state, data, pixelRatio)
 * Depends on: rules/movement
 *
 * An area the player walks to and fro in names its road itself (mapRoad, 0184).
 *
 * The outline comes from the area's own data (walk routes and obstacles), so it can never differ from the
 * area and a new area needs no drawing of its own.
 */
import { isObstacleOpen } from "../rules/movement.js";

const COLORS = Object.freeze({
  sheet: "#2a2a22",
  place: "#3f4034",
  edge: "#8a8370",
  here: "#e8e04a",
  road: "#b7a680",
  wall: "#6d6a5c",
  way: "#c9a35a",
  text: "#f2eee2",
  nameBack: "rgba(20, 24, 20, 0.8)",
  dim: "#9aa38f",
  mark: "#7fd0e8",
});

/**
 * @param {HTMLCanvasElement} canvas Its CSS width decides the size on screen.
 * @param {object} view rules/world-map getMapView result.
 */
export function drawMap(canvas, view, state, data, pixelRatio = 1) {
  const scale = 2 * pixelRatio;
  canvas.width = view.width * scale;
  canvas.height = view.height * scale;
  const context = canvas.getContext("2d");
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.fillStyle = COLORS.sheet;
  context.fillRect(0, 0, view.width, view.height);
  const places = new Map(view.places.map((place) => [place.id, place]));
  for (const { from, to } of view.ways) drawWay(context, places.get(from), places.get(to));
  for (const place of view.places) drawPlace(context, place, state, data);
}

function drawWay(context, from, to) {
  const centre = ({ x, y, w, h }) => [x + w / 2, y + h / 2];
  context.strokeStyle = COLORS.way;
  context.lineWidth = 3;
  context.setLineDash(to.name === null ? [5, 5] : []);
  context.beginPath();
  context.moveTo(...centre(from));
  context.lineTo(...centre(to));
  context.stroke();
  context.setLineDash([]);
}

function drawPlace(context, place, state, data) {
  const { x, y, w, h, name, areaId, player, marks } = place;
  context.fillStyle = name === null ? COLORS.sheet : COLORS.place;
  context.fillRect(x, y, w, h);
  if (areaId) {
    const area = data.areas[areaId];
    context.save();
    context.beginPath();
    context.rect(x, y, w, h);
    context.clip();
    context.translate(x, y);
    context.scale(w / area.width, h / area.height);
    drawOutline(context, area, state, data);
    context.restore();
  }
  context.strokeStyle = player ? COLORS.here : COLORS.edge;
  context.lineWidth = player ? 2 : 1;
  context.setLineDash(name === null ? [4, 4] : []);
  context.strokeRect(x, y, w, h);
  context.setLineDash([]);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = "14px system-ui, sans-serif";
  context.fillStyle = name === null ? COLORS.dim : COLORS.text;
  if (name === null) context.fillText("？", x + w / 2, y + h / 2);
  else {
    context.fillStyle = COLORS.nameBack;
    context.fillRect(x + 1, y + h - 20, w - 2, 19);
    context.fillStyle = COLORS.text;
    context.fillText(name, x + w / 2, y + h - 10);
  }
  if (!areaId) return;
  const area = data.areas[areaId];
  const at = (point) => [x + (point.x * w) / area.width, y + (point.y * h) / area.height];
  for (const mark of marks) {
    const [mx, my] = at(mark);
    context.fillStyle = COLORS.mark;
    context.beginPath();
    context.moveTo(mx, my - 5);
    context.lineTo(mx + 5, my);
    context.lineTo(mx, my + 5);
    context.lineTo(mx - 5, my);
    context.closePath();
    context.fill();
    context.fillText(mark.label, mx, my - 14);
  }
  if (player) {
    const [px, py] = at(player);
    context.fillStyle = COLORS.here;
    context.strokeStyle = COLORS.sheet;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(px, py, 4.5, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }
}

/** The main road (the walk routes that are no detour) and what stands in the way. */
function drawOutline(context, area, state, data) {
  context.fillStyle = COLORS.wall;
  for (const obstacle of area.obstacles) {
    if (!isObstacleOpen(obstacle, state.flags)) context.fillRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
  }
  context.strokeStyle = COLORS.road;
  context.lineWidth = 22;
  context.lineJoin = "round";
  context.lineCap = "round";
  const steps = Object.values(data.autopilotPlans).filter((plan) => plan.areaId === area.id).flatMap((plan) => plan.steps);
  // One line from the way in to the way out: between two routes something is done on the road itself.
  const points = area.mapRoad?.map(([x, y]) => ({ x, y })) ?? steps.filter(({ kind, detour }) => kind === "walk" && !detour).flatMap(({ routeId }) => data.autopilotRoutes[routeId].waypoints);
  context.beginPath();
  points.forEach((point, index) => (index === 0 ? context.moveTo(point.x, point.y) : context.lineTo(point.x, point.y)));
  context.stroke();
}
