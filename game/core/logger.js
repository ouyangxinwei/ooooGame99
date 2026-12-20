/**
 * @module core/logger
 * Responsibility: structured logs kept in an in-memory ring buffer, optionally forwarded to an injected sink.
 * Owns state: the diagnostic ring buffer and logging configuration (never game state, never saved).
 * Public API: createLogger(moduleName), configureLogging({ level, now, sink, capacity }),
 *   getRecentLogs(n), exportLogs(), resetLogs()
 * Depends on: none
 *
 * No browser API is used here (standard 5.6, 8.1.2): app/ injects the clock and the console sink.
 * Without configuration (e.g. in Node tests) entries are buffered only and `time` is null.
 */

const LEVEL_ORDER = Object.freeze({ DEBUG: 10, INFO: 20, WARN: 30, ERROR: 40 });
const DEFAULT_CAPACITY = 500;

let config = defaultConfig();
let buffer = [];

function defaultConfig() {
  return { level: "INFO", now: null, sink: null, capacity: DEFAULT_CAPACITY };
}

/**
 * Configure the logger. Called only by app/ at startup (and by tests).
 * @param {{ level?: "DEBUG"|"INFO"|"WARN"|"ERROR", now?: () => string, sink?: (entry: object) => void, capacity?: number }} [options]
 * @throws {TypeError} On an unknown level or a non-positive capacity.
 */
export function configureLogging(options = {}) {
  const level = options.level ?? "INFO";
  if (!(level in LEVEL_ORDER)) {
    throw new TypeError(`Unknown log level: ${level}`);
  }
  const capacity = options.capacity ?? DEFAULT_CAPACITY;
  if (!Number.isInteger(capacity) || capacity <= 0) {
    throw new TypeError(`Log capacity must be a positive integer, got ${capacity}`);
  }
  config = { level, now: options.now ?? null, sink: options.sink ?? null, capacity };
  trimBuffer();
}

/**
 * @param {string} moduleName Same name as the module's @module tag, e.g. "app/controller".
 * @returns {{ debug: Function, info: Function, warn: Function, error: Function }}
 */
export function createLogger(moduleName) {
  return Object.freeze({
    debug: (event, context) => write("DEBUG", moduleName, event, context),
    info: (event, context) => write("INFO", moduleName, event, context),
    warn: (event, context, error) => write("WARN", moduleName, event, context, error),
    error: (event, context, error) => write("ERROR", moduleName, event, context, error),
  });
}

/**
 * Most recent entries, oldest first. Used by the debug panel.
 * @param {number} [count=20]
 * @returns {object[]} Frozen entries.
 */
export function getRecentLogs(count = 20) {
  return buffer.slice(-count);
}

/**
 * @returns {string} JSON text of the whole buffer, for diagnostics export.
 */
export function exportLogs() {
  return JSON.stringify(buffer);
}

/**
 * Clear the buffer and restore the default configuration. For test isolation only.
 */
export function resetLogs() {
  buffer = [];
  config = defaultConfig();
}

function write(level, moduleName, event, context, error) {
  const entry = {
    time: config.now ? config.now() : null,
    level,
    module: moduleName,
    event,
    context: Object.freeze({ ...(context ?? {}) }),
  };
  if (error !== undefined && error !== null) {
    entry.error = Object.freeze({
      message: String(error.message ?? error),
      stack: typeof error.stack === "string" ? error.stack : null,
    });
  }
  Object.freeze(entry);
  buffer.push(entry);
  trimBuffer();
  if (config.sink && LEVEL_ORDER[level] >= LEVEL_ORDER[config.level]) {
    config.sink(entry);
  }
}

function trimBuffer() {
  if (buffer.length > config.capacity) {
    buffer = buffer.slice(buffer.length - config.capacity);
  }
}
