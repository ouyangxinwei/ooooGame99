/**
 * @module app/bootstrap
 * Responsibility: browser entry: configure logging, assemble modules, drive the frame loop with
 *   requestAnimationFrame, lay out the 16:9 view, run the version check, connect localStorage and the
 *   save download, show the error screen.
 * Owns state: references to the controller, renderer and UI objects of the page; last frame time.
 * Public API: bootstrap(win)
 * Depends on: core/*, data/ui-text, input/keyboard, input/manual-input, input/menu-input, input/touch, app/game-data, app/page-menus, app/save-store, app/session, app/sound-player, app/sound-watcher, app/version-check, app/viewport,
 *   render/canvas-renderer, ui/*
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { DEVICE } from "../core/input-device.js";
import { SOUND_EVENT } from "../core/sound-event.js";
import { configureLogging, createLogger, getRecentLogs } from "../core/logger.js";
import { RUN_STATUS } from "../core/run-status.js";
import { AUTOPILOT_ROUTE, RULE_EVENT } from "../rules/constants.js";
import { getActiveDialogue } from "../rules/queries.js";
import { GAME_VERSION } from "../core/version.js";
import { UI_TEXT } from "../data/ui-text.js";
import { createGamepadInput } from "../input/gamepad-device.js";
import { createKeyboardInput } from "../input/keyboard.js";
import { combineInputs } from "../input/manual-input.js";
import { createMenuInput } from "../input/menu-input.js";
import { createTouchInput } from "../input/touch.js";
import { createCanvasRenderer } from "../render/canvas-renderer.js";
import { createControlHints } from "../ui/control-hints.js";
import { createControls } from "../ui/controls.js";
import { createDebugPanel } from "../ui/debug-panel.js";
import { showErrorScreen } from "../ui/error-screen.js";
import { createFilePicker } from "../ui/file-picker.js";
import { createGameShell } from "../ui/game-shell.js";
import { moveFocus } from "../ui/menu-window.js";
import { createNoticeBanner } from "../ui/notice-banner.js";
import { createStoryOverlay } from "../ui/story-overlay.js";
import { createVersionNote } from "../ui/version-note.js";
import { createTouchControls } from "../ui/touch-controls.js";
import { buildGameData } from "./game-data.js";
import { createPageMenus } from "./page-menus.js";
import { createPageScreens } from "./page-screens.js";
import { createSaveSlots } from "./save-slots.js";
import { SAVE_STORAGE_KEY, TRIAL_STORAGE_KEY, createSaveStore } from "./save-store.js";
import { createGameSession } from "./session.js";
import { createSettings } from "./settings.js";
import { createSoundPlayer } from "./sound-player.js";
import { createSoundWatcher } from "./sound-watcher.js";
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
    const keyboard = createKeyboardInput({ isActive, onPauseToggle: () => page?.togglePause() === true, onBagToggle: () => page?.toggleBag() === true, onMapToggle: () => page?.toggleMap() === true, onFocusMove: (step) => page?.moveFocus(step) === true });
    const touch = createTouchInput({ isActive });
    const menu = createMenuInput();
    const gamepad = createGamepadInput({
      getPads: () => readGamepads(win),
      isActive,
      isTalking: () => getActiveDialogue(controller.getSnapshot().state, data) !== null,
      commands: {
        isWindowOpen: () => page.isWindowOpen(),
        focus: (step) => page.moveFocus(step),
        press: () => page.pressFocused(),
        back: () => page.goBack(),
        togglePause: () => page.togglePause(),
        toggleBag: () => page.toggleBag(),
        toggleMap: () => page.toggleMap(),
      },
      onUsed: () => page.useDevice(DEVICE.GAMEPAD),
    });
    const storage = localStorageOrNull(win, log);
    const saveKey = params.has("trial") ? TRIAL_STORAGE_KEY : SAVE_STORAGE_KEY;
    const session = createGameSession({
      autopilotRoute,
      // The full-content demo link starts in autopilot mode; the start screen can change it.
      controlMode: autopilotRoute === AUTOPILOT_ROUTE.FULL ? CONTROL_MODE.AUTOPILOT : CONTROL_MODE.MANUAL,
      manualInput: combineInputs([keyboard, touch, gamepad, menu]),
      onEvents: (events) => page?.handleEvents(events),
      data,
      logger: createLogger("app/controller"),
      saveStore: createSaveStore(storage, saveKey),
      now: () => new Date().toISOString(),
    });
    if (!session.ok) {
      showErrorScreen(root, UI_TEXT, session.error);
      return;
    }
    controller = session.controller;
    page = startPage(win, root, data, controller, {
      inputs: { keyboard, touch, menu, gamepad },
      slots: createSaveSlots({ storage, keyPrefix: saveKey, data, logger: createLogger("app/save-slots") }),
      settings: createSettings(storage),
    }, log);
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
function startPage(win, root, data, controller, { inputs: { keyboard, touch, menu, gamepad }, slots, settings }, log) {
  const doc = win.document;
  const shell = createGameShell(root);
  const renderer = createCanvasRenderer(shell.canvas, data);
  let panel = null;
  let controls = null;
  const notices = createNoticeBanner(shell.noticeHost, data.text);
  const saveNote = createNoticeBanner(shell.saveNoteHost, data.text, { durationMs: 2500 });
  const versionNote = createVersionNote(shell.versionHost, data.text.versionNote, { onReload: () => commands.reload() });
  const story = createStoryOverlay(shell.storyHost, data);
  const hints = createControlHints(shell.hintHost, data);
  const touchControls = createTouchControls(shell.touchHost, shell.storyHost, touch, data);
  const menus = createPageMenus({ shell, data, controller, menu, releaseInputs: () => { for (const input of [keyboard, touch, gamepad]) input.clear(); } });
  const sound = createSoundPlayer({
    data,
    createContext: () => new (win.AudioContext ?? win.webkitAudioContext)(),
    loadFile: async (file) => (await win.fetch(new URL(`../${file}`, import.meta.url))).arrayBuffer(),
    logger: createLogger("app/sound-player"),
    muted: !settings.get().sound,
    volumes: getVolumes(settings.get()),
  });
  const soundWatcher = createSoundWatcher(data);
  // Nobody hears the game in another tab, and no frame runs there to quieten it.
  doc.addEventListener("visibilitychange", () => { if (doc.hidden) sound.setLevels(silence(data)); });
  for (const type of ["pointerdown", "keydown"]) win.addEventListener(type, sound.unlock, true);
  // The device used last decides which controls are shown, for machines with both.
  let device = isTouchDevice(win) ? DEVICE.TOUCH : DEVICE.KEYBOARD;
  const useDevice = (value) => {
    device = value;
    shell.stage.classList.toggle("stage-touch", value === DEVICE.TOUCH);
  };
  useDevice(device);
  win.addEventListener("pointerdown", (event) => { if (event.pointerType === "touch") useDevice(DEVICE.TOUCH); }, true);
  win.addEventListener("keydown", () => {
    if (device === DEVICE.KEYBOARD) return;
    useDevice(DEVICE.KEYBOARD);
    refreshControls();
  }, true);
  shell.stage.classList.toggle("text-large", settings.get().largeText);
  let stopped = false;
  let slotNotes = 0;

  // Any error escaping a frame, layout or panel refresh is unrecoverable: log ERROR, stop, show the
  // error screen (standard 9.1). Errors inside logic steps are already caught by the controller.
  const fail = (stage, error) => {
    if (stopped) return;
    stopped = true;
    sound.setLevels(silence(data));
    panel?.dispose();
    notices.dispose();
    saveNote.dispose();
    if (error) log.error("loop.render.failed", { stage }, error);
    showErrorScreen(root, data.text, error ?? controller.getSnapshot().failure);
  };

  const refreshControls = () => {
    const snapshot = controller.getSnapshot();
    controls.update({ runStatus: snapshot.runStatus, panelVisible: panel.isVisible() });
    screens.render();
    notices.show(snapshot.notice, device);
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
  /** Questions are asked over the pause menu, never over a running game. */
  const holdStill = () => { if (controller.pause()) refreshControls(); };
  const hasSave = () => controller.getSnapshot().save !== null;
  const inRun = () => controller.getSnapshot().runStatus !== RUN_STATUS.NOT_STARTED;
  /** Run now, or after a yes when something would be lost. */
  const askFirst = (kind, needed, run) => {
    const done = guard(kind, () => { run(); refreshControls(); });
    if (needed) menus.confirm(kind, done);
    else done();
  };
  const pickFile = createFilePicker(shell.stage, {
    onText: (content) => commands.importSaveText(content),
    onFailed: () => commands.importReadFailed(),
  });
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
    importSaveText: guard("import", (content) => { holdStill(); askFirst("import", inRun() || hasSave(), () => controller.importSave(content)); }),
    importReadFailed: guard("import", () => {
      controller.importSave(null);
      refreshControls();
    }),
    chooseImport: guard("import", pickFile.open),
    loadSlot: guard("load", (index) => askFirst("load", inRun() || hasSave(), () => controller.importSave(slots.read(index), { fromSlot: true }))),
    writeSlot: guard("write", (index) => askFirst("overwrite", slots.list()[index] !== null, () => {
      const written = slots.write(index, controller.exportSave().text);
      saveNote.show({ id: `slot-${(slotNotes += 1)}`, kind: written ? "slot_saved" : "slot_failed", code: null });
      sound.handleEvents([{ type: SOUND_EVENT.SAVED, context: { ok: written } }]);
    })),
    toggleBag: guard("bag", menus.toggleBag),
    toggleMap: guard("map", () => { menus.close(); screens.toggleMap(); }),
    changeSettings: guard("settings", (changes) => {
      settings.set(changes);
      sound.setMuted(!settings.get().sound);
      sound.setVolumes(getVolumes(settings.get()));
      shell.stage.classList.toggle("text-large", settings.get().largeText);
      refreshControls();
    }),
    // The run stands still while the player decides, since only the last checkpoint survives a reload.
    reload: guard("reload", () => { holdStill(); askFirst("reload", inRun(), () => win.location.reload()); }),
    refresh: guard("refresh", () => refreshControls()),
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
  if (device === DEVICE.TOUCH) panel.setVisible(false);
  controls = createControls(shell.controlsHost, commands, data.text);
  const screens = createPageScreens({ host: shell.menuHost, data, controller, commands, slots, settings, getDevice: () => device, getPixelRatio: () => win.devicePixelRatio || 1 });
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
  let autoSavesShown = 0;
  let lastNotice = controller.getSnapshot().notice;
  let hadSave = controller.getSnapshot().save !== null;
  const frame = (time) => {
    if (stopped) return;
    try {
      // lastTime advances every frame, also while paused, so resuming never replays paused time.
      const elapsed = lastTime === null ? 0 : time - lastTime;
      lastTime = time;
      gamepad.poll();
      controller.advance(elapsed);
      const snapshot = controller.getSnapshot();
      if (snapshot.runStatus === RUN_STATUS.FAILED) {
        // The controller already logged the ERROR.
        fail("step", null);
        return;
      }
      renderer.draw({ ...snapshot, showSymbols: panel.isVisible() });
      story.update(snapshot, device);
      hints.update(snapshot, device);
      touchControls.update(snapshot, device === DEVICE.TOUCH);
      menus.update(snapshot);
      const heard = soundWatcher.observe(snapshot, menus.dialog.isOpen() ? 9 : screens.getDepth() + (menus.isOpen() ? 1 : 0));
      sound.handleEvents(heard.events);
      sound.setLevels(heard.levels);
      if (snapshot.autoSaveCount !== autoSavesShown) {
        autoSavesShown = snapshot.autoSaveCount;
        saveNote.show({ id: `auto-${autoSavesShown}`, kind: "auto_saved", code: null });
        sound.handleEvents([{ type: SOUND_EVENT.SAVED, context: { ok: true } }]);
      }
      if (snapshot.notice !== lastNotice || (snapshot.save !== null) !== hadSave) {
        // A checkpoint save happened during this frame: refresh buttons and show its notice.
        if (snapshot.notice !== lastNotice && snapshot.notice?.kind === "write_failed") sound.handleEvents([{ type: SOUND_EVENT.SAVED, context: { ok: false } }]);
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
    if (screens.back()) return true;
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
  /** The window on top, or null. */
  const topWindow = () => {
    if (menus.dialog.isOpen()) return shell.confirmHost;
    if (menus.isOpen()) return shell.bagHost.hidden ? shell.shopHost : shell.bagHost;
    return screens.isOpen() ? shell.menuHost : null;
  };
  const moveWindowFocus = (step) => {
    const host = stopped ? null : topWindow();
    if (!host) return false;
    // Coming from elsewhere the first button is meant, not the one after it.
    moveFocus(host, step);
    return true;
  };
  return {
    togglePause,
    handleEvents,
    useDevice: (value) => { if (value !== device) { useDevice(value); refreshControls(); } },
    toggleBag: () => !stopped && menus.toggleBag(),
    toggleMap: () => { if (stopped || menus.dialog.isOpen()) return false; commands.toggleMap(); return true; },
    isMenuOpen: menus.isOpen,
    isWindowOpen: () => !stopped && topWindow() !== null,
    moveFocus: moveWindowFocus,
    pressFocused: () => {
      const host = topWindow();
      const { activeElement } = doc;
      if (host && [...host.querySelectorAll("button")].includes(activeElement)) activeElement.click();
      else moveWindowFocus(0);
    },
    // The start menu is the last one: there is nothing behind it.
    goBack: () => togglePause(),
  };
}

function silence(data) {
  return Object.fromEntries(Object.keys(data.soundLoops).map((id) => [id, 0]));
}

function getVolumes({ volume, effects, ambience }) {
  return { master: volume / 100, effects: effects / 100, ambience: ambience / 100 };
}

/** A page inside another site may be refused the gamepads; the other controls go on working. */
function readGamepads(win) {
  try {
    return win.navigator.getGamepads?.() ?? [];
  } catch {
    return [];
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
