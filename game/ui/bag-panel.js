/**
 * @module ui/bag-panel
 * Responsibility: the bag (0136): level, stats, weapon and equipment choices, weapon upgrades and items, and
 *   the skill page (0152).
 * Owns state: whether it is open, which page it shows and what was last drawn (interface state only, never saved).
 * Public API: createBagPanel(host, data, { onChoose(slot, itemId), onUpgrade(weaponId), onSkills(action, id), onClose() }) ->
 *   { isOpen(), setOpen(open), update(snapshot) }
 * Depends on: core/control-mode, rules/player-build, rules/skill-tree, ui/panel-elements, ui/skill-page
 *
 * It only shows getBagView and reports choices; app/ turns them into intents. In an autopilot demo it can
 * be looked at, not changed.
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { getBagView } from "../rules/player-build.js";
import { getSkillTreeView } from "../rules/skill-tree.js";
import { createPanelElements } from "./panel-elements.js";
import { createSkillPage } from "./skill-page.js";

/**
 * @param {HTMLElement} host Element inside the stage.
 * @param {object} data Frozen game data.
 * @param {{ onChoose: (slot: string, itemId: string|null) => void, onUpgrade: (weaponId: string) => void,
 *   onSkills: (action: string, id: string|null) => void, onClose: () => void }} commands
 */
export function createBagPanel(host, data, { onChoose, onUpgrade, onSkills, onClose }) {
  const elements = createPanelElements(host);
  const { element, button, header, replace } = elements;
  const text = data.text.bag;
  const skillPage = createSkillPage(elements, text.skills, { onChange: onSkills });
  let page = "things";
  let open = false;
  let drawn = null;
  host.hidden = true;

  function setOpen(value) {
    open = value;
    host.hidden = !value;
    drawn = null;
  }

  /** @param {{ state: object, controlMode: string }} snapshot Drawn again only when the player's things change. */
  function update({ state, controlMode }) {
    const { build, items } = state.player;
    if (!open || (drawn?.build === build && drawn.items === items)) return;
    drawn = { build, items };
    const canChange = controlMode === CONTROL_MODE.MANUAL;
    const top = [header(text.title, text.close, onClose), drawPages()];
    if (!canChange) top.push(element("div", "bag-dim", text.locked));
    replace([...top, ...(page === "skills" ? skillPage.draw(getSkillTreeView(state.player, data), canChange) : drawThings(getBagView(state, data), canChange))]);
  }

  function drawPages() {
    const row = element("div", "bag-row");
    for (const [id, name] of Object.entries(text.pages)) {
      const choice = button(name, () => {
        page = id;
        drawn = null;
      }, page === id ? "home" : id);
      choice.setAttribute("aria-pressed", String(page === id));
      row.append(choice);
    }
    return row;
  }

  function drawThings(view, canChange) {
    const next = view.nextLevelExp === null ? text.maxLevel : `${text.exp} ${view.exp} / ${view.nextLevelExp}`;
    const nodes = [element("div", "", `${text.level} ${view.level}　${next}`)];
    nodes.push(element("div", "bag-dim", Object.entries(view.stats).filter(([, value]) => value !== 0).map(([key, value]) => `${text.stats[key]} ${value}${text.units[key] ?? ""}`).join("　")));
    for (const { slot, options } of view.slots) {
      const row = element("div", "bag-row");
      row.append(element("span", "bag-slot", text.slots[slot] ?? slot));
      for (const { itemId, name, worn, changes } of options) {
        const choice = button(`${worn ? `${text.worn} ` : ""}${name ?? text.nothing}${describe(changes)}`, () => onChoose(slot, itemId));
        choice.disabled = !canChange;
        choice.setAttribute("aria-pressed", String(worn));
        row.append(choice);
      }
      nodes.push(row);
    }
    nodes.push(element("div", "bag-slot", text.upgrades.title));
    for (const weapon of view.weapons) nodes.push(drawUpgrade(weapon, canChange));
    nodes.push(element("div", "bag-slot", text.items));
    for (const item of view.items) nodes.push(element("div", "", `${item.name} ×${item.count}　${item.description}`));
    if (view.items.length === 0) nodes.push(element("div", "bag-dim", text.empty));
    return nodes;
  }

  /** One owned weapon: its level, what the next one brings, its price and what is missing. */
  function drawUpgrade({ weaponId, name, level, next }, canChange) {
    const row = element("div", "bag-row");
    const words = text.upgrades;
    row.append(element("span", "", `${name}　${words.level} ${level}${next ? "" : `　${words.highest}`}`));
    if (!next) return row;
    const missing = next.cost.filter((item) => item.missing > 0);
    const price = next.cost.map((item) => `${item.name} ${item.count}`).join("、");
    const upgrade = button(`${words.button}${describe(next.modifiers)}`, () => onUpgrade(weaponId));
    upgrade.disabled = !canChange || missing.length > 0;
    row.append(upgrade, element("span", "bag-dim", `${words.needs} ${price}${missing.length > 0 ? `；${words.missing} ${missing.map((item) => `${item.name} ${item.missing}`).join("、")}` : ""}`));
    return row;
  }

  function describe(changes) {
    const parts = Object.entries(changes).map(([key, amount]) => `${text.stats[key]} ${amount > 0 ? "+" : ""}${amount}`);
    return parts.length > 0 ? `（${parts.join("，")}）` : "";
  }

  return Object.freeze({ isOpen: () => open, setOpen, update });
}
