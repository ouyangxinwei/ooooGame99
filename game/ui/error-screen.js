/**
 * @module ui/error-screen
 * Responsibility: replace the game with a readable error screen after an unrecoverable error.
 * Owns state: none.
 * Public API: showErrorScreen(root, text, error)
 * Depends on: none
 */

/**
 * @param {HTMLElement} root
 * @param {{ errorScreen: { title: string, hint: string } }} text UI_TEXT.
 * @param {{ message?: string }|null} error Only its message is shown; details stay in the logs.
 */
export function showErrorScreen(root, text, error) {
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
  box.append(title, hint, summary);
  root.replaceChildren(box);
}
