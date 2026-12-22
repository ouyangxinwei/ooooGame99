/**
 * @module ui/shop-panel
 * Responsibility: the shop window (0139): buy and sell one piece at a time.
 * Owns state: which shop is open and what was last drawn (interface state only, never saved).
 * Public API: createShopPanel(host, data, { onTrade(side, shopId, itemId), onClose() }) ->
 *   { isOpen(), open(shopId), close(), update(snapshot) }
 * Depends on: rules/shops, ui/panel-elements
 */
import { getShopView } from "../rules/shops.js";
import { createPanelElements } from "./panel-elements.js";

/**
 * @param {HTMLElement} host Element inside the stage.
 * @param {object} data Frozen game data.
 * @param {{ onTrade: (side: string, shopId: string, itemId: string) => void, onClose: () => void }} commands
 */
export function createShopPanel(host, data, { onTrade, onClose }) {
  const { element, button, header, replace } = createPanelElements(host);
  const text = data.text.shop;
  let shopId = null;
  let drawnPlayer = null;
  host.hidden = true;

  function setShop(id) {
    shopId = id;
    drawnPlayer = null;
    host.hidden = id === null;
  }

  /** Drawn again only when the player's things change. */
  function update({ state }) {
    const { build, items } = state.player;
    if (shopId === null || (drawnPlayer?.build === build && drawnPlayer.items === items)) return;
    drawnPlayer = { build, items };
    const view = getShopView(state, shopId, data);
    replace([
      header(view.name, text.close, onClose),
      element("div", "", `${view.coinName} ${view.coins}`),
      ...view.buy.map((item) => row("buy", item, view.coinName)),
      ...(view.sell.length > 0 ? view.sell.map((item) => row("sell", item, view.coinName)) : [element("div", "bag-dim", text.nothingToSell)]),
    ]);
  }

  function row(side, { itemId, name, description, price, owned, reason }, coinName) {
    const node = element("div", "bag-row");
    const trade = button(`${text[side]} ${name}（${price} ${coinName}）`, () => onTrade(side, shopId, itemId));
    trade.disabled = reason !== null;
    node.append(trade, element("span", "bag-dim", `${text.owned} ${owned}　${description}`));
    if (reason) node.append(element("span", "bag-reason", text.reasons[reason] ?? reason));
    return node;
  }

  return Object.freeze({ isOpen: () => shopId !== null, open: (id) => setShop(id), close: () => setShop(null), update });
}
