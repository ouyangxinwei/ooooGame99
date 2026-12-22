# 0082 第一章 A04 维护侧室现有系统能力只读盘点

> **已归档（2026-12-22）。** 最终结果见[归档索引](README.md)；游戏规则以 `design/` 为准。文中的状态和“待实施”是当时的记录。

## 0. 任务元数据

- 任务编号：0082
- 类型：代码只读审查 / 复用能力盘点 / 实施前差距分析
- 状态：只读盘点完成；设计结论待制作人审阅；未进入开发
- 路线：A 线
- 所属范围：第一章 CH01-A04 维护侧室丰富玩法样板
- 日期：2026-12-21
- 审查基线：当前 main，tree SHA `adf73423d5fd58594fc97002aec071400d120d0e`
- 前置/输入：0056–0061、0070、0078–0081
- 关联代码：`game/data/areas/ch01-a04-old-waterway-ruins.js`、`game/data/ch01-story.js`、`game/rules/story.js`、`game/rules/queries.js`、`game/render/canvas-renderer.js`、`game/app/controller.js`、`game/ui/notice-banner.js`、`game/data/ui-text.js`、`game/rules/state.js`、`game/save/save-validation-story.js`
- 本任务只读取当前 main 文件并形成审查记录；不修改游戏代码、地图、事件登记表、存档、测试或工作流。

## 1. 审查目标与结论摘要

核实 0080/0081 中 A04 维护侧室设计可复用哪些现有能力，哪些关键表现能力当前并不存在，避免把“规则数据可表达”误判成“玩家体验已实现”。

**总体结论：A04 的故事状态与条件操作可复用现有规则；简单状态装饰可复用现有 flag 显示/隐藏机制；但当前通用 marker、Canvas decor 和 notice 体系不足以直接完成全部目标玩家反馈。**

当前可以直接复用：
1. `observable` + `observe` 事件和 `mechanism` + `operate` 事件；
2. `requires.flags` 前置条件、事件完成后设置 flag、已完成事件不重复启动；
3. `decor.showWhenFlag/hideWhenFlag` 的状态显隐；
4. 既有 schema v2 的 `flags/events` 故事状态与存档校验规则，不需要为限位销单独建立 inventory。

当前明确缺口：
1. A04 当前地图没有托盘、定位机构、封存柜三个支线对象的 decor/marker/interactable；
2. 通用 marker 的默认表现是小圆点与标签，且通用 clue marker 在观察完成前后没有专属视觉差异；
3. decor 默认只是按矩形绘制；除 gate、tree、creek 等少数既有类型外，没有托盘、定位销、定位机构、柜门/柜内记录的专属绘制；
4. 规则层能返回缺少前置的技术 detail，但 controller 只把规则事件写入 logger；现有 notice banner 显示的是存档/版本/战斗等 app notice，不会自动把交互前置拒绝翻译成玩家可见中文提示。

因此，**不建议立刻建设通用 UI 或通用物件渲染系统**。建议未来恢复实施时先以现有 decor + 两组 flag 显隐装饰表达必要状态；对于缺工具提示，先提出一个限定 A04 交互的最小玩家反馈方案，单独审批后再决定是否需要小范围通用化。

## 2. 审查方法与范围

- 读取当前 main 的递归 Git tree，定位 game 运行代码、A04 区域数据、故事数据、规则、渲染、UI notice、存档校验和相关 work orders。
- 逐项读取上述文件的当前版本，不以旧任务单中的代码快照替代当前 main。
- 对每项能力区分：代码已存在、当前 A04 已使用、A04 设计可复用、当前缺失、需要未来运行时验证。
- 不运行 npm test，不启动浏览器，不触发 Actions，不修改任何代码或数据。

本次是静态源码审查。它不证明浏览器实际绘制效果、交互可达性、自动驾驶行为或真人体验。

## 3. 已有规则能力：可直接复用

### 3.1 Observe / Operate 与一次性交互

代码依据：`game/data/ch01-story.js`、`game/rules/story.js`。

当前故事数据已经定义：
- `observable` 对象启动 `observe` 事件；
- `mechanism` 对象启动 `operate` 事件；
- `operate` 在一次 interact 的同一逻辑步骤中完成；
- `observe` 使用已有 dialogue/clue 逐行阅读，最后完成事件。

`startInteraction` 会先执行 `explainInteraction`；通过条件后，operate 立即调用 `completeEvent`，observe 则进入对话/线索状态。已完成事件会返回 `already_completed`，不会再次启动。

对 A04 的复用判断：
- E015 工具托盘：可沿用 observable/observe；
- E016 定位机构：可沿用 mechanism/operate；
- E017 封存柜维护记录：可沿用 observable/observe；
- 不需要新增 pickup/use intent、多阶段谜题状态机或通用背包。

注意：当前 `game/data/ch01-story.js` 的 INTERACTABLES、EVENTS、FLAGS 中尚无 A04 支线 E015–E017 及三个支线对象/状态键；上述是规则层可复用能力，不代表支线已实现。

### 3.2 前置条件和 flag 状态链

代码依据：`game/rules/story.js` 的 `explainInteraction` / `completeEvent`；`game/rules/state.js`。

- `requires.flags` 可要求一个或多个 flag 已设置；
- `flagsNot` 可阻止重复完成；
- 事件完成时 `onComplete.setFlags` 设置对应 flag；
- 初始 GameState 已有 `flags` 和 `events` 分区；
- 不需要新增专用物品栏才能记录“限位销已取得”。

因此 0080/0081 的三项状态事实可以继续采用事件完成事实/flag 表达，保持 schema v2，不增加顶层存档字段。

### 3.3 Decor 的 flag 显隐

代码依据：`game/rules/queries.js` 的 `isDecorShown`；`game/render/canvas-renderer.js` 的 decor 绘制循环；A04 当前区域数据。

现有 decor 支持：
- `showWhenFlag`：flag 为 true 时才绘制；
- `hideWhenFlag`：flag 为 true 时不再绘制；
- renderer 通过同一个 `isDecorShown` 规则决定是否绘制。

A04 主线已经使用该机制：`ch01_diversion_aligned` 控制南侧废弃支渠水流隐藏、东侧水流显示，以及相应水流方向标签显隐。闸门则由同一主线 flag 驱动障碍开合。

复用判断：
- 可用一组静态 decor 表达托盘取得前/后的差异；
- 可用另一组静态 decor 表达定位机构卡止前/后的差异；
- 可用两组 decor 表达封存柜关闭/打开，及记录未读/已读的差异；
- 不需要新增通用动画或复杂状态机。

限制：
- 当前机制是显示/隐藏，不是任意属性插值或动画；
- 每个状态应使用清晰的两组或多组静态 decor，并由唯一真实事件 flag 驱动；
- decor 本身不参与规则、碰撞或交互，交互仍必须由 marker/interactable/event 体系承载；
- 必须避免两个状态组同时显示或同时隐藏造成视觉歧义。

## 4. 当前渲染能力与明确缺口

### 4.1 Decor 是通用矩形绘制，不是任意物件模型

代码依据：`game/render/canvas-renderer.js` 的 `drawDecor`。

当前 `drawDecor` 对一般 decor 主要执行：
- 读取 `COLORS[item.kind]`，没有对应颜色时使用默认颜色；
- 以 `x/y/w/h` 绘制矩形；
- 可选绘制 label。

renderer 对少数既有 kind 有专门处理，例如 creek 细节、gate、tree、water 的层次顺序等。当前没有托盘、限位销、定位机构、封存柜或柜门开合的专属绘制函数。

结论：
- 现有 decor 可用于构成简化的灰盒物件轮廓，但不能声称已有完整物件视觉。
- 未来最小路线应优先用少量矩形/线段/颜色/标签组合出可辨认轮廓；若组合仍无法满足对象识别，才提交单点 renderer 扩展提案。
- 不应直接引入通用 props renderer 或资产系统。

### 4.2 Marker 的默认表现及观察后状态

代码依据：`game/render/canvas-renderer.js` 的 `drawMarker`；`game/rules/queries.js` 的 `getObservedMarkerIds`。

当前 marker 绘制分支对 trace、lever、core、node 有专属绘制；exit 是方向三角形；其他 marker 走默认分支，绘制一个小圆点和标签。

`getObservedMarkerIds` 会把已完成的非 NPC interactable 对应 marker ID 放入集合，但在 renderer 的默认 marker 分支中，observed 参数没有改变小圆点的外观或标签。因此不能假设新增一个普通 clue marker 后，调查完成就会自动出现“已取得/已开启/已读”的明显视觉状态。

对 A04 的建议：
- marker 只作为交互定位点；
- 物件轮廓用 decor 表达；
- 状态变化用 flag 驱动的 decor 组切换；
- 不把小圆点加标签当作托盘/柜体/机械机构的最终视觉表现。

### 4.3 当前 A04 地图实际内容

代码依据：`game/data/areas/ch01-a04-old-waterway-ruins.js`。

当前 A04 包含：
- 入口维护室地面 decor；
- 上游/废弃支渠/通往节点的水道 decor；
- 主线走道、连接导流阀和闸门的线缆；
- 源流核心、导流阀、通往 A05 出口三个 marker；
- 主线闸门、墙体、核心基座和碎石障碍。

当前没有：
- 工具托盘、限位销对象表现；
- 独立定位机构对象；
- 封存柜/柜门/维护记录对象；
- 对应 E015/E016/E017 的 marker/interactable/event/flag。

这与 0070 只读审查结论一致。0082 再次从当前 main 直接核对，未把设计稿误判为当前代码。

## 5. 玩家可见交互反馈能力与缺口

### 5.1 规则层已经知道拒绝原因，但只产生规则事件

代码依据：`game/rules/story.js` 的 `explainInteraction` 与 `startInteraction`。

`explainInteraction` 对缺少前置返回：
- `code: "precondition"`；
- `detail` 为 `missingRequirement` 产生的内部详情。

`startInteraction` 把 reason/detail 等字段放入 `interaction.rejected` 规则事件；这适合日志、调试和自动化断言，但并不等于玩家已经看到自然语言提示。

尤其不能把类似 `flag ch01_a04_limit_pin_obtained is not set` 的内部 flag 详情直接当作玩家文案。

### 5.2 Controller 当前处理方式

代码依据：`game/app/controller.js` 的 `stepOnce`、`logEvent`、`getSnapshot`。

每一步产生的规则事件会传给 `logEvent`，按级别写入 logger。controller 对事件额外处理的当前行为包括检查点存档、遭遇失败重启等；没有将 `INTERACTION_REJECTED` 转成玩家 notice 的逻辑。

当前 snapshot 中的 `notice` 是 controller 单独维护的 app notice，不是规则事件列表。

### 5.3 Notice Banner 当前职责

代码依据：`game/app/controller.js` 的 NOTICE 常量与 setNotice；`game/ui/notice-banner.js`；`game/data/ui-text.js`。

当前 banner 用于：
- 本地存档读取失败/无效；
- 存档写入失败；
- 存档导入成功/失败；
- 战斗失败后自动重启。

它读取 `snapshot.notice`，按 `notice.kind` 查找 UI 文案；并不消费 `interaction.rejected` 事件，也没有按目标对象/缺失 flag 生成条件提示。

**审查结论：A04 缺少限位销时的玩家可见提示不是“改一条 ui-text 文案就会自动出现”的问题。** 必须先决定由谁把规则拒绝结果转为玩家提示，以及提示是否限定在 A04 E016，避免改变全局所有交互失败的行为。

## 6. 最小扩展建议（仅建议，不授权开发）

### 6.1 不需要扩展的部分

以下保持复用：
- 事件和交互模型；
- flags/events 状态事实；
- decor 的 show/hide flag；
- schema v2；
- 主线 A04 E003/E006 与 A05 E007 的条件；
- 自动驾驶主线计划；
- 现有 app notice banner 的存档/系统提示职责。

### 6.2 建议的最小视觉方案

首选方案：不改 renderer 公共 API，使用现有 decor primitive 组合出三个对象。

- 工具托盘：底板矩形 + 槽位/工具小矩形或线段 + 限位销小条；E015 完成后切换为“空槽”decor 组。
- 定位机构：底座矩形 + 定位槽线段 + 限位销小条；E016 完成后切换为“已卡止”decor 组。
- 封存柜：柜体/柜门矩形 + 锁止部件 + 记录小条；E016 完成后切换为打开状态组；E017 完成后切换记录已取出状态组。

以上只是绘制构成建议，不是已经核实的最终坐标、颜色或美术资产。实施前须重新核对净空、对象可辨认度、层次顺序和交互范围。

### 6.3 玩家提示最小方案需单独决策

推荐先不改变通用交互契约。未来可评估以下最小方案：
- 在 E016 的前置拒绝路径中识别缺少限位销这一特定条件；
- 产生一个面向玩家的短中文提示；
- 只影响 A04 定位机构，不改变无目标、距离过远、忙碌、重复交互等其他拒绝语义；
- 若现有 notice banner 的展示时机/职责不适合游戏交互，再决定新增轻量 gameplay feedback 通道；不要直接把所有规则事件都推到 banner。

候选文案继续以 0081 为准：
> 定位机构仍有些松动。缺少合适的限位销，无法将它固定。

该方案会触及交互拒绝到 UI 的连接点，必须先由制作人批准具体设计和修改范围；当前不实施。

## 7. A04 现有能力复用矩阵

| 设计需求 | 当前能力 | 判断 | 后续处理 |
|---|---|---|---|
| 托盘调查并取得限位销 | observe + event + flag | 可直接复用规则 | 新增支线数据时复用 |
| 定位机构需要限位销 | requires.flags | 可直接复用规则 | E016 设置前置 |
| 一次操作卡止 | operate 同步完成事件 | 可直接复用规则 | 不新增多阶段谜题 |
| 柜门随机关打开 | decor flag 显隐 | 可复用表现机制 | 用两组静态 decor 表达 |
| 记录阅读后已取出 | observe 完成 + decor flag 显隐 | 可复用状态机制 | 另设 E017 完成事实 |
| 托盘/机构/柜体可辨认 | 通用矩形 decor + marker | 部分可复用，缺专属对象绘制 | 先尝试 decor 组合 |
| 缺工具时自然语言提示 | 规则 rejection detail + app notice | 当前无自动玩家反馈链 | 单独批准最小反馈方案 |
| 已观察 marker 自动显著变化 | observed ID 查询 | 默认 marker 无通用变化 | 不依赖该能力；用 decor 显隐 |
| 存档保存支线状态 | schema v2 flags/events | 可复用既有结构 | 不新增 inventory/world 顶层字段 |
| 主线自动驾驶跳过支线 | 当前固定 A04 主线路线 | 设计上可隔离 | 实施后仍需实际验证 |

## 8. 风险与实施前门槛

1. **视觉风险：**仅用小圆点和标签无法让玩家理解物件身份。交付前必须提供三个对象的 decor 组合说明与状态对照。
2. **反馈风险：**只写 UI_TEXT 不会自动处理规则拒绝。任何实现前必须明确 rejection→player feedback 的最小链路。
3. **状态风险：**同一状态的 decor 显隐必须由唯一事件事实驱动，不得在地图中静态硬编码成已完成。
4. **主线风险：**支线 flag 不得进入 A04 出口、A05 E007、检查点或自动驾驶主线前置。
5. **存档风险：**保持 schema v2；新增 flags/events 后仍需未来用旧存档 fixture 验证读取、保存和恢复。
6. **几何风险：**0054/0055 候选坐标只是历史静态设计输入；实施前须重新以当前 main 地图、碰撞和玩家尺寸核对。
7. **范围风险：**不建设通用物品栏、通用物件 renderer、通用谜题系统、日志收藏系统或全局交互提示重构。

## 9. 后续建议与决策请求

建议分成两个小决策，而不是立即开始开发：

**决策 A：对象表现**
- 接受首版优先使用现有 decor 矩形/线段组合；
- 只有在静态方案不能满足对象识别时，才提交单点 renderer 扩展提案。

**决策 B：缺少限位销反馈**
- 是否接受“只为 A04 E016 缺少限位销条件增加一条玩家可见提示”的最小方案；
- 若接受，再单独确定提示显示机制与代码修改边界；
- 不把这一决定解释为批准通用交互 UI 重构。

在制作人确认前，0058–0061 保持原状态，不派发、不恢复开发。

## 10. 本次执行记录

- 已读取当前 main 的递归 tree，确认 A04 区域、规则、renderer、controller、notice banner、UI 文案和存档校验代码入口。
- 已逐项只读核对 observe/operate、requires.flags、onComplete flags、decor 显隐、marker 绘制、interaction rejection、notice 展示链路。
- 已核对当前 A04 区域数据和故事数据，确认 E015–E017 对应支线对象/事件/flag 尚未加入当前游戏代码。
- 未修改任何游戏代码、地图、事件登记表、存档、测试或工作流。
- 未运行 npm test、未启动浏览器、未执行自动驾驶/碰撞/真人体验、未触发 GitHub Actions、未部署。
- 下一个建议：制作人先确认第 9 节两个最小设计决策；若同意，再创建独立的实施前细化工作单，明确视觉组合与玩家反馈边界，之后才考虑恢复 0058。
