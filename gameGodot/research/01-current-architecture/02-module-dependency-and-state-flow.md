# 阶段 1.4–1.5：模块职责、依赖关系与数据流审计

> 状态：阶段 1.4、1.5 已完成（静态源码研究范围内）。
> 当前仓库基准：`cf780f704e27b265876c49297fe125bbade3e032`。
> 游戏源码校验：`game/` 子树与 R4.1.2 审阅基准 `77f99a9765a81bc4d9563af1eed16aff3835cc87` 的 232 个文件 blob SHA 全部一致；本报告复核的游戏代码没有相对 R4.1.2 的变更。
> 方法：静态阅读关键入口、状态工厂、规则编排、输入适配、存档、渲染/UI 边界；复用并核验既有 R4.1.2、AUD-02、R4.1.1；对旧 GDScript 草案对应的关键 JS 文件做 blob SHA 比较。
> 限制：没有运行 Node 测试、浏览器游戏或 Godot；没有做全仓 AST/运行时调用图。这里的“完成”指静态模块边界与数据流研究完成，不代表所有 189 个 JS 文件逐行审计或迁移实现完成。

## 1. 结论

当前游戏的结构可明确分成八个相互连接、但职责不同的层次：

1. **浏览器入口与应用组合层**：负责装配数据、输入、存储、会话和页面。
2. **基础能力层（core）**：错误、冻结、日志、运行状态、控制模式、设备标识、版本、声音事件、随机数状态。
3. **输入适配层（input）**：将键盘、触屏、Gamepad、菜单或自动驾驶转换为规则可理解的 Intent。
4. **规则层（rules）**：纯数据规则和单逻辑步编排；不依赖 DOM、Canvas、浏览器设备 API 或 Godot Node。
5. **静态数据层（data）**：区域、剧情、敌人、装备、技能、奖励、地图、自动驾驶计划和资源映射。
6. **存档层（save + app 存储适配）**：将满足检查点约束的状态投影成版本化 JSON，并在加载时迁移、验证和恢复。
7. **表现层（render + ui + asset）**：Canvas 2D 负责主要世界画面，DOM/CSS 负责界面，资源目录提供图像和音频。
8. **浏览器宿主服务**：帧循环、localStorage、下载、Gamepad API、视口、AudioContext、网络版本检查等。

最重要的架构结论：

- `GameState` 是领域运行状态，不等于整个应用运行时。
- `stepGame` 是单逻辑步规则入口，不是浏览器帧循环。
- `Intent` 是设备/自动驾驶到规则层的稳定输入契约。
- `Rule Events` 是单步产生的通知；它与 `GameState.events` 中的剧情事件状态不是同一概念。
- Renderer/UI 是规则状态的只读消费者；不应成为游戏规则的事实来源。
- 当前静态规则 import 图未发现多节点循环依赖；该结论只覆盖静态 import，不代表全仓动态调用图证明。

## 2. 研究基线与已有研究核验

### 2.1 当前游戏源码没有相对 R4.1.2 变化

比较当前仓库 `cf780f704e27b265876c49297fe125bbade3e032` 与 R4.1.2 审阅基准 `77f99a9765a81bc4d9563af1eed16aff3835cc87`：

- 两个版本的 `game/` 文件均为 232 个。
- 路径集合完全相同：无新增、删除文件。
- 232 个文件的 Git blob SHA 全部相同：无文件内容变化。

因此，R4.1.2 对 40 个 `game/rules/*.js` 文件的静态依赖表和迁移切片仍对应当前源码，不需要重做整份规则审计。本报告补充 app/input/save/render/ui/data 的系统边界，并把旧审计作为证据引用。

### 2.2 旧 Godot 草案的源码对应关系

将旧草案基准 `e957a057c41c16bbb87a4fc941238cab0d615395` 与当前基准的关键 JS 文件比较：

| JS 源文件 | 比较结果 | 对已有草案的影响 |
|---|---|---|
| `game/rules/movement.js` | blob SHA 完全一致 | `MovementRules.gd` 的源码依据未漂移 |
| `game/rules/state.js` | blob SHA 完全一致 | `GameState.gd` 的八分区/初始状态依据未漂移 |
| `game/rules/intents.js` | blob SHA 完全一致 | `IntentData.gd` 的类型 ID 与字段依据未漂移 |
| `game/rules/step.js` | blob SHA 完全一致 | `step-flow-reference.md` 的核心顺序仍对应当前源码 |
| `game/save/save-codec.js` | blob SHA 完全一致 | 存档编解码的旧参考依据未漂移 |

注意：源码一致只证明参考草案仍对应这些 JS 文件；不证明 GDScript 能在目标 Godot 版本编译或运行。

### 2.3 应复用的既有研究

- `research/01-current-architecture/01-structure-inventory.md`：目录、入口和首轮运行路径。
- `research/current-code-mapping.md`：现有模块到 Godot 的概念映射。
- `research/gamestate-reference.md`：八分区状态结构。
- `research/step-flow-reference.md`：单步规则顺序和宿主调度边界。
- `research/intent-input-contract.md`：Intent 类型和输入边界。
- `todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud02-gamestate-save-v0.1.md`：GameState 与存档边界。
- `todoCommon/优先做/26-cross-engine-development/04-migration-roadmap/current-game-cross-engine-r411-gamestate-field-type-mapping-and-risk-cases-v0.1.md`：字段类型、空值和风险。
- `todoCommon/优先做/26-cross-engine-development/04-migration-roadmap/current-game-cross-engine-r412-rule-module-dependency-state-scope-and-migration-slices-v0.1.md`：40 个规则模块完整静态 import 表、状态责任和迁移切片。

## 3. 模块职责与依赖边界

### 3.1 当前目录规模

| 模块 | 文件数 | 主要职责 | 跨引擎稳定性 |
|---|---:|---|---|
| `app/` | 21 | 应用装配、Controller、页面、帧循环、存档适配、设置、音效和浏览器服务 | 中/低，需重建宿主 |
| `asset/` | 41 | 图像、动画帧、背景、人物/敌人表现及声音资源 | 资源可复用，加载/播放机制需重做 |
| `core/` | 9 | 错误、日志、冻结、随机数、版本、运行状态、控制模式、设备和声音事件 | 高，部分需语言/API 适配 |
| `data/` | 63 | 静态游戏内容与配置 | 高，需重新决定数据载入格式 |
| `input/` | 6 | 自动驾驶、键盘、触屏、Gamepad、菜单输入和手动输入合并 | 契约高，设备实现中/低 |
| `render/` | 25 | Canvas 2D 地图、角色、敌人、战斗、谜题、特效绘制 | 低，表现机制需重做 |
| `rules/` | 40 | 规则、状态转移、查询和静态数据校验 | 最高，迁移核心 |
| `save/` | 7 | JSON 编解码、迁移、校验、错误和区域重定位 | 语义高，存储接口需适配 |
| `ui/` | 17 | DOM 菜单、面板、对话、提示、控件和触屏界面 | 业务流程可复用，界面实现需重做 |
| 根入口/样式 | 3 | `index.html`、`main.js`、`style.css` | 浏览器专属 |

### 3.2 app 层：应用装配与运行控制

| 模块 | 职责和边界 |
|---|---|
| `bootstrap.js` | 读取 URL 参数，配置日志，组装数据、输入设备、存储、设置、Session 和 Page；是浏览器端组合根 |
| `browser.js` | 对 Gamepad、localStorage、下载、触摸设备和 console 等浏览器 API 做薄封装 |
| `session.js` | 创建会话前调用 `validateGameData`，再创建 Controller；把启动错误与运行时控制分开 |
| `controller.js` | 持有当前 GameState、运行状态、控制模式、固定步调度、存档/通知协调；不使用浏览器 API，可由 Node 测试 |
| `step-scheduler.js` | 把真实 elapsed time 转换成固定逻辑步数；累积器只存在于运行时，不保存 |
| `game-data.js` | 导入、索引、组合、深冻结静态数据 |
| `page.js` | 创建 DOM UI 和 Canvas Renderer，驱动 requestAnimationFrame，协调声音、菜单、窗口和帧更新 |
| `page-menus.js` / `page-screens.js` | 管理背包、商店、确认框、开始/暂停/地图/存档/设置等窗口 |
| `session-saves.js` / `save-store.js` / `save-slots.js` | 分别负责会话存档语义、单槽浏览器存储适配和手动存档槽 |
| `settings.js` | 浏览器本地设置，不属于 GameState 或游戏存档 |
| `page-sound.js` / `sound-player.js` / `sound-watcher.js` | 音频播放、事件音效和按快照观察的环境音 |
| `player-notices.js` / `reward-notice.js` / `puzzle-reminder.js` | 临时通知、奖励提示和谜题提醒，不写入 GameState |
| `version-check.js` / `viewport.js` | 缓存版本检查和 16:9 视口适配 |

**边界判断：** app 层是未来 Godot 的宿主/应用服务层，不应整体翻译为一个 Godot 场景脚本。Controller 的领域规则职责可保留，但浏览器帧循环、DOM、存储和音频必须替换为 Godot 适配器。

### 3.3 core 层：基础能力

- `errors.js`：区分可恢复错误和致命错误。
- `freeze.js`：递归冻结纯数据，防止状态和静态数据被意外修改。
- `logger.js`：结构化日志与内存环形缓冲区；时钟和输出 sink 由 app 注入。
- `rng.js`：显式 seed/state 的可复现伪随机数状态。
- `run-status.js`：running/paused/failed 等宿主运行状态；明确不属于 GameState。
- `control-mode.js`、`input-device.js`：控制来源和设备标识。
- `version.js`、`sound-event.js`：版本标识和音频事件协议。

其中 RNG 有一项未决问题：当前规则模块只在 `state.js` 创建 RNG 初始状态；既有 R4.1.2 未确认到实际推进 RNG 的消费者。本次未找到足够证据证明每逻辑步会更新 RNG。未来不能擅自添加随机行为或改变 RNG 序列，必须在阶段 2/完整仓库调用点复查中解决。

### 3.4 input 层：输入源与 Intent

| 模块 | 输入 | 输出/职责 |
|---|---|---|
| `keyboard.js` | 浏览器键盘事件 | WASD 移动、E 交互、Space 对话、J 攻击、K/L 技能、F 感知、Q 物品等 Intent；暂停/窗口焦点命令由 app/UI 处理 |
| `touch.js` | 触屏摇杆与按钮事件 | 同一 Intent 契约 |
| `gamepad-device.js` | 浏览器 Gamepad API 轮询 | Intent 和窗口焦点/确认/返回命令 |
| `menu-input.js` | UI 面板选择 | 将菜单动作排队为 Intent |
| `manual-input.js` | 键盘、触屏、Gamepad、菜单输入源 | 合并队列；同一步多个移动来源只保留第一个 move，避免移动速度叠加 |
| `autopilot.js` | 当前状态快照和静态数据 | 纯规划函数，返回本步 Intent 与下一份 autopilot 状态 |

Controller 每个逻辑步只选一种控制来源：
- manual：取合并后的手动 Intent，并原样传递当前 `state.autopilot`。
- autopilot：调用 `planAutopilot(state, data)`，使用其 intents 和下一份 autopilot 状态。

输入来源不进入 Intent 数据；规则层不区分键盘、自动驾驶或手柄。未来 Godot 手柄应接入同一 Intent 契约，而不是另建一套规则输入。

### 3.5 rules 层：40 个模块的依赖分组

R4.1.2 已逐一列出 40 个模块的直接静态 import；本报告通过当前 `game/` 子树 blob SHA 比较确认该表仍适用于当前源码。模块可按职责分为：

| 分组 | 模块 | 主要职责 |
|---|---|---|
| 基础契约与几何 | `constants`、`intents`、`geometry`、`movement`、`checkpoints`、`visibility`、`event-status` | 固定步常量、Intent schema、几何、移动、检查点和可见性 |
| 玩家成长/经济 | `player-items`、`player-stats`、`player-build`、`weapon-upgrades`、`skill-tree`、`skill-effects`、`stamina`、`item-effects`、`rewards`、`shops` | 物品、装备、属性、技能、体力、奖励、交易 |
| 剧情/世界交互 | `story`、`commissions`、`puzzles`、`puzzle-hints`、`perception`、`world-map` | 事件、对话、任务、选择、谜题、感知和地图查询 |
| 战斗 | `combat`、`enemy-behaviours`、`enemy-turns`、`fight-devices`、`pursuit` | 遭遇状态、敌人行为、敌人轮次、战斗机关和追逐路径 |
| 状态与编排 | `state`、`step` | 初始状态工厂、checkpoint autopilot、单逻辑步聚合编排 |
| 查询与校验 | `queries`、`data-check`、`data-check-assets/build/choices/combat/puzzles/references/sounds/story` | 只读查询投影和启动前静态内容一致性校验 |

完整逐模块职责、40 模块直接依赖表、状态责任表和迁移切片，继续以既有 R4.1.2 为主资料，不在本文件重复 40 行 import 列表。

### 3.6 data 层：静态内容，不是运行状态

`app/game-data.js:buildGameData()` 集中导入并组合 data 模块，构造索引后深冻结。数据文件之间按当前设计不互相导入，集中装配避免数据模块形成循环依赖。

63 个文件覆盖：
- 28 个区域数据文件，分布在 CH01–CH04。
- 章节剧情、事件、任务、对话、遭遇和流程数据。
- 敌人类型、装备、武器、物品、技能树、技能、成长和奖励。
- Checkpoint、商店、谜题提示、声音、UI 文案、世界地图、自动驾驶路线。
- 资源清单和试验/测试场景数据。

静态数据存在不等于对应内容已达到完整可玩。章节完成状态必须由实际规则、流程测试和运行证据确认。Godot 可继续比较 JSON、Resource 或类型化数据类；当前不冻结选项。

### 3.7 save 层：持久化是受约束投影

| 模块 | 职责 |
|---|---|
| `save-codec.js` | 唯一存档结构编解码入口；JSON parse/stringify、serialize、deserialize |
| `save-migrations.js` | schema V1→V4 的迁移入口 |
| `save-validation.js` | V4 外层、八分区和跨数据语义校验 |
| `save-validation-build.js` | player.build、装备、武器等级、技能等验证 |
| `save-validation-story.js` | flags、events、quests、objective、stage 等验证 |
| `save-relocations.js` | 内容调整后的旧存档区域/检查点重定位 |
| `save-errors.js` | 可识别的存档错误代码与拒绝路径 |

完整路径：
`parse JSON → migrate → validate → 派生/修正兼容字段（raiseLevel、谜题 flags）→ 得到独立 GameState → deepFreeze → Controller 替换状态`。

保存由 Controller 在本逻辑步结束后发现 saveable checkpoint 时触发。Save V4 要求 `world` 为空，进行中的剧情事件不能保存；遭遇战状态不写入存档。浏览器 localStorage 只是当前 save adapter，未来可换成 Godot user data 文件或其他持久化适配器，但 schema、迁移和验证语义应独立保留。

### 3.8 render/ui/asset：表现边界

- `render/canvas-renderer.js` 是 Canvas 2D 组合绘制入口，调用地图、背景、角色、敌人、战斗、谜题、感知、标记和特效子模块。
- Renderer 从 `rules/queries.js`、几何、移动可见性和当前快照读取状态；自身只持有画布尺寸/缩放、资源缓存及短期表现状态。
- `ui/` 通过 DOM 节点构建游戏外壳、菜单、背包、商店、对话、提示、文件选择、触屏控件和调试界面。
- `app/page.js` 连接 Controller、Renderer、UI、声音、菜单和窗口。
- `asset/` 是媒体资源及资源说明，不等同于运行时资源加载器；加载/动画帧由 render/asset-store 负责。
- 声音由 app 层服务连接浏览器 AudioContext，音频事件来自规则事件或快照观察。

Godot 映射是重建而不是逐行翻译：Canvas → Node2D/CanvasItem/自定义绘制候选；DOM → Control/Theme；AudioContext → Godot 音频节点/总线。实际取舍留到阶段 4/5。

## 4. GameState 的状态所有权和数据流

### 4.1 八分区与主要规则责任

| GameState 分区 | 主要写入/生成责任 | 主要读取责任 | 持久化 |
|---|---|---|---|
| `progress` | `story.js`、`step.js`、`checkpoints.js` | story、queries、autopilot、UI/Renderer | 保存 |
| `player` | movement、combat、player-build/items/stats、item-effects、rewards、shops、skill/weapon 规则 | combat、queries、autopilot、Renderer/UI | 保存 |
| `flags` | story、puzzles、step | visibility、story、puzzles、queries、Renderer | 保存 |
| `events` | story、step | event-status、commissions、queries、autopilot、UI | 只保存完成态 |
| `world` | combat/fight-devices、perception、step | combat、queries、autopilot、Renderer/UI、sound watcher | Save V4 必须为空 |
| `puzzles` | puzzles、step | puzzles、save codec/validation、queries、Renderer | 保存 |
| `autopilot` | state 初始化；input/autopilot 计算下一份；step 提交 | controller、autopilot、queries、save、UI | 保存，但必须满足 checkpoint 约束 |
| `rng` | state 初始化；当前未确认规则消费/推进路径 | save validation/codec | 保存 |

这是主要责任映射，不表示只有一个模块会读取或返回某个分区。具体嵌套字段和每个函数的写集合仍需在阶段 2 按主题细化。

### 4.2 GameState 与应用运行时的分界

**属于 GameState：** progress、player、flags、events、world、puzzles、autopilot、rng。

**不属于 GameState：**
- Controller 的 `runStatus`、controlMode、restartPending、versionStatus。
- StepScheduler 的时间累积器和每帧补步状态。
- 输入设备的按键 held/tapped、待消费 Intent 队列、Gamepad 上一帧按钮状态。
- 页面窗口、菜单打开状态、焦点、UI 提示、声音播放/音量/音频缓存。
- Logger 缓冲区、版本检查结果、设置和视口尺寸。

这些内容需要在 Godot 宿主侧重建，但不应写进游戏进度存档。

### 4.3 单逻辑步的数据流

```mermaid
flowchart TD
    A["键盘 / 触屏 / Gamepad / 菜单"] --> B["manual-input 合并"]
    C["当前 GameState + 静态 data"] --> D["autopilot 规划"]
    B --> E{"Controller 选择唯一输入源"}
    D --> E
    E --> F["Intent[] + next autopilot"]
    G["Controller 当前冻结 GameState"] --> H["stepGame(state, input, data)"]
    F --> H
    I["冻结静态 GameData"] --> H
    H --> J["新 GameState + 有序 Rule Events"]
    J --> K["Controller deepFreeze"]
    K --> L["下一逻辑步"]
    J --> M["日志 / 通知 / Checkpoint 存档判断"]
    J --> N["onEvents 回调"]
    N --> O["Canvas Renderer / DOM UI / 声音 / 菜单"]
    M --> P["Save codec → migrate/validate → storage"]
```

### 4.4 固定步调度和规则步的边界

- `page.js` 通过 `requestAnimationFrame` 取得浏览器帧。
- `controller.advance(elapsedMs)` 把 elapsed time 交给 `step-scheduler.js`。
- 当前规则固定步长为 1/60 秒；调度器将累积时间换算成整数逻辑步，并限制每帧最多补步数；超限时丢弃超额积压并发出诊断日志。
- 每个逻辑步由 Controller 选定唯一输入源，调用 `stepGame`。
- `stepGame` 不读取真实时间、不管理暂停、不绘图、不播放声音、不保存存档。
- 恢复运行时重置 accumulator，暂停期间的时间不会补算。

Godot 可使用固定物理更新作为候选宿主，但仍需明确复现现有 accumulator、最大补步和暂停恢复语义；不能只把每帧回调简单替换为一次 step。

### 4.5 stepGame 的状态更新边界

`stepGame` 按固定顺序处理：准备/区域进入标记 → Intent → 区域进入事件 → 现有遭遇更新 → 新遭遇触发 → Checkpoint → 出口/区域转换 → 奖励 → Autopilot 状态事件。

返回新对象包含原状态顶层复制，并替换本步变化的 progress/player/flags/events/world/puzzles/autopilot；rng 等未变化分区可能沿用旧引用。Controller 随后 deepFreeze 新状态。不要将“顶层新对象”误解成每个嵌套分支都已无条件深复制。

### 4.6 两种 events 的区别

- `GameState.events`：按稳定 event ID 保存的剧情事件状态，包含 completed 或运行时 in_progress。
- `stepGame` 返回的 `events` 数组：本逻辑步发生的 Rule Events，如 AREA_ENTERED、CHECKPOINT_REACHED、ENCOUNTER_FAILED、SHOP_OPENED 等。
- Controller 消费 Rule Events 用于日志、存档时机和通知，再通过 `onEvents` 传给 Page；Page 再转发给 Renderer/Sound/菜单。
- 不能把 Rule Events 数组当作持久化剧情事件表。

## 5. 静态依赖、循环依赖和跨层边界

### 5.1 当前已证实的范围

- R4.1.2 的规则层静态 import 表覆盖 40 个 rules 文件；当前 232 个 game 文件与该审计基准 blob SHA 完全一致。
- 在该静态规则图中未观察到多节点循环依赖。
- rules 的依赖方向总体从基础算法/状态规则流向领域组合模块，再汇聚到 step、queries 和 data-check。
- app 是组合根，依赖 rules、input、data、save、render、ui 和 core。
- render/ui 通过 queries 读取规则状态；规则层不依赖 render/ui。
- data 由 app/game-data 集中装配；data 模块之间不互相导入是现有设计约束。
- save 依赖规则验证/派生逻辑，但由 app 层决定何时读写存档。

### 5.2 尚未证明的范围

- 未生成全仓 189 个 JS 文件的 AST import 图。
- 未检查所有动态 import、回调注册、DOM 事件委托和运行时调用路径。
- 未做运行时模块加载追踪。
- 未证明 app/render/ui 的全局静态依赖图不存在循环。
- 未完成所有 GameState 嵌套字段的逐函数写集合、别名和深复制审计。

因此不能写成“全项目不存在循环依赖”或“每个字段只有唯一写入者”。本阶段结论限定为：**规则层静态 import 图没有观察到多节点循环；系统级主要职责和数据流边界已经确认。**

## 6. Godot 迁移优先级与替代方向

| 优先级 | 当前模块/边界 | 稳定语义 | Godot 方向（候选） | 替代/风险 |
|---|---|---|---|---|
| 高 | Intent、constants、geometry、movement、checkpoints、visibility | 输入协议、坐标/碰撞、检查点判定 | GDScript 纯类/静态函数 | 浮点容差、矩形边界和轴向碰撞必须用行为向量验证 |
| 高 | 玩家成长、物品、技能、剧情、谜题、战斗规则 | 状态转移、事件顺序、规则拒绝语义 | 无 Node 依赖的规则服务/纯数据函数 | 不能把领域规则分散到角色节点脚本 |
| 高 | GameState、step、Rule Events | 状态结构、固定阶段顺序和事件契约 | State DTO + Step orchestrator | Dictionary 灵活但类型弱；可比较类型化子类 |
| 高 | Save V4、迁移和验证 | JSON schema、稳定 ID、版本迁移、拒绝策略 | 独立 Save Adapter + JSON DTO | Godot ConfigFile 可用于设置，不建议替代版本化存档契约而不评估 |
| 中 | data / buildGameData | 静态内容、ID 关系和校验 | JSON 或 Resource | JSON 便于外部编辑/跨引擎；Resource 便于编辑器集成；可混合 |
| 中 | input / autopilot | Intent 统一输入、自动驾驶计划语义 | InputMap/设备适配器 + Intent 工厂 | 设备 API 不照搬；手柄与键鼠必须共用 Intent |
| 中 | app/controller / scheduler | 控制模式、暂停恢复、固定步、存档时机 | GameSession/RunController 服务 | 需复现最大补步和恢复清零，不必保留 RAF |
| 后续 | Canvas renderer | 画面内容、绘制顺序、动画语义 | Node2D/CanvasItem 或自定义 draw | 若节点组合过重，可按图层混合节点和自定义绘制 |
| 后续 | DOM/CSS UI | 菜单流程、对话、提示和输入焦点语义 | Control/Theme/场景组件 | 不能逐元素翻译 HTML；按交互流程重构 |
| 后续 | Web Audio / asset loading | 音效事件、环境音、资源 ID | 音频节点/总线与资源加载器 | 音频 API 和格式兼容需目标版本验证 |
| 后续 | browser APIs | 持久化、设备输入、下载、视口、版本检查 | OS/user data、Input、FileAccess、DisplayServer、HTTP 等服务 | 需按目标平台/ Godot 版本重新验证 API |

本阶段只确定边界与候选，不冻结场景树、节点数量、渲染后端、JSON/Resource 最终比例或 Godot 版本。

## 7. 阶段 1.4–1.5 验收与缺口

### 1.4 模块职责、输入输出和依赖

- [x] 确认 app/core/input/rules/data/save/render/ui/asset 主要职责。
- [x] 确认 Controller、Session、Page、GameData、Save、Renderer 的主要输入输出边界。
- [x] 复用 R4.1.2 完整 40 规则模块职责/直接依赖/迁移切片表，并确认当前游戏源码树与其审计基准完全一致。
- [x] 明确规则层、应用层、表现层和浏览器平台 API 的依赖方向。
- [x] 标记稳定核心、平台适配和引擎表现的迁移优先级。
- [ ] 全仓 AST 级 import 图与动态加载检查（非本阶段阻塞项）。
- [ ] 全量逐字段/逐函数写集合和对象别名分析（留给阶段 2/3 专题）。

### 1.5 模块依赖图、数据流图和问题清单

- [x] 建立主启动调用链。
- [x] 建立输入到 Intent、规则步、状态提交、Rule Events、表现层和存档的数据流。
- [x] 区分 GameState.events 与 Rule Events。
- [x] 区分 GameState 与 Controller/输入/调度/UI/声音运行时状态。
- [x] 确认规则静态依赖图没有观察到多节点循环依赖。
- [x] 整理 8 个迁移关注点与系统级未决项。
- [ ] 全仓动态 import/运行时调用图和 AST 验证（未执行）。
- [ ] RNG 实际消费者/推进路径确认（当前证据不足）。

## 8. 未决问题与未来补证据清单

| ID | 未决项 | 为什么未在阶段 1 解决 | 后续归属 |
|---|---|---|---|
| S1-01 | RNG 的 nextRandom 实际调用/写回路径 | 已确认 state 创建 RNG，但未证明消费链；不能臆测随机推进 | 阶段 2 规则行为审计 |
| S1-02 | GameState 嵌套字段逐函数写集合/别名 | 需要逐领域追踪每个状态转换和对象复制 | 阶段 2/3 |
| S1-03 | 全仓 AST import 与动态依赖 | 当前使用源码静态审计和规则层已有依赖表，未做 AST 工具 | 需要时作为专项 |
| S1-04 | 运行时事件调用/回调全链路 | Page、Controller 和 Renderer 已确认主要链路，尚未追踪所有 DOM 回调 | 阶段 4 UI/输入映射 |
| S1-05 | 章节数据文件与实际可玩状态的差异 | 静态数据清单不能证明完整通关 | 阶段 2 流程行为审计 |
| S1-06 | Godot 具体版本/API/渲染后端 | 版本和平台决策尚未到时机 | 阶段 5/开发前 |
| S1-07 | 全量测试与 CI 结果 | 本轮未运行测试；测试文件存在不等于通过 | 规则专题验收/阶段 8 |

## 9. 本阶段结论

**阶段 1.4 与 1.5 已完成（静态研究范围内），阶段 1 可以整体标记为完成。**

这表示已具备可信的模块职责地图、规则依赖依据、主要状态所有权表和端到端数据流。它不表示：
- 已逐行审计全部 189 个 JavaScript 文件；
- 已完成所有字段的写入者/别名分析；
- 已证明全仓不存在任何循环依赖；
- 已运行 85 个 Node 测试、跨引擎测试或浏览器试玩；
- 已验证任何 GDScript 草案可在 Godot 编译/运行；
- 已决定最终 Godot 场景树、渲染和资源架构。

下一步进入阶段 2：核心游戏规则逐模块研究。建议从移动/几何、玩家状态与成长、剧情/事件、谜题、战斗五个主题展开，按既有 40 模块依赖切片推进；每个主题都要记录真实输入、输出、状态字段、事件、副作用/失败语义和行为测试向量。不要开始 Godot 工程开发。
