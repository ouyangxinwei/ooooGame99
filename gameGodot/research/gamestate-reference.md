# Godot 代码参考 002：GameState 状态数据结构

- **定位：** 面向未来迁移的状态数据结构参考，不是完整 Godot 状态系统。
- **源码基准：** `e957a057c41c16bbb87a4fc941238cab0d615395`（ooooGame99）。
- **源代码：** `game/rules/state.js`、`game/rules/step.js`、`game/save/save-codec.js`。
- **参考代码：** [GameState.gd](../code/GameState.gd)。
- **参考语言：** GDScript（按 Godot 4 风格表达，未来版本需重新核对）。
- **当前阶段：** 仅静态阅读源码并撰写代码草案；未创建 Godot 工程、未导入/解析/运行/测试。

## 1. 选择原因

GameState 是规则层在模块之间传递的核心数据契约，也是存档的主要数据载体。先理解状态结构，能帮助后续规则模块采用一致的数据边界。

当前 JS 项目并非把所有运行时内容塞进 GameState：控制器、输入模式、调度器和 UI 通知等由应用层管理。因此，Godot 参考类只表达八个 GameState 分区，不代替整个游戏运行时。

## 2. 顶层结构

当前 `createInitialState()` 返回八个顶层分区，`tests/rules/state.test.js` 的源码也明确断言该结构：

| 分区 | 当前职责 / 主要字段 | 参考处理 |
|---|---|---|
| `progress` | `chapterId`、`areaId`、`enteredAreaId`、`checkpointId`、`quests`、`objectiveId`、`stage` | 普通数据字典；稳定 ID |
| `player` | `x`、`y`、`facing`、`moving`、`build`、`items` | 角色逻辑数据，不直接保存节点/组件 |
| `flags` | `{ flagId: true }` | ID 到布尔值的映射 |
| `events` | `{ eventId: eventState }`；可有完成态或运行时进行中态 | 事件 ID 与状态数据分离 |
| `world` | 运行时遭遇战、感知等临时世界数据 | 暂存字典；注意当前存档要求为空 |
| `puzzles` | `{ puzzleId: { partId: position } }` | 保存逻辑位置，不保存场景对象引用 |
| `autopilot` | 计划、步骤、阶段、路线、路点、停滞和交互等待信息 | 逻辑进度数据，不保存节点引用 |
| `rng` | `seed`、`state` | 显式保存随机数状态 |

## 3. 当前代码草案的设计

`GameState.gd` 采用轻量 `RefCounted` 数据类，保留八个顶层 Dictionary：

- 不把每个动态业务字段提前定义成 GDScript 强类型属性，避免在源数据结构仍会演进时过早锁定。
- 注释标出从 JS 源码确认的主要字段，便于未来继续细化。
- `duplicate_state()` 深复制各分区中的 Dictionary/Array。
- `to_dictionary()` 返回与当前 JS 顶层结构对应的独立字典副本。
- 不在该类中创建初始状态，不生成 checkpoint autopilot，也不负责存档校验/迁移。

Dictionary 是当前阶段的低耦合参考方案，不是最终架构结论。未来若字段稳定、需要编辑器可见性或静态类型约束，再评估类型化子数据类；无需现在建立大量类。

## 4. 初始状态生成边界

当前 JS 的 `createInitialState({ data, checkpointId, seed })` 不只是创建空对象。它会检查 checkpoint、area 和 autopilot plan step；根据任务数据建立 quests；从 checkpoint 设置 progress/player；复制初始 build/items；生成谜题 flags；建立空 events/world/puzzles；建立 checkpoint 对应 autopilot；最后初始化 RNG。

本次不把这段逻辑复制进 Godot 类：它依赖 checkpoint、游戏数据、谜题规则、几何和 RNG 模块，适合未来单独设计状态工厂参考。当前先把数据契约说明清楚。

## 5. 运行时状态与存档边界

当前存档 schema 为 V4。外层结构包含 `schemaVersion`、`createdAt`、`gameVersion`、`checkpointId` 和 `state`。存档状态包含八个分区，但不是任意时刻都能直接保存：

- `world.perception` 保存前会被剔除；当前 Save V4 验证要求最终 `world` 为空。
- 遭遇战进行中时 world 非空，不能形成有效存档。
- `events` 中的进行中事件不能进入有效存档。
- 保存时还要符合 checkpoint、autopilot 等字段的语义约束。
- 控制器运行状态、暂停、输入模式、调度器、通知等不属于 GameState，也不属于当前存档。

因此，`GameState.gd` 的 `to_dictionary()` 只负责输出数据副本，不代表输出结果已经符合存档条件。未来真正实现存档时，应单独设计 Save Adapter、版本迁移和验证层。

## 6. 与已有研究资料的关系

仓库已有更深入的状态/存档审计，本文件不重复展开全部字段验证矩阵：

- [AUD-02：GameState 与存档可序列化边界审计](../../todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud02-gamestate-save-v0.1.md)
- [R4.1.1：GameState 字段类型映射与风险案例](../../todoCommon/优先做/26-cross-engine-development/04-migration-roadmap/current-game-cross-engine-r411-gamestate-field-type-mapping-and-risk-cases-v0.1.md)
- [R4.1.2：规则模块依赖、状态读写范围与迁移切片](../../todoCommon/优先做/26-cross-engine-development/04-migration-roadmap/current-game-cross-engine-r412-rule-module-dependency-state-scope-and-migration-slices-v0.1.md)

## 7. 第二轮自我检查：当前可能不够全面的部分

| 缺口 | 当前未覆盖原因 | 未来真正迁移时要补什么 |
|---|---|---|
| 各分区全部嵌套字段与类型 | 本次只记录状态工厂注释和审计确认的主要字段；事件/world 等运行时结构会变化 | 按当时源码重新做逐字段清单，区分必填、可选、null 和动态 ID |
| `createInitialState` 完整实现 | 依赖 checkpoint、data、puzzle flags、RNG 等其他规则模块 | 单独决定是否需要 Godot 状态工厂，并对照届时数据加载方式 |
| `stepGame` 状态更新语义 | 主步进包含八个阶段和大量规则依赖，不适合塞入数据 DTO | 后续单独研究固定步进、阶段顺序、Intent 和 Rule Events |
| Save V4 完整迁移/验证 | 本次目标是状态数据参考，不是存档系统 | 未来实现 Save Adapter、schema 版本、旧档迁移和拒绝策略 |
| RNG 跨语言一致性 | JS RNG 可能依赖 32 位无符号运算语义；本文件只保存 seed/state 形状 | 重新核对算法、整数溢出和序列一致性 |
| Dictionary 最终适用性 | 灵活但静态类型约束较弱，编辑器可见性有限 | 根据届时项目规模决定 Dictionary、Resource 或类型化数据类 |
| 深复制语义 | 当前草案复制 Dictionary/Array，不覆盖 Object、Resource、Node 等引擎对象 | 保持存档/规则数据为纯值；引擎对象在宿主层按稳定 ID 重建 |
| 源码版本漂移 | 当前代码绑定到记录的 commit，不代表未来源代码不变 | 真正迁移前检查对应源模块是否变化，再更新字段和示例 |

## 8. 本次完成范围与未完成范围

**已完成：**
- 静态阅读当前 `state.js`、`step.js`、`save-codec.js` 和状态测试源码。
- 结合仓库已有 AUD-02 / R4.1.1 / R4.1.2 研究，确认八分区、初始状态构造边界和存档边界。
- 更新 Godot 的 GameState 数据类参考草案。
- 记录实现思路、源文件对应关系和已知不完整项。

**明确未做：**
- 没有准备或安装 Godot 环境。
- 没有创建 Godot 工程、导入脚本、解析、编译或运行。
- 没有执行测试，也没有声称 GDScript 草案可运行。
- 没有迁移完整状态工厂、step 规则、存档系统或控制器。

下一份值得研究的 Godot 代码参考是固定逻辑步进 `game/rules/step.js`。它比 GameState 数据类复杂得多，建议先做阶段顺序和依赖关系说明，再决定是否只写精简的 GDScript 结构草案，不直接翻译整份主步进。
