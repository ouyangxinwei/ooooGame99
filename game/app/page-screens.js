/**
 * @module app/page-screens
 * Responsibility: the menus over the view (0170, UI design sections 4, 6 to 8): start menu, pause menu, map,
 *   saves, settings and the hints for a puzzle: which one is open, what stands in it, and the way back.
 * Owns state: the window opened over the start or pause menu, and whether closing the map goes on playing
 *   (interface state only, never saved).
 * Public API: createPageScreens(options) -> { render(), back(), toggleMap(), isOpen(), getDepth() }
 * Depends on: app/save-slots, app/settings, core/control-mode, core/run-status, render/map-layer, rules/commissions, rules/constants,
 *   rules/puzzle-hints, rules/queries, rules/world-map, ui/menu-window
 *
 * The start menu stands while no run is started and the pause menu while a run is paused; both follow the run
 * status, so no command has to open or close them.
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { RUN_STATUS } from "../core/run-status.js";
import { drawMap } from "../render/map-layer.js";
import { getOpenCommissions } from "../rules/commissions.js";
import { AUTOPILOT_ROUTE } from "../rules/constants.js";
import { getOpenHint } from "../rules/puzzle-hints.js";
import { getNextChapter, getObjective } from "../rules/queries.js";
import { getMapView } from "../rules/world-map.js";
import { createMenuWindow } from "../ui/menu-window.js";
import { VOLUME_STEP } from "./settings.js";

const SCREEN = Object.freeze({ MAIN: "main", PAUSE: "pause", MAP: "map", SAVES: "saves", SETTINGS: "settings", HINT: "hint", COMMISSIONS: "commissions" });

/**
 * @param {{ host: HTMLElement, data: object, controller: object, commands: object, slots: object,
 *   settings: { get(): object }, getDevice: () => string, getPixelRatio: () => number }} options
 *   commands are the page's guarded commands; the ones that lose something ask first.
 */
export function createPageScreens({ host, data, controller, commands, slots, settings, getDevice, getPixelRatio }) {
  const text = data.text.menus;
  const menuWindow = createMenuWindow(host);
  let opened = null;
  let resumeAfterMap = false;
  // The window the map was opened over.
  let underMap = null;
  let shown = null;
  // How many lines of a puzzle's hints were asked for: { runCount, id, lines }. Another run begins with one again.
  let asked = null;

  function current({ runStatus }) {
    if (runStatus === RUN_STATUS.NOT_STARTED) return opened ?? SCREEN.MAIN;
    if (runStatus === RUN_STATUS.PAUSED) return opened ?? SCREEN.PAUSE;
    return null;
  }

  /** Called after every command and whenever a window changes. */
  function render() {
    const snapshot = controller.getSnapshot();
    if (snapshot.runStatus === RUN_STATUS.RUNNING) opened = underMap = null;
    const screen = current(snapshot);
    if (screen === null) menuWindow.hide();
    else menuWindow.show(CONTENT[screen](snapshot), screen !== shown);
    shown = screen;
  }

  function open(screen) {
    opened = screen;
    render();
  }

  /** @returns {boolean} Whether a window over the start or pause menu was closed. */
  function back() {
    if (opened === null) return false;
    const goOn = opened === SCREEN.MAP && resumeAfterMap;
    opened = opened === SCREEN.MAP ? underMap : null;
    underMap = null;
    resumeAfterMap = false;
    if (goOn) commands.resume();
    else render();
    return true;
  }

  /** The map holds the game still while it is open, and goes back to what was there before. */
  function toggleMap() {
    if (opened === SCREEN.MAP) return void back();
    const { runStatus } = controller.getSnapshot();
    if (runStatus !== RUN_STATUS.RUNNING && runStatus !== RUN_STATUS.PAUSED) return undefined;
    resumeAfterMap = controller.pause();
    underMap = opened;
    commands.refresh();
    return open(SCREEN.MAP);
  }

  const one = (caption, run, disabled) => ({ buttons: [{ text: caption, run, disabled }] });
  const backRow = () => one(text.back, back);

  const CONTENT = {
    [SCREEN.MAIN]({ save, controlMode, autopilotRoute }) {
      const manual = controlMode === CONTROL_MODE.MANUAL;
      return {
        title: data.text.pageTitle,
        className: "menu-main",
        rows: [
          one(text.continue, commands.restoreSave, save === null),
          one(text.newGame, commands.start),
          one(text.load, () => open(SCREEN.SAVES)),
          one(text.settings, () => open(SCREEN.SETTINGS)),
          one(`${text.controlMode}：${data.text.controlMode[controlMode]}`, commands.toggleControlMode),
          { text: manual ? data.text.hints[getDevice()].keys : autopilotRoute === AUTOPILOT_ROUTE.FULL ? data.text.hints.autopilotFull : data.text.hints.autopilot, dim: true },
        ],
      };
    },
    [SCREEN.PAUSE]({ state, controlMode }) {
      const objective = getObjective(state, data);
      const chapter = getNextChapter(state, data);
      const hint = controlMode === CONTROL_MODE.MANUAL ? getOpenHint(state, data) : null;
      return {
        title: text.paused,
        rows: [
          ...(objective ? [{ text: `${data.text.hints.objective}：${objective.label}` }] : []),
          one(text.resume, commands.resume),
          ...(chapter ? [one(text.nextChapter.replace("{chapter}", text.chapters[chapter]), commands.goToNextChapter)] : []),
          ...(getOpenCommissions(state, data).length > 0 ? [one(text.commissions, () => open(SCREEN.COMMISSIONS))] : []),
          ...(hint ? [one(text.hint, () => open(SCREEN.HINT))] : []),
          one(text.map, toggleMap),
          one(text.saves, () => open(SCREEN.SAVES)),
          one(text.settings, () => open(SCREEN.SETTINGS)),
          one(text.restart, commands.restart),
          one(text.toMain, commands.returnToStart),
        ],
      };
    },
    [SCREEN.COMMISSIONS]({ state }) {
      const rows = getOpenCommissions(state, data).flatMap(({ name, from, step }) => [{ text: name }, { text: `${text.commissionStep}：${step}` }, { text: `${text.commissionFrom}：${from}`, dim: true }]);
      return { title: text.commissions, rows: [...rows, { text: text.commissionNote, dim: true }, backRow()] };
    },
    [SCREEN.HINT]({ state, runCount }) {
      const hint = getOpenHint(state, data);
      if (asked?.runCount !== runCount || asked.id !== hint.id) asked = { runCount, id: hint.id, lines: 1 };
      const { lines } = asked;
      const more = () => { asked = { ...asked, lines: lines + 1 }; render(); };
      return {
        title: text.hint,
        rows: [...hint.lines.slice(0, lines).map((line) => ({ text: line })), one(text.moreHint, more, lines >= hint.lines.length), backRow()],
      };
    },
    [SCREEN.MAP]({ state }) {
      const view = getMapView(state, data);
      const canvas = host.ownerDocument.createElement("canvas");
      canvas.className = "map-sheet";
      if (view) drawMap(canvas, view, state, data, getPixelRatio());
      const objective = getObjective(state, data);
      return {
        title: text.map,
        className: "menu-map",
        rows: [{ node: canvas }, ...(objective ? [{ text: `${data.text.hints.objective}：${objective.label}` }] : []), backRow()],
      };
    },
    [SCREEN.SAVES]({ save }) {
      return {
        title: text.saves,
        className: "menu-wide",
        rows: [
          { label: `${text.autoSlot}　${save ? describeSave(save) : text.emptySlot}`, buttons: [{ text: text.read, run: commands.restoreSave, disabled: save === null }] },
          ...slots.list().map((slot, index) => ({
            label: `${text.manualSlot} ${index + 1}　${slot === null ? text.emptySlot : slot.save ? describeSave(slot.save) : text.badSlot}`,
            buttons: [
              { text: text.read, run: () => commands.loadSlot(index), disabled: !slot?.save },
              { text: text.write, run: () => commands.writeSlot(index), disabled: save === null },
            ],
          })),
          { text: text.slotNote, dim: true },
          { buttons: [{ text: text.exportSave, run: commands.exportSave, disabled: save === null }, { text: text.importSave, run: commands.chooseImport }] },
          backRow(),
        ],
      };
    },
    [SCREEN.SETTINGS]() {
      const { sound, largeText, puzzleReminder } = settings.get();
      const change = commands.changeSettings;
      return {
        title: text.settings,
        className: "menu-wide",
        rows: [
          { label: text.sound, buttons: [{ text: text.on, run: () => change({ sound: true }), pressed: sound }, { text: text.off, run: () => change({ sound: false }), pressed: !sound }] },
          volumeRow("volume", VOLUME_STEP),
          volumeRow("effects", 0),
          volumeRow("ambience", 0),
          { label: text.textSize, buttons: [{ text: text.normal, run: () => change({ largeText: false }), pressed: !largeText }, { text: text.large, run: () => change({ largeText: true }), pressed: largeText }] },
          { label: text.puzzleReminder, buttons: [{ text: text.on, run: () => change({ puzzleReminder: true }), pressed: puzzleReminder }, { text: text.off, run: () => change({ puzzleReminder: false }), pressed: !puzzleReminder }] },
          { text: text.keysTitle },
          ...text.keyLists.map((line) => ({ text: line, dim: true })),
          backRow(),
        ],
      };
    },
  };

  function volumeRow(name, least) {
    const value = settings.get()[name];
    const step = (by) => () => commands.changeSettings({ [name]: Math.min(100, Math.max(least, value + by)) });
    return {
      label: `${text.volumes[name]} ${value}%`,
      buttons: [{ text: text.quieter, run: step(-VOLUME_STEP), disabled: value <= least }, { text: text.louder, run: step(VOLUME_STEP), disabled: value >= 100 }],
    };
  }

  /** Chapter, place and the player's local time. */
  function describeSave({ checkpointId, createdAt }) {
    const checkpoint = data.checkpoints[checkpointId];
    const time = new Date(createdAt);
    const pad = (value) => String(value).padStart(2, "0");
    const when = Number.isNaN(time.getTime()) ? "" : ` · ${time.getMonth() + 1}${text.saveTime.month}${time.getDate()}${text.saveTime.day} ${pad(time.getHours())}:${pad(time.getMinutes())}`;
    return `${text.chapters[checkpoint.chapterId] ?? checkpoint.chapterId} · ${checkpoint.name}${when}`;
  }

  /** 0 closed, 1 the start or pause menu or the map over the game, 2 a window over a menu, 3 the map over that. */
  function getDepth() {
    if (current(controller.getSnapshot()) === null) return 0;
    if (opened === null) return 1;
    if (opened !== SCREEN.MAP) return 2;
    return resumeAfterMap ? 1 : underMap === null ? 2 : 3;
  }

  return Object.freeze({ render, back, toggleMap, isOpen: () => current(controller.getSnapshot()) !== null, getDepth });
}
