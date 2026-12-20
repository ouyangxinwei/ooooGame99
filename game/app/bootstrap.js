/**
 * @module app/bootstrap
 * Responsibility: browser entry: configure logging, assemble modules, drive the frame loop with
 *   requestAnimationFrame, lay out the 16:9 view, run the version check, show the error screen.
 * Owns state: references to the controller, renderer and UI objects of the page; last frame time.
 * Public API: bootstrap(win)
 * Depends on: core/*, data/ui-text, app/game-data, app/session, app/version-check, app/viewport,
 *   render/canvas-renderer, ui/*
 */
import { configureLogging, createLogger, getRecentLogs } from "../core/logger.js";
import { RUN_STATUS } from "../core/run-status.js";
import { GAME_VERSION } from "../core/version.js";
import { UI_TEXT } from "../data/ui-text.js";
import { createCanvasRenderer } from "../render/canvas-renderer.js";
import { createControls } from "../ui/controls.js";
import { createDebugPanel } from "../ui/debug-panel.js";
import { showErrorScreen } from "../ui/error-screen.js";
import { createGameShell } from "../ui/game-shell.js";
import { buildGameData } from "./game-data.js";
import { createGameSession } from "./session.js";
import { checkServerVersion } from "./version-check.js";
import { fitViewport } from "./viewport.js";

/**
 * Start the game in the given window. Never throws: failures are logged and shown on screen.
 * @param {Window} win
 */
export function bootstrap(win) {
  const doc = win.document;
  const params = new URLSearchParams(win.location.search);
  configureLogging({
    level: params.get("log") === "debug" ? "DEBUG" : "INFO",
    now: () => new Date().toISOString(),
    sink: consoleSink(win.console),
  });
  const log = createLogger("app/bootstrap");
  log.info("app.boot.started", { version: GAME_VERSION });
  const root = doc.getElementById("game-root");
  doc.title = UI_TEXT.pageTitle;

  try {
    const data = buildGameData();
    const session = createGameSession({ data, logger: createLogger("app/controller") });
    if (!session.ok) {
      showErrorScreen(root, UI_TEXT, session.error);
      return;
    }
    startPage(win, root, data, session.controller, log);
    log.info("app.boot.completed", { version: GAME_VERSION });
  } catch (error) {
    log.error("app.boot.failed", { stage: "page" }, error);
    showErrorScreen(root, UI_TEXT, error);
  }
}

function startPage(win, root, data, controller, log) {
  const shell = createGameShell(root);
  const renderer = createCanvasRenderer(shell.canvas, data);
  let panel = null;
  let controls = null;
  let stopped = false;

  // Any error escaping a frame, layout or panel refresh is unrecoverable: log ERROR, stop, show the
  // error screen (standard 9.1). Errors inside logic steps are already caught by the controller.
  const fail = (stage, error) => {
    if (stopped) return;
    stopped = true;
    panel?.dispose();
    if (error) log.error("loop.render.failed", { stage }, error);
    showErrorScreen(root, data.text, error ?? controller.getSnapshot().failure);
  };

  const refreshControls = () => {
    controls.update({ runStatus: controller.getSnapshot().runStatus, panelVisible: panel.isVisible() });
    panel.refresh();
  };
  const commands = {
    start: () => { controller.start(); refreshControls(); },
    pause: () => { controller.pause(); refreshControls(); },
    resume: () => { controller.resume(); refreshControls(); },
    restart: () => { controller.restart(); refreshControls(); },
    togglePanel: () => {
      panel.setVisible(!panel.isVisible());
      refreshControls();
    },
  };
  panel = createDebugPanel(shell.panelHost, {
    getSnapshot: controller.getSnapshot,
    getRecentLogs,
    data,
    onError: (error) => fail("panel", error),
  });
  controls = createControls(shell.controlsHost, commands, data.text);
  refreshControls();

  const layout = () => {
    if (stopped) return;
    try {
      const { logicalWidth, logicalHeight } = data.config;
      const size = fitViewport(shell.stage.clientWidth, shell.stage.clientHeight, logicalWidth, logicalHeight);
      renderer.resize(size.width, size.height, win.devicePixelRatio || 1);
      renderer.draw(controller.getSnapshot());
    } catch (error) {
      fail("layout", error);
    }
  };
  new win.ResizeObserver(layout).observe(shell.stage);
  layout();

  checkServerVersion({
    fetchFn: win.fetch.bind(win),
    url: "./core/version.js",
    loadedVersion: GAME_VERSION,
    logger: log,
  }).then((result) => controller.setVersionStatus(result));

  let lastTime = null;
  const frame = (time) => {
    if (stopped) return;
    try {
      // lastTime advances every frame, also while paused, so resuming never replays paused time.
      const elapsed = lastTime === null ? 0 : time - lastTime;
      lastTime = time;
      controller.advance(elapsed);
      const snapshot = controller.getSnapshot();
      if (snapshot.runStatus === RUN_STATUS.FAILED) {
        // The controller already logged the ERROR.
        fail("step", null);
        return;
      }
      renderer.draw(snapshot);
    } catch (error) {
      fail("frame", error);
      return;
    }
    win.requestAnimationFrame(frame);
  };
  win.requestAnimationFrame(frame);
}

function consoleSink(output) {
  return (entry) => {
    const method = entry.level === "ERROR" ? "error" : entry.level === "WARN" ? "warn" : entry.level === "DEBUG" ? "debug" : "info";
    output[method](`[${entry.level}] ${entry.module} ${entry.event}`, entry.context, entry.error ?? "");
  };
}
