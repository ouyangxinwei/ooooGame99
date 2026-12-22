/**
 * @module app/page-menus
 * Responsibility: opening and closing the bag and the shop (0136, 0139), one at a time, and turning their
 *   choices into intents.
 * Owns state: none (the panels know whether they are open).
 * Public API: createPageMenus({ shell, data, controller, menu, releaseInputs }) ->
 *   { isOpen(), toggleBag(), openShop(shopId), close(), update(snapshot) }
 * Depends on: core/control-mode, core/run-status, rules/intents, rules/queries, rules/shops, ui/bag-panel, ui/shop-panel
 *
 * The game goes on behind a menu: nothing can start a fight or a dialogue while the player stands still,
 * and choices are intents like any other, so they need running steps.
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { RUN_STATUS } from "../core/run-status.js";
import { createEquipIntent, createTradeIntent } from "../rules/intents.js";
import { getActiveDialogue, getEncounterView } from "../rules/queries.js";
import { getShopInReach } from "../rules/shops.js";
import { createBagPanel } from "../ui/bag-panel.js";
import { createConfirmDialog } from "../ui/confirm-dialog.js";
import { createShopPanel } from "../ui/shop-panel.js";

/**
 * @param {{ shell: object, data: object, controller: object, menu: object, releaseInputs: () => void }} options
 *   menu is input/menu-input; releaseInputs lets go of keys and fingers, so the player does not keep walking.
 */
export function createPageMenus({ shell, data, controller, menu, releaseInputs, onAnswered }) {
  const bag = createBagPanel(shell.bagHost, data, { onChoose: (slot, itemId) => menu.request(createEquipIntent(slot, itemId)), onClose: close });
  const shop = createShopPanel(shell.shopHost, data, { onTrade: (side, shopId, itemId) => menu.request(createTradeIntent(side, shopId, itemId)), onClose: close });
  const dialog = createConfirmDialog(shell.confirmHost, data.text.confirm);

  /**
   * Ask first, with the game standing still; "no" goes on exactly where it was.
   * @param {string} kind A question of data.text.confirm. @param {() => void} run
   */
  function confirm(kind, run) {
    const paused = controller.pause();
    dialog.ask(kind, { onYes: run, onNo: () => { if (paused) controller.resume(); releaseInputs(); onAnswered(); } });
    onAnswered();
  }

  const isOpen = () => bag.isOpen() || shop.isOpen();

  /** Not while a dialogue or a fight needs the player's answer. */
  function isAllowed({ state, runStatus }) {
    return runStatus === RUN_STATUS.RUNNING && !getActiveDialogue(state, data) && !["active", "failed"].includes(getEncounterView(state, data)?.status);
  }

  function close() {
    bag.setOpen(false);
    shop.close();
    releaseInputs();
  }

  /** @returns {boolean} Whether anything opened or closed. */
  function toggleBag() {
    const wasOpen = bag.isOpen();
    if (!wasOpen && !isAllowed(controller.getSnapshot())) return false;
    close();
    if (!wasOpen) bag.setOpen(true);
    return true;
  }

  function openShop(shopId) {
    if (controller.getSnapshot().controlMode !== CONTROL_MODE.MANUAL) return;
    close();
    shop.open(shopId);
  }

  function update(snapshot) {
    if (isOpen() && !isAllowed(snapshot)) close();
    const { state } = snapshot;
    if (shop.isOpen() && !getShopInReach({ story: state, world: state.world, player: state.player }, data)) close();
    bag.update(snapshot);
    shop.update(snapshot);
  }

  return Object.freeze({ confirm, dialog, isOpen, toggleBag, openShop, close, update });
}
