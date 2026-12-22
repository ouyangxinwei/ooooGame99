/**
 * @module ui/story-overlay
 * Responsibility: show the dialogue or observation clue line in progress (observation clues styled
 *   apart from dialogue), and the result text once the run reaches a result stage (e.g. "A02 流程完成，
 *   下一区域未实现"), over the bottom of the game view.
 * Owns state: the text currently shown (interface state only, never saved).
 * Public API: createStoryOverlay(host, data) -> { update(snapshot, touch) }
 * Depends on: core/control-mode, rules/queries
 *
 * Read-only: it reads the frozen snapshot through rules/queries and never changes game state.
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { getActiveDialogue, getObjective, isResultStage } from "../rules/queries.js";

/**
 * @param {HTMLElement} host Element inside the stage.
 * @param {object} data Frozen game data.
 */
export function createStoryOverlay(host, data) {
  const doc = host.ownerDocument;
  const speaker = doc.createElement("div");
  speaker.className = "story-speaker";
  const line = doc.createElement("div");
  line.className = "story-line";
  const counter = doc.createElement("div");
  counter.className = "story-counter";
  host.append(speaker, line, counter);
  host.hidden = true;
  let shown = "";

  /**
   * @param {{ state: object, controlMode?: string }} snapshot
   * @param {boolean} [touch] Whether the player uses the touch screen.
   */
  function update(snapshot, touch = false) {
    const dialogue = getActiveDialogue(snapshot.state, data);
    let key = "";
    if (dialogue) {
      key = `d|${dialogue.style}|${dialogue.eventId}|${dialogue.lineIndex}|${touch}`;
      if (key !== shown) {
        speaker.textContent = dialogue.speaker;
        line.textContent = dialogue.text;
        const next = snapshot.controlMode === CONTROL_MODE.MANUAL ? ` · ${touch ? data.text.hints.touchAdvance : data.text.hints.advance}` : "";
        counter.textContent = `${dialogue.lineIndex + 1}/${dialogue.lineCount}${next}`;
      }
    } else if (isResultStage(snapshot.state, data)) {
      const objective = getObjective(snapshot.state, data);
      key = `s|${objective?.id}`;
      if (key !== shown) {
        speaker.textContent = "";
        line.textContent = objective?.label ?? "";
        counter.textContent = "";
      }
    }
    if (key === shown) return;
    shown = key;
    host.hidden = key === "";
    host.classList.toggle("story-result", key.startsWith("s|"));
    host.classList.toggle("story-observation", key.startsWith("d|observation|"));
  }

  return Object.freeze({ update });
}
