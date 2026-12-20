/**
 * @module ui/game-shell
 * Responsibility: build the page structure: stage with canvas and control bar, and the debug panel host below.
 * Owns state: none.
 * Public API: createGameShell(root) -> { stage, canvas, controlsHost, noticeHost, storyHost, panelHost }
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
  stage.append(canvas, storyHost, controlsHost, noticeHost);
  const panelHost = doc.createElement("section");
  panelHost.className = "debug-panel";
  root.replaceChildren(stage, panelHost);
  return { stage, canvas, controlsHost, noticeHost, storyHost, panelHost };
}
