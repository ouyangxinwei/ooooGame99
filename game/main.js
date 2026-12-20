/**
 * @module main
 * Responsibility: page entry point; only starts app/ (standard 2.3, 4.2).
 * Owns state: none.
 * Public API: none
 * Depends on: app/bootstrap
 */
import { bootstrap } from "./app/bootstrap.js";

bootstrap(window);
