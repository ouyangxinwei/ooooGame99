/**
 * @module render/greybox-layer
 * Responsibility: the plain shapes of an area without a picture: ground, decor, obstacles and gates (0174, taken out
 *   of render/canvas-renderer without a change).
 * Owns state: none.
 * Public API: drawGroundBlock(context, area), drawDecorBlock(context, item),
 *   drawObstacleBlock(context, obstacle, open, opening), drawCreekDetail(context, item)
 * Depends on: none
 */
const COLORS = Object.freeze({
  ground: "#6f7d55",
  yard: "#87906a",
  field: "#8a7449",
  recoveredfield: "#78884e",
  plaza: "#b4a684",
  road: "#a89670",
  bridge: "#7a5a3a",
  buckets: "#4f6f8f",
  house: "#6b4a36",
  tree: "#2f5a2a",
  hedge: "#3a6332",
  fence: "#7d6243",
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
  facility: "#b9b2a0",
  // The road mechanism (0035): gate, cable and lever share one colour so their link reads at a glance.
  mechanism: "#d07a2c",
  gate: "#4d3b2b",
  gateDebris: "#6b5a46",
  cable: "#d07a2c",
  // Old waterway ruins (0037).
  ruinfloor: "#5d5a52",
  ruin: "#8a8577",
  channel: "#6e6150",
  // Decor and obstacles look their colour up by kind.
  nodeglow: "#9fe3f5",
  damp: "#4a4438",
});

/**
 * @param {CanvasRenderingContext2D} context
 * @param {{ ground?: string, width: number, height: number }} area
 */
export function drawGroundBlock(context, area) {
  context.fillStyle = area.ground === "village" ? COLORS.ground : COLORS.forestGround;
  context.fillRect(0, 0, area.width, area.height);
}

/**
 * @param {CanvasRenderingContext2D} context
 * @param {{ kind: string, x: number, y: number, w: number, h: number }} item
 */
export function drawDecorBlock(context, item) {
  context.fillStyle = COLORS[item.kind] ?? COLORS.yard;
  context.fillRect(item.x, item.y, item.w, item.h);
}

/** @param {number} opening 0 to 1: how far an open gate has slid up. */
export function drawObstacleBlock(context, obstacle, open, opening) {
  if (obstacle.kind === "gate") {
    drawGate(context, obstacle, open, opening);
    return;
  }
  if (obstacle.kind === "tree") {
    context.fillStyle = COLORS.tree;
    context.beginPath();
    context.arc(obstacle.x + obstacle.w / 2, obstacle.y + obstacle.h / 2, obstacle.w / 2 + 6, 0, Math.PI * 2);
    context.fill();
    return;
  }
  // Water that was never dug here (0209).
  if (obstacle.kind === "canal" && open) return;
  context.fillStyle = COLORS[obstacle.kind] ?? COLORS.house;
  context.fillRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
  if (obstacle.kind === "canal") {
    context.strokeStyle = COLORS.canalEdge;
    context.lineWidth = 2;
    context.strokeRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
  }
}

// Closed: a solid block of fallen timber and stone with mechanism-coloured bands. Open: the way is
// clear; only debris pushed to both sides and the mechanism-coloured frame remain.
function drawGate(context, gate, open, opening) {
  // Just opened: the closed leaf is still sliding up into the wall.
  if (open && opening < 1) {
    drawGate(context, { ...gate, h: gate.h * (1 - opening) }, false);
    return;
  }
  if (!open) {
    context.fillStyle = COLORS.gate;
    context.fillRect(gate.x, gate.y, gate.w, gate.h);
    context.strokeStyle = COLORS.mechanism;
    context.lineWidth = 3;
    context.beginPath();
    for (let y = gate.y + 8; y < gate.y + gate.h; y += 12) {
      context.moveTo(gate.x + 2, y);
      context.lineTo(gate.x + gate.w - 2, y + 4);
    }
    context.stroke();
    return;
  }
  context.fillStyle = COLORS.gateDebris;
  context.fillRect(gate.x - 4, gate.y - 6, gate.w + 8, 6);
  context.fillRect(gate.x - 4, gate.y + gate.h, gate.w + 8, 6);
  context.strokeStyle = COLORS.mechanism;
  context.lineWidth = 2;
  context.setLineDash([4, 4]);
  context.strokeRect(gate.x, gate.y, gate.w, gate.h);
  context.setLineDash([]);
}

/** A dry creek reads as a former waterway (graybox FOR-02): dark banks and cracks, never a plain road. */
export function drawCreekDetail(context, item) {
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
