# 剧情驱动的跨章节回访：检查点与自动存档专项核验 V0.3

- 核验日期：2026-12-24
- 分支：main
- 状态：运行时保存链路核验完成；第二章具体检查点/路线数据尚未定位；未修改运行时代码、未运行测试
- 上一版：[技术现状审查 V0.2](technical-audit-v0.2.md)
- 关联：[状态数据契约 V0.1](https://github.com/ouyangxinwei/ooooGame99/blob/main/design/02-gameplay/chapter-return-state-contract-v0.1.md)
- 目标：为“第四章剧情触发 → 第二章指定地点 → 取得物品/完成事件 → 返回第四章”确定最小检查点和自动存档策略

## 1. 结论

本次确认了自动存档的实际触发链：

1. `game/rules/step.js` 在每个逻辑步中检测当前区域的检查点。
2. 只有检查点配置 `saveable === true`，且当前没有进行中的剧情事件/遭遇时，`CHECKPOINT_REACHED` 才会报告 `context.saveable: true`。
3. `game/app/controller.js` 收到该事件后设置 `saveDue`，并在当前逻辑步结束后调用 `saves.saveCheckpoint(state, ...)`。
4. `game/app/session-saves.js` 序列化状态、调用 `validateSave` 校验，再替换当前 session save；若有可用本地存储则写入本地存档。

**因此，回访途中只要经过一个可保存检查点，就会触发现有自动存档链。** 这不是单纯的章节切换存档。不能在设计上默认“回访中途不会存档”，也不能在没有专门规则的情况下让回访状态被一个普通检查点存档覆盖。

## 2. 已核实的代码事实

### 2.1 检查点触发

文件：`game/rules/checkpoints.js`、`game/rules/step.js`

- `findReachedCheckpoint` 只在当前 `progress.areaId` 中寻找检查点。
- 检查点必须有 trigger；玩家进入 trigger 后才会被报告。
- `requiresFlags` 必须全部满足，`untilFlag` 未设置。
- `step.js` 会把新检查点写入 `progress.checkpointId`。
- 若检查点触发时剧情事件或遭遇仍在进行，事件仍可报告，但 `saveable` 为 false。
- 检查点的 `saveable` 配置和当前事件/遭遇状态共同决定是否可存档。

### 2.2 自动存档调用

文件：`game/app/controller.js`

- 每一步处理 `stepGame` 返回的事件。
- 仅当事件为 `CHECKPOINT_REACHED` 且 `event.context.saveable` 为 true，才安排存档。
- 存档在本逻辑步结束后执行，确保本步完成的奖励和状态已经写入。
- 因此不能只靠“回访入口不是章节出口”来避免存档；普通区域中的可保存检查点同样可能触发存档。

### 2.3 存档生成和验证

文件：`game/app/session-saves.js`、`game/save/save-validation.js`

- `saveCheckpoint` 使用当前 `state.progress.checkpointId` 查找检查点。
- 若当前 autopilot 计划步骤不属于该检查点，会用 `createCheckpointAutopilot` 重建为检查点绑定的计划步骤。
- 新存档在成为 session save 前必须通过 `validateSave`。
- 若验证失败，存档被跳过，旧的 session save 不会被新状态替换。
- 本地存储不可用时，仍会保留当前会话中的 save 对象，但不会写入本地持久存储。

### 2.4 当前 V4 校验约束

文件：`game/save/save-validation.js`、`game/save/save-validation-story.js`、`game/save/save-migrations.js`

- 当前 schema 为 V4，顶层和各分区使用严格字段白名单。
- 顶层 checkpoint、`progress.checkpointId`、当前 area/chapter 必须与 checkpoint 定义匹配。
- autopilot 的 planId、stepIndex、routeId 必须属于当前 checkpoint；route 还必须属于当前 area。
- `validateStory` 根据当前 stage 的 `stageInfo.areaId/alsoAreaIds` 验证当前区域，并根据历史阶段、访问区域、事件、委托和 objective 检查一致性。
- 因此即使第二章有可保存检查点，也不能据此推断“第四章主线 stage + 第二章实际区域”的回访状态已经能通过 V4 校验。

## 3. 对最小回访方案的直接影响

| 场景 | 现有行为/约束 | 设计要求 |
|---|---|---|
| 回访出发前 | 当前主线检查点可按既有规则保存 | 先保证出发状态是合法可恢复的 |
| 抵达旧章普通区域 | 普通区域切换本身不自动存档 | 不得假设抵达即有保存点 |
| 回访途中触发可保存检查点 | 会触发现有自动存档链 | 必须让回访上下文能随存档恢复，或明确该检查点在该回访场景不可保存 |
| 回访完成并返回主线 | 返回点可按现有检查点机制保存 | 回访结果必须已持久化，活动上下文可安全结束 |
| 存档验证失败 | 新存档被跳过，旧 session save 保留 | 不能把“存档被跳过”当作正常回访恢复方案 |

**推荐原则：优先保留既有自动存档体验。** 如果剧情回访允许经过可保存检查点，应设计最小的活动回访上下文持久化与恢复验证；只有确认回访路线不需要任何中途保存、且不会因玩家预期或已有检查点行为产生不一致时，才考虑在回访期间限制自动存档。不得静默屏蔽全局自动存档。

## 4. 第二章目标检查点/路线核验状态

本次已读取并核实运行时检查点检测、存档触发、存档生成与校验代码，但尚未定位到 main 分支中实际装配以下数据表的源文件：

- `data.areas`
- `data.checkpoints`
- `data.autopilotPlans`
- `data.autopilotRoutes`

因此本报告**不声称第二章指定区域已有或没有可保存 checkpoint，也不虚构 checkpoint ID、plan ID 或 route ID**。

下一次核验必须从游戏数据入口追踪这些数据表的实际导入/合并位置，然后只针对拟选的一个 CH02 区域检查：
1. 区域是否存在且可加载；
2. 是否有合法 checkpoint，及其 `saveable`、trigger、requiresFlags；
3. checkpoint 绑定的 plan/step 是否存在；
4. 对应 route 是否属于该区域，是否能从指定入口抵达；
5. 该 checkpoint 是否会在回访途中被自动驾驶或玩家实际经过；
6. 返回第四章是否有可复用的合法返回锚点和路线。

在这项数据核验完成前，第四章→第二章→第四章只能作为逻辑测试夹具，不能定为可直接实施的具体路线。

## 5. 对状态契约与 schema 的更新判断

目前没有证据支持现在就升级 V5，也没有证据支持可以完全不升级。

决策顺序应为：

1. 先定位真实 CH02 目标区域和检查点数据。
2. 明确回访途中是否可能触发可保存检查点。
3. 若可能存档，设计最小活动回访上下文的序列化字段，并验证回访状态下 stage/area/checkpoint/autopilot/story 的一致性。
4. 只有 V4 白名单无法表达必需上下文时，才提出 V5 与 V4→V5 迁移。
5. 若回访过程确实不允许保存，也必须有明确、可测试的规则，保证不会丢失已取得物品/事件或覆盖错误位置。

不建议保存整份出发时 GameState 快照或完整 autopilot 快照作为第一方案；优先考虑由回访定义 ID、出发锚点、目的地、返回锚点和阶段组成的最小恢复信息，再由数据重建当前区域合法的自动模拟上下文。

## 6. 当前未解决的产品决策

### 6.1 回访途中是否允许自动存档

**建议：允许既有自动存档机制正常工作，但要求回访状态可完整恢复。**

理由：系统现有规则是在可保存 checkpoint 自动保存；全局屏蔽会改变玩家已有预期，也可能影响其他保存行为。若真实路线证明回访中途没有可保存检查点，才可进一步评估是否需要活动上下文存档。

此项仍需制作人确认，当前不擅自改写全局自动存档规则。

### 6.2 临时回访是否算正式离章

仍待制作人确认。现行未完成委托离章提醒/确认结束规则保持不变。本报告不把剧情回访自动解释为正式离章，也不擅自让委托跨章保留。

## 7. 下一步

1. 定位并读取真实游戏数据入口及 CH02 区域/checkpoint/plan/route 定义。
2. 选定一个真实可用的旧章区域作为测试夹具；若没有合适检查点，评估仅服务本剧情的最小锚点。
3. 按实际数据完成字段级实现设计，明确活动回访上下文是否进入存档。
4. 由制作人确认回访途中自动存档策略。
5. 单独确认临时回访与委托离章的关系。
6. 完成 Work Order 和自动验收场景后，再请求功能开发批准。

## 8. 本次边界

- 本次只核验静态代码与数据流。
- 未修改 GameState、step、controller、save schema 或任何运行时代码。
- 未运行测试；不宣称功能已实现或测试通过。
- 未确认具体 CH02 checkpoint/route，后续不得把未知数据当成已存在。
