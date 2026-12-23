/**
 * @module main
 * Responsibility: page entry point; load the application only after this small entry module runs.
 * Owns state: none
 * Public API: startGame(win, loadBootstrap), reloadFresh(win)
 * Depends on: app/bootstrap (dynamic import only)
 *
 * Keeping bootstrap out of the static import graph lets this entry point report module
 * parse/link/fetch failures that would otherwise prevent the application from starting.
 * For the same reason reloadFresh lives here and is handed to the application: this file must import nothing.
 */

// A server that does not answer must not keep the player waiting for the reload.
const REFRESH_LIMIT_MS = 10000;

/**
 * Load the page again with the files of the server (D-014). An ordinary reload keeps using cached modules for
 * about ten minutes, so every program and style file this page loaded is fetched past the cache first, which
 * also replaces its cached copy. Reloads in any case, also when files cannot be fetched.
 * @returns {Promise<void>} Never rejects.
 */
export async function reloadFresh(win) {
  try {
    const files = new Set(win.performance.getEntriesByType("resource").map(({ name }) => name).filter((name) => isOwnFile(name, win.location.origin)));
    const refresh = async (file) => (await win.fetch(file, { cache: "reload" })).arrayBuffer();
    await Promise.race([
      Promise.allSettled([...files].map(refresh)),
      new Promise((resolve) => { win.setTimeout(resolve, REFRESH_LIMIT_MS); }),
    ]);
  } catch (error) {
    win.console?.warn?.("[WARN] app/startup reload.refresh.failed", error);
  }
  win.location.reload();
}

function isOwnFile(name, origin) {
  const url = new URL(name);
  return url.origin === origin && /\.(js|css)$/.test(url.pathname);
}

/**
 * Load and start the game. Until its modules are there, neither the logger nor data/ can be used: this file has its own
 * few words and writes to the console (standard 8.1, 11).
 * @param {Window} win
 * @param {() => Promise<object>} [loadBootstrap]
 * @returns {Promise<{ status: "started"|"failed" }>} Never rejects.
 */
export async function startGame(win, loadBootstrap = () => import("./app/bootstrap.js")) {
  try {
    const app = await loadBootstrap();
    if (typeof app.bootstrap !== "function") {
      throw new TypeError("Application entry does not export bootstrap(win).");
    }
    app.bootstrap(win, { reload: () => reloadFresh(win) });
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
  retry.addEventListener("click", () => {
    retry.disabled = true;
    retry.textContent = "正在取得新文件……";
    void reloadFresh(win);
  });

  panel.append(title, message, detail, retry);
  root.replaceChildren(panel);
}

if (typeof window !== "undefined") {
  void startGame(window);
}
