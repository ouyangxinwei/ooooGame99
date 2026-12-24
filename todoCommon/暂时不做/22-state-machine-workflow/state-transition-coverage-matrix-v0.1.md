# 状态转换覆盖与一致性验证矩阵 V0.1

- 审计基线：`main`，本轮审计文档计划提交后继续读取的源码。
- 方法：GitHub 源码静态审阅；未在本环境执行 Node 测试或 CI。
- 计划：[状态转换覆盖与一致性验证 V0.1 研究计划](state-transition-coverage-plan-v0.1.md)。
- 上游矩阵：[状态转换矩阵 V0.1](state-transition-matrix-v0.1.md)。

## 1. 本轮结论摘要

1. `puzzles` 的运行时修改路径相对集中：`operatePuzzle` 产生新 puzzles/flags，`stepGame` 接收并组合结果；章节 checkpoint 转换会重算 puzzle flags。谜题旗标不是普通事件旗标的同义字段。
2. 遭遇 `world.encounter` 的创建、推进、失败和清理集中在 `rules/combat.js`；失败后不会在战斗规则内直接重启，而由 Controller 的 `restartPending` 延迟到下一逻辑步前恢复。
3. 自动驾驶规划器以纯函数形式返回新的 autopilot partition，Controller/step 协调写回；checkpoint 转换会重建 autopilot。
4. 存档 schema 当前为 4，迁移链由版本迁移表推进；读取流程是解析、迁移、校验，再按谜题位置重算派生 flags。
5. 测试覆盖已包含谜题组合、自动驾驶确定性/卡住、遭遇失败重复恢复、存档导入隔离和迁移边界；但静态定位不能证明测试通过，也不能证明所有字段级转换都被覆盖。

## 2. 字段级写入点与边界

| 状态域/字段 | 已确认的生产/写入路径 | 读取/约束路径 | 当前结论 |
|---|---|---|---|
| `flags` 普通事件旗标 | `rules/story.js:completeEvent` 复制 story.flags 并应用事件完成结果；`rules/step.js` 组合 story 结果 | `story.js` 条件判断；`save-validation-story.js:validateStory`；`save-codec.js:readSaveText` 重新计算 puzzle flags | 普通旗标由故事规则产生；需完整枚举每个 flagId 的数据定义与 writer 对应关系 |
| `flags` 谜题派生旗标 | `rules/puzzles.js:withPuzzleFlags` 根据 puzzle parts 位置计算，必要时设置或删除；`operatePuzzle` 在谜题操作后调用；初始状态和 checkpoint 章节变化也调用 | 谜题条件、可见性/出口等规则；存档读取与验证阶段重算 | 派生旗标应以 puzzle part positions 为事实来源，存档内伪造值不能覆盖重算结果 |
| `puzzles` | `rules/puzzles.js:operatePuzzle` 创建 `nextPuzzles`；`step.js` 接收结果并写回 GameState | `getPuzzlePlaces` 对未触碰谜题使用配置 start；save validation 检查 puzzle 结构/ID/部件位置 | 运行路径集中；完整所有调用方仍需通过全仓引用核验 |
| `world.encounter` | `combat.js:startEncounterIfEntered` 创建 active；`updateEncounter` 更新；胜利移除 encounter；失败写 status=failed | `getActiveEncounter`、战斗/移动锁；save validation 拒绝非空 world | 创建/更新/终结集中在 combat 规则；world 其余派生缓存还需单独审计 |
| `autopilot` | `input/autopilot.js` 多个纯函数分支返回新 partition；`step.js` 接收 nextAutopilot 并写入返回 state；checkpoint 转换调用 `createCheckpointAutopilot` 重置 | Controller 根据 manual/auto input 选择输入；save validation 检查 phase、route/step/checkpoint 关系及 stuckReason | 规划状态有多个内部转换分支，但集中在一个模块；需要逐字段枚举所有 return 分支才能宣称穷尽 |
| `progress/events/quests` | 初始状态由 `state.js` 构建；故事规则 `completeEvent/checkExit` 产生状态变化；step 协调组合 | save story validation 检查故事一致性 | 延续上一矩阵结论；本轮没有重新穷尽所有字段 |
| Controller `runStatus` / `restartPending` | Controller 内部控制函数；遭遇失败事件仅设置 restartPending，下一步前执行 restartAfterFailure | run-control 守卫、snapshot | 与 GameState 分离；restartPending 是 Controller 内部暂态，不写入存档 |

## 3. 关键一致性规则

### 3.1 谜题部件与旗标

- `operatePuzzle` 先计算新部件位置，再调用 `withPuzzleFlags` 计算对应旗标。
- 若新旗标使玩家身体被阻挡，操作被拒绝，原 story/puzzles 保持不变。
- 当 `solvedWhen` 对应旗标成立时，谜题规则调用 `completeEvent`，将谜题解决与事件完成连接。
- 存档读取会按 puzzles 重新计算 puzzle flags；测试明确验证伪造的 puzzle flag 不会覆盖由部件位置推导出的结果。
- 需要注意：`withPuzzleFlags` 会返回 flags 的新对象，但普通非谜题 flags 保留；谜题 flags 则按部件位置设置或删除。

### 3.2 遭遇与存档

- Combat 模块注释和实现说明：遭遇只存在于运行时 `world.encounter`。
- 胜利时移除 encounter；失败时保留 `status: failed`，等待 Controller 从最近 session save 恢复。
- Controller 在处理 `ENCOUNTER_FAILED` 时设置 `restartPending`；下一逻辑步开始前才执行恢复，暂停状态会延迟恢复直到 resume。
- checkpoint 在事件或遭遇进行中（包括失败待恢复）时不可保存；save validation 还会拒绝非空 world。
- 因此“战斗失败”与“应用运行失败”不是同一状态域。

### 3.3 自动驾驶

- `input/autopilot.js` 生成 phase、waypoint、wait、stuck 等状态的新对象；逻辑步把其作为 autopilot 输入交给 step。
- 章节/区域 checkpoint 转换会基于新 checkpoint 重建 autopilot，而不是简单沿用旧 route 的索引。
- 存档校验约束 phase、stuckReason、plan/step/route/waypoint 与 checkpoint 的一致性。
- 当前可定位的测试覆盖确定性、地图阻挡导致 stuck，以及完整自动路线；仍需确认每一种交互等待/战斗分支是否有独立断言。

## 4. 存档生命周期核对

| 阶段 | 实现入口 | 已确认行为 |
|---|---|---|
| 序列化 | `save-codec.js:serializeSave/saveToText` | 产生 schemaVersion 4 的存档文本 |
| 解析 | `save-codec.js:parseSaveText/readSaveText` | 文本解析后进入迁移和校验 |
| 迁移 | `save-migrations.js:migrateSave` | 当前版本为 4；按旧版本逐步执行迁移，迁移函数返回新对象 |
| 校验 | `save-validation.js:validateSave` | 检查 schema、checkpoint、state partitions、puzzles、autopilot、rng、story consistency、world 为空等约束 |
| 派生状态重建 | `save-codec.js:readSaveText` | 验证后按 puzzle positions 重新合成 puzzle flags |
| 存储 | `app/save-store.js:createSaveStore` | 通过 storage adapter 读写文本；存储异常转为可恢复错误 |
| Controller 恢复/导入 | `app/controller.js` | 仅在解码/验证成功后替换当前 state；导入失败保留原状态；恢复后 runStatus 进入 running |
| 自动恢复 | `controller.js:restartAfterFailure` | 遭遇失败时使用最近 session save；若无存档则回到开局 |

### 持久化边界

- 持久化：GameState 中经 schema 允许的进度、角色、旗标、事件、谜题部件、自动驾驶计划状态、随机数状态等。
- 不持久化：Controller 的 runStatus、failure、restartPending；战斗 world 不写入存档。
- 需谨慎区分：session save 与 local storage 的持久化状态不同；本地写入失败时，当前会话仍可使用 session-only save。

## 5. 测试覆盖映射（静态定位）

| 行为/风险 | 具体测试定位 | 静态覆盖判断 |
|---|---|---|
| 谜题位置推动旗标、错误操作拒绝、解决事件、复位 | `tests/rules/puzzles.test.js`：dividing/joining/two nodes/water level；“solved, the event is completed once”；“wrong gate falls back”；“a save keeps the parts; the water follows them”；“a gate that falls back…again and again” | 有正向、拒绝、重复操作、存档重算相关用例 |
| 自动驾驶确定性、终点和 stuck | `tests/flows/autopilot-run.test.js`：real map opening to Eve；same seed and number of steps；blocked main road makes autopilot stuck | 有端到端/确定性/stuck 用例；其他交互分支细粒度覆盖待核验 |
| 遭遇失败延迟恢复、重复失败、暂停恢复 | `tests/flows/encounter-failure.test.js`：failure shows then next step restarts；automatic restart happens once；failing again and again never soft-locks；paused right after failure；restart from opening/import after failure | 对延迟时序、幂等恢复和软锁有明确用例 |
| 遭遇不保存 | 同文件：no save ever created while encounter runs or has failed；world must be empty；importing running encounter rejected | 有运行态存档边界和非法 world 导入测试 |
| 存档恢复与导入隔离 | `tests/flows/save-restore.test.js`：restore finishes like uninterrupted run；valid import replaces whole state；rejected imports change neither state nor saves；local write failure session only | 有恢复一致性、失败隔离、本地写失败覆盖 |
| schema 迁移和字段校验 | `tests/save/save-migration.test.js`：v1→v2 same run；round-trip；unknown fields rejected；story contradictions rejected；checkpoint mismatch；autopilot invalid state rejected；旧版本章节迁移 | 有多版本迁移、往返、非法状态和一致性用例 |
| 存储层错误 | `tests/app/save-store.test.js`：damaged text returned for validation；storage read/write exceptions recoverable；failed write keeps old content | 有存储边界测试 |

## 6. 尚未闭环的项目

1. **flags ID 级清单未完成**：已确认普通事件旗标与谜题派生旗标的两类写入机制，但本轮没有枚举所有章节数据中的 flagId 并逐一映射 writer/reader。
2. **world 全域未完成**：已确认 encounter 生命周期；perception、revealed waterways 等 world 子域的写入/失效条件仍需逐项梳理。
3. **autopilot 字段级穷尽未完成**：已确认模块边界和主要分支，但未为每个字段列出所有 return/赋值路径。
4. **测试用例与转换逐项关联未完成**：已列出具体测试标题，但尚未把每个转换条件关联到精确断言行。
5. **执行证据缺失**：没有执行 `npm test`、`npm run check`、`npm run links`；不对通过率作任何声明。
6. **代码搜索完整性限制**：本轮通过仓库文件树和关键模块静态阅读，未执行本地 ripgrep/AST 查询；因此“已确认集中”不等于已证明不存在其他间接写入路径。

## 7. 下一步建议

先补完三个范围明确的静态清单：
1. flagId → 数据定义 → writer → reader → 对应测试；
2. world 子域 → 生命周期 → 清理/重建入口；
3. autopilot 字段 → 所有生成分支 → validator 约束 → 测试。

完成后再判断是否需要在本地/CI 执行测试矩阵。当前证据仍支持“先补齐审计和验证”，不支持引入统一状态机框架或开展大规模重构。
