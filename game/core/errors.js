/**
 * @module core/errors
 * Responsibility: shared error types that separate recoverable problems from fatal ones.
 * Owns state: none.
 * Public API: RecoverableError, FatalError
 * Depends on: none
 */

/**
 * A problem the game can recover from (e.g. a rejected import); log WARN/INFO and continue.
 */
export class RecoverableError extends Error {
  /**
   * @param {string} message Technical description for logs.
   * @param {{ code?: string, context?: object }} [options]
   */
  constructor(message, { code = "recoverable", context = {} } = {}) {
    super(message);
    this.name = "RecoverableError";
    this.code = code;
    this.context = context;
  }
}

/**
 * A problem that makes continuing unsafe (startup failure, inconsistent state).
 * app/ logs ERROR, stops the loop and shows the error screen.
 */
export class FatalError extends Error {
  /**
   * @param {string} message Technical description for logs.
   * @param {{ code?: string, context?: object }} [options]
   */
  constructor(message, { code = "fatal", context = {} } = {}) {
    super(message);
    this.name = "FatalError";
    this.code = code;
    this.context = context;
  }
}
