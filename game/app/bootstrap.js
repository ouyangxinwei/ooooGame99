/**
 * @module app/bootstrap
 * Responsibility: browser entry: configure logging, assemble modules, drive the frame loop with
 *   requestAnimationFrame, lay out the 16:9 view, run the version check, connect localStorage and the
 *   save download, show the error screen.
 * Owns state: references to the controller, renderer and UI objects of the page; last frame time.
 * Public API: bootstrap(win)
 * Depends on: core/*, data/ui-text, input/keyboard, input/manual-input, input/menu-input, input/touch, app/game-data, app/page-menus, app/save-store, app/session, app/sound-player, app/version-check, app/viewport,
 *   render/canvas-renderer, ui/*
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { configureLogging, createLogger, getRecentLogs } from "../core/logger.js";
import { RUN_STATUS } from "../core/run-status.js";
import { AUTOPILOT_ROUTE, RULE_EVENT } from "../rules/constants.js";
import { GAME_VERSION } from "../core/version.js";
import { UI_TEXT } from "../data/ui-text.js";
import { createKeyboardInput } from "../input/keyboard.js";
import { combineInputs } from "../input/manual-input.js";
import { createMenuInput } from "../input/menu-input.js";
import { createTouchInput } from "../input/touch.js";
import { createCanvasRenderer } from "../render/canvas-renderer.js";
import { createControlHints } from "../ui/control-hints.js";
import { createControls } from "../ui/controls.js";
import { createDebugPanel } from "../ui/debug-panel.js";
import { showErrorScreen } from "../ui/error-screen.js";
import { createGameShell } from "../ui/game-shell.js";
import { createNoticeBanner } from "../ui/notice-banner.js";
import { createStoryOverlay } from "../ui/story-overlay.js";
import { createVersionNote } from "../ui/version-note.js";
import { createTouchControls } from "../ui/touch-controls.js";
import { buildGameData } from "./game-data.js";
import { createPageMenus } from "./page-menus.js";
import { TRIAL_STORAGE_KEY, createSaveStore } from "./save-store.js";
import { createGameSession } from "./session.js";
import { createSoundPlayer } from "./sound-player.js";
import { checkServerVersion } from "./version-check.js";
import { fitViewport } from "./viewport.js";

const SOUND_KEY = "silent-realm.sound";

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
    // 0139: ?trial=shop tries things that are not placed in the real game yet (data/trial).
    const data = buildGameData({ trial: params.get("trial") });
    // 0093: ?route=full runs the full-content demo (main line plus optional content); anything else the main line.
    const autopilotRoute = params.get("route") === AUTOPILOT_ROUTE.FULL ? AUTOPILOT_ROUTE.FULL : AUTOPILOT_ROUTE.MAIN;
    log.info("app.autopilot.route", { route: autopilotRoute });
    let controller = null;
    let page = null;
    const isActive = () => {
      const snapshot = controller?.getSnapshot();
      return snapshot?.controlMode === CONTROL_MODE.MANUAL && snapshot.runStatus === RUN_STATUS.RUNNING && page?.isMenuOpen() !== true;
    };
    const keyboard = createKeyboardInput({ isActive, onPauseToggle: () => page?.togglePause() === true, onBagToggle: () => page?.toggleBag() === true });
    const touch = createTouchInput({ isActive });
    const menu = createMenuInput();
    const session = createGameSession({
      autopilotRoute,
      // The full-content demo link starts in autopilot mode; the start screen can change it.
      controlMode: autopilotRoute === AUTOPILOT_ROUTE.FULL ? CONTROL_MODE.AUTOPILOT : CONTROL_MODE.MANUAL,
      manualInput: combineInputs([keyboard, touch, menu]),
      onEvents: (events) => page?.handleEvents(events),
      data,
      logger: createLogger("app/controller"),
      saveStore: createSaveStore(localStorageOrNull(win, log), params.has("trial") ? TRIAL_STORAGE_KEY : undefined),
      now: () => new Date().toISOString(),
    });
    if (!session.ok) {
      showErrorScreen(root, UI_TEXT, session.error);
      return;
    }
    controller = session.controller;
    page = startPage(win, root, data, controller, { keyboard, touch, menu }, log);
    keyboard.attach(win);
    win.addEventListener("blur", touch.clear);
    doc.addEventListener("visibilitychange", touch.clear);
    log.info("app.boot.completed", { version: GAME_VERSION });
  } catch (error) {
    log.error("app.boot.failed", { stage: "page" }, error);
    showErrorScreen(root, UI_TEXT, error);
  }
}

/** A phone or tablet: touch controls from the start, and no debug panel taking the small screen. */
function isTouchDevice(win) {
  return win.matchMedia?.("(pointer: coarse)").matches === true;
}

/**
 * @returns {{ togglePause: () => boolean, toggleBag: () => boolean, isMenuOpen: () => boolean,
 *   handleEvents: (events: object[]) => void }} The commands of the pause and bag keys (false when there was
 *   nothing to do), and what the page does with rule events.
 */
function startPage(win, root, data, controller, { keyboard, touch, menu }, log) {
  const shell = createGameShell(root);
  const renderer = createCanvasRenderer(shell.canvas, data);
  let panel = null;
  let controls = null;
  const notices = createNoticeBanner(shell.noticeHost, data.text);
  const saveNote = createNoticeBanner(shell.saveNoteHost, data.text, { durationMs: 2500 });
  const versionNote = createVersionNote(shell.versionHost, data.text.versionNote, { onReload: () => win.location.reload() });
  const story = createStoryOverlay(shell.storyHost, data);
  const hints = createControlHints(shell.hintHost, data);
  const touchControls = createTouchControls(shell.touchHost, shell.storyHost, touch, data);
  const menus = createPageMenus({ shell, data, controller, menu, releaseInputs: () => { keyboard.clear(); touch.clear(); }, onAnswered: () => refreshControls() });
  const sound = createSoundPlayer({
    data,
    createContext: () => new (win.AudioContext ?? win.webkitAudioContext)(),
    loadFile: async (file) => (await win.fetch(new URL(`../${file}`, import.meta.url))).arrayBuffer(),
    logger: createLogger("app/sound-player"),
    muted: readSetting(win, SOUND_KEY) === "off",
  });
  for (const type of ["pointerdown", "keydown"]) win.addEventListener(type, sound.unlock, true);
  // The device used last decides which controls are shown, for machines with both.
  let usesTouch = isTouchDevice(win);
  const setUsesTouch = (value) => {
    usesTouch = value;
    shell.stage.classList.toggle("stage-touch", value);
  };
  setUsesTouch(usesTouch);
  win.addEventListener("pointerdown", (event) => { if (event.pointerType === "touch") setUsesTouch(true); }, true);
  win.addEventListener("keydown", () => setUsesTouch(false), true);
  let stopped = false;

  // Any error escaping a frame, layout or panel refresh is unrecoverable: log ERROR, stop, show the
  // error screen (standard 9.1). Errors inside logic steps are already caught by the controller.
  const fail = (stage, error) => {
    if (stopped) return;
    stopped = true;
    panel?.dispose();
    notices.dispose();
    saveNote.dispose();
    if (error) log.error("loop.render.failed", { stage }, error);
    showErrorScreen(root, data.text, error ?? controller.getSnapshot().failure);
  };

  const refreshControls = () => {
    const snapshot = controller.getSnapshot();
    controls.update({ runStatus: snapshot.runStatus, panelVisible: panel.isVisible(), hasSave: snapshot.save !== null, controlMode: snapshot.controlMode, soundOn: !sound.isMuted() });
    notices.show(snapshot.notice, usesTouch);
    panel.refresh();
  };
  // Every command runs through guard: an unexpected throw goes to fail() instead of escaping a handler.
  const guard = (stage, fn) => (...args) => {
    if (stopped) return;
    try {
      // Any other command takes an open question away.
      menus.dialog.dismiss();
      fn(...args);
    } catch (error) {
      fail(stage, error);
    }
  };
  const hasSave = () => controller.getSnapshot().save !== null;
  const inRun = () => controller.getSnapshot().runStatus !== RUN_STATUS.NOT_STARTED;
  /** Run now, or after a yes when something would be lost. */
  const askFirst = (kind, needed, run) => {
    const done = guard(kind, () => { run(); refreshControls(); });
    if (needed) menus.confirm(kind, done);
    else done();
  };
  const commands = {
    start: guard("start", () => askFirst("start", hasSave(), () => controller.start())),
    pause: guard("pause", () => { controller.pause(); refreshControls(); }),
    resume: guard("resume", () => { controller.resume(); refreshControls(); }),
    restart: guard("restart", () => askFirst("restart", true, () => controller.restart())),
    returnToStart: guard("return", () => askFirst("returnToStart", true, () => controller.returnToStart())),
    toggleControlMode: guard("mode", () => {
      const manual = controller.getSnapshot().controlMode === CONTROL_MODE.MANUAL;
      controller.setControlMode(manual ? CONTROL_MODE.AUTOPILOT : CONTROL_MODE.MANUAL);
      refreshControls();
    }),
    restoreSave: guard("restore", () => askFirst("restore", inRun(), () => controller.restoreFromSave())),
    exportSave: guard("export", () => {
      const exported = controller.exportSave();
      if (exported) downloadText(win, exported.fileName, exported.text);
      refreshControls();
    }),
    importSaveText: guard("import", (content) => askFirst("import", inRun() || hasSave(), () => controller.importSave(content))),
    importReadFailed: guard("import", () => {
      controller.importSave(null);
      refreshControls();
    }),
    toggleBag: guard("bag", menus.toggleBag),
    toggleSound: guard("sound", () => {
      sound.setMuted(!sound.isMuted());
      writeSetting(win, SOUND_KEY, sound.isMuted() ? "off" : "on");
      refreshControls();
    }),
    togglePanel: guard("panel", () => {
      panel.setVisible(!panel.isVisible());
      refreshControls();
    }),
  };
  panel = createDebugPanel(shell.panelHost, {
    getSnapshot: controller.getSnapshot,
    getRecentLogs,
    data,
    onError: (error) => fail("panel", error),
  });
  if (usesTouch) panel.setVisible(false);
  controls = createControls(shell.controlsHost, commands, data.text);
  refreshControls();

  const layout = () => {
    if (stopped) return;
    try {
      const { logicalWidth, logicalHeight } = data.config;
      const size = fitViewport(shell.stage.clientWidth, shell.stage.clientHeight, logicalWidth, logicalHeight);
      renderer.resize(size.width, size.height, win.devicePixelRatio || 1);
      renderer.draw({ ...controller.getSnapshot(), showSymbols: panel.isVisible() });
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
  }).then((result) => {
    controller.setVersionStatus(result);
    versionNote.show(result);
  });

  let lastTime = null;
  let lastNotice = controller.getSnapshot().notice;
  let hadSave = controller.getSnapshot().save !== null;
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
      renderer.draw({ ...snapshot, showSymbols: panel.isVisible() });
      story.update(snapshot, usesTouch);
      hints.update(snapshot, usesTouch);
      touchControls.update(snapshot, usesTouch);
      menus.update(snapshot);
      saveNote.show(snapshot.autoSaveCount > 0 ? { id: snapshot.autoSaveCount, kind: "auto_saved", code: null } : null);
      if (snapshot.notice !== lastNotice || (snapshot.save !== null) !== hadSave) {
        // A checkpoint save happened during this frame: refresh buttons and show its notice.
        lastNotice = snapshot.notice;
        hadSave = snapshot.save !== null;
        refreshControls();
      }
    } catch (error) {
      fail("frame", error);
      return;
    }
    win.requestAnimationFrame(frame);
  };
  win.requestAnimationFrame(frame);

  const togglePause = () => {
    if (stopped) return false;
    if (menus.dialog.isOpen()) {
      menus.dialog.cancel();
      return true;
    }
    if (menus.isOpen()) {
      menus.close();
      return true;
    }
    const { runStatus } = controller.getSnapshot();
    if (runStatus !== RUN_STATUS.RUNNING && runStatus !== RUN_STATUS.PAUSED) return false;
    commands[runStatus === RUN_STATUS.RUNNING ? "pause" : "resume"]();
    return true;
  };
  const handleEvents = (events) => {
    sound.handleEvents(events);
    renderer.handleEvents(events);
    const opened = events.find((event) => event.type === RULE_EVENT.SHOP_OPENED);
    if (opened) menus.openShop(opened.context.shopId);
  };
  return { togglePause, toggleBag: () => !stopped && menus.toggleBag(), isMenuOpen: menus.isOpen, handleEvents };
}

/** A small preference of this browser; without storage it lasts for the page only. */
function readSetting(win, key) {
  try {
    return win.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSetting(win, key, value) {
  try {
    win.localStorage.setItem(key, value);
  } catch {
    // The choice still holds until the page is closed.
  }
}

/** localStorage may be missing or throw (privacy modes); the game then keeps session-only saves. */
function localStorageOrNull(win, log) {
  try {
    return win.localStorage ?? null;
  } catch (error) {
    log.warn("save.storage.unavailable", { message: String(error?.message ?? error) });
    return null;
  }
}

function downloadText(win, fileName, text) {
  const doc = win.document;
  const url = win.URL.createObjectURL(new win.Blob([text], { type: "application/json" }));
  const link = doc.createElement("a");
  link.href = url;
  link.download = fileName;
  doc.body.append(link);
  link.click();
  link.remove();
  win.setTimeout(() => win.URL.revokeObjectURL(url), 1000);
}

function consoleSink(output) {
  return (entry) => {
    const method = entry.level === "ERROR" ? "error" : entry.level === "WARN" ? "warn" : entry.level === "DEBUG" ? "debug" : "info";
    output[method](`[${entry.level}] ${entry.module} ${entry.event}`, entry.context, entry.error ?? "");
  };
}
