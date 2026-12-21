/**
 * @module ui/hud
 * Responsibility: the DOM HUD of the slice: player and monster HP bars, skill cooldown, scene name,
 *   outcome/loading message, missing-asset notice, and the quality buttons.
 * Owns state: DOM nodes only (never rule state).
 * Public API: createHud({ root, text, presets, onQuality }) -> { update(snapshot, info) }
 * Depends on: none (DOM)
 *
 * Reads snapshots only. The quality buttons call the command injected by the app.
 */

export function createHud({ root, text, presets, onQuality }) {
  const playerFill = root.querySelector("[data-hud=player-fill]");
  const playerLabel = root.querySelector("[data-hud=player-label]");
  const monsterFill = root.querySelector("[data-hud=monster-fill]");
  const monsterLabel = root.querySelector("[data-hud=monster-label]");
  const skill = root.querySelector("[data-hud=skill]");
  const status = root.querySelector("[data-hud=status]");
  const scene = root.querySelector("[data-hud=scene]");
  const debug = root.querySelector("[data-hud=debug]");
  const qualityBox = root.querySelector("[data-hud=quality]");
  root.querySelector("[data-hud=controls]").textContent = text.controls;
  root.querySelector("[data-hud=title]").textContent = text.title;

  const label = document.createElement("span");
  label.textContent = `${text.quality}：`;
  qualityBox.append(label);
  const buttons = {};
  for (const [id, preset] of Object.entries(presets)) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = preset.label;
    button.addEventListener("click", () => onQuality(id));
    qualityBox.append(button);
    buttons[id] = button;
  }

  return {
    /**
     * @param {object} snapshot Slice rule state.
     * @param {{ qualityId: string, loading: boolean, missing: string[], debugLine: string, skillCooldownMax: number }} info
     */
    update(snapshot, info) {
      const { player, monster } = snapshot;
      playerFill.style.width = `${(player.hp / player.maxHp) * 100}%`;
      playerLabel.textContent = `${text.player} ${player.hp}/${player.maxHp}`;
      monsterFill.style.width = `${(monster.hp / monster.maxHp) * 100}%`;
      monsterLabel.textContent = `${text.monster} ${monster.hp}/${monster.maxHp}`;
      const ready = player.skillCooldown === 0;
      skill.textContent = ready ? text.skillReady : `${text.skillCooling} ${Math.ceil(player.skillCooldown / 60)}s`;
      skill.classList.toggle("is-ready", ready);
      scene.textContent = text.sceneNames[snapshot.sceneId] ?? snapshot.sceneId;
      let message = "";
      if (info.loading) message = text.loading;
      else if (snapshot.outcome === "victory") message = text.victory;
      else if (snapshot.outcome === "defeat") message = text.defeat;
      if (info.missing.length > 0) message += `${message ? "　" : ""}${text.missingAssets}：${info.missing.join(", ")}`;
      status.textContent = message;
      debug.textContent = info.debugLine;
      for (const [id, button] of Object.entries(buttons)) button.classList.toggle("is-active", id === info.qualityId);
    },
  };
}
