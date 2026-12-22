/**
 * @module render/canvas-renderer
 * Responsibility: draw the area (background picture or greybox), markers, autopilot target, player and (0036) the encounter on a
 *   Canvas 2D context.
 * Owns state: canvas size and scale, and when a barrier was seen opening (presentation only, never saved).
 * Public API: createCanvasRenderer(canvas, data) -> { resize(cssWidth, cssHeight, pixelRatio), draw(snapshot),
 *   handleEvents(events) }
 * Depends on: core/control-mode, core/run-status, rules/queries, rules/movement, render/asset-store, render/backdrop-layer,
 *   render/combat-layer, render/combat-sprites, render/flow-effects, render/guardian-figure, render/marker-layer,
 *   render/perception-layer, render/ruins-layer, render/scene-marks, rules/perception
 */
import { isObstacleOpen } from "../rules/movement.js";
import { getPerceivedPaths } from "../rules/perception.js";
import { getArea, getCurrentTarget, getEncounterView, getInteractionPrompt, getObservedMarkerIds, getPlayer, isDecorShown } from "../rules/queries.js";
import { CONTROL_MODE } from "../core/control-mode.js";
import { RUN_STATUS } from "../core/run-status.js";
import { createAssetStore, drawFrame, pickClip, pickFrame } from "./asset-store.js";
import { drawBackdropDecor, drawBarrier, drawOccluders } from "./backdrop-layer.js";
import { drawEncounterBodies, drawEncounterGround, drawTelegraphOver } from "./combat-layer.js";
import { createFlowEffects } from "./flow-effects.js";
import { GUARDIAN_HEIGHT, createGuardianFigure } from "./guardian-figure.js";
import { drawPerception } from "./perception-layer.js";
import { drawLever, drawSocket, drawSourceMarker, drawTrace } from "./marker-layer.js";
import { createRuinsLayer, drawSource } from "./ruins-layer.js";
import { drawExitHint, drawFlowingWater, drawReachRing, drawTraceMark } from "./scene-marks.js";
import { createEnemySprite, drawSwing, getPlayerActions, getPlayerPose } from "./combat-sprites.js";

// Labels never render smaller than this many CSS pixels, so they stay readable on small phone views.
const MIN_LABEL_CSS_PX = 11;
const BASE_LABEL_UNITS = 13;
// Health bars and names stand clear of the pictures.
const BAR_ABOVE_PICTURE = 2;
const LABEL_ABOVE_PICTURE = 9;
// On a picture, names show only this close to their thing (the way out from further away).
const NAME_DISTANCE = 48;
const EXIT_NAME_DISTANCE = 110;
const GATE_SLIDE_MS = 500;
const SOURCE_TURN_MS = 900;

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
  npc: "#d9a441",
  exit: "#3f6f9f",
  clue: "#cfc3a0",
  // The road mechanism (0035): gate, cable and lever share one colour so their link reads at a glance.
  mechanism: "#d07a2c",
  gate: "#4d3b2b",
  gateDebris: "#6b5a46",
  barrier: "#d07a2c",
  cable: "#d07a2c",
  // Old waterway ruins (0037).
  ruinfloor: "#5d5a52",
  ruin: "#8a8577",
  channel: "#6e6150",
  // Decor and obstacles look their colour up by kind.
  nodeglow: "#9fe3f5",
  damp: "#4a4438",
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
  // The dark ground of the ruins needs light, outlined names.
  let inRuins = false;
  // Pictures are presentation-only (data/assets). If one cannot load, the greybox stays the complete
  // fallback; game rules and collision never depend on it.
  const pictures = createAssetStore(canvas, data.assets);
  const enemySprite = createEnemySprite();
  const guardian = createGuardianFigure();
  const ruins = createRuinsLayer(canvas);
  const flows = createFlowEffects(() => readClock());
  // The clock of every picture movement stands still while the game is paused.
  let clock = Date.now();
  let clockRead = clock;
  let paused = false;
  const eventOfMarker = new Map(Object.values(data.interactables).map((target) => [target.markerId, target.eventId]));
  // Gates seen closed on this page, and when each was seen to open.
  const gatesSeen = new Map();

  function readClock() {
    const real = Date.now();
    if (!paused) clock += real - clockRead;
    clockRead = real;
    return clock;
  }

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

  /**
   * @param {{ state: object, controlMode?: string, runStatus?: string, showSymbols?: boolean }} snapshot
   *   showSymbols: draw the working symbols and all names also over a picture (debug panel open).
   */
  function draw(snapshot) {
    const state = snapshot.state;
    const area = getArea(state, data);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!area) return;
    context.setTransform(scale, 0, 0, scale, 0, 0);

    readClock();
    paused = snapshot.runStatus === RUN_STATUS.PAUSED;
    const now = clock;
    const background = pictures.get(area.backdrop);
    inRuins = area.ground === "ruins";
    onBackdrop = background !== null;
    if (onBackdrop) {
      context.drawImage(background.image, 0, 0, area.width, area.height);
      // State changes on top of the picture follow the same flags as the greybox decor.
      for (const item of area.backdropDecor ?? []) {
        if (isDecorShown(item, state.flags)) drawBackdropDecor(context, item, now);
      }
      for (const item of [...area.decor, ...(area.backdropDecor ?? [])]) {
        if (item.kind === "label" && isDecorShown(item, state.flags)) drawLabel(item.label, item.x, item.y + 14, COLORS.labelLight);
      }
      for (const obstacle of area.obstacles) {
        if (obstacle.kind !== "gate") continue;
        const barrier = pictures.get(obstacle.sprite);
        if (barrier) drawBarrier(context, barrier, obstacle, getOpening(obstacle, state.flags, barrier.asset.openingMs, now), now);
        else drawObstacle(obstacle, isObstacleOpen(obstacle, state.flags));
      }
    } else {
      // Each area gets its own ground tone.
      if (inRuins) ruins.drawGround(context, area);
      else {
        context.fillStyle = area.ground === "village" || area.id === "CH01-A01" ? COLORS.ground : COLORS.forestGround;
        context.fillRect(0, 0, area.width, area.height);
      }
      // Water lies in the order of the decor, so that bridges cover it, and under the walls; only a canal that
      // is itself solid carries it on top. Cables lie on the walls they run along.
      const solidCanal = area.obstacles.some((obstacle) => obstacle.kind === "canal");
      const drawnLate = (item) => item.kind === "cable" || (item.kind === "water" && solidCanal);
      // Decor with showWhenFlag/hideWhenFlag follows the real flags, through the same query as tests.
      for (const item of area.decor) {
        if (isDecorShown(item, state.flags) && !drawnLate(item)) drawDecor(flows.getAppearing(item, now), now, area);
        else if (item.leaveMs) {
          const rest = flows.getLeaving(item, now);
          if (rest) drawDecor(rest, now, area);
        }
      }
      // Whether a gate blocks comes from the same rule the movement uses, never from the picture.
      for (const obstacle of area.obstacles) drawObstacle(obstacle, isObstacleOpen(obstacle, state.flags), flows.getSince(obstacle.openWhenFlag, now) / GATE_SLIDE_MS, area);
      for (const item of area.decor) {
        if (drawnLate(item) && isDecorShown(item, state.flags)) drawDecor(item, now, area);
      }
      for (const flow of area.refusalFlows ?? []) {
        const water = flows.getRefused(flow, now);
        if (water) drawDecor(water, now, area);
      }
    }
    drawPerception(context, getPerceivedPaths(state, data));
    const observed = getObservedMarkerIds(state, data);
    const player = getPlayer(state);
    // A character further south stands in front of the player and is drawn after them.
    const inFront = (marker) => marker.sprite !== undefined && marker.y > player.y;
    const openGate = area.obstacles.some((obstacle) => obstacle.kind === "gate" && isObstacleOpen(obstacle, state.flags));
    // An opened barrier is no longer "the blocked entrance".
    const hidden = (marker) => (marker.kind === "barrier" && openGate) || !isDecorShown(marker, state.flags);
    // A device whose operation was just refused is seen moving there and back.
    const isMoved = (marker) => observed.has(marker.id) || flows.isRefusing(eventOfMarker.get(marker.id), area.refusalFlows, now);
    const stopped = area.markers.find((marker) => marker.kind === "guardian" && !hidden(marker));
    const quiet = onBackdrop && snapshot.showSymbols !== true;
    const isNear = (marker) => !quiet || Math.hypot(marker.x - player.x, marker.y - player.y) <= (marker.kind === "exit" ? EXIT_NAME_DISTANCE : NAME_DISTANCE);
    const inReach = quiet ? data.interactables[getInteractionPrompt(state, data)?.targetId]?.markerId : null;
    const showMarker = (marker, done) => {
      if (marker.id === inReach) drawReachRing(context, marker, now);
      drawMarker(marker, done, { quiet, now, drawName: isNear(marker) ? drawLabel : () => {} });
    };
    for (const marker of area.markers) if (!inFront(marker) && !hidden(marker)) showMarker(marker, isMoved(marker));
    const encounter = getEncounterView(state, data);
    const hero = pictures.get(data.config.playerSprite);
    const enemyType = encounter && data.enemyTypes[data.encounters[encounter.id].enemy.typeId];
    const enemy = encounter && pictures.get(enemyType.sprite);
    const figure = enemyType?.figure === "guardian" && encounter.enemy ? guardian : null;
    const sprites = Boolean(onBackdrop && hero && enemy);
    // An enemy without a picture keeps the simple shapes of both, unless it has a figure of its own.
    const heroShown = Boolean(hero) && (sprites || !encounter?.enemy || figure !== null);
    drawEncounterGround(context, encounter, heroShown);
    // The cross marks where the autopilot is heading; a keyboard run has no such target.
    if (snapshot.controlMode !== CONTROL_MODE.MANUAL) drawTarget(getCurrentTarget(state, data));
    // Whoever stands further south is drawn over the other.
    const enemyInFront = (encounter?.enemy?.y ?? 0) > player.y;
    if (sprites) enemySprite.drawFall(context, enemy, encounter, now);
    if (sprites && !enemyInFront) enemySprite.draw(context, enemy, encounter, now);
    if (figure && !enemyInFront) figure.draw(context, encounter, now);
    if (stopped && stopped.y <= player.y) guardian.drawStopped(context, stopped, now);
    drawPlayer(player, heroShown ? hero : null, encounter?.player, now);
    if (heroShown) drawSwing(context, encounter?.player, player);
    if (sprites && enemyInFront) enemySprite.draw(context, enemy, encounter, now);
    if (figure && enemyInFront) figure.draw(context, encounter, now);
    if (stopped && stopped.y > player.y) guardian.drawStopped(context, stopped, now);
    if (sprites || figure) drawTelegraphOver(context, encounter);
    if (onBackdrop) {
      drawOccluders(context, { image: background.image, area, player, sprite: data.assets[data.config.playerSprite].draw });
    }
    for (const marker of area.markers) if (inFront(marker)) showMarker(marker, observed.has(marker.id));
    drawEncounterBodies(context, encounter, player, {
      playerHalfSize,
      playerHeight: heroShown ? (sprites ? Math.max(hero.asset.draw.height, enemy.asset.draw.height) : hero.asset.draw.height) + BAR_ABOVE_PICTURE : undefined,
      enemyHeight: sprites ? Math.max(hero.asset.draw.height, enemy.asset.draw.height) + BAR_ABOVE_PICTURE : figure ? GUARDIAN_HEIGHT : undefined,
    });
  }

  /** 0 closed, 1 open; between them for a moment after the gate was seen to open on this page. */
  function getOpening(gate, flags, openingMs, now) {
    if (!isObstacleOpen(gate, flags)) {
      gatesSeen.set(gate.id, null);
      return 0;
    }
    if (!gatesSeen.has(gate.id)) return 1;
    if (gatesSeen.get(gate.id) === null) gatesSeen.set(gate.id, now);
    return Math.min(1, (now - gatesSeen.get(gate.id)) / openingMs);
  }

  function drawDecor(item, now, area) {
    context.globalAlpha = item.alpha ?? 1;
    if (item.kind === "water") drawFlowingWater(context, item, now);
    else if (item.kind === "sprouts") drawBackdropDecor(context, item, now);
    else if (!inRuins || !ruins.drawItem(context, item, area)) {
      context.fillStyle = COLORS[item.kind] ?? COLORS.yard;
      context.fillRect(item.x, item.y, item.w, item.h);
    }
    context.globalAlpha = 1;
    if (item.kind === "creek") drawCreekDetail(item);
    if (item.label) {
      drawLabel(item.label, item.x + item.w / 2, item.y + 14, inRuins ? COLORS.labelLight : COLORS.label);
    }
  }

  function drawObstacle(obstacle, open, opening = 1, area = null) {
    if (inRuins) {
      if (obstacle.kind === "gate") ruins.drawSluice(context, obstacle, open ? Math.min(1, opening) : 0);
      else ruins.drawItem(context, obstacle, area);
      return;
    }
    if (obstacle.kind === "gate") {
      drawGate(obstacle, open, opening);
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
  function drawGate(gate, open, opening) {
    // Just opened: the closed leaf is still sliding up into the wall.
    if (open && opening < 1) {
      drawGate({ ...gate, h: gate.h * (1 - opening) }, false);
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

  function drawMarker(marker, observed, { quiet, now, drawName: drawLabel }) {
    if (marker.kind === "trace") {
      drawTrace(context, marker, observed, drawLabel);
      return;
    }
    if (marker.kind === "guardian") {
      drawLabel(marker.label, marker.x, marker.y + 26, COLORS.labelLight);
      return;
    }
    if (marker.kind === "lever") {
      drawLever(context, marker, observed, drawLabel);
      return;
    }
    if (marker.kind === "socket") {
      drawSocket(context, marker, observed, drawLabel);
      return;
    }
    if (marker.kind === "core" || marker.kind === "node") {
      if (inRuins) drawSource(context, marker, observed, marker.turnsWith && observed ? Math.min(1, flows.getSince(marker.turnsWith, now) / SOURCE_TURN_MS) : Number(observed));
      drawSourceMarker(context, marker, observed, drawLabel, inRuins);
      return;
    }
    const picture = marker.sprite === undefined ? null : pictures.get(marker.sprite);
    if (picture) {
      // The picture is presentation-only; the marker remains the authoritative interaction point.
      const { width, height, feetBelow } = picture.asset.draw;
      const top = marker.y + feetBelow - height;
      drawFrame(context, picture, pickFrame(pickClip(picture.asset, ["idle"], marker.facing), now), marker.x - width / 2, top);
      drawLabel(marker.label, marker.x, top - LABEL_ABOVE_PICTURE, COLORS.labelLight);
      return;
    }
    drawTraceMark(context, marker);
    // A figure whose picture is missing still needs its simple shape.
    if ((quiet && !marker.sprite) || marker.trace) {
      if (marker.kind === "exit") drawExitHint(context, marker);
      drawLabel(marker.label, marker.labelX ?? marker.x, marker.labelBelow ? marker.y + 26 : marker.y - (marker.trace === "sign" ? 36 : 16), COLORS.labelLight);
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
    // labelX puts a name beside its thing instead of over it.
    // labelBelow keeps two neighbouring labels apart on small screens, where text is relatively larger.
    drawLabel(marker.label, marker.labelX ?? marker.x, marker.labelBelow ? marker.y + 22 : marker.y - 14, COLORS.labelLight);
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

  function drawPlayer(player, picture, fighter, now) {
    if (picture) {
      // The feet stand on the logical position; collision remains the configured half size.
      const { draw: size, procedural } = picture.asset;
      const pose = getPlayerPose(fighter, player.facing, now, procedural);
      const clip = pickClip(picture.asset, getPlayerActions(player, fighter), player.facing);
      context.globalAlpha = pose.alpha;
      drawFrame(context, picture, pickFrame(clip, now, fighter?.attackProgress), player.x + pose.dx - size.width / 2, player.y + pose.dy + size.feetBelow - size.height);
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

  function drawLabel(text, wantedX, y, color) {
    context.font = `${labelUnits}px system-ui, sans-serif`;
    // Markers at the edge of the map keep their whole label on the picture.
    const half = context.measureText(text).width / 2 + 4;
    const x = Math.max(half, Math.min(logicalWidth - half, wantedX));
    context.textAlign = "center";
    context.textBaseline = "middle";
    if (onBackdrop || inRuins) {
      context.strokeStyle = COLORS.labelOutline;
      context.lineWidth = 3;
      context.lineJoin = "round";
      context.strokeText(text, x, y);
    }
    context.fillStyle = color;
    context.fillText(text, x, y);
  }

  function handleEvents(events) {
    flows.handleEvents(events);
    guardian.handleEvents(events);
  }

  return Object.freeze({ resize, draw, handleEvents });
}

const FACING_VECTOR = Object.freeze({ east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] });
