/**
 * @module ui/debug-panel
 * Responsibility: show the live debug information required by MPG plan 3.3, below the game view.
 * Owns state: visibility and refresh timer (interface state only, never saved).
 * Public API: createDebugPanel(host, { getSnapshot, getRecentLogs, data, onError, refreshMs }) ->
 *   { setVisible(visible), isVisible(), refresh(), dispose() }
 * Depends on: core/control-mode, core/version, rules/constants, rules/queries
 *
 * Read-only: it reads frozen snapshots and recent logs and never changes game state or writes
 * business logs (standard 8.7). It refreshes at most every refreshMs (default 200 ms, i.e. 5 Hz).
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { GAME_VERSION } from "../core/version.js";
import { RULE_EVENT } from "../rules/constants.js";
import {
  getArea,
  getAutopilot,
  getAutopilotStep,
  getCurrentTarget,
  getEncounterView,
  getObjective,
  getPlayer,
  getQuestList,
} from "../rules/queries.js";

const ROWS = [
  "area",
  "position",
  "behavior",
  "target",
  "autoMode",
  "quest",
  "encounter",
  "save",
  "system",
  "lastIssue",
  "recentEvents",
];
const RECENT_EVENT_COUNT = 5;
const ISSUE_SEARCH_COUNT = 500;
const RULE_EVENT_TYPES = new Set(Object.values(RULE_EVENT));

/**
 * @param {HTMLElement} host
 * @param {{ getSnapshot: Function, getRecentLogs: Function, data: object, onError: (error: Error) => void,
 *   refreshMs?: number }} options onError receives any error thrown while refreshing; the timer is stopped first.
 */
export function createDebugPanel(host, { getSnapshot, getRecentLogs, data, onError, refreshMs = 200 }) {
  const doc = host.ownerDocument;
  const text = data.text;
  const values = {};
  const grid = doc.createElement("div");
  grid.className = "debug-grid";
  for (const key of ROWS) {
    const row = doc.createElement("div");
    row.className = key === "recentEvents" ? "debug-row debug-row-wide" : "debug-row";
    const label = doc.createElement("span");
    label.className = "debug-label";
    label.textContent = text.panel[key];
    const value = doc.createElement("span");
    value.className = "debug-value";
    row.append(label, value);
    grid.append(row);
    values[key] = value;
  }
  host.replaceChildren(grid);
  let timer = null;

  function refresh() {
    try {
      render();
    } catch (error) {
      dispose();
      onError(error);
    }
  }

  function render() {
    const snapshot = getSnapshot();
    const { state, runStatus, versionStatus } = snapshot;
    const area = getArea(state, data);
    const player = getPlayer(state);
    const autopilot = getAutopilot(state);
    // A keyboard run does not follow the autopilot: its target, phase and step mean nothing there.
    const manual = snapshot.controlMode === CONTROL_MODE.MANUAL;
    const target = manual ? null : getCurrentTarget(state, data);
    const logs = getRecentLogs(ISSUE_SEARCH_COUNT);

    values.area.textContent = area ? `${area.name}（${area.id}）` : text.panel.none;
    values.position.textContent = `${player.x.toFixed(1)}, ${player.y.toFixed(1)} · ${text.facing[player.facing] ?? player.facing}`;
    values.behavior.textContent = `${player.moving ? text.behavior.moving : text.behavior.still}${manual ? "" : ` · ${text.autopilotPhase[autopilot.phase]}`}`;
    const objective = getObjective(state, data);
    const objectiveText = objective ? `${text.panel.objective}：${objective.label}` : "";
    values.target.textContent = manual ? objectiveText || text.panel.none : `${objectiveText ? `${objectiveText} · ` : ""}${describeTarget(target)}`;
    const mode = manual
      ? `${text.controlMode.manual} · ${text.runStatus[runStatus]}`
      : `${text.controlMode.autopilot} · ${describeAutoMode(runStatus, autopilot, getAutopilotStep(state, data))}`;
    values.autoMode.textContent = !manual && snapshot.autopilotRoute === "full" ? `${text.panel.fullRoute} · ${mode}` : mode;
    const quests = getQuestList(state, data);
    values.quest.textContent =
      quests.length > 0
        ? quests.map((q) => `${q.name}（${q.id}）${text.questStatus[q.status] ?? q.status}`).join("；")
        : text.panel.none;
    values.encounter.textContent = describeEncounter(getEncounterView(state, data));
    values.encounter.classList.toggle("debug-warn", snapshot.restartPending === true);
    values.save.textContent = describeSave(snapshot.save);
    values.save.classList.toggle("debug-warn", snapshot.save?.persisted === false);
    values.system.textContent = `${text.panel.version} ${GAME_VERSION} · ${text.versionStatus[versionStatus.status]}`;
    values.system.classList.toggle("debug-warn", versionStatus.status === "mismatch");
    const issue = findLast(logs, (entry) => entry.level === "WARN" || entry.level === "ERROR");
    values.lastIssue.textContent = issue ? formatEntry(issue) : text.panel.none;
    values.lastIssue.classList.toggle("debug-warn", Boolean(issue));
    // Only events returned by rules (MPG 3.3 "recent events"), never run-control or system logs.
    const recent = logs
      .filter((entry) => entry.level !== "DEBUG" && RULE_EVENT_TYPES.has(entry.event))
      .slice(-RECENT_EVENT_COUNT)
      .reverse();
    values.recentEvents.textContent = recent.length > 0 ? recent.map(formatEntry).join("  |  ") : text.panel.none;
  }

  function describeTarget(target) {
    if (!target) return text.panel.none;
    const point = `(${target.x}, ${target.y})`;
    const kind = text.interactableKind[target.kind];
    const label = kind ? `${kind}·${target.label}` : target.label;
    if (target.arrived) return `${label}${text.panel.arrivedSuffix} ${point}`;
    if (target.isFinal) return `${label} ${point}`;
    return `${text.panel.waypoint} ${target.index + 1}/${target.count} ${point}`;
  }

  function describeEncounter(view) {
    if (!view) return text.panel.none;
    const parts = [text.combat.encounterStatus[view.status] ?? view.status];
    for (const enemy of view.status === "idle" ? [] : view.enemies) {
      parts.push(`${text.panel.enemy} ${text.combat.enemyPhase[enemy.phase] ?? enemy.phase} ${enemy.hp}/${enemy.maxHp}`);
    }
    if (view.player) {
      const attack = text.combat.attackPhase[view.player.attackPhase];
      parts.push(`${text.panel.playerHp} ${view.player.hp}/${view.player.maxHp}${attack ? ` · ${attack}` : ""}`);
    }
    return parts.join(" · ");
  }

  function describeSave(save) {
    if (!save) return text.panel.none;
    const where = save.persisted ? text.panel.savePersisted : text.panel.saveSessionOnly;
    return `${save.checkpointId} · ${save.createdAt} · v${save.schemaVersion} · ${where}`;
  }

  function describeAutoMode(runStatus, autopilot, step) {
    const kind = text.stepKind[step.kind] ?? step.kind ?? "";
    const base = `${text.runStatus[runStatus]} · ${text.autopilotPhase[autopilot.phase] ?? autopilot.phase} · ${text.panel.step} ${step.index + 1}/${step.count}：${kind}`;
    if (autopilot.stuckReason) {
      const [code, ...rest] = autopilot.stuckReason.split(":");
      const detail = rest.join(":");
      return `${base} · ${text.panel.stuckReason}: ${text.stuckReasons[code] ?? code}${detail ? `（${detail}）` : ""}`;
    }
    return base;
  }

  /** @param {boolean} visible */
  function setVisible(visible) {
    host.hidden = !visible;
    if (visible) {
      if (timer === null) timer = setInterval(refresh, refreshMs);
      refresh();
    } else {
      dispose();
    }
  }

  /** Stop refreshing (when hidden, or when the page is replaced by the error screen). */
  function dispose() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  setVisible(true);
  return Object.freeze({ setVisible, isVisible: () => !host.hidden, refresh, dispose });
}

function formatEntry(entry) {
  const time = typeof entry.time === "string" ? `${entry.time.slice(11, 19)} ` : "";
  const area = entry.context?.areaId ? ` ${entry.context.areaId}` : "";
  const change = (entry.context?.to ?? "") !== "" ? ` ${entry.context.from}→${entry.context.to}` : "";
  return `${time}${entry.event}${change}${area}`;
}

function findLast(items, predicate) {
  for (let i = items.length - 1; i >= 0; i -= 1) {
    if (predicate(items[i])) return items[i];
  }
  return null;
}
