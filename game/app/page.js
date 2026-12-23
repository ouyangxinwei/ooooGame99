/**
 * @module app/page
 * Responsibility: the running page: connect the controller with the view, windows, sound and commands, drive the
 *   frame loop with requestAnimationFrame, lay out the 16:9 view, run the version check, show the error screen
 *   (0174, taken out of app/bootstrap without a change).
 * Owns state: references to the renderer and UI objects of the page; last frame time; the device used last.
 * Public API: startPage(win, root, data, controller, parts, log) -> the page's commands for the input devices
 * Depends on: app/browser, app/page-menus, app/page-screens, app/page-sound, app/version-check,
 *   app/viewport, core/control-mode, core/input-device, core/logger, core/run-status, core/version,
 *   render/canvas-renderer, rules/constants, rules/intents, ui/control-hints, ui/controls, ui/debug-panel,
 *   ui/error-screen, ui/file-picker, ui/game-shell, ui/menu-window, ui/notice-banner, ui/story-overlay,
 *   ui/touch-controls, ui/turn-note, ui/version-note
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { DEVICE } from "../core/input-device.js";
import { getRecentLogs } from "../core/logger.js";
import { RUN_STATUS } from "../core/run-status.js";
import { GAME_VERSION } from "../core/version.js";
import { createCanvasRenderer } from "../render/canvas-renderer.js";
import { RULE_EVENT } from "../rules/constants.js";
import { createAnswerIntent, createChooseIntent, createLeaveIntent } from "../rules/intents.js";
import { createControlHints } from "../ui/control-hints.js";
import { createControls } from "../ui/controls.js";
import { createDebugPanel } from "../ui/debug-panel.js";
import { showErrorScreen } from "../ui/error-screen.js";
import { createFilePicker } from "../ui/file-picker.js";
import { createGameShell } from "../ui/game-shell.js";
import { moveFocus } from "../ui/menu-window.js";
import { createNoticeBanner } from "../ui/notice-banner.js";
import { createStoryOverlay } from "../ui/story-overlay.js";
import { createTouchControls } from "../ui/touch-controls.js";
import { createTurnNote } from "../ui/turn-note.js";
import { createVersionNote } from "../ui/version-note.js";
import { downloadText, isTouchDevice } from "./browser.js";
import { createPageMenus } from "./page-menus.js";
import { createPageScreens } from "./page-screens.js";
import { createPageSound } from "./page-sound.js";
import { checkServerVersion } from "./version-check.js";
import { fitViewport } from "./viewport.js";

/**
 * @returns {{ togglePause: () => boolean, toggleBag: () => boolean, isMenuOpen: () => boolean,
 *   handleEvents: (events: object[]) => void }} The commands of the pause and bag keys (false when there was
 *   nothing to do), and what the page does with rule events.
 */
export function startPage(win, root, data, controller, { inputs: { keyboard, touch, menu, gamepad }, slots, settings, artPreview = false, reload = () => win.location.reload() }, log) {
  const doc = win.document;
  const shell = createGameShell(root);
  const renderer = createCanvasRenderer(shell.canvas, data, { artPreview });
  let panel = null;
  let controls = null;
  const notices = createNoticeBanner(shell.noticeHost, data.text);
  const saveNote = createNoticeBanner(shell.saveNoteHost, data.text, { durationMs: 2500 });
  const versionNote = createVersionNote(shell.versionHost, data.text.versionNote, { onReload: () => commands.reload() });
  createTurnNote(shell.turnHost, data.text.turnNote);
  const story = createStoryOverlay(shell.storyHost, data, { onNextChapter: () => commands.goToNextChapter() });
  const hints = createControlHints(shell.hintHost, data);
  const touchControls = createTouchControls(shell.touchHost, shell.storyHost, touch, data);
  const menus = createPageMenus({ shell, data, controller, menu, releaseInputs: () => { for (const input of [keyboard, touch, gamepad]) input.clear(); } });
  const sound = createPageSound(win, data, settings, { artPreview });
  let stopped = false;
  // The menus still explain the controls of the device used before.
  let helpOutdated = false;
  // The device used last decides which controls are shown, for machines with both.
  let device = isTouchDevice(win) ? DEVICE.TOUCH : DEVICE.KEYBOARD;
  const useDevice = (value) => {
    device = value;
    shell.stage.classList.toggle("stage-touch", value === DEVICE.TOUCH);
  };
  useDevice(device);
  win.addEventListener("pointerdown", (event) => {
    if (stopped || event.pointerType !== "touch" || device === DEVICE.TOUCH) return;
    useDevice(DEVICE.TOUCH);
    helpOutdated = true;
  }, true);
  // Only after the tap has pressed its button: the refresh makes the buttons of the menus anew.
  win.addEventListener("click", () => {
    if (stopped || !helpOutdated) return;
    refreshControls();
  });
  win.addEventListener("keydown", () => {
    if (stopped || device === DEVICE.KEYBOARD) return;
    useDevice(DEVICE.KEYBOARD);
    refreshControls();
  }, true);
  shell.stage.classList.toggle("text-large", settings.get().largeText);
  let slotNotes = 0;

  // Any error escaping a frame, layout or panel refresh is unrecoverable: log ERROR, stop, show the
  // error screen (standard 9.1). Errors inside logic steps are already caught by the controller.
  const fail = (stage, error) => {
    if (stopped) return;
    stopped = true;
    sound.quiet();
    panel?.dispose();
    notices.dispose();
    saveNote.dispose();
    if (error) log.error("loop.render.failed", { stage }, error);
    showErrorScreen(root, data.text, error ?? controller.getSnapshot().failure, reload);
  };

  const refreshControls = () => {
    helpOutdated = false;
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
  /** These questions are asked over the pause menu, not over a running game. */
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
    onFailed: (error) => commands.importReadFailed(error),
  });
  const commands = {
    start: guard("start", () => askFirst("start", hasSave(), () => controller.start())),
    pause: guard("pause", () => { controller.pause(); refreshControls(); }),
    resume: guard("resume", () => { controller.resume(); refreshControls(); }),
    restart: guard("restart", () => askFirst("restart", true, () => controller.restart())),
    returnToStart: guard("return", () => askFirst("returnToStart", true, () => controller.returnToStart())),
    goToNextChapter: guard("chapter", () => { controller.goToNextChapter(); refreshControls(); }),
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
    importReadFailed: guard("import", (error) => {
      log.warn("save.file.read_failed", {}, error);
      controller.importSave(null);
      refreshControls();
    }),
    chooseImport: guard("import", pickFile.open),
    loadSlot: guard("load", (index) => askFirst("load", inRun() || hasSave(), () => controller.importSave(slots.read(index), { fromSlot: true }))),
    writeSlot: guard("write", (index) => askFirst("overwrite", slots.list()[index] !== null, () => {
      const written = slots.write(index, controller.getSaveText());
      saveNote.show({ id: `slot-${(slotNotes += 1)}`, kind: written ? "slot_saved" : "slot_failed", code: null });
      sound.saved(written);
    })),
    toggleBag: guard("bag", menus.toggleBag),
    toggleMap: guard("map", () => { menus.close(); screens.toggleMap(); }),
    changeSettings: guard("settings", (changes) => {
      settings.set(changes);
      sound.applySettings();
      shell.stage.classList.toggle("text-large", settings.get().largeText);
      refreshControls();
    }),
    // The run stands still while the player decides, since only the last checkpoint survives a reload.
    // Once decided the page stops: nothing played while the new files come would be kept.
    reload: guard("reload", () => { holdStill(); askFirst("reload", inRun(), () => { stopped = true; sound.quiet(); versionNote.showWorking(); reload(); }); }),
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
      hints.update({ ...snapshot, puzzleReminder: snapshot.puzzleReminder && settings.get().puzzleReminder }, device);
      touchControls.update(snapshot, device === DEVICE.TOUCH);
      menus.update(snapshot);
      sound.update(snapshot, menus.dialog.isOpen() ? 9 : screens.getDepth() + (menus.isOpen() ? 1 : 0));
      if (snapshot.autoSaveCount !== autoSavesShown) {
        autoSavesShown = snapshot.autoSaveCount;
        saveNote.show({ id: `auto-${autoSavesShown}`, kind: "auto_saved", code: null });
        sound.saved(true);
      }
      if (snapshot.notice !== lastNotice || (snapshot.save !== null) !== hadSave) {
        // A checkpoint save happened during this frame: refresh buttons and show its notice.
        if (snapshot.notice !== lastNotice && ["write_failed", "save_skipped"].includes(snapshot.notice?.kind)) sound.saved(false);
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
    const happened = (type) => events.some((event) => event.type === type);
    if (happened(RULE_EVENT.OFFER_ASKED)) menus.askInRun("offer", createAnswerIntent(true), createAnswerIntent(false));
    const choice = events.find((event) => event.type === RULE_EVENT.CHOICE_ASKED);
    if (choice) menus.askInRun("choice", createChooseIntent(choice.context.targetId), null, choice.context.text);
    if (happened(RULE_EVENT.EXIT_ASKED)) menus.askInRun("leaveUnfinished", createLeaveIntent());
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
    toggleBag: () => !stopped && !menus.dialog.isOpen() && menus.toggleBag(),
    toggleMap: () => { if (stopped || menus.dialog.isOpen()) return false; commands.toggleMap(); return true; },
    isMenuOpen: () => menus.isOpen() || menus.dialog.isOpen(),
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
