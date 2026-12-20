/**
 * @module ui/story-overlay
 * Responsibility: show the dialogue line in progress, and the stage result once the run's stage
 *   has moved on (e.g. "A01 流程完成，下一区域未实现"), over the bottom of the game view.
 * Owns state: the text currently shown (interface state only, never saved).
 * Public API: createStoryOverlay(host, data) -> { update(snapshot) }
 * Depends on: rules/queries
 *
 * Read-only: it reads the frozen snapshot through rules/queries and never changes game state.
 */
import { getActiveDialogue, getObjective, getStage } from "../rules/queries.js";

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

  /** @param {{ state: object }} snapshot */
  function update(snapshot) {
    const dialogue = getActiveDialogue(snapshot.state, data);
    let key = "";
    if (dialogue) {
      key = `d|${dialogue.eventId}|${dialogue.lineIndex}`;
      if (key !== shown) {
        speaker.textContent = dialogue.speaker;
        line.textContent = dialogue.text;
        counter.textContent = `${dialogue.lineIndex + 1}/${dialogue.lineCount}`;
      }
    } else if (getStage(snapshot.state) !== data.stages[0]) {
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
  }

  return Object.freeze({ update });
}
