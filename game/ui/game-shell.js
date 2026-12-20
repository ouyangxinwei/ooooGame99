/**
 * @module ui/game-shell
 * Responsibility: build the page structure: stage with canvas and control bar, and the debug panel host below.
 * Owns state: none.
 * Public API: createGameShell(root) -> { stage, canvas, controlsHost, panelHost }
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
  stage.append(canvas, controlsHost);
  const panelHost = doc.createElement("section");
  panelHost.className = "debug-panel";
  root.replaceChildren(stage, panelHost);
  return { stage, canvas, controlsHost, panelHost };
}
