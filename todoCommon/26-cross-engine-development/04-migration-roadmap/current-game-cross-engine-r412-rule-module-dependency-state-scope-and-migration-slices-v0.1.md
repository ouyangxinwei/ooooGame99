# R4.1.2｜规则模块依赖图、状态读写范围与迁移切片 V0.1

- 仓库：`ouyangxinwei/ooooGame99`
- 审阅基线：`main`，提交前 HEAD `77f99a9765a81bc4d9563af1eed16aff3835cc87`
- 范围：当前 `game/rules/*.js` 全量模块的静态 import 关系、业务职责、GameState 读写边界、迁移分组和先后依赖。
- 研究对象：Unreal Engine（C++/Blueprint）、Unity（C#）、Godot（GDScript/C#）。
- 方法：读取当前 main 文件树和规则模块源码；汇总模块导出/API、静态 import、核心 `stepGame` 的状态传递与阶段顺序；对照 AUD-01、AUD-02、R4.1、R4.1.1。
- 限制：本轮只做源码静态审阅与桌面推演；没有运行测试、AST 分析器、真实引擎、目标语言编译或迁移代码。

## 1. 关键结论

1. 当前 main 的 `game/rules/` 实际包含 **40 个 JavaScript 文件**。AUD-01 文档正文写“38 个”，其枚举清单实际列出 **39 个**；当前文件树在这 39 个名称之外还包含 `data-check-choices.js`。因此旧 AUD-01 的数量记录存在不一致，本报告以当前 main 的 40 个文件作为 R4.1.2 迁移清单，不回写历史报告。
2. 规则层不是 40 个互不相关的纯函数。它形成若干业务依赖链：移动/几何基础、角色成长与经济、剧情/谜题/感知、战斗、状态构造与主步进、查询投影、静态数据校验。
3. 从当前可见静态 import 构建的有向图看，**未发现规则模块之间的多节点循环依赖**。这是静态声明层面的观察，不是 AST/动态加载/运行时调用图证明。
4. `step.js` 是当前规则系统的核心编排入口：按固定阶段处理 Intent、剧情事件、战斗、检查点、区域转换、奖励和自动驾驶事件，并返回新 GameState 与有序 Rule Events。
5. `stepGame` 不自行决定自动驾驶路线：它接收宿主侧提供的 `input.autopilot`，将其写入返回状态并派生状态变化事件。自动驾驶决策仍属于规则目录之外的输入/宿主边界。
6. `state.js` 创建初始 GameState；领域规则函数按输入/输出转换状态片段；`queries.js` 是只读查询聚合；`data-check*.js` 是静态内容校验链，不应被当成每逻辑步运行的玩法模块。
7. 迁移不应按文件逐个搬运。推荐按“基础值与几何 → 角色成长/经济 → 剧情/谜题/感知 → 战斗 → 状态构造与完整 step → 查询投影/数据校验”的依赖切片推进。

## 2. AUD-01 数量差异说明

| 对照项 | 数量 | 结果 |
|---|---:|---|
| AUD-01 正文范围说明 | 38 | 与清单数量不一致 |
| AUD-01 文件枚举清单 | 39 | 清单本身列出 39 个不同文件名 |
| 当前 main 文件树 | 40 | 当前审阅实际读取 40 个 `game/rules/*.js` 文件 |
| 当前清单新增/旧清单未列出 | 1 | `data-check-choices.js` |

处理原则：
- 以当前 main 文件树作为本轮迁移清单的事实基线。
- AUD-01 保留为历史审计记录，不静默改写其审计时点。
- `data-check-choices.js` 在本轮纳入；它导出 `getSetFlags`、`checkChoice`，被 `data-check-references.js`、`data-check-story.js` 使用。
- 这是一项文档覆盖范围差异，不足以推断该模块存在代码缺陷。

## 3. 40 个模块职责与状态范围清单

“状态范围”表示模块直接处理的主要领域数据，不等于对每个属性的逐行读写证明。需要逐字段精确审计的部分仍标为后续任务。

| 模块 | 主要职责 / 公开能力 | 主要状态或数据范围 | 迁移归属 |
|---|---|---|---|
| `checkpoints.js` | 检查点矩形命中与到达判定 | progress、flags、player 坐标；checkpoint 静态数据 | 基础几何/进度 |
| `combat.js` | 遭遇开始、攻击阶段、敌人/玩家战斗结算 | world.encounter、player、story 投影、Rule Events | 战斗核心 |
| `commissions.js` | 委托开放/结束条件与离开前提示 | events、flags、progress/commission 数据 | 剧情规则 |
| `constants.js` | 固定步长、状态枚举、规则事件 ID | 无 GameState 写入；常量协议 | 基础契约 |
| `data-check-assets.js` | 静态资源清单一致性校验 | 只读 data/assets | 内容校验 |
| `data-check-build.js` | Build/装备/技能数据校验 | 只读 data/build/items/skills | 内容校验 |
| `data-check-choices.js` | 选择项 flag 提取与选择数据校验 | 只读 choices/events/flags 数据 | 内容校验 |
| `data-check-combat.js` | 战斗、敌人、机关与几何数据校验 | 只读 encounters/enemies/areas 等 data | 内容校验 |
| `data-check-puzzles.js` | 谜题结构、可解性、计划 flag 推演 | 只读 puzzle/event/area data；局部模拟 flags/puzzles | 内容校验 |
| `data-check-references.js` | 跨数据 ID 引用、未完成引用检查 | 只读 data、稳定 ID | 内容校验 |
| `data-check-sounds.js` | 声音事件 ID 与资源引用校验 | 只读 sound data；依赖 core sound-event 常量 | 内容校验 |
| `data-check-story.js` | 剧情/区域/谜题/交互相关数据一致性 | 只读 events/dialogues/areas/flags 等 data | 内容校验 |
| `data-check.js` | 聚合所有 validator，输出完整数据问题 | 只读完整 game data；抛出数据错误 | 内容校验入口 |
| `enemy-behaviours.js` | 敌人阶段、形态、暴露、攻击和边界行为 | encounter 中敌人状态、area/geometry | 战斗核心 |
| `enemy-turns.js` | 敌人回合启动、推进、间距控制 | encounter 敌人状态、player/移动几何 | 战斗核心 |
| `event-status.js` | 判断事件是否完成 | events | 基础剧情状态 |
| `fight-devices.js` | 战斗机关启动、操作、推进及水位/扫掠逻辑 | world.encounter.devices、player 与机关数据 | 战斗核心 |
| `geometry.js` | 矩形重叠、扩张、线段与矩形相交等 | 纯几何值 | 基础算法 |
| `intents.js` | 创建并校验各类 Intent 普通对象 | 无 GameState 写入；Intent schema | 输入契约 |
| `item-effects.js` | 可使用物品查询与使用效果 | player.items/build/stats，可能影响 world | 角色成长/物品 |
| `movement.js` | 障碍判定、角色身体移动、朝向计算 | 位置/速度/area/flags 等显式输入输出 | 基础算法 |
| `perception.js` | 感知、揭示水道、更新临时感知结果 | world.perception、player、story/progress、area | 世界/感知规则 |
| `player-build.js` | 装备、Build 查询视图 | player.build、player.items | 角色成长 |
| `player-items.js` | 物品种类、拥有/数量查询与变更 | player.items | 角色基础数据 |
| `player-stats.js` | 汇总角色战斗属性 | player.build、items、skills、weapon data | 角色成长 |
| `pursuit.js` | 追逐路径下一点计算 | 纯坐标/几何输入与移动数据 | 基础算法/战斗支持 |
| `puzzle-hints.js` | 可用谜题提示和提示校验 | events 与 puzzle hint data | 谜题/剧情 |
| `puzzles.js` | 谜题部件位置、旗标推导、目标和操作 | puzzles、flags、player/progress、story 投影 | 谜题核心 |
| `queries.js` | 聚合玩家、区域、目标、对话、战斗、谜题等查询视图 | 只读 GameState + data；不负责提交状态变化 | 查询/表现数据边界 |
| `rewards.js` | 奖励发放、升级 | player.items/build/exp/level | 角色成长/经济 |
| `shops.js` | 商店可达、交易、商店视图 | player.items/build、world/story、shop data | 经济规则 |
| `skill-effects.js` | 技能效果定义与技能战斗属性 | 纯技能/移动效果数据，读取 player/target 参数 | 角色成长/战斗支持 |
| `skill-tree.js` | 技能点、学习/遗忘、战斗技能查询 | player.build.learnedSkills/level/exp 等 | 角色成长 |
| `stamina.js` | 体力读取、消耗、恢复 | player stats/build 的体力值语义 | 角色基础规则 |
| `state.js` | 初始 GameState 与 checkpoint autopilot 构造 | 创建八个分区；读取 checkpoint/data/RNG | 状态构造 |
| `step.js` | 唯一常规单步规则编排入口 | 提交 progress/player/flags/events/world/puzzles/autopilot；产出 events | 最后迁移的主编排 |
| `story.js` | 交互、对话、选择、事件完成、区域进入/离开 | progress、flags、events、player 位置与 story data | 剧情核心 |
| `visibility.js` | 判断对象是否显示 | 只读 flags/条件与静态数据 | 基础查询规则 |
| `weapon-upgrades.js` | 武器等级、升级费用和修正 | player.build.weaponLevels、items、weapon data | 角色成长/经济 |
| `world-map.js` | 地图视图查询 | progress、events/flags 与 map data | 查询/表现数据边界 |

### 3.1 状态所有权的初步归属

| GameState 分区 | 主要规则责任 | 当前边界判断 |
|---|---|---|
| progress | `story.js`、`step.js`、`checkpoints.js` | 剧情/区域/检查点规则更新；step 统一提交 |
| player | `movement.js`、`combat.js`、`player-*.js`、`item-effects.js`、`rewards.js`、`shops.js`、`skill-*.js`、`weapon-upgrades.js` | 多个领域函数返回新 player 片段；step 编排组合 |
| flags | `story.js`、`puzzles.js`、`step.js` | 事件和谜题条件驱动；不应由表现层直接修改 |
| events | `story.js`、`commissions.js`、`event-status.js`、`step.js` | 事件状态机；Rule Events 通知与持久化 events 状态应区分 |
| world | `combat.js`、`fight-devices.js`、`perception.js`、`step.js` | encounter/perception 临时状态；不等于引擎 World/Scene 对象 |
| puzzles | `puzzles.js`、`step.js` | 记录谜题部件逻辑位置；与场景节点分离 |
| autopilot | `state.js` 初始化；宿主输入层产生下一份状态；`step.js` 接收并提交 | 自动驾驶决策不在当前 stepGame 内完整拥有 |
| rng | `state.js` 创建初始 RNG state | 当前 40 个 rules 模块静态 import 中，只有 state.js 导入 core/rng.js；step.js 不直接更新 rng。运行时 RNG 消费位置需另查 app/其他调用路径，不能假设规则单步已消费 RNG |

重要：此表表达“主要责任归属”，不等于每个字段只能被单一模块写入。实际迁移时仍需按函数参数、返回对象和调用链逐项确认。

## 4. 当前静态依赖图

下表列出 40 个模块的直接静态 import（省略 `.js` 后缀）。这是模块依赖关系，不等于运行时调用顺序。

| 模块 | 直接依赖 |
|---|---|
| checkpoints | 无 |
| combat | checkpoints, constants, enemy-behaviours, enemy-turns, fight-devices, geometry, movement, player-stats, skill-effects, skill-tree, stamina, story |
| commissions | constants, event-status |
| constants | 无 |
| data-check-assets | 无 |
| data-check-build | item-effects, player-build, player-stats |
| data-check-choices | 无 |
| data-check-combat | checkpoints, constants, enemy-behaviours, fight-devices, geometry, movement, skill-effects |
| data-check-puzzles | puzzles |
| data-check-references | constants, data-check-choices, puzzles |
| data-check-sounds | core/sound-event, constants |
| data-check-story | checkpoints, data-check-choices, data-check-puzzles, geometry, movement, perception, puzzles, story |
| data-check | core/errors, checkpoints, data-check-assets, data-check-build, data-check-combat, puzzle-hints, data-check-puzzles, data-check-references, data-check-sounds, data-check-story, geometry, movement |
| enemy-behaviours | constants, geometry, movement, pursuit |
| enemy-turns | enemy-behaviours, movement |
| event-status | constants |
| fight-devices | movement |
| geometry | 无 |
| intents | 无 |
| item-effects | constants, player-items, player-stats |
| movement | 无 |
| perception | checkpoints, constants, story, visibility |
| player-build | constants, player-items, player-stats, weapon-upgrades |
| player-items | 无 |
| player-stats | core/errors, skill-tree, weapon-upgrades |
| pursuit | geometry, movement |
| puzzle-hints | event-status |
| puzzles | constants, movement, story |
| queries | combat, enemy-behaviours, fight-devices, enemy-turns, event-status, constants, item-effects, puzzles, shops, skill-tree, stamina, story, visibility |
| rewards | constants, player-items |
| shops | constants, player-items, story, weapon-upgrades |
| skill-effects | movement |
| skill-tree | constants |
| stamina | 无 |
| state | core/errors, core/rng, constants, geometry, puzzles |
| step | core/errors, checkpoints, combat, constants, fight-devices, intents, item-effects, movement, perception, player-build, player-stats, puzzles, rewards, shops, skill-tree, state, story, weapon-upgrades |
| story | checkpoints, commissions, constants, event-status, visibility |
| visibility | 无 |
| weapon-upgrades | constants, player-items |
| world-map | event-status |

### 4.1 依赖图的层次观察

- **叶子/基础模块**：constants、geometry、movement、intents、visibility、stamina、player-items、event-status、checkpoints 等。它们不依赖主编排入口。
- **组合规则**：pursuit、enemy-behaviours、enemy-turns、fight-devices、player-stats、player-build、weapon-upgrades、puzzles、story、perception、shops、combat 等。
- **聚合入口**：queries、data-check、step。它们横跨多个子系统，但职责不同：查询、静态数据校验、单逻辑步编排不能混为一体。
- **外部基础依赖**：core/errors、core/rng、core/sound-event。目标语言迁移需要为这些语义建立对应实现或显式协议。

基于当前静态 import 列表，未观察到多节点循环依赖；但尚未执行 AST 依赖解析、动态 import/require 检测、调用图分析或运行时模块加载测试。不能将此结论写成“整个项目不存在循环依赖”。

## 5. stepGame 的状态读写与固定编排顺序

当前 `step.js` 源码注释和实现确认单步顺序：

1. 依次处理 Intent（保持输入生产顺序）。
2. 处理进入区域事件、对话、任务和 flags。
3. 更新正在进行的 encounter。
4. 检查当前位置是否触发新的 encounter。
5. 检查 checkpoint；事件/战斗进行中时不能形成可保存状态。
6. 处理出口与区域切换，并在新区域执行进入事件。
7. 发放本步完成/击败所产生的奖励。
8. 派生 autopilot 状态变化事件。

单步输出：
- 新 GameState：顶层复制后替换 progress、player、flags、events、world、puzzles、autopilot。
- 有序 Rule Events：按本步发生顺序累积，最后返回。
- 本函数不直接提交存档、不调用渲染、不操作引擎场景对象。

需要特别保留的语义：
- Intent 顺序是行为契约，不应由目标语言的无序容器替代。
- 区域转换在同一个逻辑步中同时更新区域、位置/朝向和进入事件。
- checkpoint 的可保存判断依赖本步结束时的 story/encounter 状态。
- rewards 在 checkpoint/区域转换阶段之后处理；不能随意调整阶段顺序。
- autopilot 下一状态由输入提供，step 只提交并派生变化事件。
- 返回对象是新的顶层状态，但不能据此推断所有嵌套对象在每条分支都已深复制。

## 6. 建议的迁移切片与依赖顺序

### Slice 0｜冻结协议和基础数值语义

范围：
- constants、Intent 类型和字段契约；
- core/errors、core/rng、core/sound-event 的语义映射；
- JSON/稳定 ID/事件顺序/有限数值/空值约定。

验收重点：
- 枚举 ID 与字段名称一致；
- 缺字段/null/零值/false 分离；
- RNG uint32 运算逐步一致；
- 不引入引擎对象引用。

### Slice 1｜几何、移动与位置判定

范围：
- geometry、movement、checkpoints、pursuit、visibility。

依赖：
- Slice 0 的基础类型、坐标和数值约定。

验收重点：
- 逻辑坐标单位、矩形边界、轴向移动、速度与固定步时间；
- 碰撞边界和浮点容差；
- 可见性条件只读取规则状态，不依赖 Renderer/Node/Actor。

### Slice 2｜玩家成长、物品与经济

范围：
- player-items、stamina、skill-tree、weapon-upgrades、player-stats、player-build、skill-effects、item-effects、rewards、shops。

依赖：
- Slice 0 数据/ID/数值约定；
- Slice 1 几何只在可达判定或技能位移中按需使用。

验收重点：
- Build/items 的复制和所有权；
- 数量、等级、经验与费用边界；
- 装备/技能/武器 ID 引用；
- 交易、奖励、升级的失败原子性和事件输出。

### Slice 3｜剧情、谜题与感知

范围：
- event-status、commissions、story、puzzles、puzzle-hints、perception、world-map。

依赖：
- Slice 0 状态 ID/事件协议；
- Slice 1 几何与位置；
- Slice 2 的 player 数据接口（只在需要角色状态时）。

验收重点：
- progress/flags/events 的状态机；
- 事件完成与 Rule Events 通知顺序；
- 谜题离散部件状态和 flags 推导；
- perception 作为 world 临时状态；
- world-map/query view 不把 UI 表现对象写回规则状态。

### Slice 4｜战斗子系统

范围：
- enemy-behaviours、enemy-turns、fight-devices、combat；复用 Slice 1～3 和 Slice 2 的角色属性/技能接口。

依赖：
- geometry/movement/pursuit；
- player-stats/skill-effects/stamina；
- story/event-status；
- encounter/world 数据契约。

验收重点：
- 敌人回合、玩家动作、命中、机关和战斗结算顺序；
- encounter 状态的创建/清理；
- 失败/胜利时 story/events/flags 与 world 的一致性；
- 不能把 Actor/Node 生命周期作为战斗规则阶段。

### Slice 5｜状态构造与完整逻辑步

范围：
- state、step。

依赖：
- Slice 0～4 的规则 API 和数据契约；
- 明确外部 autopilot 输入协议。

验收重点：
- createInitialState 八分区构造；
- stepGame 的阶段顺序、Intent 顺序、Rule Events 顺序；
- 新旧状态隔离；
- checkpoint/区域转换/奖励/战斗同一步交互；
- 相同输入和 RNG 状态得到可重放结果。

这是最重要但应最后集成的切片。不要在领域规则尚未稳定时先移植整个 stepGame。

### Slice 6｜查询投影与数据校验

范围：
- queries；
- data-check-assets/build/choices/combat/puzzles/references/sounds/story、data-check。

依赖：
- queries 依赖主要领域规则 API；
- validators 依赖对应数据 schema 与领域查询/几何规则。

验收重点：
- 查询只读，不改变 GameState；
- UI 需要的展示模型与领域状态分离；
- 数据校验在编辑器导入/构建期运行，不放进每逻辑步；
- 对错误输出和稳定 ID 保持可追踪性。

Slice 6 可与 Slice 2～4 的规则实现并行准备；完整 validator 聚合应等相关 schema 稳定后再收敛。

## 7. 风险与需要补证据的事项

| ID | 风险/未知 | 影响 | 建议处理 |
|---|---|---|---|
| R412-01 | AUD-01 38/39 与当前 40 文件数量不一致 | 模块清单可能漏项 | 本报告以当前 40 文件为基线；后续 AUD-01 若重审再单独修订 |
| R412-02 | 静态 import 图不是运行时调用图 | 可能遗漏动态加载、回调依赖和隐式耦合 | 未来需要时再做 AST/调用图分析；当前不阻塞路线设计 |
| R412-03 | stepGame 只接收 autopilot 下一状态 | 自动驾驶逻辑迁移边界容易误判 | R4.4 输入/自动驾驶适配阶段单独追踪宿主侧产生者 |
| R412-04 | rng 在 rules 模块中的消费路径不清楚 | 可能误以为每个规则步都会推进 RNG | 追踪 core/rng 的全仓库调用点和 RNG state 写回路径；未确认前不端口 RNG 消费闭环 |
| R412-05 | GameState 嵌套别名与复制策略并非所有模块一致 | 跨语言值语义/引用语义不同 | 按领域切片建立旧状态不变和嵌套独立性用例 |
| R412-06 | data-check* 与运行时规则职责不同 | 把内容校验误放入每帧会造成成本和架构耦合 | 保留为编辑器/导入/构建期 validator 端口 |
| R412-07 | queries 组合领域模块并生成展示视图 | 容易把 UI view model 当成持久化状态 | 单独定义只读查询接口和引擎 UI view adapter |
| R412-08 | 目标语言与引擎均未选择 | 具体类型/集合/API 决策无法冻结 | 先保持行为契约；首个微型端口另行授权 |

## 8. R4.1.2 验收状态

- [x] 以当前 main 文件树确认 40 个规则模块。
- [x] 对照 AUD-01，记录正文 38、清单 39、当前 40 的数量差异。
- [x] 整理 40 个模块的主要职责、直接静态依赖和迁移分组。
- [x] 识别 stepGame 的状态提交边界与固定阶段顺序。
- [x] 初步划分 GameState 八分区的主要规则责任。
- [x] 提出分层迁移切片及依赖顺序。
- [ ] 逐字段/逐函数建立完整读写集合与别名分析。
- [ ] 追踪 RNG 在全仓库的真实消费和写回路径。
- [ ] AST 级依赖/动态加载/运行时调用图验证。
- [ ] 选择首个目标语言并批准微型端口（当前不做）。

## 9. 下一步建议

建议进入 **R4.1.3｜规则迁移验收矩阵与最小端口候选选择**，但先不写目标语言代码。具体工作：
1. 将 CASE-01～CASE-05 映射到 Slice 0～5，指出哪些迁移切片已有行为向量、哪些没有。
2. 为每个 Slice 设定输入、输出、状态分区、事件顺序、不变量和失败语义。
3. 选出一个最小端口候选进行桌面比较（建议先比较 RNG、geometry/movement 两类的风险和工作量），不默认决定 C++/C#/GDScript。
4. 形成“何时值得开始第一个目标语言端口”的准入条件。

本阶段仍然不检查硬件、不安装引擎、不创建真实工程、不改正式游戏代码、不运行目标引擎。

---

**结论状态：R4.1.2 静态依赖与迁移切片分析完成。** 本文不代表 40 个模块已经逐个完成目标语言移植或运行时验证。
