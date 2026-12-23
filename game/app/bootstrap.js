/**
 * @module app/bootstrap
 * Responsibility: browser entry: configure logging, assemble data, inputs, saves and the controller, and start the page.
 * Owns state: none beyond the references of the assembled parts.
 * Public API: bootstrap(win, { reload })
 * Depends on: app/browser, app/game-data, app/page, app/save-slots, app/save-store, app/session,
 *   app/settings, core/control-mode, core/input-device, core/logger, core/run-status, core/version,
 *   data/ui-text, input/gamepad-device, input/keyboard, input/manual-input, input/menu-input,
 *   input/touch, rules/constants, rules/queries, ui/error-screen
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { DEVICE } from "../core/input-device.js";
import { configureLogging, createLogger } from "../core/logger.js";
import { RUN_STATUS } from "../core/run-status.js";
import { GAME_VERSION } from "../core/version.js";
import { UI_TEXT } from "../data/ui-text.js";
import { createGamepadInput } from "../input/gamepad-device.js";
import { createKeyboardInput } from "../input/keyboard.js";
import { combineInputs } from "../input/manual-input.js";
import { createMenuInput } from "../input/menu-input.js";
import { createTouchInput } from "../input/touch.js";
import { AUTOPILOT_ROUTE } from "../rules/constants.js";
import { getActiveDialogue, getEncounterView } from "../rules/queries.js";
import { showErrorScreen } from "../ui/error-screen.js";
import { consoleSink, createPadReader, localStorageOrNull } from "./browser.js";
import { TRIAL_NAMES, buildGameData } from "./game-data.js";
import { startPage } from "./page.js";
import { createSaveSlots } from "./save-slots.js";
import { ART_STORAGE_KEY, SAVE_STORAGE_KEY, createSaveStore, getTrialStorageKey } from "./save-store.js";
import { createGameSession } from "./session.js";
import { createSettings } from "./settings.js";

/** Text from the address may be of any length; logs stay small (standard 8.5). */
const MAX_LOGGED_NAME = 64;

/**
 * Start the game in the given window. Never throws: failures are logged and shown on screen.
 * @param {Window} win
 * @param {{ reload?: () => void }} [options] reload loads the page again with fresh files; main.js hands it in.
 */
export function bootstrap(win, { reload = () => win.location.reload() } = {}) {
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
    // 0139: ?trial=<name> tries things that are not placed in the real game yet (data/trial).
    const asked = params.get("trial");
    const trial = TRIAL_NAMES.includes(asked) ? asked : null;
    // A mistyped name plays the normal game, with its saves.
    if (asked !== null && trial === null) log.warn("app.trial.unknown", { trial: asked.slice(0, MAX_LOGGED_NAME) });
    const data = buildGameData({ trial });
    // 0093: ?route=full runs the full-content demo (main line plus optional content); anything else the main line.
    const autopilotRoute = params.get("route") === AUTOPILOT_ROUTE.FULL ? AUTOPILOT_ROUTE.FULL : AUTOPILOT_ROUTE.MAIN;
    log.info("app.autopilot.route", { route: autopilotRoute });
    // 0211: ?art=1 shows the pictures and plays the recordings that are still being made (game/asset/README.md).
    const artPreview = params.get("art") === "1";
    if (artPreview) log.info("app.art.preview");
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
      getPads: createPadReader(win, log),
      isActive,
      isTalking: () => getActiveDialogue(controller.getSnapshot().state, data) !== null,
      isFighting: () => getEncounterView(controller.getSnapshot().state, data)?.status === "active",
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
    const settings = createSettings(storage, createLogger("app/settings"));
    const saveKey = trial !== null ? getTrialStorageKey(trial) : artPreview ? ART_STORAGE_KEY : SAVE_STORAGE_KEY;
    const session = createGameSession({
      autopilotRoute,
      // The full-content demo link starts in autopilot mode; the start screen can change it.
      controlMode: autopilotRoute === AUTOPILOT_ROUTE.FULL ? CONTROL_MODE.AUTOPILOT : CONTROL_MODE.MANUAL,
      manualInput: combineInputs([keyboard, touch, gamepad, menu]),
      onEvents: (events) => page?.handleEvents(events),
      canRemind: () => isActive() && settings.get().puzzleReminder,
      data,
      logger: createLogger("app/controller"),
      saveStore: createSaveStore(storage, saveKey),
      now: () => new Date().toISOString(),
    });
    if (!session.ok) {
      showErrorScreen(root, UI_TEXT, session.error, reload);
      return;
    }
    controller = session.controller;
    page = startPage(win, root, data, controller, {
      reload,
      inputs: { keyboard, touch, menu, gamepad },
      slots: createSaveSlots({ storage, keyPrefix: saveKey, data, logger: createLogger("app/save-slots") }),
      settings,
      artPreview,
    }, log);
    keyboard.attach(win);
    win.addEventListener("blur", touch.clear);
    doc.addEventListener("visibilitychange", touch.clear);
    log.info("app.boot.completed", { version: GAME_VERSION });
  } catch (error) {
    log.error("app.boot.failed", { stage: "page" }, error);
    showErrorScreen(root, UI_TEXT, error, reload);
  }
}
