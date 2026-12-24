# Input adapter deep audit (G0)

- Status: static source audit completed; extraction not approved.
- Audit date: 2026-12-24.
- Scope: `game/input/`, its app/UI integration, and the existing input tests on `main`.
- Evidence baseline: `main` at `fdade89220c2c9abc0aaf78eacf075a93be394e5`.
- Runtime code was not changed. No tests or link checks were run in this audit.

## 1. Executive conclusion

The repository already has a useful **input-to-intent boundary**, but `game/input/` is not yet a clean, independently reusable cross-game input package.

The strongest reusable design is the separation between:

1. device/platform event handling;
2. normalized, one-step input intents;
3. game rules that interpret those intents;
4. app/UI commands such as pause, map, menu focus and bag toggles.

However, current device adapters directly import `../rules/intents.js` and emit this game's intent vocabulary. Keyboard/gamepad mappings also encode this game's actions and menu behavior. The touch UI adapter depends on this game's queries, control mode, run status and data. These parts should not be copied wholesale into another game.

**Provisional classification:**
- `27-game-common`: a future engine-neutral input adapter contract and device-state mechanics, once the intent vocabulary is injected or normalized.
- `28-application-common`: only generic event-listener lifecycle helpers or command dispatch utilities, if a separate application-wide use case is demonstrated.
- `ooooGame99`: current key/button mappings, game-specific action semantics, menu commands, UI labels, combat/dialogue context and autopilot.

No extraction is recommended yet. First define and test a small contract independent of `rules/intents.js`, then validate it in at least one other game or a deliberately separate sample host.

## 2. Files and integration inspected

### Input modules
- `game/input/keyboard.js`
- `game/input/touch.js`
- `game/input/gamepad-device.js`
- `game/input/manual-input.js`
- `game/input/menu-input.js`
- `game/input/autopilot.js` (classified as game-specific, not a device adapter)

### Integration and UI
- `game/app/bootstrap.js`: constructs keyboard, touch, gamepad and menu sources; combines them and injects the result into the session/controller.
- `game/app/controller.js`: consumes the injected `manualInput` through `takeIntents()` and `clear()`; manual mode is selected separately from autopilot.
- `game/app/browser.js`: wraps browser Gamepad API access in `createPadReader`, including refusal handling.
- `game/ui/touch-controls.js`: translates pointer events into touch adapter calls and derives visible actions from game state and queries.

### Tests
- `tests/input/keyboard.test.js`
- `tests/input/touch.test.js`
- `tests/input/autopilot-plan.test.js`
- `tests/input/autopilot-combat.test.js`

There is no dedicated `tests/input/gamepad-device.test.js` or `tests/input/manual-input.test.js` in the inspected tree. The existing autopilot tests exercise game progression logic, not a reusable hardware input adapter.

## 3. Current architecture and behavior

### 3.1 Keyboard

`createKeyboardInput()` owns held movement keys, short taps and queued action presses. It:
- maps WASD to movement and selected keys to this game's action creators;
- emits one movement intent per logic-step read and one action per press;
- ignores browser shortcuts and text fields;
- clears held state on blur, hidden-page changes and explicit lifecycle resets;
- delegates pause, bag, map and focus operations to injected callbacks.

Reusable mechanics include held-key tracking, tap preservation, repeat suppression, focus-loss clearing and event-code based key matching. The key-to-game-action table and app commands are project policy, not generic defaults.

### 3.2 Touch

`createTouchInput()` owns a virtual-stick direction and queued button presses. It normalizes the stick direction outside a fixed dead zone and emits one-step movement/action intents. `clear()` requires a new stick touch before movement resumes.

The device-independent mechanics are promising, but `TOUCH_ACTION` and its mapping import this game's intent constructors. `game/ui/touch-controls.js` is clearly a game UI adapter: it uses this game's dialogue, combat, perception, interaction queries, text and control/run status.

### 3.3 Gamepad

`createGamepadInput()` polls connected standard-layout pads, selects the actively used pad (or the first connected pad), detects button edges, reads D-pad/axes, applies a dead zone and emits intents or injected menu commands. It also suppresses already-held input after `clear()` until the stick is released.

The edge-detection and axis normalization are reusable candidates. Standard-layout button indices are a platform convention, but the button-to-action mapping and the `isTalking`/`isFighting` branching are game-specific. Browser access is correctly isolated in `app/browser.js` behind an injected `getPads` callback.

A key evidence gap: the repository has no dedicated gamepad adapter tests in the inspected test tree. The production work-order register also says real hardware testing has not yet been done. Therefore neither automated gamepad behavior nor physical-device compatibility can be claimed as verified.

### 3.4 Input composition and menu queue

`combineInputs(sources)` merges source intents and keeps only the first movement intent to avoid simultaneous devices doubling movement speed. It clears all sources together. This is a useful policy, but choosing the first movement source is a game-specific arbitration rule and may not suit games that blend analog vectors or support multiple players.

`createMenuInput()` is a minimal queue of externally created intents. Its queue mechanics are generic, while the shape and meaning of the queued intent are not defined by this module. It may be a small reusable utility after the intent contract is separated.

### 3.5 Autopilot

`autopilot.js` is not a general input device adapter. It reads this game's frozen state and data, understands its story, puzzles, encounters and events, and produces game-specific intents. It should remain in the game/rules orchestration layer and must not be included in a generic input package.

## 4. Dependency and boundary assessment

| Area | Current coupling | Reuse assessment |
|---|---|---|
| Keyboard held/tap/repeat lifecycle | Browser keyboard event shape + game intent constructors + project key map | Extract mechanics only after intent mapping is injected |
| Touch stick normalization | Game intent constructors + project action enum | Good candidate for a small game-neutral adapter |
| Gamepad polling/edge detection | Standard Gamepad shape + game commands and intent constructors | Good candidate, but test gaps are significant |
| Source composition | Game intent type and first-movement-wins policy | Contract/policy needs explicit configuration |
| Menu queue | Opaque intent objects, no game imports | Small candidate; define queue semantics and validation |
| Touch UI | DOM + game queries/data/text/control state | Keep in this game or write a separate host adapter |
| Autopilot | GameState, story, combat, puzzles, event semantics | Do not extract as device input |

The current `manualInput` controller boundary is a positive architectural seam: the controller only needs `takeIntents()` and `clear()`. A reusable package could preserve this consumer contract while accepting a caller-supplied intent factory or emitting neutral input samples.

## 5. Risks and missing evidence

1. **Intent coupling:** keyboard, touch and gamepad import `rules/intents.js`. A second game will likely have a different action model.
2. **Mapping policy is embedded:** keys, gamepad buttons, touch actions, dead zones and menu commands are fixed in modules rather than described by an external mapping profile.
3. **Arbitration policy is implicit:** `combineInputs` silently drops all but the first movement intent; no policy for analog blending, priority changes or multiple players is defined.
4. **Gamepad test gap:** no dedicated unit tests for button edge detection, disconnect/reconnect, multiple pads, axes, dead zones, ignored-held behavior or menu command routing.
5. **Lifecycle gap:** keyboard tests cover blur/visibility clearing, but there is no unified contract test proving every source is cleared on pause, restore, import, mode switch and device loss.
6. **Input validation:** touch action names and source outputs are not validated at the boundary; invalid touch actions can fail when their creator is looked up.
7. **Physical-device evidence:** the work-order register records that the controller has not been tested on real hardware. Automated tests would not replace that acceptance.
8. **Browser/platform boundary:** `getGamepads`, pointer events and keyboard listeners should stay in adapters; a future engine host needs equivalent adapters rather than browser APIs leaking into the core.

## 6. Recommended extraction design

Do not move current files yet. First specify a small neutral contract:

- A device adapter receives platform events/state and emits neutral samples or caller-defined actions.
- A mapping layer translates samples to host-defined action identifiers.
- The host owns the action-to-game-intent mapping.
- The consumer contract remains `takeIntents()`/drain and `clear()`, or is renamed to a neutral `drain()` contract if no intent type is owned by the library.
- Lifecycle hooks explicitly cover focus loss, visibility changes, disconnect, pause and host reset.
- Composition strategy is configurable: first-source priority, last-source priority, vector normalization/blending, or no movement merge.
- Device-specific thresholds and mappings are configuration, not universal constants.

Suggested implementation order:
1. Write the neutral contract and expected behavior tests without moving production code.
2. Add gamepad adapter unit tests using fake pads and deterministic polling.
3. Add composition tests for simultaneous keyboard/touch/gamepad input and clear lifecycle.
4. Refactor one adapter behind the contract while preserving current game behavior.
5. Build a second small host/game sample with a different action vocabulary to prove the boundary.
6. Only then decide whether to create a standalone package and which adapters belong in it.

## 7. Classification decision

| Candidate | Proposed home | Status |
|---|---|---|
| Neutral device sample/action contract | 27-game-common | Candidate; not designed/implemented |
| Keyboard held/tap/repeat mechanics | 27-game-common | Candidate; mapping must be injected |
| Touch stick normalization and press queue | 27-game-common | Candidate; mapping must be injected |
| Gamepad edge/axis mechanics | 27-game-common | Candidate; tests first |
| Input source composition | 27-game-common | Candidate; arbitration policy must be explicit |
| Generic command/queue helper | 28-application-common or shared utility | Low-priority candidate; needs second application use case |
| Current game key/button/action mapping | ooooGame99 | Keep |
| Touch control UI and game-state-dependent labels | ooooGame99 | Keep |
| Autopilot | ooooGame99 | Keep |

## 8. Verification status

- Static source inspection: completed for the files listed above.
- Dedicated gamepad and composition tests: absent from the inspected test tree.
- `npm test`: not run.
- `npm run links`: not run.
- Real gamepad test: not performed; production register records it as pending.
- Cross-game reuse: not demonstrated.
- Runtime code changes: none.
- Public module extraction: none.

This is an evidence-based candidate audit, not a claim that the current input implementation is already reusable.
