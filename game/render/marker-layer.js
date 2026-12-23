/**
 * @module render/marker-layer
 * Responsibility: draw the markers whose shape follows their event's real state: water trace, lever,
 *   source core and node (split from render/canvas-renderer to keep files small).
 * Owns state: none.
 * Public API: drawTrace, drawLever, drawSocket, drawSourceMarker (context, marker, done, drawLabel, states)
 *   states: data.text.markerStates, said after the name
 * Depends on: none
 */
const COLORS = Object.freeze({
  core: "#6f8f99",
  coreAwake: "#9fe3f5",
  gate: "#4d3b2b",
  labelLight: "#f4efe0",
  lever: "#d07a2c",
  node: "#5f6f78",
  nodeStable: "#bff0ff",
  nodeglow: "#9fe3f5",
  playerEdge: "#1d1f1a",
  trace: "#7fb7c9",
  traceObserved: "#d8f1f7",
});

/** The water trace: a faint mark before it is observed, a clear streak pointing upstream afterwards. */
export function drawTrace(context, marker, observed, drawLabel, states) {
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
  drawLabel(observed ? `${marker.label}${states.observed}` : marker.label, marker.x, marker.y - 16, COLORS.labelLight);
}

/** A device that is not a lever: a notch that is empty before it is operated and holds its pin afterwards. */
export function drawSocket(context, marker, operated, drawLabel, states) {
  context.strokeStyle = COLORS.lever;
  context.fillStyle = COLORS.lever;
  context.lineWidth = 2;
  context.setLineDash(operated ? [] : [3, 3]);
  context.beginPath();
  context.arc(marker.x, marker.y, 6, 0, Math.PI * 2);
  context.stroke();
  context.setLineDash([]);
  if (operated) context.fillRect(marker.x - 2, marker.y - 5, 4, 10);
  drawLabel(operated ? `${marker.label}${states.operated}` : marker.label, marker.x, marker.y - 16, COLORS.labelLight);
}

/** The lever: upright before it is operated, thrown to the side afterwards. */
export function drawLever(context, marker, operated, drawLabel, states) {
  context.fillStyle = COLORS.gate;
  context.fillRect(marker.x - 7, marker.y + 2, 14, 6);
  context.strokeStyle = COLORS.lever;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(marker.x, marker.y + 4);
  context.lineTo(operated ? marker.x + 10 : marker.x, operated ? marker.y - 4 : marker.y - 10);
  context.stroke();
  drawLabel(operated ? `${marker.label}${states.operated}` : marker.label, marker.x, marker.labelBelow ? marker.y + 20 : marker.y - 16, COLORS.labelLight);
}

/**
 * The source core (CH01-E003) and the node (CH01-E007), from their event's real state: dim before; after it, a bright
 * centre and a ring.
 * @param {boolean} [named] The thing itself is already drawn, only its name is wanted.
 */
export function drawSourceMarker(context, marker, done, drawLabel, states, named = false) {
  const isNode = marker.kind === "node";
  const radius = isNode ? 10 : 7;
  const suffix = done ? (isNode ? states.stable : states.perceived) : isNode ? states.unrestored : "";
  if (named) {
    drawLabel(`${marker.label}${suffix}`, marker.x, marker.y + (isNode ? -4 : 6), COLORS.labelLight);
    return;
  }
  context.fillStyle = done ? (isNode ? COLORS.nodeStable : COLORS.coreAwake) : isNode ? COLORS.node : COLORS.core;
  context.beginPath();
  context.arc(marker.x, marker.y, radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = done ? COLORS.nodeglow : COLORS.playerEdge;
  context.lineWidth = 2;
  context.setLineDash(done ? [] : [3, 3]);
  context.beginPath();
  context.arc(marker.x, marker.y, radius + 6, 0, Math.PI * 2);
  context.stroke();
  context.setLineDash([]);
  drawLabel(`${marker.label}${suffix}`, marker.x, marker.y - radius - 14, COLORS.labelLight);
}
