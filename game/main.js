/**
 * @module main
 * Responsibility: page entry point; load the application only after this small entry module runs.
 * Owns state: none
 * Public API: startGame(win, loadBootstrap)
 * Depends on: app/bootstrap (dynamic import only)
 *
 * Keeping bootstrap out of the static import graph lets this entry point report module
 * parse/link/fetch failures that would otherwise prevent the application from starting.
 */

export async function startGame(win, loadBootstrap = () => import("./app/bootstrap.js")) {
  try {
    const app = await loadBootstrap();
    if (typeof app.bootstrap !== "function") {
      throw new TypeError("Application entry does not export bootstrap(win).");
    }
    app.bootstrap(win);
    return { status: "started" };
  } catch (error) {
    win.console?.error?.("[ERROR] app/startup module.load.failed", error);
    showStartupError(win, error);
    return { status: "failed" };
  }
}

function showStartupError(win, error) {
  const doc = win.document;
  const root = doc.getElementById("game-root") ?? doc.body;
  const panel = doc.createElement("section");
  panel.className = "error-screen startup-error";
  panel.setAttribute("role", "alert");

  const title = doc.createElement("h1");
  title.textContent = "游戏暂时无法启动";
  const message = doc.createElement("p");
  message.textContent = "游戏模块加载失败，可能是页面资源尚未同步。请重新加载页面；如果问题持续，请稍后再试。";
  const detail = doc.createElement("p");
  detail.className = "error-summary";
  detail.textContent = error?.message ? String(error.message) : "未知模块加载错误";

  const retry = doc.createElement("button");
  retry.type = "button";
  retry.textContent = "重新加载";
  retry.addEventListener("click", () => win.location.reload());

  panel.append(title, message, detail, retry);
  root.replaceChildren(panel);
}

if (typeof window !== "undefined") {
  void startGame(window);
}
