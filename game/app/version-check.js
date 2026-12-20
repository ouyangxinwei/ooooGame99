/**
 * @module app/version-check
 * Responsibility: detect a mix of cached old modules and new ones after a deployment (D-013).
 * Owns state: none.
 * Public API: parseVersionText(text), compareVersion(loadedVersion, serverText),
 *   checkServerVersion({ fetchFn, url, loadedVersion, logger }) -> Promise<{ status, serverVersion }>
 * Depends on: core/errors
 *
 * The only fetch allowed by the standard (14.4): read core/version.js from the server bypassing the
 * cache and compare it with the GAME_VERSION of the modules actually loaded.
 */
import { RecoverableError } from "../core/errors.js";

const VERSION_PATTERN = /GAME_VERSION\s*=\s*"([^"]+)"/;

/**
 * @param {string} text Source text of core/version.js.
 * @returns {string|null}
 */
export function parseVersionText(text) {
  const match = VERSION_PATTERN.exec(text);
  return match ? match[1] : null;
}

/**
 * @param {string} loadedVersion GAME_VERSION of the loaded modules.
 * @param {string} serverText Source text fetched from the server.
 * @returns {{ status: "ok"|"mismatch"|"unknown", serverVersion: string|null }}
 */
export function compareVersion(loadedVersion, serverText) {
  const serverVersion = parseVersionText(serverText);
  if (serverVersion === null) return { status: "unknown", serverVersion: null };
  return { status: serverVersion === loadedVersion ? "ok" : "mismatch", serverVersion };
}

/**
 * @param {{ fetchFn: Function, url: string, loadedVersion: string, logger: object }} options
 * @returns {Promise<{ status: "ok"|"mismatch"|"unknown", serverVersion: string|null }>} Never rejects.
 */
export async function checkServerVersion({ fetchFn, url, loadedVersion, logger }) {
  try {
    const response = await fetchFn(url, { cache: "no-store" });
    if (!response.ok) {
      throw new RecoverableError(`Version file request failed with HTTP ${response.status}`, {
        code: "version.fetch.failed",
      });
    }
    const result = compareVersion(loadedVersion, await response.text());
    if (result.status === "mismatch") {
      logger.warn("version.mismatch", { loadedVersion, serverVersion: result.serverVersion });
    } else if (result.status === "unknown") {
      logger.warn("version.check.failed", { loadedVersion, reason: "unparsable" });
    } else {
      logger.info("version.check.ok", { loadedVersion });
    }
    return result;
  } catch (error) {
    // Recoverable: the game runs normally; the panel shows the check as unfinished.
    logger.warn("version.check.failed", { loadedVersion, reason: "request" }, error);
    return { status: "unknown", serverVersion: null };
  }
}
