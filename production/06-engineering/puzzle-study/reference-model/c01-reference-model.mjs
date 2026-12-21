/**
 * Engine-independent executable reference model for C01.
 * This is a study harness, not production game code or an engine adapter.
 */
export function createC01ReferenceModel({ sceneId, areaId }) {
  if (!sceneId || !areaId) throw new TypeError("sceneId and areaId are required");
  let activeSceneId = sceneId;
  let sceneActive = true;
  const occupantIds = new Set();
  let plateActive = false;
  let gateTarget = "CLOSED";
  const emitted = [];
  const diagnostics = [];
  function transitionIfNeeded(wasActive) {
    const isActive = occupantIds.size > 0;
    if (wasActive === isActive) return;
    plateActive = isActive;
    gateTarget = isActive ? "OPEN" : "CLOSED";
    emitted.push({ type: isActive ? "PLATE_ACTIVATED" : "PLATE_DEACTIVATED" });
    emitted.push({ type: "GATE_TARGET_CHANGED", target: gateTarget });
  }
  function dispatch(event) {
    if (!event || typeof event !== "object") throw new TypeError("event must be an object");
    if (event.type === "SCENE_UNLOADED") {
      if (event.sceneId !== activeSceneId || !sceneActive) {
        diagnostics.push("STALE_SCENE_EVENT");
        return;
      }
      sceneActive = false;
      occupantIds.clear();
      plateActive = false;
      gateTarget = "CLOSED";
      diagnostics.push("SCENE_UNLOADED");
      return;
    }
    if (!sceneActive || event.sceneId !== activeSceneId) {
      diagnostics.push("STALE_SCENE_EVENT");
      return;
    }
    if (event.type === "ENTER") {
      if (event.areaId !== areaId) {
        diagnostics.push("WRONG_AREA");
        return;
      }
      if (event.actorType !== "player" || !event.actorId) {
        diagnostics.push("INVALID_ACTOR");
        return;
      }
      const wasActive = occupantIds.size > 0;
      occupantIds.add(event.actorId);
      transitionIfNeeded(wasActive);
      return;
    }
    if (event.type === "EXIT") {
      if (event.areaId !== areaId) {
        diagnostics.push("WRONG_AREA");
        return;
      }
      if (!event.actorId || !occupantIds.has(event.actorId)) {
        diagnostics.push("UNKNOWN_ACTOR_EXIT");
        return;
      }
      const wasActive = occupantIds.size > 0;
      occupantIds.delete(event.actorId);
      transitionIfNeeded(wasActive);
      return;
    }
    if (event.type === "INVALIDATED") {
      if (!event.actorId || !occupantIds.has(event.actorId)) {
        diagnostics.push("UNKNOWN_ACTOR_INVALIDATED");
        return;
      }
      const wasActive = occupantIds.size > 0;
      occupantIds.delete(event.actorId);
      transitionIfNeeded(wasActive);
      return;
    }
    diagnostics.push("UNKNOWN_EVENT_TYPE");
  }
  function snapshot() {
    return {
      sceneId: activeSceneId,
      sceneActive,
      occupantIds: [...occupantIds].sort(),
      plateActive,
      gateTarget,
    };
  }
  return {
    dispatch,
    snapshot,
    emitted: () => emitted.map((event) => ({ ...event })),
    diagnostics: () => [...diagnostics],
  };
}
