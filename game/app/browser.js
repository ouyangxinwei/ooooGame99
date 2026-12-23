/**
 * @module app/browser
 * Responsibility: small helpers around browser features that may be missing or refused (0174, taken out of
 *   app/bootstrap without a change).
 * Owns state: none.
 * Public API: isTouchDevice(win), createPadReader(win, log), localStorageOrNull(win, log), downloadText(win, fileName, text),
 *   consoleSink(output)
 * Depends on: none
 */

/** A phone or tablet: touch controls from the start, and no debug panel taking the small screen. */
export function isTouchDevice(win) {
  return win.matchMedia?.("(pointer: coarse)").matches === true;
}

/**
 * A page inside another site may be refused the gamepads; the other controls go on working.
 * @returns {() => ArrayLike<Gamepad|null>} Asked every frame, so a refusal is logged only once.
 */
export function createPadReader(win, log) {
  let refused = false;
  return () => {
    try {
      return win.navigator.getGamepads?.() ?? [];
    } catch (error) {
      if (!refused) log.warn("input.gamepads.refused", {}, error);
      refused = true;
      return [];
    }
  };
}

/** localStorage may be missing or throw (privacy modes); the game then keeps session-only saves. */
export function localStorageOrNull(win, log) {
  try {
    return win.localStorage ?? null;
  } catch (error) {
    log.warn("save.storage.unavailable", { message: String(error?.message ?? error) });
    return null;
  }
}

/**
 * Let the browser save a text as a file.
 * @param {Window} win
 * @param {string} fileName
 * @param {string} text
 */
export function downloadText(win, fileName, text) {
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

/**
 * @param {Console} output
 * @returns {(entry: object) => void} The output of core/logger: each entry by the console method of its level.
 */
export function consoleSink(output) {
  return (entry) => {
    const method = entry.level === "ERROR" ? "error" : entry.level === "WARN" ? "warn" : entry.level === "DEBUG" ? "debug" : "info";
    output[method](`[${entry.level}] ${entry.module} ${entry.event}`, entry.context, entry.error ?? "");
  };
}
