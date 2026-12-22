/**
 * @module ui/error-screen
 * Responsibility: replace the game with a readable error screen after an unrecoverable error.
 * Owns state: none.
 * Public API: showErrorScreen(root, text, error, onReload)
 * Depends on: none
 */

/**
 * @param {HTMLElement} root
 * @param {{ errorScreen: { title: string, hint: string, reload: string, working: string } }} text UI_TEXT.
 * @param {{ message?: string }|null} error Only its message is shown; details stay in the logs.
 * @param {() => void} onReload Loads the page again with fresh files (0094).
 */
export function showErrorScreen(root, text, error, onReload) {
  const doc = root.ownerDocument;
  const box = doc.createElement("div");
  box.className = "error-screen";
  box.setAttribute("role", "alert");
  const title = doc.createElement("h1");
  title.textContent = text.errorScreen.title;
  const hint = doc.createElement("p");
  hint.textContent = text.errorScreen.hint;
  const summary = doc.createElement("p");
  summary.className = "error-summary";
  summary.textContent = error?.message ?? "";
  const retry = doc.createElement("button");
  retry.type = "button";
  retry.textContent = text.errorScreen.reload;
  retry.addEventListener("click", () => {
    retry.disabled = true;
    retry.textContent = text.errorScreen.working;
    onReload();
  });
  box.append(title, hint, summary, retry);
  root.replaceChildren(box);
}
