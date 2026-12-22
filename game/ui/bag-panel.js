/**
 * @module ui/bag-panel
 * Responsibility: the bag (0136): level, stats, weapon and equipment choices, and items.
 * Owns state: whether it is open and what was last drawn (interface state only, never saved).
 * Public API: createBagPanel(host, data, { onChoose(slot, itemId), onClose() }) ->
 *   { isOpen(), setOpen(open), update(snapshot) }
 * Depends on: core/control-mode, rules/player-build
 *
 * It only shows getBagView and reports choices; app/ turns them into intents. In an autopilot demo it can
 * be looked at, not changed.
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { getBagView } from "../rules/player-build.js";

/**
 * @param {HTMLElement} host Element inside the stage.
 * @param {object} data Frozen game data.
 * @param {{ onChoose: (slot: string, itemId: string|null) => void, onClose: () => void }} commands
 */
export function createBagPanel(host, data, { onChoose, onClose }) {
  const doc = host.ownerDocument;
  const text = data.text.bag;
  let open = false;
  let drawn = null;
  host.hidden = true;

  function element(tag, className, content) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function button(label, onClick) {
    const node = element("button", "", label);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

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
    draw(getBagView(state, data), controlMode === CONTROL_MODE.MANUAL);
  }

  function draw(view, canChange) {
    const focused = [...host.querySelectorAll("button")].indexOf(doc.activeElement);
    const head = element("div", "bag-head");
    head.append(element("strong", "", text.title), button(text.close, onClose));
    const next = view.nextLevelExp === null ? text.maxLevel : `${text.exp} ${view.exp} / ${view.nextLevelExp}`;
    const nodes = [head, element("div", "", `${text.level} ${view.level}　${next}`)];
    nodes.push(element("div", "bag-dim", Object.entries(view.stats).map(([key, value]) => `${text.stats[key]} ${value}`).join("　")));
    for (const { slot, options } of view.slots) {
      const row = element("div", "bag-row");
      row.append(element("span", "bag-slot", text.slots[slot] ?? slot));
      for (const { itemId, name, worn, changes } of options) {
        const choice = button(`${name ?? text.nothing}${describe(changes)}`, () => onChoose(slot, itemId));
        choice.disabled = !canChange;
        choice.setAttribute("aria-pressed", String(worn));
        row.append(choice);
      }
      nodes.push(row);
    }
    nodes.push(element("div", "bag-slot", text.items));
    for (const item of view.items) nodes.push(element("div", "", `${item.name} ×${item.count}　${item.description}`));
    if (view.items.length === 0) nodes.push(element("div", "bag-dim", text.empty));
    host.replaceChildren(...nodes);
    // Redrawing replaces the buttons; keyboard users keep their place.
    if (focused >= 0) host.querySelectorAll("button")[focused]?.focus();
  }

  function describe(changes) {
    const parts = Object.entries(changes).map(([key, amount]) => `${text.stats[key]} ${amount > 0 ? "+" : ""}${amount}`);
    return parts.length > 0 ? `（${parts.join("，")}）` : "";
  }

  return Object.freeze({ isOpen: () => open, setOpen, update });
}
