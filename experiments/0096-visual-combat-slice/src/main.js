/**
 * @module main
 * Responsibility: start the 0096 slice app and report a boot failure.
 * Owns state: none.
 * Public API: none (entry script)
 * Depends on: app/slice-app
 */
import { startSliceApp } from "./app/slice-app.js";

startSliceApp({ document, window })
  .then((app) => {
    // Exposed for manual browser verification only (read snapshot, switch quality); not a game API.
    window.__slice0096 = app;
  })
  .catch((error) => {
    const status = document.querySelector("[data-hud=status]");
    if (status) status.textContent = "原型启动失败，请查看控制台日志。";
    throw error;
  });
