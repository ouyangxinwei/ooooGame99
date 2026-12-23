/**
 * @module ui/story-overlay
 * Responsibility: show the dialogue or observation clue line in progress (observation clues styled
 *   apart from dialogue), and the result text once the run reaches a result stage (e.g. "A02 流程完成，
 *   下一区域未实现"), with the button into the next chapter (0186), over the bottom of the game view.
 * Owns state: the text currently shown (interface state only, never saved).
 * Public API: createStoryOverlay(host, data, { onNextChapter }?) -> { update(snapshot, device) }
 * Depends on: core/control-mode, rules/queries
 *
 * Read-only: it reads the frozen snapshot through rules/queries and never changes game state.
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { getActiveDialogue, getInteractionPrompt, getObjective, getNextChapter, isResultStage } from "../rules/queries.js";
import { describePrompt } from "./control-hints.js";

/**
 * @param {HTMLElement} host Element inside the stage.
 * @param {object} data Frozen game data.
 * @param {{ onNextChapter?: () => void }} [actions]
 */
export function createStoryOverlay(host, data, { onNextChapter = () => {} } = {}) {
  const doc = host.ownerDocument;
  const speaker = doc.createElement("div");
  speaker.className = "story-speaker";
  const line = doc.createElement("div");
  line.className = "story-line";
  const counter = doc.createElement("div");
  counter.className = "story-counter";
  const next = doc.createElement("button");
  next.type = "button";
  next.className = "story-next";
  next.hidden = true;
  next.addEventListener("click", onNextChapter);
  host.append(speaker, line, counter, next);
  host.hidden = true;
  let shown = "";

  /**
   * @param {{ state: object, controlMode?: string }} snapshot
   * @param {string} [device] keyboard, touch or gamepad: the control to name.
   */
  function update(snapshot, device = "keyboard") {
    const dialogue = getActiveDialogue(snapshot.state, data);
    let key = "";
    if (dialogue) {
      key = `d|${dialogue.style}|${dialogue.eventId}|${dialogue.lineIndex}|${device}`;
      if (key !== shown) {
        speaker.textContent = dialogue.speaker;
        line.textContent = dialogue.text;
        const next = snapshot.controlMode === CONTROL_MODE.MANUAL ? ` · ${data.text.hints[device].advance}` : "";
        counter.textContent = `${dialogue.lineIndex + 1}/${dialogue.lineCount}${next}`;
      }
    } else if (isResultStage(snapshot.state, data)) {
      const objective = getObjective(snapshot.state, data);
      const chapter = getNextChapter(snapshot.state, data);
      // The box stands where the hint line would be, so it says what can still be done there (0201).
      const names = data.text.hints[device];
      const prompt = snapshot.controlMode === CONTROL_MODE.MANUAL ? getInteractionPrompt(snapshot.state, data) : null;
      const hint = prompt ? describePrompt(prompt, names, data.text.hints) : "";
      key = `s|${objective?.id}|${chapter}|${hint}`;
      if (key !== shown) {
        speaker.textContent = "";
        line.textContent = objective?.label ?? "";
        counter.textContent = hint;
        next.textContent = chapter ? data.text.menus.nextChapter.replace("{chapter}", data.text.menus.chapters[chapter]) : "";
      }
    }
    if (key === shown) return;
    shown = key;
    next.hidden = !key.startsWith("s|") || next.textContent === "";
    host.hidden = key === "";
    host.classList.toggle("story-result", key.startsWith("s|"));
    host.classList.toggle("story-observation", key.startsWith("d|observation|"));
  }

  return Object.freeze({ update });
}
