/**
 * @module render/canvas-renderer
 * Responsibility: draw the area (background picture or greybox), markers, autopilot target, player and (0036) the encounter on a
 *   Canvas 2D context.
 * Owns state: canvas size and scale, and when a barrier was seen opening (presentation only, never saved).
 * Public API: createCanvasRenderer(canvas, data, options) -> { resize(cssWidth, cssHeight, pixelRatio), draw(snapshot),
 *   handleEvents(events) }
 * Depends on: core/control-mode, core/run-status, rules/geometry, rules/queries, rules/movement, render/asset-store, render/backdrop-layer,
 *   render/combat-layer, render/combat-sprites, render/flow-effects, render/foe-figures, render/gatekeeper-figure, render/greybox-layer, render/guardian-figure, render/marker-layer,
 *   render/land-looks, render/npc-facing, render/overflow-figure, render/perception-layer, render/pickup-marks, render/picture-changes, render/puzzle-layer, render/ruins-layer, render/scene-marks, rules/perception
 *
 * Longer than 400 lines on purpose (standard 3.3): the order in which one frame is drawn is easier to follow in one place.
 */
import { FACING_VECTOR } from "../rules/geometry.js";
import { isObstacleOpen } from "../rules/movement.js";
import { getPerceivedPaths } from "../rules/perception.js";
import { getArea, getCurrentTarget, getEncounterView, getFightDevices, getInteractionPrompt, getObservedMarkerIds, getPlayer, getPuzzleParts, isDecorShown } from "../rules/queries.js";
import { CONTROL_MODE } from "../core/control-mode.js";
import { RUN_STATUS } from "../core/run-status.js";
import { createAssetStore, drawFrame, pickClip, pickFrame } from "./asset-store.js";
import { drawBackdropDecor, drawBarrier, drawOccluders } from "./backdrop-layer.js";
import { drawEncounterBodies, drawEncounterGround, drawFightDevices, drawForms, drawTelegraphOver } from "./combat-layer.js";
import { createFlowEffects } from "./flow-effects.js";
import { FOE_HEIGHT, drawFoe, drawFoeFall, isFoeFigure } from "./foe-figures.js";
import { CORE_GUARDIAN } from "./core-guardian-figure.js";
import { GATEKEEPER } from "./gatekeeper-figure.js";
import { GUARDIAN_HEIGHT, createGuardianFigure } from "./guardian-figure.js";
import { drawCreekDetail, drawDecorBlock, drawGroundBlock, drawObstacleBlock } from "./greybox-layer.js";
import { drawPerception } from "./perception-layer.js";
import { createPickupMarks } from "./pickup-marks.js";
import { drawPictureChanges, isChanging } from "./picture-changes.js";
import { createPuzzleLayer } from "./puzzle-layer.js";
import { drawLever, drawSocket, drawSourceMarker, drawTrace } from "./marker-layer.js";
import { drawPerson } from "./land-looks.js";
import { createNpcFacing } from "./npc-facing.js";
import { OVERFLOW, drawFormPools, getPoolState } from "./overflow-figure.js";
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
const DEVICE_SETTLE_MS = 900;

const COLORS = Object.freeze({
  npc: "#d9a441",
  exit: "#3f6f9f",
  clue: "#cfc3a0",
  barrier: "#d07a2c",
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
 * @param {{ artPreview?: boolean }} [options] artPreview: also show the pictures that are still being made.
 */
export function createCanvasRenderer(canvas, data, { artPreview = false } = {}) {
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
  const pictures = createAssetStore(canvas, data.assets, { preview: artPreview });
  const enemySprite = createEnemySprite();
  const npcFacing = createNpcFacing();
  const bosses = { guardian: createGuardianFigure(), gatekeeper: createGuardianFigure(GATEKEEPER), overflow: createGuardianFigure(OVERFLOW), coreGuardian: createGuardianFigure(CORE_GUARDIAN) };
  const pickups = createPickupMarks();
  const ruins = createRuinsLayer(canvas);
  const flows = createFlowEffects(() => readClock());
  const puzzles = createPuzzleLayer(() => readClock());
  // The clock of every picture movement stands still while the game is paused.
  let clock = Date.now();
  let clockRead = clock;
  let paused = false;
  const eventOfMarker = new Map(Object.values(data.interactables).map((target) => [target.markerId, target.eventId]));
  // Devices of a fight last seen at work, and when.
  const devicesSeen = new Map();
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
    inRuins = area.ground === "ruins" || area.ground === "land";
    onBackdrop = background !== null;
    if (onBackdrop) {
      context.drawImage(background.image, 0, 0, area.width, area.height);
      // State changes on top of the picture follow the same flags as the greybox decor.
      if (inRuins) {
        drawPictureChanges(context, { picture: background, area, drawItem: (item) => drawIfThere(item, state.flags, now, area), drawObstacle: (obstacle) => drawObstacleNow(obstacle, state.flags, now, area) });
        drawRefusedFlows(area, now);
      }
      for (const item of area.backdropDecor ?? []) {
        if (isDecorShown(item, state.flags)) drawBackdropDecor(context, item, now);
      }
      for (const item of [...area.decor, ...(area.backdropDecor ?? [])]) {
        if (item.kind === "label" && isDecorShown(item, state.flags)) drawLabel(item.label, item.x, item.y + 14, COLORS.labelLight);
        // What the picture shows still has its name.
        else if (inRuins && item.label && !isChanging(item)) drawLabel(item.label, item.x + item.w / 2, item.y + 14, COLORS.labelLight);
      }
      for (const obstacle of area.obstacles) {
        if (obstacle.kind !== "gate" || inRuins) continue;
        const barrier = pictures.get(obstacle.sprite);
        if (barrier) drawBarrier(context, barrier, obstacle, getOpening(obstacle, state.flags, barrier.asset.openingMs, now), now);
        else drawObstacle(obstacle, isObstacleOpen(obstacle, state.flags));
      }
    } else {
      // Each area gets its own ground tone.
      if (inRuins) ruins.drawGround(context, area);
      else {
        drawGroundBlock(context, area);
      }
      // Water lies in the order of the decor, so that bridges cover it, and under the walls; only a canal that
      // is itself solid carries it on top. Cables lie on the walls they run along.
      const solidCanal = area.obstacles.some((obstacle) => obstacle.kind === "canal");
      const drawnLate = (item) => item.kind === "cable" || (item.kind === "water" && solidCanal);
      // Decor with showWhenFlag/hideWhenFlag follows the real flags, through the same query as tests.
      for (const item of area.decor) {
        if (!drawnLate(item)) drawIfThere(item, state.flags, now, area);
        else if (item.leaveMs && !isDecorShown(item, state.flags)) drawLeaving(item, now, area);
      }
      // Whether a gate blocks comes from the same rule the movement uses, never from the picture.
      for (const obstacle of area.obstacles) drawObstacleNow(obstacle, state.flags, now, area);
      // What a picture lacks is missing here too, and the player reads about it.
      for (const item of area.backdropDecor ?? []) if (item.inGreybox && isDecorShown(item, state.flags)) drawBackdropDecor(context, item, now);
      for (const item of area.decor) {
        if (drawnLate(item) && isDecorShown(item, state.flags)) drawDecor(item, now, area);
      }
      drawRefusedFlows(area, now);
    }
    if (area.formPools) drawFormPools(context, area.formPools, getPoolState(area.formPools, getEncounterView(state, data), state.flags), now);
    drawFightDevices(context, settleDevices(getFightDevices(state, data), now), now);
    drawPerception(context, getPerceivedPaths(state, data));
    const observed = getObservedMarkerIds(state, data);
    const parts = getPuzzleParts(state, data);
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
      drawMarker(marker, done, { quiet, now, player, part: parts.get(marker.id), wet: state.flags[marker.wetWhenFlag] === true, drawName: isNear(marker) ? drawLabel : () => {} });
    };
    pickups.draw(context, area, state, now);
    for (const marker of area.markers) if (!inFront(marker) && !hidden(marker)) showMarker(marker, isMoved(marker));
    const encounter = getEncounterView(state, data);
    const hero = pictures.get(data.config.playerSprite);
    const enemies = encounter?.enemies ?? [];
    const spriteOf = (enemy) => (hero && enemy.sprite ? pictures.get(enemy.sprite) : null);
    const hasFigure = (enemy) => Object.hasOwn(bosses, String(enemy.figure)) || isFoeFigure(enemy.figure);
    // An enemy without a picture keeps the simple shapes of both, unless it has a figure of its own.
    const heroShown = Boolean(hero) && enemies.every((enemy) => spriteOf(enemy) || hasFigure(enemy));
    drawEncounterGround(context, encounter, heroShown);
    // The cross marks where the autopilot is heading; a keyboard run has no such target.
    if (snapshot.controlMode !== CONTROL_MODE.MANUAL) drawTarget(getCurrentTarget(state, data));
    const drawEnemy = (enemy) => {
      if (isFoeFigure(enemy.figure)) drawFoe(context, enemy, now);
      else if (hasFigure(enemy)) bosses[enemy.figure].draw(context, enemy, encounter.status, now);
      else if (spriteOf(enemy)) enemySprite.draw(context, spriteOf(enemy), enemy, now);
    };
    enemySprite.update(encounter, now);
    enemySprite.drawFalls(context, spriteOf, now, (enemy, progress) => isFoeFigure(enemy.figure) && drawFoeFall(context, enemy, progress, now, player.x));
    // Whoever stands further south is drawn over the others.
    const fromNorth = [...enemies].sort((a, b) => a.y - b.y);
    for (const enemy of fromNorth) if (enemy.y <= player.y) drawEnemy(enemy);
    const drawStopped = () => bosses[stopped.figure ?? "guardian"].drawStopped(context, stopped, now);
    if (stopped && stopped.y <= player.y) drawStopped();
    drawPlayer(player, heroShown ? hero : null, encounter?.player, now);
    if (heroShown) drawSwing(context, encounter?.player, player);
    for (const enemy of fromNorth) if (enemy.y > player.y) drawEnemy(enemy);
    if (stopped && stopped.y > player.y) drawStopped();
    if (heroShown || enemies.some(hasFigure)) drawTelegraphOver(context, encounter);
    if (onBackdrop) {
      drawOccluders(context, { image: background.image, area, player, sprite: data.assets[data.config.playerSprite].draw });
    }
    for (const marker of area.markers) if (inFront(marker)) showMarker(marker, observed.has(marker.id));
    // Bars of bodies that stand together are level.
    const tallest = Math.max(0, ...[hero, ...enemies.map(spriteOf)].filter(Boolean).map((picture) => picture.asset.draw.height));
    drawEncounterBodies(context, encounter, player, {
      playerHalfSize,
      now,
      playerHeight: heroShown ? tallest + BAR_ABOVE_PICTURE : undefined,
      heightOf: (enemy) => (isFoeFigure(enemy.figure) ? FOE_HEIGHT : hasFigure(enemy) ? GUARDIAN_HEIGHT : spriteOf(enemy) ? tallest + BAR_ABOVE_PICTURE : undefined),
    });
    // Under the place of the notices.
    drawForms(context, encounter, logicalWidth / 2, 74);
  }

  /** Water still running when its fight ends does not vanish: it runs off, and its basin fills again. */
  function settleDevices(devices, now) {
    return devices.map((device) => {
      if (device.phase !== "ready") {
        devicesSeen.set(device.id, { ...device, now });
        return device;
      }
      const seen = devicesSeen.get(device.id);
      const past = seen ? (now - seen.now) / DEVICE_SETTLE_MS : 1;
      if (past >= 1) {
        devicesSeen.delete(device.id);
        return device;
      }
      const wasWet = seen.phase === "flowing";
      return { ...device, phase: "refilling", progress: wasWet ? past * 0.05 : 1, level: seen.level + (1 - seen.level) * past };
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

  /** @returns {boolean} Whether anything of it is to be seen: it is there, or still going. */
  function drawIfThere(item, flags, now, area) {
    if (!isDecorShown(item, flags)) return Boolean(item.leaveMs) && drawLeaving(item, now, area);
    drawDecor(flows.getAppearing(item, now), now, area);
    return true;
  }

  function drawLeaving(item, now, area) {
    const rest = flows.getLeaving(item, now);
    if (rest) drawDecor(rest, now, area);
    return Boolean(rest);
  }

  function drawObstacleNow(obstacle, flags, now, area) {
    drawObstacle(obstacle, isObstacleOpen(obstacle, flags), flows.getSince(obstacle.openWhenFlag, now) / GATE_SLIDE_MS, area);
  }

  function drawRefusedFlows(area, now) {
    for (const flow of area.refusalFlows ?? []) {
      const water = flows.getRefused(flow, now);
      if (water) drawDecor(water, now, area);
    }
  }

  function drawDecor(item, now, area) {
    context.globalAlpha = item.alpha ?? 1;
    if (item.kind === "water") drawFlowingWater(context, item, now);
    else if (item.kind === "sprouts") drawBackdropDecor(context, item, now);
    else if (!inRuins || !ruins.drawItem(context, item, area, now)) {
      drawDecorBlock(context, item);
    }
    context.globalAlpha = 1;
    if (item.kind === "creek") drawCreekDetail(context, item);
    if (item.label) {
      drawLabel(item.label, item.x + item.w / 2, item.y + 14, inRuins ? COLORS.labelLight : COLORS.label);
    }
  }

  function drawObstacle(obstacle, open, opening = 1, area = null) {
    // The cover of a hidden place (0184) is gone once it is found.
    if (obstacle.cover && open) return;
    if (inRuins) {
      if (obstacle.kind === "gate") ruins.drawSluice(context, obstacle, open ? Math.min(1, opening) : 0);
      else ruins.drawItem(context, obstacle, area);
      return;
    }
    drawObstacleBlock(context, obstacle, open, opening);
  }

  function drawMarker(marker, observed, { quiet, now, player, part, wet, drawName: drawLabel }) {
    if (part) {
      puzzles.drawPart(context, marker, { ...part, wet }, now);
      drawLabel(marker.label, marker.x, marker.y + (["elbow", "tee", "straight"].includes(marker.look) ? 40 : 28), COLORS.labelLight);
      return;
    }
    if (marker.kind === "trace") {
      drawTrace(context, marker, observed, drawLabel, data.text.markerStates);
      return;
    }
    if (marker.kind === "guardian") {
      drawLabel(marker.label, marker.x, marker.y + 26, COLORS.labelLight);
      return;
    }
    if (marker.kind === "lever") {
      drawLever(context, marker, observed, drawLabel, data.text.markerStates);
      return;
    }
    if (marker.kind === "socket") {
      drawSocket(context, marker, observed, drawLabel, data.text.markerStates);
      return;
    }
    if (marker.kind === "core" || marker.kind === "node") {
      if (inRuins) drawSource(context, marker, observed, marker.turnsWith && observed ? Math.min(1, flows.getSince(marker.turnsWith, now) / SOURCE_TURN_MS) : Number(observed));
      drawSourceMarker(context, marker, observed, drawLabel, data.text.markerStates, inRuins);
      return;
    }
    const picture = marker.sprite === undefined ? null : pictures.get(marker.sprite);
    if (picture) {
      // The picture is presentation-only; the marker remains the authoritative interaction point.
      const { width, height, feetBelow } = picture.asset.draw;
      const top = marker.y + feetBelow - height;
      drawFrame(context, picture, pickFrame(pickClip(picture.asset, ["idle"], npcFacing.get(marker, player)), now), marker.x - width / 2, top);
      drawLabel(marker.label, marker.x, top - LABEL_ABOVE_PICTURE, COLORS.labelLight);
      return;
    }
    if (marker.kind === "npc" && marker.clothes) {
      drawPerson(context, marker);
      drawLabel(marker.label, marker.x, marker.y - 36, COLORS.labelLight);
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
      const [dx, dy] = FACING_VECTOR[marker.facing] ?? FACING_VECTOR.east;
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
    puzzles.handleEvents(events);
    for (const boss of Object.values(bosses)) boss.handleEvents(events);
    enemySprite.handleEvents(events);
    pickups.handleEvents(events, data, readClock());
  }

  return Object.freeze({ resize, draw, handleEvents });
}
