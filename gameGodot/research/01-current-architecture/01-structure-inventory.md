# 阶段 1：现有游戏结构与运行架构盘点（第一轮）

> 研究类型：迁移前源码研究，不是迁移实施。
> 本轮状态：第一轮盘点已提交；阶段 1 尚未全部完成。
> 源码基准：ooooGame99 的 main 分支，commit c6685aee775bc49eafbb7a6d164e129bba0ef1c7。
> 盘点范围：仓库完整目录树、game/ 当前实现、tests/ 测试结构、gameGodot/ 既有研究材料及项目入口说明。
> 重要限制：本轮未运行游戏、未执行测试、未启动 Godot；结论属于静态源码/目录盘点。

## 1. 本轮结论

当前 game/ 是一套完整的浏览器端游戏运行系统，不只是规则代码。其主要边界可以概括为：

1. **规则内核**：game/rules/ 负责单步规则、移动、战斗、剧情、谜题、成长、奖励、查询等。
2. **状态与数据**：GameState 由八个顶层分区组成；game/data/ 提供静态关卡、剧情、敌人、装备、技能、音频和自动驾驶路线数据。
3. **运行控制**：game/app/controller.js 管理运行状态、固定步调度、输入来源选择、单步调用、事件处理和检查点存档。
4. **输入适配**：键盘、触屏、浏览器 Gamepad 和自动驾驶最终都向规则层提供 Intent；手动设备先合并输入。
5. **表现层**：Canvas 2D 负责主要游戏画面；DOM UI 和 CSS 负责菜单、面板、提示、对话和触控控件。
6. **浏览器宿主**：页面启动、requestAnimationFrame、localStorage、设备 API、视口适配和下载等由 app/ 与浏览器环境承担。
7. **持久化**：存档编码、迁移、校验和存储适配分层存在，当前 schema version 为 4。

因此，Godot 迁移不能只翻译 game/rules/，还必须研究规则与运行宿主之间的边界。

## 2. 源码版本与盘点统计

### 2.1 版本基准

- 本轮研究基准：c6685aee775bc49eafbb7a6d164e129bba0ef1c7。
- 所有下列数量均来自该 commit 的 Git tree。
- 旧版 Godot 参考材料（README 和 current-code-mapping 中）仍标注基准 e957a057c41c16bbb87a4fc941238cab0d615395。这意味着现有 GDScript 草案不能自动视为已针对本轮源码复核；后续必须逐项比对差异。

### 2.2 文件数量

| 范围 | 文件数 | 说明 |
|---|---:|---|
| 仓库全部文件 | 1,242 | 不含目录条目 |
| game/ | 232 | 当前游戏实现与资源 |
| gameGodot/ | 14 | 研究资料、原型材料及 GDScript 草案 |
| tests/ 中 .test.js | 85 | package.json 的 Node 测试命令目标 |

game/ 文件类型：

| 类型 | 数量 |
|---|---:|
| JavaScript | 189 |
| Markdown | 34 |
| PNG | 3 |
| WebP | 4 |
| HTML | 1 |
| CSS | 1 |
| **合计** | **232** |

### 2.3 game/ 一级模块分布

| 目录/文件 | 数量 | 初步职责 |
|---|---:|---|
| app/ | 21 | 浏览器应用装配、控制器、页面、会话、存档适配、设置、音频 |
| asset/ | 41 | 图片、角色资源、背景、道具及音效说明 |
| core/ | 9 | 错误、日志、随机数、冻结、版本、运行状态等基础能力 |
| data/ | 63 | 静态游戏配置、剧情、区域、敌人、装备、技能、路线和表现数据 |
| input/ | 6 | 自动驾驶、键盘、触屏、Gamepad、手动输入合并和菜单输入 |
| render/ | 25 | Canvas 画面、地图、角色、战斗、谜题、特效和资源绘制 |
| rules/ | 40 | 游戏状态、Intent、逻辑步、移动、战斗、剧情、谜题等规则 |
| save/ | 7 | 存档编解码、校验、迁移、重定位和错误处理 |
| ui/ | 17 | 游戏外壳、控件、菜单、提示、面板、对话、触屏 UI |
| index.html、main.js、style.css | 3 | 页面入口、JS 入口和全局样式 |

补充观察：

- game/data/areas/ 有 28 个区域数据文件，分布在四章命名空间中。
- 仓库根 README 当前把第一章 A01–A06 标为已实现、可从头玩到章节结束。
- 不能仅凭第二至第四章存在区域/剧情数据文件，就认定相应章节已达到完整可玩状态；需要结合实际规则、流程测试和运行结果逐项核实。

## 3. 程序入口与启动流程

源码证据：

- game/index.html：页面根容器和模块入口。
- game/main.js:startGame()：动态加载 app/bootstrap.js，捕获模块加载失败并显示启动错误。
- game/app/bootstrap.js:bootstrap()：组装配置、静态数据、输入设备、存储、设置、会话和页面。
- game/app/session.js:createGameSession()：先运行 validateGameData(data)，再创建 Controller；失败时返回错误结果。
- game/app/page.js:startPage()：创建页面 UI 与 Canvas Renderer，驱动浏览器帧循环。
- game/app/controller.js:createController()：持有当前状态和运行状态，执行固定逻辑步。

主流程（静态源码追踪）：

game/index.html
→ game/main.js:startGame()
→ 动态加载 app/bootstrap.js
→ buildGameData() 与输入/存储/设置装配
→ createGameSession() 校验数据并创建 Controller
→ startPage() 创建 UI 和 Canvas Renderer
→ requestAnimationFrame 驱动 controller.advance(elapsedMs)
→ Controller 按固定逻辑步调用 rules/step.js:stepGame()
→ 返回新 GameState 与 events
→ Renderer / DOM UI 更新；检查点事件触发存档

说明：该流程是静态源码追踪结果，不代表已完成浏览器运行验证。音效、菜单、版本检查、调试面板等旁路由页面层进一步组装。

## 4. 核心运行架构

### 4.1 单逻辑步与宿主调度分离

- game/rules/constants.js 定义逻辑步长：STEP_SECONDS = 1 / 60、STEP_MS = 1000 / 60。
- game/app/step-scheduler.js 将真实帧间隔累计为整数逻辑步，并限制单帧最多执行的步数；超出上限时会丢弃超额积压并返回标记。
- game/app/controller.js:advance() 只在 RUNNING 状态下推进调度器，并逐步调用 stepOnce()。
- game/rules/step.js:stepGame() 接收旧状态、输入和静态数据，返回新状态及事件。
- Controller 对新状态执行深冻结，处理事件、检查点存档、通知和失败控制。

这形成重要迁移边界：**固定步时间累积、暂停/恢复和帧调度属于宿主控制；单步业务状态转移属于规则层。** Godot 迁移时应保留规则语义，不必照搬浏览器 requestAnimationFrame。

### 4.2 输入来源

- 手动输入：键盘、触屏、Gamepad 和菜单输入由 combineInputs() 汇集；移动 Intent 会去重，避免多个设备同时移动导致速度叠加。
- 自动驾驶：input/autopilot.js:planAutopilot() 根据当前快照和静态数据计算本步 Intent 及下一份 autopilot 状态。
- Controller 每个逻辑步只选一个来源：manual 模式读取手动输入；autopilot 模式调用规划函数。
- 两种来源都输出 rules/intents.js 定义的 Intent 数据，规则层不依赖输入设备来源。
- 当前源码已存在浏览器 Gamepad 适配器；未来 Godot 手柄工作是重新实现平台适配，而不是从零设计 Intent 契约。

### 4.3 规则层与查询层

- rules/step.js 是单逻辑步的规则编排入口。
- 规则子模块提供移动、战斗、敌人行为、剧情事件、谜题、装备、技能、商店、奖励、检查点等行为。
- rules/queries.js 提供面向输入、渲染和 UI 的只读查询，避免表现层各自重复推导复杂游戏语义。
- rules/state.js 创建初始 GameState；stepGame 产生后续状态；存档恢复也会经过反序列化与校验流程。
- core/freeze.js 与 Controller 的深冻结共同体现状态不可变/替换式更新方向。

### 4.4 静态数据装配

- game/data/ 的模块提供静态配置和内容数据。
- app/game-data.js:buildGameData() 集中导入、组合、索引并冻结数据。
- 该装配模块的文件头明确说明：data 文件之间不互相导入，数据装配集中在 app/game-data。
- rules/data-check.js 在会话创建时校验数据。
- 对 Godot 的 JSON、Resource 或其他内容组织方式，目前只能列为待决策选项，不能仅凭现有 JS 组织方式直接定案。

### 4.5 表现层和浏览器宿主

| 现有部分 | 主要职责 | Godot 研究方向 |
|---|---|---|
| render/canvas-renderer.js 及子模块 | Canvas 2D 世界、角色、战斗、谜题和特效绘制 | Node2D/CanvasItem 或自定义绘制；需重新评估 |
| ui/、app/page.js | DOM 页面结构、面板、菜单、提示、对话、控件 | Control/Theme 与场景组件 |
| style.css、app/viewport.js | 页面布局、视口适配、显示比例 | Godot 窗口与 UI 布局体系 |
| app/browser.js 等 | localStorage、Gamepad API、下载、设备识别等 | 平台服务适配层 |
| app/page-sound.js、app/sound-player.js 等 | 声音播放、声音事件与页面连接 | Godot 音频节点/总线；具体 API 留待目标版本核实 |

## 5. 存档边界初查

- save/save-codec.js 是存档结构的集中编解码入口。
- 当前 schema version 为 4（save/save-migrations.js）。
- 当前存档对象顶层包含 schemaVersion、createdAt、gameVersion、checkpointId 和 state。
- state 包含完整 GameState；序列化时会剔除仅供当前显示的 world.perception。
- 读取路径为 parse → migrate → validate → restore；外部存档错误应被拒绝，不应让游戏继续运行在不一致状态。
- app/save-store.js 将存储接口抽象为注入对象；浏览器实现使用 localStorage，测试可使用 fake storage。
- Controller/session-save 层管理检查点自动存档与会话恢复；详细语义留待阶段 3 深入。

## 6. 测试与验证资产

### 6.1 当前测试文件结构

仓库当前有 85 个 .test.js 文件，分布如下：

| 测试目录 | 文件数 | 覆盖方向（按文件命名初判） |
|---|---:|---|
| tests/rules/ | 33 | 规则、战斗、剧情、移动、谜题、状态等 |
| tests/flows/ | 13 | 自动驾驶、章节流程、存档恢复、运行控制 |
| tests/data/ | 9 | 静态数据、内容引用、资源和构建校验 |
| tests/app/ | 8 | 启动、调度、存储、音效和诊断 |
| tests/render/ | 5 | Canvas 与表现子系统 |
| tests/ui/ | 5 | 对话、提示、屏幕和触屏 UI |
| tests/input/ | 4 | 键盘、触屏、自动驾驶输入 |
| tests/core/ | 3 | 基础能力 |
| tests/save/ | 3 | 存档编码、迁移和构建数据 |
| tests/design/ | 1 | 设计与实现同步检查 |
| tests/ 根目录 | 1 | 环境检查 |

根目录 package.json 指定 Node 26.x，npm test 对应 node --test "tests/**/*.test.js"。仓库还包含 tests/cross-engine/ 下的跨引擎参考模型和 Python 测试材料，以及相应 GitHub Actions 工作流；这些不等于上述 85 个 Node 测试文件。

**本轮没有执行测试命令，也没有读取 CI 运行结果。** 这里记录的是测试资产的存在与分布，不是测试通过率。

## 7. 初步模块依赖关系

模块职责级概览：

app / 宿主组合层
→ core / 通用基础能力
→ input / 输入适配
→ rules / 规则内核
→ data / 静态内容
→ save / 存档机制
→ render / 画面表现
→ ui / 界面

补充关系：

- input 与 rules/intents 相连；不同输入源产出统一 Intent。
- rules 消费静态 data 和 core 能力。
- render、ui 通过 rules/queries 等只读查询读取游戏语义。
- save 调用规则相关校验/派生逻辑，app 层负责存储与会话时机。

这是模块职责级概览，不是完整 import 图。后续 1.4/1.5 仍需按源码 import、导出、调用和状态读写关系补全细节，尤其需要检查是否存在隐藏的跨层依赖。

## 8. 当前发现的迁移关注点与风险

| 编号 | 发现 | 对迁移的影响 | 当前处理 |
|---|---|---|---|
| A-01 | 规则、Controller、浏览器页面和表现层分层明显 | 应保留边界，避免把所有逻辑塞进 Godot 场景脚本 | 后续形成正式架构映射 |
| A-02 | 固定步逻辑与真实帧调度分离 | Godot 宿主必须复现逻辑步语义与积压处理策略 | 阶段 2/4 深入 |
| A-03 | Intent 是输入设备与规则层之间的稳定契约 | 键盘、自动驾驶、手柄应复用统一契约 | 复核现有 Intent 文档和 GDScript 草案 |
| A-04 | GameState 有八个分区且存档包含其核心状态 | 类型化结构、派生状态和序列化边界需谨慎 | 阶段 3 深入 |
| A-05 | Canvas Renderer 和 DOM UI 都依赖当前浏览器表现模型 | 不能假设一对一转换为 Godot 节点 | 阶段 4/5 比较替代方案 |
| A-06 | 当前 JS 存档 schema 已有 1→4 迁移历史 | 必须制定 Godot 迁移期间旧档兼容策略 | 阶段 3 深入 |
| A-07 | 现有 Godot 草案基准较本轮源码旧 | 可能存在字段/规则漂移 | 阶段 6 前逐项复核 |
| A-08 | data 中存在多章内容文件，但内容存在不等于章节完成 | 迁移范围不能按文件名推断 | 按流程测试和真实行为审计 |

## 9. 阶段 1 当前进度

| 步骤 | 状态 | 本轮结果 | 剩余工作 |
|---|---|---|---|
| 1.1 源码版本和提交基准 | 已完成 | 固定到 c6685aee775bc49eafbb7a6d164e129bba0ef1c7 | 每阶段开始时重新检查 HEAD |
| 1.2 目录和文件分类 | 已完成（第一轮） | 完成 Git tree 级统计和模块清单 | 对重要模块进一步检查内容和资源引用 |
| 1.3 入口、初始化和运行流程 | 已完成（第一轮） | 追踪 main → bootstrap → session/controller → page/frame → step | 补声音、菜单、错误、版本检查等旁路 |
| 1.4 模块职责、输入输出和依赖表 | 部分完成 | 根据模块头注释、导入和关键入口形成职责边界 | 继续逐模块核对真实读写、调用和依赖 |
| 1.5 依赖图、数据流图和问题清单 | 部分完成 | 已形成高层图和 8 项初步关注点 | 形成更完整的模块级依赖/数据流证据图 |

### 本轮尚未完成的事项

1. 没有逐一阅读全部 189 个 JS 文件；模块统计和职责是第一轮，不是全量语义审计。
2. 没有对所有 import 建立机器可核验的完整依赖图。
3. 没有逐字段追踪所有 GameState 的读写方。
4. 没有执行 85 个 Node 测试或跨引擎测试。
5. 没有运行浏览器游戏、检查实际画面、手动操作或自动驾驶完整通关。
6. 没有评估 Godot API、渲染后端、性能和插件；这些留在计划阶段。

## 10. 下一步

继续阶段 1 的 1.4 与 1.5：

- 按 app/core/input/rules/data/save/render/ui 模块分组，建立模块级职责与依赖证据。
- 重点追踪 GameState 的创建、变更、查询、冻结和持久化边界。
- 建立从输入 Intent 到规则状态变更、事件、渲染/UI、存档的完整数据流。
- 复核旧版 Godot 草案对应的 JS 源码是否发生语义变化。

完成这些后，再将阶段 1 标记为完成，并进入阶段 2。当前不提前创建完整 Godot 工程。
