# 状态转换矩阵 V0.1（静态源码审计）

- 审计对象：`main` 分支当前代码。
- 依据：源码静态审阅；未在本环境运行测试。
- 研究计划：[state-transition-matrix-plan-v0.1.md](state-transition-matrix-plan-v0.1.md)
- 基线：[state-machine-baseline-audit-v0.1.md](state-machine-baseline-audit-v0.1.md)
- 状态：第一版矩阵；对尚未逐一追完的写入点明确标注待验证。

## 1. 状态域总览

| 状态域 | 核心字段/值 | 初始或缺省语义 | 主要写入/转换入口 | 持久化边界 |
|---|---|---|---|---|
| 游戏进度 | `progress.chapterId`、`areaId`、`enteredAreaId`、`checkpointId`、`stage`、`objectiveId`、`quests` | 由 `createInitialState` 根据 checkpoint、配置和初始任务创建 | `stepGame` 组合规则结果；`completeEvent`；`checkExit`；跨区域 checkpoint 转换 | 属于 GameState，随存档保存 |
| 事件/对话 | `events[id].status`: `in_progress` / `completed`；`dialogueId`、`lineIndex` | 未开始事件通常没有 map entry | `startInteraction`、`makeChoice`、`advanceDialogue`、`completeEvent`、`startEncounterIfEntered`、遭遇胜利处理 | 属于 GameState；但存档校验禁止保存进行中的事件 |
| 任务 | `progress.quests[id]`: `active` / `completed`；缺省视为 inactive | 初始 active 任务由数据定义；其他任务按事件结果或出口激活 | `createInitialState`、`completeEvent`、`checkExit` | 属于 GameState，随存档保存 |
| 旗标/谜题 | `flags[id]`；`puzzles[id]` 的部件位置 | 新状态通过谜题/章节配置初始化旗标；谜题部件位置为空对象 | 事件完成设置 flags；谜题操作更新 puzzles；章节 checkpoint 转换重新合成部分谜题旗标 | 属于 GameState，随存档保存 |
| 世界/遭遇 | `world.encounter.status`: active / failed；敌人、玩家战斗阶段、装置阶段等 | 初始 world 为空；进入触发区后创建遭遇 | `startEncounterIfEntered`、`updateEncounter`、`stepGame` | 属于 GameState；遭遇进行中/失败的存档边界需结合完整 schema 继续核验 |
| 自动驾驶 | `autopilot.phase`: idle/running/arrived/completed/stuck；step/waypoint index；stuckReason | 从 checkpoint 生成计划状态 | `planInput` / 自动驾驶规则生成下一状态；`stepGame` 接收并写回；区域/章节 checkpoint 转换重建 | 属于 GameState，随存档保存；paused 不属于此域 |
| 应用运行控制 | `runStatus`: not_started/running/paused/failed | Controller 创建时为 not_started | `start`、`pause`、`resume`、`restart`、`returnToStart`、`replaceRunningState`、`stepOnce` 异常处理 | Controller 私有运行态，不属于 GameState，不写入存档 |
| 存档生命周期 | parse/migrate/validate/restore/import/save | 由 save store 和 controller 操作驱动 | `saves.saveCheckpoint`、`saves.restore`、`saves.importText`、story validation | 存档保存 GameState；Controller 的 runStatus、failure 等不随档保存 |

## 2. 关键转换矩阵

| 对象/字段 | 当前转换 | 触发与守卫条件 | 主要副作用/联动 | 证据入口 |
|---|---|---|---|---|
| 事件 | absent → in_progress | 玩家交互目标有效且通过交互条件；选择事件需选项有效；遭遇进入触发区且没有活动遭遇/进行中事件 | 写入事件条目；产生 EVENT_STARTED；可能揭示水道或启动遭遇 | `story.js:startInteraction/makeChoice`；`combat.js:startEncounterIfEntered` |
| 事件 | in_progress → completed | 对话推进到最后一行，或遭遇胜利完成 | 应用 onComplete flags、完成/启动任务、更新 objective；发出 EVENT_COMPLETED 等规则事件 | `story.js:advanceDialogue/completeEvent`；`combat.js:updateEncounter` |
| 事件重读 | completed → completed（review） | 可重读线索且 review flag 条件允许 | 不重复发放原事件结果；产生 review 语义事件 | `story.js:canReview/startInteraction` |
| 任务 | absent/inactive → active | 事件完成结果 startQuests，或出口 onReach.startQuests | 发出 QUEST_STARTED；可能影响离开区域/章节的前置条件 | `story.js:completeEvent/checkExit` |
| 任务 | active → completed | 完成事件 onComplete.completeQuests | 发出 QUEST_COMPLETED；更新任务完成状态 | `story.js:completeEvent` |
| 主线阶段 | stage A → stage B | 玩家触发出口；afterEvent、旗标、任务、战斗状态、位置和 nextChapter 条件均满足 | 更新 stage/objective/quests；可产生区域 transition | `story.js:explainExit/checkExit` |
| 区域 | area A → area B | 合法出口的 transition 被接受 | 更新 areaId/enteredAreaId、玩家落点、清理旧区域 perception；触发新区域进入事件 | `story.js:checkExit`；`step.js` 区域转换段 |
| 章节/checkpoint | checkpoint A → checkpoint B | 区域转换携带 checkpointId | 更新 chapterId/checkpointId；重建 autopilot；按新章节合成 puzzle flags | `step.js` checkpoint transition |
| 检查点 | 旧 checkpoint → 新 checkpoint | 逻辑步结束位置触及检查点且 requiresFlags 满足 | 更新 progress.checkpointId；是否真正保存还需 saveable 且当前无进行中事件/遭遇 | `step.js` checkpoint 检查；`controller.js:stepOnce` |
| 遭遇 | absent → active | 玩家进入遭遇 trigger；当前没有活动遭遇且无进行中事件 | 创建敌人/玩家战斗数据；关联 event 设为 in_progress | `combat.js:startEncounterIfEntered` |
| 遭遇 | active → failed | 战斗规则判定玩家失败 | world encounter 标记 failed；发出 ENCOUNTER_FAILED；Controller 设置 restartPending | `combat.js:updateEncounter`；`controller.js:stepOnce` |
| 遭遇 | active → cleared | 敌人被击败 | 完成遭遇关联事件、应用结果 flags、清理 world encounter | `combat.js:updateEncounter`（完整分支仍需逐行补证） |
| 自动驾驶 | phase/step/waypoint → next | 每个固定逻辑步由自动驾驶规划器产生下一状态 | 写入 GameState.autopilot；产生 phase/step/waypoint/stuck 事件 | `controller.js:stepOnce`；`step.js`；`constants.js` |
| 应用运行 | not_started → running | 调用 start | 重置开局状态、scheduler、输入、运行计数 | `controller.js:start` |
| 应用运行 | running → paused | 仅 running 时 pause | 停止逻辑步、清输入，GameState 不变 | `controller.js:pause` |
| 应用运行 | paused → running | 仅 paused 时 resume | 重置 scheduler，不回放暂停时间 | `controller.js:resume` |
| 应用运行 | running/paused → not_started | returnToStart | 重置开局 GameState，保留 saves | `controller.js:returnToStart` |
| 应用运行 | running/paused → running（restart） | restart | 重建开局状态，不清 session/local save | `controller.js:restart` |
| 应用运行 | running → failed | stepOnce 捕获不可恢复异常 | 记录 failure，停止后续逻辑步 | `controller.js:stepOnce` |
| 存档恢复 | saved GameState → current GameState | restore 成功且 runStatus 非 failed | 用 saved state 替换当前 state，运行态恢复 running | `controller.js:restoreFromSave/replaceRunningState` |
| 导入存档 | text → validated GameState → current | parse/migrate/validate 成功并完成写入 | 导入失败不替换当前状态；成功后替换并恢复运行 | `controller.js:importSave`、save store |

## 3. 已确认的不变量与约束

1. **事件存档约束**：存档不能包含 status 为 in_progress 的事件（`save-validation-story.js`）。
2. **任务与事件结果一致性**：completed 任务必须能追溯到某个已完成事件的 completeQuests；事件结果要求的任务状态、flags 必须满足。
3. **谜题一致性**：配置了 solvedWhen 的谜题，其 solved flag 与关联事件完成状态必须一致。
4. **stage/area 一致性**：stage 必须是定义中的合法 stage，当前 area 必须符合该 stage 的区域约束。
5. **objective 一致性**：存档 objective 必须与已完成阶段、出口及事件结果推导出的预期目标相符。
6. **checkpoint 旗标约束**：当前 checkpoint 的 requiresFlags 必须全部满足。
7. **运行状态与游戏状态分离**：paused 不进入 autopilot.phase；runStatus 不属于 GameState。
8. **遭遇失败恢复时序**：失败事件只设置 restartPending，在下一逻辑步前从 session save 恢复；同一步不会立即重入。
9. **检查点保存边界**：只有 checkpoint event 标记 saveable 时才触发保存；事件/遭遇进行中时不能保存该次检查点。
10. **控制器状态守卫**：start/pause/resume/restart/returnToStart/goToNextChapter 都有运行状态或可推进性守卫。

## 4. 测试映射（静态确认，不代表执行通过）

| 测试区域 | 对应验证方向 | 当前静态判断 |
|---|---|---|
| `tests/rules/state.test.js` | 初始状态、checkpoint 输入边界 | 有对应测试 |
| `tests/rules/story.test.js` | 交互拒绝、对话、事件完成、出口条件、重复触发 | 有对应测试 |
| `tests/rules/event-status.test.js` | 事件状态查询/重读 | 有对应测试 |
| `tests/flows/run-control.test.js` | start/pause/resume/restart 状态守卫 | 有对应测试 |
| `tests/flows/autopilot-run.test.js` | 自动驾驶确定性、stuck、防无限循环 | 有对应测试 |
| `tests/flows/encounter-failure.test.js` | 遭遇失败、恢复、重复失败和软锁 | 有对应测试 |
| `tests/flows/save-restore.test.js` | 存档恢复、导入失败隔离、迁移 | 有对应测试 |
| `tests/flows/full-route.test.js`、`mainline.test.js` | 主线整体状态推进 | 有对应测试 |
| `tests/flows/chapter-two.test.js` 至 `chapter-four-choice.test.js` | 跨章节、结局选择及恢复边界 | 有对应测试 |

## 5. 尚未闭环的审计项

以下不能仅凭本轮摘要式追踪下结论，需下一轮补齐精确写入点、调用路径或执行验证：

1. `flags` 所有写入入口：除事件完成、谜题结果和 checkpoint 重建外，需全仓库搜索赋值/对象展开写入，建立 flagId → writer → reader 表。
2. `puzzles` 的所有写入入口：确认各 puzzle 操作是否只通过规则模块修改，以及是否存在章节/恢复时的重建。
3. `world` 的完整生命周期：遭遇 active/failed/cleared、感知缓存、设备阶段及重置条件需完整映射。
4. `autopilot` 的实际所有写入入口：需检查 input/autopilot 模块中 phase、stepIndex、waypointIndex、stuckReason 的具体转换。
5. 遭遇胜利和失败的完整状态转换：本表列出当前确认路径，但尚未逐条列全所有字段副作用。
6. 存档 schema、迁移链和保存 store：本轮未完整审阅所有模块，存档生命周期仍需补充精确字段映射。
7. 自动生成/数据定义的合法 stage、objective、flags、exit 约束：需检查章节数据定义与验证器是否存在遗漏。
8. 负向测试覆盖矩阵：目前映射到测试文件层级，尚未做到每条转换逐个关联具体 test case/assertion。
9. 本轮未运行 `npm test`、`npm run check`、`npm run links`，因此没有任何“测试已通过”的结论。

## 6. 本轮结论

- 已能绘出主要状态域和核心转换链；项目的主线推进并非一个单一状态字段，而是 progress/events/quests/flags/world/autopilot 多域协同。
- `stepGame` 是 GameState 的核心逻辑步协调器；Controller 管理应用运行态和存档时序；Story/Combat 是关键规则转换模块。
- 目前证据支持“先完善写入点追踪和测试映射，再判断是否需要抽象”，不支持直接引入统一状态机框架。
- 当前文件是静态审计矩阵 V0.1，不是最终完整状态规格，也不构成代码变更授权。

## 7. 证据入口

- [初始状态创建](../../../game/rules/state.js)
- [逻辑步协调器](../../../game/rules/step.js)
- [故事状态转换](../../../game/rules/story.js)
- [战斗/遭遇状态](../../../game/rules/combat.js)
- [状态枚举与规则事件](../../../game/rules/constants.js)
- [运行控制器](../../../game/app/controller.js)
- [运行状态枚举](../../../game/core/run-status.js)
- [存档故事校验](../../../game/save/save-validation-story.js)
- [任务/委托查询](../../../game/rules/commissions.js)
- [状态测试](../../../tests/rules/state.test.js)
- [故事规则测试](../../../tests/rules/story.test.js)
- [运行控制测试](../../../tests/flows/run-control.test.js)
- [自动驾驶测试](../../../tests/flows/autopilot-run.test.js)
- [遭遇失败测试](../../../tests/flows/encounter-failure.test.js)
- [存档恢复测试](../../../tests/flows/save-restore.test.js)
