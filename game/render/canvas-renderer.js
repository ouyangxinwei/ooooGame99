/**
 * @module render/canvas-renderer
 * Responsibility: draw the greybox area, markers, autopilot target and player on a Canvas 2D context.
 * Owns state: canvas size and scale (presentation only, never saved).
 * Public API: createCanvasRenderer(canvas, data) -> { resize(cssWidth, cssHeight, pixelRatio), draw(snapshot) }
 * Depends on: rules/queries
 */
import { getArea, getCurrentTarget, getObservedMarkerIds, getPlayer } from "../rules/queries.js";

// Labels never render smaller than this many CSS pixels, so they stay readable on small phone views.
const MIN_LABEL_CSS_PX = 11;
const BASE_LABEL_UNITS = 13;

const COLORS = Object.freeze({
  ground: "#6f7d55",
  yard: "#87906a",
  field: "#8a7449",
  plaza: "#b4a684",
  road: "#a89670",
  bridge: "#7a5a3a",
  buckets: "#4f6f8f",
  house: "#6b4a36",
  tree: "#2f5a2a",
  well: "#5c5c5c",
  canal: "#a3906a",
  canalEdge: "#5a4c36",
  forestGround: "#4f5e40",
  creek: "#8b7a5c",
  creekBank: "#5b4a33",
  creekCrack: "#6a5a40",
  trail: "#9c8a63",
  sidepath: "#8a7b58",
  wetstone: "#5f7f86",
  log: "#5a3e26",
  rock: "#77746b",
  trace: "#7fb7c9",
  traceObserved: "#d8f1f7",
  facility: "#b9b2a0",
  npc: "#d9a441",
  exit: "#3f6f9f",
  clue: "#cfc3a0",
  player: "#f2efe6",
  playerEdge: "#1d1f1a",
  target: "#e8e04a",
  label: "#1b1c17",
  labelLight: "#f4efe0",
});

/**
 * @param {HTMLCanvasElement} canvas
 * @param {object} data Frozen game data.
 */
export function createCanvasRenderer(canvas, data) {
  const context = canvas.getContext("2d");
  const { logicalWidth, logicalHeight, playerHalfSize } = data.config;
  let scale = 1;
  let labelUnits = BASE_LABEL_UNITS;

  /**
   * @param {number} cssWidth Display width in CSS pixels (already 16:9).
   * @param {number} cssHeight Display height in CSS pixels.
   * @param {number} pixelRatio devicePixelRatio, so the canvas stays sharp on high-density screens.
   */
  function resize(cssWidth, cssHeight, pixelRatio) {
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    canvas.width = Math.max(1, Math.round(cssWidth * pixelRatio));
    canvas.height = Math.max(1, Math.round(cssHeight * pixelRatio));
    scale = Math.min(canvas.width / logicalWidth, canvas.height / logicalHeight);
    const cssScale = cssWidth / logicalWidth;
    labelUnits = cssScale > 0 ? Math.max(BASE_LABEL_UNITS, MIN_LABEL_CSS_PX / cssScale) : BASE_LABEL_UNITS;
  }

  /** @param {{ state: object }} snapshot */
  function draw(snapshot) {
    const state = snapshot.state;
    const area = getArea(state, data);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!area) return;
    context.setTransform(scale, 0, 0, scale, 0, 0);

    // Each area gets its own ground tone so the forest reads apart from the village (graybox FOR-01).
    context.fillStyle = area.id === "CH01-A01" ? COLORS.ground : COLORS.forestGround;
    context.fillRect(0, 0, area.width, area.height);
    for (const item of area.decor) drawDecor(item);
    for (const obstacle of area.obstacles) drawObstacle(obstacle);
    const observed = getObservedMarkerIds(state, data);
    for (const marker of area.markers) drawMarker(marker, observed.has(marker.id));
    drawTarget(getCurrentTarget(state, data));
    drawPlayer(getPlayer(state));
  }

  function drawDecor(item) {
    context.fillStyle = COLORS[item.kind] ?? COLORS.yard;
    context.fillRect(item.x, item.y, item.w, item.h);
    if (item.kind === "creek") drawCreekDetail(item);
    if (item.label) {
      drawLabel(item.label, item.x + item.w / 2, item.y + 14, COLORS.label);
    }
  }

  function drawObstacle(obstacle) {
    if (obstacle.kind === "tree") {
      context.fillStyle = COLORS.tree;
      context.beginPath();
      context.arc(obstacle.x + obstacle.w / 2, obstacle.y + obstacle.h / 2, obstacle.w / 2 + 6, 0, Math.PI * 2);
      context.fill();
      return;
    }
    context.fillStyle = COLORS[obstacle.kind] ?? COLORS.house;
    context.fillRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
    if (obstacle.kind === "canal") {
      context.strokeStyle = COLORS.canalEdge;
      context.lineWidth = 2;
      context.strokeRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
    }
  }

  // A dry creek reads as a former waterway (graybox FOR-02): dark banks and cracks, never a plain road.
  function drawCreekDetail(item) {
    context.fillStyle = COLORS.creekBank;
    context.fillRect(item.x, item.y, item.w, 3);
    context.fillRect(item.x, item.y + item.h - 3, item.w, 3);
    context.strokeStyle = COLORS.creekCrack;
    context.lineWidth = 1;
    context.beginPath();
    for (let x = item.x + 12; x < item.x + item.w - 8; x += 28) {
      const mid = item.y + item.h / 2;
      context.moveTo(x, mid - 8);
      context.lineTo(x + 6, mid);
      context.lineTo(x + 2, mid + 8);
    }
    context.stroke();
  }

  function drawMarker(marker, observed) {
    if (marker.kind === "trace") {
      drawTrace(marker, observed);
      return;
    }
    context.fillStyle = COLORS[marker.kind] ?? COLORS.clue;
    context.beginPath();
    if (marker.kind === "exit") {
      context.moveTo(marker.x + 12, marker.y);
      context.lineTo(marker.x - 6, marker.y - 10);
      context.lineTo(marker.x - 6, marker.y + 10);
      context.closePath();
    } else {
      context.arc(marker.x, marker.y, marker.kind === "npc" ? 9 : 5, 0, Math.PI * 2);
    }
    context.fill();
    drawLabel(marker.label, marker.x, marker.y - 14, COLORS.labelLight);
  }

  // The water trace: a faint mark before it is observed, a clear streak pointing upstream afterwards.
  function drawTrace(marker, observed) {
    context.strokeStyle = observed ? COLORS.traceObserved : COLORS.trace;
    context.lineWidth = observed ? 3 : 2;
    context.beginPath();
    context.moveTo(marker.x - 12, marker.y + 4);
    context.lineTo(marker.x + 4, marker.y);
    if (observed) {
      context.lineTo(marker.x + 14, marker.y - 4);
      context.moveTo(marker.x + 8, marker.y - 9);
      context.lineTo(marker.x + 14, marker.y - 4);
      context.lineTo(marker.x + 8, marker.y + 1);
    }
    context.stroke();
    drawLabel(observed ? `${marker.label}（已观察）` : marker.label, marker.x, marker.y - 16, COLORS.labelLight);
  }

  function drawTarget(target) {
    if (!target || target.arrived) return;
    context.strokeStyle = COLORS.target;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(target.x - 6, target.y);
    context.lineTo(target.x + 6, target.y);
    context.moveTo(target.x, target.y - 6);
    context.lineTo(target.x, target.y + 6);
    context.stroke();
  }

  function drawPlayer(player) {
    const size = playerHalfSize * 2;
    context.fillStyle = COLORS.player;
    context.strokeStyle = COLORS.playerEdge;
    context.lineWidth = 2;
    context.fillRect(player.x - playerHalfSize, player.y - playerHalfSize, size, size);
    context.strokeRect(player.x - playerHalfSize, player.y - playerHalfSize, size, size);
    const [fx, fy] = FACING_VECTOR[player.facing] ?? [1, 0];
    context.beginPath();
    context.moveTo(player.x, player.y);
    context.lineTo(player.x + fx * (playerHalfSize + 4), player.y + fy * (playerHalfSize + 4));
    context.stroke();
  }

  function drawLabel(text, x, y, color) {
    context.font = `${labelUnits}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = color;
    context.fillText(text, x, y);
  }

  return Object.freeze({ resize, draw });
}

const FACING_VECTOR = Object.freeze({ east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] });
