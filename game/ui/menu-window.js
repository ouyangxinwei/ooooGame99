/**
 * @module ui/menu-window
 * Responsibility: one window for the menus (0170, UI design sections 4, 6 to 8): title, lines, rows of buttons.
 *   app/page-screens decides what stands in it.
 * Owns state: none beyond the elements.
 * Public API: createMenuWindow(host) -> { show(content), hide() }, moveFocus(host, step)
 * Depends on: ui/panel-elements
 *
 * content: { title, className?, rows: row[] }; a row is a text line { text, dim? }, a list of buttons
 * { label?, buttons: { text, run, disabled?, pressed? }[] } or a ready element { node }.
 */
import { createPanelElements } from "./panel-elements.js";

/**
 * @param {HTMLElement} host Hidden until something is shown.
 */
export function createMenuWindow(host) {
  const { element, button, replace } = createPanelElements(host);
  host.hidden = true;
  host.setAttribute("role", "dialog");

  /** @param {boolean} [fresh] Another window than before: the first button takes the focus. */
  function show({ title, className = "", rows }, fresh = false) {
    host.className = `bag menu ${className}`;
    host.hidden = false;
    host.setAttribute("aria-label", title);
    replace([element("strong", "menu-title", title), ...rows.map(createRow)]);
    if (fresh) moveFocus(host, 0);
  }

  function createRow({ text, dim, label, buttons, node }) {
    if (node) return node;
    if (text !== undefined) return element("div", dim ? "bag-dim" : "", text);
    const row = element("div", "bag-row");
    if (label !== undefined) row.append(element("span", "menu-label", label));
    for (const { text: caption, run, disabled = false, pressed } of buttons) {
      const item = button(caption, run);
      item.disabled = disabled;
      if (pressed !== undefined) item.setAttribute("aria-pressed", String(pressed));
      row.append(item);
    }
    return row;
  }

  return Object.freeze({ show, hide: () => { host.hidden = true; } });
}

/** Put the focus on the next (1) or previous (-1) button that can be pressed, or on the first (0). */
export function moveFocus(host, step) {
  const buttons = [...host.querySelectorAll("button")].filter((item) => !item.disabled);
  if (buttons.length === 0) return;
  const at = buttons.indexOf(host.ownerDocument.activeElement);
  buttons[at < 0 || step === 0 ? 0 : (at + step + buttons.length) % buttons.length].focus();
}
