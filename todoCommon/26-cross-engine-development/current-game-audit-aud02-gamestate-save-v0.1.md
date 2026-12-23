# AUD-02｜GameState 与存档可序列化边界审计 V0.1

- 日期：2026-12-23
- 仓库：`ouyangxinwei/ooooGame99`
- 分支：`main`
- 审计基线：本轮读取的 AUD-01 报告提交 `f8d48d81a8d321b89b34ff1c2852cb386c04158b`
- 对应问题：R0 初步审计中的 AUD-02
- 范围：`game/rules/state.js`、`game/save/*`、`game/app/controller.js`、`game/app/session-saves.js`，以及状态/存档相关测试与现有存档 fixture。
- 方法：静态阅读状态构造器、保存/恢复流程、迁移与验证逻辑、测试断言和代表性 JSON fixture。
- 限制：本轮没有运行 Node 测试、没有生成新存档、没有执行浏览器试玩或真实引擎验证。

## 1. 结论摘要

**AUD-02 初步通过：当前 GameState 的持久化部分已经采用明确、版本化、以 JSON 为基础的数据契约；但运行时 GameState 不能不加区分地整体当作持久化状态。**

主要结论：

1. GameState 顶层由固定的八个分区组成：`progress`、`player`、`flags`、`events`、`world`、`puzzles`、`autopilot`、`rng`。
2. 当前存档 schema 为 **V4**，存档结构明确包含版本、创建时间、游戏版本、检查点 ID 和完整状态数据。
3. 保存前会复制状态；短暂的感知显示状态 `world.perception` 不写入存档；存档中的 `world` 必须为空。遭遇战状态不会被存档。
4. 运行中的剧情事件若处于 `in_progress`，也不能进入有效存档。存档只允许已经完成的事件记录。
5. 控制器运行状态、暂停状态、输入模式、帧调度器、通知和提醒等运行时管理信息不属于 GameState，也不会被存档恢复。
6. 存档读取经过 JSON 解析、版本迁移、严格字段校验和语义校验；当前测试源码覆盖了往返恢复、旧版本迁移、错误字段拒绝及状态独立复制。

**跨引擎意义：** 当前存档数据结构是比引擎对象更合适的跨引擎持久化边界。未来引擎侧应把 Actor / GameObject / Node 等运行时对象映射到稳定 ID 和纯数据，不应把引擎对象引用塞进此存档契约。

## 2. GameState 顶层结构

`game/rules/state.js` 的模块说明和 `tests/rules/state.test.js` 均确认，初始状态具有以下八个顶层分区：

| 分区 | 当前字段/内容 | 职责 | 持久化判断 |
|---|---|---|---|
| `progress` | `chapterId`、`areaId`、`enteredAreaId`、`checkpointId`、`quests`、`objectiveId`、`stage` | 章节、区域、检查点、任务和目标进度 | 存档核心字段 |
| `player` | `x`、`y`、`facing`、`moving`、`build`、`items` | 角色位置、朝向、移动标记、成长配置和物品 | 存档核心字段 |
| `flags` | `{ flagId: true }` | 已触发的游戏标记 | 存档核心字段 |
| `events` | `{ eventId: { status } }` | 剧情/事件完成状态；运行时也可能有进行中事件 | 只允许完成态进入存档 |
| `world` | 运行时遭遇战、感知显示等临时世界状态 | 当前世界中的短期动态状态 | 存档必须为空；感知显示会被排除 |
| `puzzles` | `{ puzzleId: { partId: positionIndex } }` | 已触碰谜题的可移动部件位置 | 存档核心字段 |
| `autopilot` | 计划、步骤、阶段、路线、路点进度、停滞信息和交互等待字段 | 自动驾驶进度 | 存档核心字段，但保存时必须满足检查点约束 |
| `rng` | `seed`、`state` | 可复现随机数状态 | 存档核心字段 |

### 2.1 player.build 的固定字段

当前存档验证要求 `build` 恰好包含以下七个字段：

- `weaponId`
- `equipment`
- `level`
- `exp`
- `weaponLevels`
- `learnedSkills`
- `carriedSkillId`

`items` 以物品 ID 为键、数量为值；装备槽位通过 ID 关联装备数据。存档验证会根据当前游戏数据检查武器、装备、技能、等级、物品数量等引用是否有效。

这是一种数据 ID 关联方式，而不是直接保存引擎对象，适合作为未来资源/实体映射的基础。

### 2.2 autopilot 的固定字段

存档验证要求 `autopilot` 恰好包含：

- `planId`、`stepIndex`、`phase`、`routeId`、`waypointIndex`
- `bestDistance`、`stallSteps`、`stuckReason`
- `actionSent`、`waitSteps`、`seenLineIndex`

保存时还会检查计划步骤是否属于当前检查点、路线是否属于当前区域、路点索引是否有效，以及是否存在尚未处理的交互/对话等待。

## 3. 哪些状态可以保存，哪些不能

### 3.1 可以进入当前存档的状态

- 章节、区域、检查点、任务、目标和阶段进度。
- 角色位置、朝向、成长、装备、技能和物品。
- 已完成的剧情事件及其产生的标记。
- 谜题部件的离散位置。
- 检查点对应的自动驾驶路线进度。
- 随机数生成器的种子和当前状态。

这些字段主要由字符串、布尔值、有限数值、数组和普通对象构成，并由验证器检查类型和引用有效性。

### 3.2 明确不保存或不能保存的状态

| 状态 | 代码证据 | 处理方式 |
|---|---|---|
| `world.perception` | `save-codec.js` | 保存时从 world 中剔除；它只是短时显示效果，不是永久进度 |
| `world.encounter` | `combat.js`、`step.js`、`save-validation.js` | 遭遇战进行中或失败未清理时 world 非空；存档验证拒绝 |
| 进行中的剧情/对话事件 | `save-validation-story.js` | `status: "in_progress"` 明确拒绝；必须到允许保存的状态 |
| 控制器运行状态 | `controller.js` | `RUNNING / PAUSED / FAILED` 等由控制器管理，不在 GameState |
| 输入模式与输入队列 | `controller.js`、`input/*` | 手动/自动驾驶模式及待消费输入不属于存档状态 |
| 帧调度与暂停期间时间 | `step-scheduler.js`、`controller.js` | 恢复时重置调度器，不回放暂停期间时间 |
| 通知、谜题提醒、失败重启标记等 | `controller.js`、`player-notices.js`、`puzzle-reminder.js` | 属于应用运行时辅助状态，不随存档恢复 |

### 3.3 world 的特别边界

当前 `world` 分区在运行时并非永远为空：

- `combat.js` 将遭遇战状态放在 `world.encounter`。
- `perception.js` 将短暂感知状态放在 `world.perception`。
- `step.js` 规定遭遇战结束时清除 encounter；检查点在事件或遭遇战进行期间不可保存。
- `save-codec.js` 只主动剔除 `perception`，随后保存其余 world。
- `save-validation.js` 要求存档 world 是空对象。

因此，当前保存边界不是“把任何时刻的 GameState 原样 JSON 化”，而是“只允许符合检查点条件的持久化快照”。若未来增加新的临时 world 字段，必须决定它是需要恢复的持久进度，还是应在保存前排除；不能默认把它写入存档。

## 4. 当前存档 schema 与验证规则

### 4.1 存档外层结构

当前 schema V4 的存档对象为：

```js
{
  schemaVersion: 4,
  createdAt: "ISO timestamp string",
  gameVersion: "game version string",
  checkpointId: "checkpoint id",
  state: {
    progress, player, flags, events,
    world, puzzles, autopilot, rng
  }
}
```

### 4.2 严格字段策略

`save-validation.js` 对 schema V4 使用封闭字段策略：

- 外层只允许 `schemaVersion`、`createdAt`、`gameVersion`、`checkpointId`、`state`。
- `state` 只允许八个标准分区。
- `progress`、`player`、`autopilot`、`rng` 各自只允许声明字段。
- `world` 必须为空对象。
- 角色坐标必须是有限数值；朝向必须属于 east/west/north/south；移动标记必须是布尔值。
- RNG 的 seed/state 必须是 0 到 2^32-1 范围内的整数。
- 物品、装备、技能、任务、事件、谜题、路线和检查点 ID 必须与当前游戏数据一致。
- 进行中事件、未完成的交互等待、不匹配的检查点和非法路点都会被拒绝。

这种封闭 schema 有利于发现错误和防止未知字段悄悄进入存档，但每次新增持久化字段都必须明确更新 schema、验证规则和迁移路径。

### 4.3 JSON 与独立副本

`serializeSave()` 使用 `structuredClone` 生成独立状态副本；`saveToText()` 再通过 `JSON.stringify` 生成可读文本。读取时依次执行 JSON 解析、迁移、完整验证，再通过独立副本返回状态。

现有测试源码明确覆盖：

- serialize → JSON text → parse → deserialize 的状态往返一致性（包含 autopilot 和 RNG）。
- 恢复结果与输入状态是不同对象。
- 初始状态也可形成有效存档。
- 缺字段、额外字段、错误类型、非法坐标、错误 RNG、非法路线等被拒绝。
- world 中出现未定义内容时被拒绝。

注意：JSON 不是任意 JavaScript 对象的无损序列化格式。未来如果引入 Map、Set、函数、类实例、引擎对象引用、循环引用或特殊数值，必须先定义显式数据转换；不要依赖 `JSON.stringify` 自动处理。

## 5. 旧版本迁移策略

当前 `SAVE_SCHEMA_VERSION = 4`，已有迁移链：

| 迁移 | 已记录的结构变化 |
|---|---|
| V1 → V2 | 增加任务、目标、阶段、事件和 flags；补齐 autopilot 计划步骤及对话等待字段 |
| V2 → V3 | 增加玩家 build 与 items |
| V3 → V4 | 增加 weaponLevels、learnedSkills、carriedSkillId 和 puzzles |

`save-migrations.js` 明确要求：修改存档结构时提高 schema 版本，增加旧版本迁移函数，并在 `tests/fixtures/saves/` 保留旧版本 fixture，增加“迁移并恢复”测试。

迁移逻辑针对历史版本做固定解释；未知字段不会被随意猜测覆盖，而会留给后续验证拒绝。这有助于避免静默篡改玩家进度。

## 6. 当前不属于 GameState 的控制器状态

`controller.js` 除了持有 GameState，还持有一批应用运行时状态，例如：

- `runStatus`、`versionStatus`、`failure`；
- 帧调度器、掉帧观察状态；
- `controlMode`、自动驾驶路线选择；
- `restartPending`、`nextChapterAsked`；
- `runCount`；
- 手动输入对象、通知和谜题提醒服务。

这些内容不属于八分区 GameState，也没有被 `save-codec.js` 序列化。恢复存档时，控制器以恢复后的 GameState 替换当前状态，并重置调度器/输入等运行时流程。

跨引擎设计时应继续保持这条边界：引擎帧状态、输入设备状态、UI 通知、场景对象生命周期和暂停标记，不应未经设计就写入玩家长期存档。

## 7. 跨引擎复用判断

| 内容 | 当前判断 | 面向 Unreal / Unity / Godot 的建议 |
|---|---|---|
| progress / flags / completed events | **高复用候选** | 保留稳定 ID 和明确枚举；映射到各引擎数据类型 |
| player build / items | **高复用候选** | 保留 ID/数量/等级数据；引擎装备对象在加载时重建 |
| puzzles | **高复用候选** | 保存离散逻辑位置，不保存场景节点/组件引用 |
| autopilot | **高复用候选，但需接口适配** | 保存逻辑计划进度；路径/Actor 引用应在引擎侧重新解析 |
| rng | **高复用候选，需验证语言语义** | 固定整数宽度、溢出和位运算规则，必要时做跨语言序列一致性测试 |
| world encounter / perception | **运行时状态，当前不持久化** | 引擎侧按规则重新建立临时对象；如未来需要战斗中存档，必须另行设计 |
| controller / scheduler / input / UI state | **应用或引擎运行时状态** | 由各引擎生命周期和服务实现，不放入玩家存档 |
| schema / migration / validation | **契约思想可复用，代码可能需改写** | 用同一份字段规范和测试案例，分别实现目标语言序列化与验证 |

## 8. 发现的问题与后续注意事项

1. **GameState 不是所有运行时信息的总集合。** 控制器和 UI 还持有其他状态；未来迁移时必须分别建模，不能只搬八个分区就认为完整复刻了运行体验。
2. **存档依赖当前游戏数据。** 存档保存的是 checkpoint、武器、物品、技能、事件、路线等 ID；验证会查当前 data。跨版本或跨引擎时需要维持 ID 稳定，或者提供显式内容 ID 重映射。
3. **`gameVersion` 当前被要求为字符串。** 本轮看到的 `validateSave()` 检查它存在且为非空字符串；内容兼容性主要还需结合迁移和数据校验流程，不能仅凭该字段存在就认为已实现完整版本兼容策略。
4. **保存时机是契约的一部分。** 只允许检查点的稳定状态进入存档；如果未来改成任意时刻保存，需要扩展 world、事件、战斗和控制器相关规则，不能只增加一个保存按钮。
5. **跨语言 RNG 需要专项验证。** 当前算法使用 JavaScript 的无符号位运算和 `Math.imul`；其他语言需明确 32 位无符号溢出语义，不能只复刻公式外观。

## 9. 未覆盖与限制

本轮没有：

- 执行 `npm test` 或单独运行任何测试；
- 对所有运行时状态做动态快照采集；
- 对所有 data ID 和历史版本存档做全量兼容性回放；
- 验证不同 JavaScript 引擎或其他语言的 RNG 序列一致性；
- 验证 Unreal、Unity、Godot 的文件存储、序列化或对象恢复 API；
- 修改正式游戏代码。

报告中的测试结论是“源码中存在相应测试用例”，不是“本轮测试运行通过”。

## 10. 后续建议

1. 继续 AUD-03：抽查地图、敌人、技能、物品和资源引用的数据结构，判断哪些是稳定逻辑数据、哪些是引擎资产引用。
2. 在 AUD-03 后，结合 AUD-01/AUD-02 的结果选择一个小样例，优先考虑规则状态 + 稳定 ID + 存档恢复的闭环。
3. 暂不为主游戏新增跨引擎抽象，也不改变现有 schema；如需修改存档字段，应先走独立设计与迁移评审。

**最终结论：当前 GameState 的检查点持久化契约已经相对清晰，并具备跨引擎数据复用价值；需要迁移的是稳定数据和规则语义，而不是浏览器/控制器运行时对象。AUD-02 初步完成，后续仍需 AUD-03 验证静态数据与资源 ID 的稳定性。**
