/**
 * @module app/slice-app
 * Responsibility: assemble and run the 0096 slice: logging, asset catalog, fixed-step loop, keyboard
 *   intents into rules, rule events into logs and effects, scene loading/switching, restart, quality
 *   presets, centred viewport sizing, HUD refresh and the fatal-error stop.
 * Owns state: the current slice state (the only holder; replaced only by rules results or
 *   createSliceState), the loop, the active quality and the scene-transition status.
 * Public API: startSliceApp({ document, window }) -> Promise<{ getSnapshot(), restart(), setQuality(id), stop() }>
 *   URL switches (validated here, review only): ?art=p0 [&size=s|m|l] [&pixelated=1] [&collision=1] [&lighting=0] [&log=debug]
 * Depends on: every slice module; reuses game/core/logger, game/core/freeze, game/app/step-scheduler,
 *   game/app/viewport, game/rules/constants (STEP_MS) from the formal game as read-only imports.
 */
import { fitViewport } from "../../../../game/app/viewport.js";
import { createStepScheduler } from "../../../../game/app/step-scheduler.js";
import { deepFreeze } from "../../../../game/core/freeze.js";
import { configureLogging, createLogger } from "../../../../game/core/logger.js";
import { STEP_MS } from "../../../../game/rules/constants.js";
import { P0_DEFAULT_SIZE, P0_OVERLAY, P0_SIZE_PRESETS } from "../data/art-samples-p0.js";
import { SLICE_MANIFEST } from "../data/manifest.js";
import { DEFAULT_QUALITY, QUALITY_PRESETS } from "../data/quality-presets.js";
import { SLICE_CONFIG } from "../data/slice-config.js";
import { UI_TEXT } from "../data/ui-text.js";
import { createKeyboardDevice } from "../input/keyboard-device.js";
import { createEffectsLayer } from "../render/effects-layer.js";
import { makeMissingPlaceholder } from "../render/placeholder-art.js";
import { createSliceRenderer } from "../render/slice-renderer.js";
import { createSliceState } from "../rules/slice-state.js";
import { stepSlice } from "../rules/slice-step.js";
import { assetIdsForScene, createAssetCatalog } from "../runtime/asset-catalog.js";
import { applyManifestOverlay } from "../runtime/manifest-overlay.js";
import { createHud } from "../ui/hud.js";

const log = createLogger("app/slice-app");
const MAX_STEPS_PER_FRAME = 5;
const HUD_INTERVAL_MS = 100;
const FADE_SECONDS = 0.25;
// Share of the window the game view may use: the rest stays as visible margin (0096 §4.1).
const VIEW_SHARE = 0.6;
const LOGGED_EVENTS = new Set(["attack-hit", "actor-defeated", "skill-started", "scene-change-requested"]);

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Image failed to load: ${url}`));
    image.src = url;
  });
}

/**
 * @param {{ document: Document, window: Window }} env
 */
export async function startSliceApp({ document, window }) {
  const params = new URLSearchParams(window.location.search);
  const debugLevel = params.get("log") === "debug";
  configureLogging({
    level: debugLevel ? "DEBUG" : "INFO",
    now: () => new Date().toISOString(),
    sink: (entry) => {
      const method = entry.level === "ERROR" ? "error" : entry.level === "WARN" ? "warn" : "info";
      // The logger's injected sink is the only allowed console use (standard 8.1).
      window.console[method](`[${entry.level}] ${entry.module} ${entry.event}`, entry.context, entry.error ?? "");
    },
  });
  log.info("slice.boot.started", {});

  const review = readReviewSwitches(params);
  const manifest = deepFreeze(review.art === "p0"
    ? applyManifestOverlay(SLICE_MANIFEST, P0_OVERLAY, P0_SIZE_PRESETS[review.size])
    : structuredClone(SLICE_MANIFEST));
  log.info("slice.art.mode", review);
  const config = deepFreeze(structuredClone(SLICE_CONFIG));
  const baseUrl = new URL("../../", import.meta.url).href;
  const catalog = createAssetCatalog({ manifest, baseUrl, loadImage, makePlaceholder: makeMissingPlaceholder, logger: log });
  const effects = createEffectsLayer({ manifest, catalog });
  const canvas = document.querySelector("[data-slice=canvas]");
  const frame = document.querySelector("[data-slice=frame]");
  const renderer = createSliceRenderer({
    canvas, manifest, catalog, effects, config,
    options: { forcePixelated: review.pixelated, showCollision: review.collision, hideLighting: review.hideLighting },
  });
  const scheduler = createStepScheduler({ stepMs: STEP_MS, maxStepsPerFrame: MAX_STEPS_PER_FRAME });

  let qualityId = DEFAULT_QUALITY;
  let state = null;
  let loading = true;
  let fade = 1;
  let running = true;
  let lastFrameMs = null;
  let lastHudMs = -Infinity;
  let droppingSteps = false;
  let frameTimes = [];

  const quality = () => QUALITY_PRESETS[qualityId];

  function setQuality(id) {
    if (!QUALITY_PRESETS[id]) {
      log.warn("slice.quality.rejected", { id });
      return;
    }
    qualityId = id;
    renderer.setRenderScale(quality().renderScale);
    if (state) effects.setWeather(manifest.scenes[state.sceneId].weather, quality());
    log.info("slice.quality.changed", { id, renderScale: quality().renderScale });
  }

  function layout() {
    const size = fitViewport(window.innerWidth * VIEW_SHARE, window.innerHeight * VIEW_SHARE, config.world.width, config.world.height);
    frame.style.width = `${size.width}px`;
    frame.style.height = `${size.height}px`;
  }

  async function enterScene(sceneId, reason) {
    loading = true;
    log.info("slice.scene.change.started", { to: sceneId, from: state?.sceneId ?? null, reason });
    const ids = assetIdsForScene(manifest, sceneId);
    const result = await catalog.ensure(ids);
    const released = catalog.release(ids);
    state = deepFreeze(createSliceState(config, sceneId));
    effects.clear();
    effects.setWeather(manifest.scenes[sceneId].weather, quality());
    scheduler.reset();
    loading = false;
    log.info("slice.scene.change.completed", {
      sceneId,
      newlyLoaded: result.newlyLoaded.length,
      reused: result.reused.length,
      failed: result.failed,
      released,
    });
  }

  function restart() {
    if (loading) return;
    state = deepFreeze(createSliceState(config, state.sceneId));
    effects.clear();
    scheduler.reset();
    log.info("slice.scene.restarted", { sceneId: state.sceneId });
  }

  function runSteps(steps) {
    for (let i = 0; i < steps; i += 1) {
      const intents = keyboard.collectIntents();
      const result = stepSlice(state, intents, config);
      state = deepFreeze(result.state);
      for (const event of result.events) {
        if (LOGGED_EVENTS.has(event.type)) log.info(`slice.${event.type}`, { sceneId: state.sceneId, ...event });
        else log.debug(`slice.${event.type}`, { sceneId: state.sceneId, ...event });
      }
      effects.onEvents(result.events, quality());
      if (state.pendingSceneChange) {
        const target = state.pendingSceneChange.toSceneId;
        enterScene(target, "exit").catch(fail);
        return;
      }
    }
  }

  function fail(error) {
    running = false;
    log.error("slice.loop.failed", { sceneId: state?.sceneId ?? null }, error);
    const status = document.querySelector("[data-hud=status]");
    if (status) status.textContent = UI_TEXT.bootFailed;
  }

  function frameTick(nowMs) {
    if (!running) return;
    try {
      const elapsed = lastFrameMs === null ? 0 : nowMs - lastFrameMs;
      lastFrameMs = nowMs;
      frameTimes.push(elapsed);
      if (frameTimes.length > 60) frameTimes = frameTimes.slice(-60);
      if (!loading) {
        const { steps, dropped } = scheduler.advance(elapsed);
        if (dropped !== droppingSteps) {
          droppingSteps = dropped;
          log.warn(dropped ? "slice.steps.dropping.started" : "slice.steps.dropping.ended", { maxStepsPerFrame: MAX_STEPS_PER_FRAME });
        }
        runSteps(steps);
      }
      const dt = Math.min(0.1, elapsed / 1000);
      fade = loading ? Math.min(1, fade + dt / FADE_SECONDS) : Math.max(0, fade - dt / FADE_SECONDS);
      effects.update(dt);
      renderer.draw(state, { quality: quality(), fade });
      if (nowMs - lastHudMs >= HUD_INTERVAL_MS) {
        lastHudMs = nowMs;
        const avg = frameTimes.reduce((a, b) => a + b, 0) / Math.max(1, frameTimes.length);
        const stats = catalog.stats();
        const counts = effects.count();
        hud.update(state, {
          qualityId,
          loading,
          missing: stats.placeholders,
          debugLine: `FPS≈${avg > 0 ? Math.round(1000 / avg) : "-"} · 内部分辨率 ${canvas.width}×${canvas.height} · 缓存 ${stats.cached} 张（加载 ${stats.loads} 次，复用 ${stats.reused} 次） · 粒子 ${counts.sparks + counts.weather} · 玩家 ${state.player.action} · 怪物 ${state.monster.ai}`,
        });
      }
      window.requestAnimationFrame(frameTick);
    } catch (error) {
      fail(error);
    }
  }

  const keyboard = createKeyboardDevice({ target: window, onRestart: restart });
  const text = review.art === "p0"
    ? { ...UI_TEXT, title: `${UI_TEXT.reviewTitle}（尺寸 ${review.size}${review.pixelated ? " · 最近邻" : " · 平滑缩放"}${review.collision ? " · 碰撞框" : ""}${review.hideLighting ? " · 光照层关闭" : ""}）` }
    : UI_TEXT;
  const hud = createHud({ root: document, text, presets: QUALITY_PRESETS, onQuality: setQuality });
  window.addEventListener("resize", layout);
  layout();
  setQuality(qualityId);
  await enterScene(config.firstSceneId, "boot");
  log.info("slice.boot.completed", { sceneId: state.sceneId, quality: qualityId });
  window.requestAnimationFrame(frameTick);

  return {
    getSnapshot: () => state,
    restart,
    setQuality,
    stop: () => {
      running = false;
      keyboard.dispose();
    },
  };
}

/**
 * Read and validate the art-review URL switches; an unknown value is rejected with a WARN and the
 * default is used (standard 9.2: external input is validated at the app/ entry).
 * @param {URLSearchParams} params
 * @returns {{ art: "placeholder"|"p0", size: string, pixelated: boolean, collision: boolean, hideLighting: boolean }}
 */
function readReviewSwitches(params) {
  const art = params.get("art");
  const size = params.get("size");
  const result = {
    art: art === "p0" ? "p0" : "placeholder",
    size: size && P0_SIZE_PRESETS[size] ? size : P0_DEFAULT_SIZE,
    pixelated: params.get("pixelated") === "1",
    collision: params.get("collision") === "1",
    hideLighting: params.get("lighting") === "0",
  };
  if (art !== null && art !== "p0") log.warn("slice.art.param.rejected", { art });
  if (size !== null && !P0_SIZE_PRESETS[size]) log.warn("slice.art.size.rejected", { size });
  return result;
}
