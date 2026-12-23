# AUD-01｜game/rules 全量模块依赖边界审计 V0.1

- 日期：2026-12-23
- 仓库：`ouyangxinwei/ooooGame99`
- 分支：`main`
- 审计基线：开始本次审计时 main 指向 `2972caea9593555b17612e84a29ff05bd2f44ae5`
- 对应问题：R0 初步审计中的 AUD-01
- 范围：`game/rules/*.js` 全部规则目录 JavaScript 模块（38 个文件）的直接 import 与浏览器/渲染/引擎宿主 API 关键词检查，并抽查其跨目录核心依赖。
- 方法：读取 GitHub main 文件树和模块源码；静态提取 import 声明；检查常见浏览器/渲染宿主标识符；核对规则模块是否直接导入 app、input、render、ui、save 或 data 层。
- 限制：本轮没有运行 AST 级依赖分析器、完整自动化依赖图工具、循环依赖检测或测试套件；结论是基于源码静态检查的依赖边界审计，不是形式化证明。

## 1. 结论

<badge>初步通过：规则层未发现直接浏览器/渲染/引擎 API 依赖</badge>

本次检查覆盖 `game/rules/` 下 38 个 JavaScript 文件。检查结果：

1. 未发现规则模块直接使用 `window`、`document`、`navigator`、`localStorage`、`sessionStorage`、`requestAnimationFrame`、`AudioContext`、Canvas、DOM 元素等浏览器或渲染宿主 API。
2. 未发现规则模块直接导入 `game/app/`、`game/input/`、`game/render/`、`game/ui/`、`game/save/` 或 `game/data/`。
3. 规则模块的直接依赖主要是规则目录内部模块；跨到 `game/core/` 的依赖集中在错误类型、随机数和声音事件常量等基础模块。
4. 对抽查的 `game/core/errors.js`、`game/core/rng.js`、`game/core/sound-event.js`，未发现浏览器或引擎 API 依赖。

**当前判断：** `game/rules/` 是当前项目最有希望作为引擎无关逻辑层保留的部分。它不是“已经可以原样迁移到 Unreal / Unity / Godot”的证明；目标语言、数据模型、数值语义、执行时序及引擎侧调用方式仍需单独适配和验证。

## 2. 审计覆盖清单

本次检查以下 38 个模块：

- `checkpoints.js`
- `combat.js`
- `commissions.js`
- `constants.js`
- `data-check-assets.js`
- `data-check-build.js`
- `data-check-combat.js`
- `data-check-puzzles.js`
- `data-check-references.js`
- `data-check-sounds.js`
- `data-check-story.js`
- `data-check.js`
- `enemy-behaviours.js`
- `enemy-turns.js`
- `event-status.js`
- `fight-devices.js`
- `geometry.js`
- `intents.js`
- `item-effects.js`
- `movement.js`
- `perception.js`
- `player-build.js`
- `player-items.js`
- `player-stats.js`
- `pursuit.js`
- `puzzle-hints.js`
- `puzzles.js`
- `queries.js`
- `rewards.js`
- `shops.js`
- `skill-effects.js`
- `skill-tree.js`
- `stamina.js`
- `state.js`
- `step.js`
- `story.js`
- `visibility.js`
- `weapon-upgrades.js`
- `world-map.js`

## 3. 依赖边界观察

### 3.1 规则目录内部依赖

规则模块之间存在较丰富的业务依赖，例如：

- 战斗规则 `combat.js` 组合敌人行为、敌人回合、战斗机关、几何、移动、角色属性、技能和剧情规则。
- 主逻辑步进 `step.js` 协调战斗、输入意图、移动、感知、装备、谜题、奖励、商店、技能、剧情和武器升级。
- 查询模块 `queries.js` 聚合战斗、敌人、机关、事件、物品、谜题、商店、技能、体力、剧情和可见性状态。
- 数据校验模块将地图、战斗、谜题、剧情、音效等内容校验拆分到独立模块。

这说明规则层并非一组完全互不依赖的纯函数，而是有内部业务模块图；未来适配时应以规则子系统和稳定公开契约为单位，而不是按单个文件机械搬运。

### 3.2 跨目录核心依赖

本次看到的跨目录依赖均指向 `game/core/`：

| 核心模块 | 使用位置示例 | 职责 | 初步判断 |
|---|---|---|---|
| `core/errors.js` | `data-check.js`、`player-stats.js`、`state.js`、`step.js` | `FatalError` 等错误类型 | 低宿主耦合，可保留概念或映射目标语言异常 |
| `core/rng.js` | `state.js` | 有种子、可复现且状态可保存的随机数 | 高复用候选；需验证目标语言整数运算语义 |
| `core/sound-event.js` | `data-check-sounds.js` | 声音事件名称常量 | 事件语义可复用，播放实现不属于规则层 |

未发现规则层直接依赖浏览器应用装配或渲染实现。

### 3.3 关键词检查的边界

常见宿主关键词扫描中，`shops.js` 与 `world-map.js` 出现的 `window` 均位于注释中的“shop window / map window”描述，不是浏览器全局对象访问。对命中行进行人工复核后，没有发现真实 API 调用。

这也说明单纯关键词搜索可能产生误报；后续如需自动化守门，应使用 AST/模块解析方式，而不是只靠字符串命中。

## 4. 当前跨引擎分类更新

| 区域 | AUD-01 证据后的判断 | 仍需确认 |
|---|---|---|
| `game/rules/` | **高复用候选**；38 个模块未发现直接浏览器/渲染/引擎 API 依赖 | 完整传递依赖图、循环依赖、运行时隐含假设、数据可序列化性、数值精度和时序 |
| `game/core/rng.js` | **高复用候选** | 目标语言整数溢出/位运算与随机序列是否需要兼容 |
| `game/core/errors.js` | **概念可复用** | 目标语言错误类型和错误处理边界 |
| `game/core/sound-event.js` | **事件标识可复用** | 事件发布/播放后端需由目标引擎适配 |
| app / input / render / ui / save | 本轮未对这些目录重新审计 | 维持 R0 初步判断，后续按 AUD-06/07/08 等问题检查 |

## 5. 对 Unreal、Unity、Godot 的含义

本次结果支持一种谨慎路线：

1. 保持规则层不直接引用引擎 Actor、Component、Node、Scene、Renderer、Input 或平台对象。
2. 由各引擎侧负责把输入转换为现有 Intent 语义，并把必要的游戏状态/数据交给规则层。
3. 由引擎侧驱动规则步进，并明确固定步进与渲染帧之间的关系。
4. 由引擎侧实现表现、音频、资源加载、存档介质和设备输入。
5. 规则层是否直接共享源码，仍需在 AUD-02/AUD-03 后，选择小样例验证后再决定；不能因为当前 Web 规则无浏览器 API，就预设三种引擎可直接调用 JavaScript 代码。

## 6. 未覆盖与禁止外推

本次没有：

- 执行 Node 测试或 GitHub Actions；
- 执行完整 AST 静态分析、依赖图导出或循环依赖检测；
- 验证所有传递依赖及所有运行时动态行为；
- 检查 GameState 全字段是否可序列化；
- 检查所有数据模块的 schema、资源路径和资产存在性；
- 运行浏览器、Unreal、Unity 或 Godot；
- 修改正式游戏代码。

因此不能据此宣称规则层已完成跨引擎认证、可直接编译到三种引擎，或所有未来依赖都已经消除。

## 7. 后续建议

按原 R0 顺序继续：

1. **AUD-02：GameState 与存档边界审计**。逐字段确认状态类型、可序列化性、运行时临时状态和存档排除项。
2. **AUD-03：数据契约与资源引用审计**。选取代表性地图、敌人、技能、道具和资源引用，确认静态数据与引擎资产之间的边界。
3. 完成以上审计后，再决定首个适配模拟样例；优先选择能复用现有规则与测试案例的小能力。

**最终结论：AUD-01 初步完成。当前证据支持将 `game/rules/` 视为引擎无关逻辑层的重点候选，但不批准为此改造主游戏，也不代表真实引擎验证完成。**
