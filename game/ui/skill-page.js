/**
 * @module ui/skill-page
 * Responsibility: the skill page of the bag (0152): points, the paths, learning, and the skill taken into fights.
 * Owns state: none.
 * Public API: createSkillPage({ element, button }, text, { onChange(action, id) }) -> { draw(view, canChange) -> nodes }
 * Depends on: rules/skill-tree
 */
import { SKILL_TREE_ACTION } from "../rules/skill-tree.js";

/** @param {object} text data.text.bag.skills. */
export function createSkillPage({ element, button }, text, { onChange }) {
  /** @param {object} view getSkillTreeView result. */
  function draw(view, canChange) {
    const nodes = [element("div", "", `${text.points} ${view.points}${view.next ? `　${text.next.replace("{exp}", view.next.exp).replace("{level}", view.next.level)}` : ""}`)];
    for (const path of view.paths) {
      nodes.push(element("div", "bag-slot", path.name));
      for (const entry of path.entries) nodes.push(drawEntry(entry, canChange));
    }
    const reset = button(text.reset, () => onChange(SKILL_TREE_ACTION.RESET, null), "reset");
    reset.disabled = !canChange || view.learnedCount === 0;
    const row = element("div", "bag-row");
    row.append(reset, element("span", "bag-dim", text.hint));
    nodes.push(row);
    return nodes;
  }

  function drawEntry(entry, canChange) {
    const row = element("div", "bag-row");
    const cost = entry.staminaCost === null ? "" : `（${text.stamina} ${entry.staminaCost}）`;
    if (!entry.learned) {
      const learn = button(`${text.learn} ${entry.name}${cost}`, () => onChange(SKILL_TREE_ACTION.LEARN, entry.id), entry.id);
      learn.disabled = !canChange || entry.problem !== null;
      row.append(learn);
    } else if (entry.isSkill) {
      const carry = button(`${entry.carried ? text.carried : text.carry} ${entry.name}${cost}`, () => { if (!entry.carried) onChange(SKILL_TREE_ACTION.CARRY, entry.id); }, entry.id);
      carry.disabled = !canChange;
      carry.setAttribute("aria-pressed", String(entry.carried));
      row.append(carry);
    } else row.append(element("span", "", `${text.learned} ${entry.name}`));
    const why = entry.problem === "order" ? `　${text.order}` : "";
    row.append(element("span", "bag-dim", `${entry.description}${why}`));
    return row;
  }

  return Object.freeze({ draw });
}
