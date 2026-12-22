/**
 * @module ui/notice-banner
 * Responsibility: show the latest player-visible notice from the snapshot for a few seconds.
 * Owns state: last shown notice id and the hide timer (interface state only).
 * Public API: createNoticeBanner(host, text, { durationMs }) -> { show(notice, touch), dispose() }
 * Depends on: none
 */

/**
 * @param {HTMLElement} host Element inside the stage, above the canvas.
 * @param {object} text UI_TEXT.
 * @param {{ durationMs?: number }} [options]
 */
export function createNoticeBanner(host, text, { durationMs = 5000 } = {}) {
  let shownId = 0;
  let timer = null;
  host.hidden = true;

  /** @param {{ id: number, kind: string, code: string|null, message?: string }|null} notice Shown once per id.
   * @param {boolean} [touch] Whether the player uses the touch screen. */
  function show(notice, touch = false) {
    if (!notice || notice.id === shownId) return;
    shownId = notice.id;
    host.textContent = describe(notice, touch);
    host.classList.toggle("notice-warn", !["import_ok", "reward", "perceive_hint", "auto_saved"].includes(notice.kind));
    host.hidden = false;
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      host.hidden = true;
      timer = null;
    }, durationMs);
  }

  function describe(notice, touch) {
    // An interaction hint (0083 decision B) and a reward (0133) carry their finished text.
    if (notice.message !== undefined) return notice.message;
    const base = text.notices[notice.kind] ?? notice.kind;
    if (base.keys) return touch ? base.touch : base.keys;
    if (notice.kind !== "import_rejected") return base;
    return `${base}${text.importReasons[notice.code] ?? text.importReasons.default}`;
  }

  function dispose() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  }

  return Object.freeze({ show, dispose });
}
