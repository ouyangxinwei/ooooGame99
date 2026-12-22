/**
 * @module app/session
 * Responsibility: validate data and create the controller, reporting startup failure instead of throwing.
 * Owns state: none.
 * Public API: createGameSession({ data, logger, saveStore?, now?, autopilotRoute?, controlMode?, manualInput?, onEvents?, canRemind? }) -> { ok: true, controller } | { ok: false, error }
 * Depends on: core/logger, rules/data-check, app/controller
 */
import { createLogger } from "../core/logger.js";
import { validateGameData } from "../rules/data-check.js";
import { createController } from "./controller.js";

/**
 * @param {{ data: object, logger: object, saveStore?: object|null, now?: () => string, autopilotRoute?: string,
 *   controlMode?: string, manualInput?: object, onEvents?: Function, canRemind?: Function }} options
 *   logger is the controller's logger; startup failures are logged under this module's own name. saveStore,
 *   now, autopilotRoute (0093), controlMode, manualInput (0040) and onEvents (0142) are passed to the controller unchanged.
 * @returns {{ ok: true, controller: object } | { ok: false, error: Error }}
 */
export function createGameSession({ data, logger, saveStore = null, now, autopilotRoute, controlMode, manualInput, onEvents, canRemind }) {
  try {
    validateGameData(data);
    const controller = createController({
      data,
      checkpointId: data.config.startCheckpointId,
      seed: data.config.defaultSeed,
      logger,
      saveStore,
      now,
      autopilotRoute,
      controlMode,
      manualInput,
      onEvents,
      canRemind,
    });
    return { ok: true, controller };
  } catch (error) {
    // Reported to the caller, which shows the error screen (standard 9.1).
    createLogger("app/session").error("app.boot.failed", { stage: "session" }, error);
    return { ok: false, error };
  }
}
