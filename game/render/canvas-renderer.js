/**
 * @module render/canvas-renderer
 * Responsibility: draw the area (background picture or greybox), markers, autopilot target, player and (0036) the encounter on a
 *   Canvas 2D context.
 * Owns state: canvas size and scale, and when a barrier was seen opening (presentation only, never saved).
 * Public API: createCanvasRenderer(canvas, data) -> { resize(cssWidth, cssHeight, pixelRatio), draw(snapshot) }
 * Depends on: core/control-mode, rules/queries, rules/movement, render/backdrop-layer, render/combat-layer,
 *   render/combat-sprites
 */
import { isObstacleOpen } from "../rules/movement.js";
import { getArea, getCurrentTarget, getEncounterView, getObservedMarkerIds, getPlayer, isDecorShown } from "../rules/queries.js";
import { CONTROL_MODE } from "../core/control-mode.js";
import { drawBackdropDecor, drawBarrier, drawOccluders } from "./backdrop-layer.js";
import { drawEncounterBodies, drawEncounterGround } from "./combat-layer.js";
import { createEnemySprite, drawSwing, getPlayerPose } from "./combat-sprites.js";

// Labels never render smaller than this many CSS pixels, so they stay readable on small phone views.
const MIN_LABEL_CSS_PX = 11;
const BASE_LABEL_UNITS = 13;
// Drawn upwards from the feet, which stand on the player position.
const PLAYER_SPRITE = Object.freeze({ halfWidth: 24, height: 48 });
// Sheet cells [column, row] of each walk, the first also standing still. The sheet has some side views in
// the row of the other direction, so the rows are not used whole.
const PLAYER_FRAMES = Object.freeze({
  south: [[0, 0], [1, 0], [2, 0], [3, 0]],
  west: [[0, 1], [1, 1]],
  east: [[1, 2], [2, 2]],
  north: [[0, 3], [1, 3], [2, 3], [3, 3]],
});
const BAR_ABOVE_SPRITE = 52;
const BARRIER_OPENING_MS = 700;

// Pictures by the name in an area's backdrop field; each covers its whole area.
const BACKDROPS = Object.freeze({
  village: "./asset/a_detailed_top_down_isometric_ish_pixel_art_rpg.png",
  "dry-creek": "./asset/backgrounds/ch01-a02-dry-creek-trail.webp",
  "forest-deep": "./asset/backgrounds/ch01-a03-dry-creek-forest.webp",
});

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
  trace: "#7fb7c9",
  traceObserved: "#d8f1f7",
  facility: "#b9b2a0",
  npc: "#d9a441",
  exit: "#3f6f9f",
  clue: "#cfc3a0",
  // The road mechanism (0035): gate, cable and lever share one colour so their link reads at a glance.
  mechanism: "#d07a2c",
  gate: "#4d3b2b",
  gateDebris: "#6b5a46",
  barrier: "#d07a2c",
  lever: "#d07a2c",
  cable: "#d07a2c",
  // Old waterway ruins (0037).
  ruinsGround: "#4b4a45",
  ruinfloor: "#5d5a52",
  ruin: "#8a8577",
  channel: "#6e6150",
  water: "#4f9fc4",
  nodeglow: "#9fe3f5",
  core: "#6f8f99",
  coreAwake: "#9fe3f5",
  node: "#5f6f78",
  nodeStable: "#bff0ff",
  player: "#f2efe6",
  playerEdge: "#1d1f1a",
  target: "#e8e04a",
  label: "#1b1c17",
  labelLight: "#f4efe0",
  labelOutline: "rgba(27, 28, 23, 0.8)",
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
  // True while the current frame has a picture behind it, where plain labels are hard to read.
  let onBackdrop = false;
  // The pictures (areas with a backdrop: A01, A02, A03 and A06) are presentation-only. If one cannot
  // load, the greybox stays the complete fallback; game data and collision never depend on it.
  let playerSpriteSheet = null;
  let eveSpriteSheet = null;
  const loadImage = (relativePath) => {
    try {
      const image = canvas.ownerDocument?.createElement?.("img");
      if (!image) return null;
      image.decoding = "async";
      image.src = new URL(relativePath, canvas.ownerDocument.baseURI).href;
      return image;
    } catch {
      return null;
    }
  };
  const backdrops = Object.fromEntries(Object.entries(BACKDROPS).map(([name, path]) => [name, loadImage(path)]));
  playerSpriteSheet = loadImage("./asset/characters/player/player-sprite-sheet.png");
  const enemySheet = loadImage("./asset/characters/enemies/forest-raider.webp");
  const barrierSheet = loadImage("./asset/props/ch01-a03-barrier.webp");
  const enemySprite = createEnemySprite();
  // Gates seen closed on this page, and when each was seen to open.
  const gatesSeen = new Map();
  eveSpriteSheet = loadImage("./asset/characters/npc/eve-sprite-sheet.png");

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

  /** @param {{ state: object, controlMode?: string }} snapshot */
  function draw(snapshot) {
    const state = snapshot.state;
    const area = getArea(state, data);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!area) return;
    context.setTransform(scale, 0, 0, scale, 0, 0);

    const background = backdrops[area.backdrop];
    onBackdrop = background?.complete === true && background.naturalWidth > 0;
    if (onBackdrop) {
      context.drawImage(background, 0, 0, area.width, area.height);
      // State changes on top of the picture follow the same flags as the greybox decor.
      for (const item of area.backdropDecor ?? []) {
        if (isDecorShown(item, state.flags)) drawBackdropDecor(context, item);
      }
      for (const item of [...area.decor, ...(area.backdropDecor ?? [])]) {
        if (item.kind === "label" && isDecorShown(item, state.flags)) drawLabel(item.label, item.x, item.y + 14, COLORS.labelLight);
      }
      for (const obstacle of area.obstacles) {
        if (obstacle.kind === "gate" && isImageReady(barrierSheet, 320, 160)) drawBarrier(context, barrierSheet, obstacle, getOpening(obstacle, state.flags));
        else if (obstacle.kind === "gate") drawObstacle(obstacle, isObstacleOpen(obstacle, state.flags));
      }
    } else {
      // Each area gets its own ground tone.
      context.fillStyle = area.ground === "ruins" ? COLORS.ruinsGround : area.ground === "village" || area.id === "CH01-A01" ? COLORS.ground : COLORS.forestGround;
      context.fillRect(0, 0, area.width, area.height);
      // Decor with showWhenFlag/hideWhenFlag follows the real flags, through the same query as tests.
      for (const item of area.decor) {
        if (item.kind !== "water" && isDecorShown(item, state.flags)) drawDecor(item);
      }
      // Whether a gate blocks comes from the same rule the movement uses, never from the picture.
      for (const obstacle of area.obstacles) drawObstacle(obstacle, isObstacleOpen(obstacle, state.flags));
      // Water overlays the canal surface after solid geometry is drawn.
      for (const item of area.decor) {
        if (item.kind === "water" && isDecorShown(item, state.flags)) drawDecor(item);
      }
    }
    const observed = getObservedMarkerIds(state, data);
    const player = getPlayer(state);
    // A character further south stands in front of the player and is drawn after them.
    const inFront = (marker) => marker.sprite !== undefined && marker.y > player.y;
    const openGate = area.obstacles.some((obstacle) => obstacle.kind === "gate" && isObstacleOpen(obstacle, state.flags));
    // An opened barrier is no longer "the blocked entrance".
    const hidden = (marker) => marker.kind === "barrier" && openGate;
    for (const marker of area.markers) if (!inFront(marker) && !hidden(marker)) drawMarker(marker, observed.has(marker.id));
    const encounter = getEncounterView(state, data);
    const sprites = onBackdrop && isImageReady(enemySheet, 320, 160) && isImageReady(playerSpriteSheet);
    const now = Date.now();
    drawEncounterGround(context, encounter, sprites);
    // The cross marks where the autopilot is heading; a keyboard run has no such target.
    if (snapshot.controlMode !== CONTROL_MODE.MANUAL) drawTarget(getCurrentTarget(state, data));
    // Whoever stands further south is drawn over the other.
    const enemyInFront = (encounter?.enemy?.y ?? 0) > player.y;
    if (sprites) enemySprite.drawFall(context, enemySheet, encounter, now);
    if (sprites && !enemyInFront) enemySprite.draw(context, enemySheet, encounter, now);
    drawPlayer(player, area, getPlayerPose(encounter?.player, player.facing, now));
    if (sprites) drawSwing(context, encounter?.player, player);
    if (sprites && enemyInFront) enemySprite.draw(context, enemySheet, encounter, now);
    if (onBackdrop) {
      drawOccluders(context, { image: background, area, player, sprite: PLAYER_SPRITE });
    }
    for (const marker of area.markers) if (inFront(marker)) drawMarker(marker, observed.has(marker.id));
    drawEncounterBodies(context, encounter, player, { playerHalfSize, labelUnits, area, text: data.text.combat, spriteHeight: sprites ? BAR_ABOVE_SPRITE : undefined });
  }

  /** 0 closed, 1 open; between them for a moment after the gate was seen to open on this page. */
  function getOpening(gate, flags) {
    if (!isObstacleOpen(gate, flags)) {
      gatesSeen.set(gate.id, null);
      return 0;
    }
    if (!gatesSeen.has(gate.id)) return 1;
    if (gatesSeen.get(gate.id) === null) gatesSeen.set(gate.id, Date.now());
    return Math.min(1, (Date.now() - gatesSeen.get(gate.id)) / BARRIER_OPENING_MS);
  }

  function drawDecor(item) {
    context.fillStyle = COLORS[item.kind] ?? COLORS.yard;
    context.fillRect(item.x, item.y, item.w, item.h);
    if (item.kind === "creek") drawCreekDetail(item);
    if (item.label) {
      drawLabel(item.label, item.x + item.w / 2, item.y + 14, COLORS.label);
    }
  }

  function drawObstacle(obstacle, open) {
    if (obstacle.kind === "gate") {
      drawGate(obstacle, open);
      return;
    }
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

  // Closed: a solid block of fallen timber and stone with mechanism-coloured bands. Open: the way is
  // clear; only debris pushed to both sides and the mechanism-coloured frame remain.
  function drawGate(gate, open) {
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
    if (marker.kind === "lever") {
      drawLever(marker, observed);
      return;
    }
    if (marker.kind === "core" || marker.kind === "node") {
      drawSourceMarker(marker, observed);
      return;
    }
    if (marker.sprite === "eve" && isImageReady(eveSpriteSheet)) {
      // Sprite art is presentation-only; the marker remains the authoritative interaction point.
      drawSpriteCell(eveSpriteSheet, 0, 0, marker.x - 25, marker.y - 48, 50, 50);
      drawLabel(marker.label, marker.x, marker.y - 57, COLORS.labelLight);
      return;
    }
    context.fillStyle = COLORS[marker.kind] ?? COLORS.clue;
    context.beginPath();
    if (marker.kind === "exit") {
      // The arrow points where the exit leads: marker.facing, east when the data names none.
      const [dx, dy] = { north: [0, -1], south: [0, 1], west: [-1, 0] }[marker.facing] ?? [1, 0];
      context.moveTo(marker.x + 12 * dx, marker.y + 12 * dy);
      context.lineTo(marker.x - 6 * dx + 10 * dy, marker.y - 6 * dy - 10 * dx);
      context.lineTo(marker.x - 6 * dx - 10 * dy, marker.y - 6 * dy + 10 * dx);
      context.closePath();
    } else {
      context.arc(marker.x, marker.y, marker.kind === "npc" ? 9 : 5, 0, Math.PI * 2);
    }
    context.fill();
    // labelBelow keeps two neighbouring labels apart on small screens, where text is relatively larger.
    drawLabel(marker.label, marker.x, marker.labelBelow ? marker.y + 22 : marker.y - 14, COLORS.labelLight);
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

  // The lever: upright before it is operated, thrown to the side afterwards.
  function drawLever(marker, operated) {
    context.fillStyle = COLORS.gate;
    context.fillRect(marker.x - 7, marker.y + 2, 14, 6);
    context.strokeStyle = COLORS.lever;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(marker.x, marker.y + 4);
    context.lineTo(operated ? marker.x + 10 : marker.x, operated ? marker.y - 4 : marker.y - 10);
    context.stroke();
    drawLabel(operated ? `${marker.label}（已操作）` : marker.label, marker.x, marker.y - 16, COLORS.labelLight);
  }

  // The source core (CH01-E003) and the node (CH01-E007), from their event's real state: dim before;
  // after it, a bright centre and a ring (the node: "局部稳定").
  function drawSourceMarker(marker, done) {
    const isNode = marker.kind === "node";
    const radius = isNode ? 10 : 7;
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
    const suffix = done ? (isNode ? "（局部稳定）" : "（已感知）") : isNode ? "（未恢复）" : "";
    drawLabel(`${marker.label}${suffix}`, marker.x, marker.y - radius - 14, COLORS.labelLight);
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

  function drawPlayer(player, area, pose) {
    if (area.backdrop !== undefined && isImageReady(playerSpriteSheet)) {
      // 4x4 sheet: front, left-facing, right-facing, back. Keep the logical foot point
      // at the existing player position; collision remains the configured 8-unit half-size.
      const frames = PLAYER_FRAMES[player.facing] ?? PLAYER_FRAMES.south;
      // The first frame is the idle pose; moving cycles through all frames of the facing.
      const frameDurationMs = 140;
      const [column, row] = frames[player.moving ? Math.floor(Date.now() / frameDurationMs) % frames.length : 0];
      context.globalAlpha = pose.alpha;
      drawSpriteCell(playerSpriteSheet, column, row, player.x + pose.dx - PLAYER_SPRITE.halfWidth, player.y + pose.dy - PLAYER_SPRITE.height, PLAYER_SPRITE.halfWidth * 2, PLAYER_SPRITE.height);
      context.globalAlpha = 1;
      return;
    }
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

  /** Loaded and large enough for the cells read from it (the character sheets are 1024x1024). */
  function isImageReady(image, width = 1024, height = 1024) {
    return image?.complete === true && image.naturalWidth >= width && image.naturalHeight >= height;
  }

  function drawSpriteCell(image, column, row, x, y, width, height) {
    const cellSize = 256;
    context.drawImage(image, column * cellSize, row * cellSize, cellSize, cellSize, x, y, width, height);
  }

  function drawLabel(text, wantedX, y, color) {
    context.font = `${labelUnits}px system-ui, sans-serif`;
    // Markers at the edge of the map keep their whole label on the picture.
    const half = context.measureText(text).width / 2 + 4;
    const x = Math.max(half, Math.min(logicalWidth - half, wantedX));
    context.textAlign = "center";
    context.textBaseline = "middle";
    if (onBackdrop) {
      context.strokeStyle = COLORS.labelOutline;
      context.lineWidth = 3;
      context.lineJoin = "round";
      context.strokeText(text, x, y);
    }
    context.fillStyle = color;
    context.fillText(text, x, y);
  }

  return Object.freeze({ resize, draw });
}

const FACING_VECTOR = Object.freeze({ east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] });
