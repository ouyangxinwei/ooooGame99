/**
 * @module ui/game-shell
 * Responsibility: build the page structure: control bar on its own row, stage with canvas below it (0092: the
 *   buttons never cover the picture), and the debug panel host at the bottom.
 * Owns state: none.
 * Public API: createGameShell(root) -> { stage, canvas, controlsHost, noticeHost, storyHost, hintHost, touchHost, turnHost, bagHost, shopHost, panelHost }
 * Depends on: none
 */

/**
 * @param {HTMLElement} root Empty container from index.html.
 */
export function createGameShell(root) {
  const doc = root.ownerDocument;
  const stage = doc.createElement("div");
  stage.className = "stage";
  const canvas = doc.createElement("canvas");
  const controlsHost = doc.createElement("div");
  controlsHost.className = "controls";
  const noticeHost = doc.createElement("div");
  noticeHost.className = "notice";
  noticeHost.setAttribute("role", "status");
  const storyHost = doc.createElement("div");
  storyHost.className = "story";
  storyHost.setAttribute("aria-live", "polite");
  const hintHost = doc.createElement("div");
  hintHost.className = "hints";
  hintHost.hidden = true;
  const touchHost = doc.createElement("div");
  touchHost.className = "touch-layer";
  touchHost.hidden = true;
  // In the flow below the picture, and under the story and the windows.
  const turnHost = doc.createElement("div");
  turnHost.className = "turn-note";
  const bagHost = doc.createElement("div");
  bagHost.className = "bag";
  bagHost.hidden = true;
  const shopHost = doc.createElement("div");
  shopHost.className = "bag";
  shopHost.hidden = true;
  const saveNoteHost = doc.createElement("div");
  saveNoteHost.className = "save-note";
  saveNoteHost.setAttribute("role", "status");
  const versionHost = doc.createElement("div");
  versionHost.className = "notice notice-warn version-note";
  const confirmHost = doc.createElement("div");
  confirmHost.className = "bag confirm";
  const menuHost = doc.createElement("div");
  stage.append(canvas, touchHost, turnHost, hintHost, storyHost, bagHost, shopHost, menuHost, saveNoteHost, noticeHost, versionHost, confirmHost);
  const panelHost = doc.createElement("section");
  panelHost.className = "debug-panel";
  root.replaceChildren(controlsHost, stage, panelHost);
  return { stage, canvas, controlsHost, noticeHost, storyHost, hintHost, touchHost, turnHost, bagHost, shopHost, menuHost, saveNoteHost, versionHost, confirmHost, panelHost };
}
