# 0087 第一章 A04 三对象状态组合与支线交互顺序一致性审查

> **已归档（2026-12-22）。** 最终结果见[归档索引](README.md)；游戏规则以 `design/` 为准。文中的状态和“待实施”是当时的记录。

## 0. 任务元数据

- 任务编号：0087
- 类型：故事事件/旗标一致性只读审查 / 场景对象状态组合设计
- 状态：静态审查已完成；发现当前实现与设计登记之间存在明确待实施差距；未进入开发
- 路线：A 线
- 所属范围：第一章 CH01-A04 可选维护侧室丰富玩法样板
- 日期：2026-12-21
- 前置/输入：0057–0061、0070、0080–0086；当前 main 的故事数据、A04 地图、故事规则、故事数据校验、存档故事校验与 Canvas renderer
- 关联任务：0057–0061、0078–0086
- 本文件只记录当前 main 静态源码事实、设计登记状态、状态组合建议和待验证事项；不修改游戏主体代码或数据。

## 1. 本轮结论

**当前 main 尚未实现 A04 维护侧室 E015/E016/E017，也没有三个支线对象对应的 interactable、marker、flag、dialogue 或 event。** 事件登记表已经登记这三个事件及候选状态键，但其标注仍为“已批准、待实现”；登记表本身明确属于设计级记录，不能视为运行时数据。

因此，本轮不能把 0086 的三对象排布当作已经接入游戏的对象，也不能声称三对象状态已在运行时成立。本轮的价值是把未来实现时的状态真值、事件顺序、重复交互和存档恢复约束提前收敛，并指出当前数据缺口。

核心建议：
1. 保持唯一合法推进顺序：E015 取得限位销 → E016 卡止定位机构 → E017 阅读维护记录。
2. 所有视觉状态只读取对应事件完成后产生的真实 flag；不额外维护第二份视觉状态。
3. E015/E016/E017 保持可选支线，不进入 A04 出口、A05 E007、检查点或 A01–A06 主线自动模拟条件。
4. 继续沿用一次性事件、现有 observe/operate、flag 驱动 decor 显隐和 schema v2；不建设 inventory 或通用谜题状态机。
5. E016 缺少限位销的专用玩家提示继续遵循 0083 的单点边界；不要顺带把 E017 的所有前置拒绝也转成全局提示。

## 2. 当前 main 静态源码事实

### 2.1 故事数据现状

核对文件：`game/data/ch01-story.js`。

当前 `INTERACTABLES` 中 A04 仅有：
- `CH01-OBS-SOURCE-CORE` → `CH01-E003`；
- `CH01-MECH-DIVERSION-VALVE` → `CH01-E006`。

当前 A04 地图 `game/data/areas/ch01-a04-old-waterway-ruins.js` 中 marker 仅有：
- `CH01-A04-CORE`；
- `CH01-A04-VALVE`；
- `CH01-A04-EXIT-NODE`。

当前 `FLAGS`、`EVENTS` 和 `DIALOGUES` 均未包含 E015/E016/E017 所需的三个支线状态、事件或线索。当前 A04 地图 decor 也没有 0086 建议的工具托盘、定位机构和封存柜视觉对象。

### 2.2 设计登记现状

核对文件：`design/03-level-design/chapter-01/chapter-01-event-registry-v1.0.md`。

登记表已经列出：
- E015：工具托盘 observe，使用 CLUE-005，设置 `ch01_a04_limit_pin_obtained`；
- E016：定位机构 operate，要求 `ch01_a04_limit_pin_obtained`，设置 `ch01_a04_positioning_mechanism_locked`；
- E017：封存柜 observe，要求 `ch01_a04_positioning_mechanism_locked`，使用 CLUE-006，设置 `ch01_a04_maintenance_record_found`。

登记表同时声明这些 ID/状态键属于设计级登记，程序实现前仍须与代码契约核对；E015–E017 的状态是已批准、待实现，不是当前代码事实。

### 2.3 当前规则行为

核对文件：`game/rules/story.js`。

当前规则提供以下可复用行为：
- 最近 interactable 按玩家中心到 marker 的欧氏距离选择；距离相同按数据顺序。
- 选定最近目标后才检查距离、事件是否 busy、是否已完成和 requires 前置条件；最近目标太远或前置不满足时，不会自动跳过它去选择第二近目标。
- `requires.flags` 和 `requires.flagsNot` 可表达旗标前置/排除条件。
- `operate` 事件在一次有效交互中立即完成；observe 事件进入对白/观察流程，最后一行结束后才完成事件并设置结果 flag。
- 已完成事件再次交互会得到 `already_completed`；有事件正在进行时，其他交互会被 `busy` 阻止。

由此得到的重要顺序差异：
- E015 的限位销 flag 不是玩家按下交互键时立即产生，而是在 CLUE-005 观察流程完成后产生。
- E016 是一次 operate；有效交互后同一步完成并设置卡止 flag。
- E017 的维护记录 flag 同样要等 CLUE-006 观察流程完成后才产生。
- 不能仅凭“对白已经开始”或“玩家接近对象”切换为已取得/已阅读视觉状态。

### 2.4 当前 Canvas 与 decor 校验行为

核对文件：`game/render/canvas-renderer.js`、`game/rules/data-check-story.js`。

- renderer 通过现有 `isDecorShown` 根据 flags 读取 decor 的 `showWhenFlag` / `hideWhenFlag`；renderer 不创建或改变故事状态。
- 每个 decor item 不允许同时填写 `showWhenFlag` 和 `hideWhenFlag`。
- 数据校验要求 decor 引用的 flag 必须存在于 FLAGS，且至少有一个 event 的 `onComplete.setFlags` 会设置该 flag。
- 普通 marker 仍按现有通用 marker 分支绘制圆点与上方标签；没有针对这三个支线对象的专属状态 marker。
- 现有 decor primitive 是视觉层，不参与玩家碰撞或故事规则。

因此，未来对象视觉必须由已登记并由事件真实设置的 flag 驱动，不能使用未登记 flag，也不能在 renderer 内根据玩家位置或临时 UI 状态推断剧情进度。

### 2.5 存档故事校验行为

核对文件：`game/save/save-validation-story.js`。

- 存档中的每个 flag/event ID 必须存在于当前游戏数据。
- 保存的 event 必须是 completed；不允许存档持有 in_progress 事件。
- 已完成事件设置的 flag 必须存在；存档中的每个 flag 也必须能追溯到某个已完成事件的 `onComplete.setFlags`。
- 因此新增可选支线状态应继续作为事件完成结果接入，不应要求旧存档预先包含这些新 flag/event。
- 旧存档没有 E015/E016/E017 的状态时，应自然表示支线尚未开始，而不是在加载时强行补写为已完成。

## 3. 三对象状态真值表

以下以事件登记表中的三个状态键作为**待实现设计契约**，不是当前 main 已存在的 flag。每个状态只由对应事件完成产生。

| 阶段 | 限位销取得 flag | 定位机构卡止 flag | 维护记录已读 flag | 工具托盘 | 定位机构 | 封存柜/记录 |
|---|---|---|---|---|---|---|
| 初始 | false | false | false | 限位销仍在槽内 | 空槽、卡件松动 | 柜门关闭，记录不可见 |
| E015 观察进行中 | false | false | false | 限位销仍显示 | 未卡止 | 关闭 |
| E015 完成 | true | false | false | 限位销隐藏、空槽保留 | 未卡止 | 关闭 |
| E016 缺少限位销被拒绝 | false | false | false | 不变 | 不变；仅显示限定提示 | 不变 |
| E016 完成 | true | true | false | 空槽 | 限位销到位、卡件对齐 | 柜门开启、记录可见 |
| E017 观察进行中 | true | true | false | 空槽 | 已卡止 | 柜门开启、记录仍在柜内 |
| E017 完成 | true | true | true | 空槽 | 已卡止 | 柜门保持开启、记录切换为已取出/已读 |

约束：
- `ch01_a04_positioning_mechanism_locked=true` 必须蕴含 `ch01_a04_limit_pin_obtained=true`。
- `ch01_a04_maintenance_record_found=true` 必须蕴含 `ch01_a04_positioning_mechanism_locked=true`，并间接蕴含限位销已取得。
- 不允许出现“柜门已开但定位机构未卡止”或“记录已读但柜门尚未开启”的有效故事状态。
- 视觉状态不应在 E015/E017 对话开始时提前切换；应在对应事件完成并写入 flag 后切换。
- E016 缺少限位销被拒绝不改变任何 flag/event 完成状态。

## 4. 交互顺序、重复操作与乱序行为

| 玩家行为 | 规则预期 | 状态结果 |
|---|---|---|
| 首次调查托盘并完成 CLUE-005 | E015 observe 完成 | 只设置限位销取得 flag |
| 托盘对白未读完时再次 interact | 全局 event busy | 不重复启动 E015，不提前设置 flag |
| 托盘完成后再次 interact | already_completed | 不重复播放线索、不重复取得 |
| 未取得限位销时操作定位机构 | E016 的 requires.flags 不满足 | 事件不完成；只允许出现 0083 批准的 E016 缺限位销提示 |
| 取得限位销后操作定位机构 | E016 operate 一次完成 | 设置卡止 flag，封存柜转为开启 |
| E016 完成后再次操作定位机构 | already_completed | 不回退卡止状态，不重复操作 |
| 未卡止时调查封存柜 | E017 前置不满足 | E017 不开始、不设置已读 flag；不得误显示维护记录 |
| E016 完成后首次调查封存柜并完成 CLUE-006 | E017 observe 完成 | 设置维护记录已读 flag |
| CLUE-006 尚未读完时重复 interact | 全局 event busy | 不重复启动 E017，不提前切换已读状态 |
| E017 完成后再次调查封存柜 | already_completed | 不重复播放记录，不重复发放奖励，不关闭柜门 |

注意：当前规则对所有前置不满足的事件会产生统一的 `interaction.rejected` 规则事件，detail 包含内部原因；0083 只批准 E016 缺限位销这一特定条件的玩家可见提示。不得把 E017 的前置拒绝、too_far、busy、already_completed 或其他拒绝原因顺带展示为通用 banner。若 E017 在未开启柜门时仍可被最近目标选中，当前设计只要求其不能开始阅读；具体玩家反馈是否需要另行设计，不能在本任务中擅自扩大提示范围。

## 5. 视觉状态映射建议

建议在未来数据实施时按单一 flag 真值拆分独立 decor 元素，避免一个 decor 同时依赖多个 flag：

| 对象元素 | 默认状态 | 条件元素/显隐 | 唯一状态来源 |
|---|---|---|---|
| 托盘底板与空槽 | 常驻 | 无 | 静态 decor |
| 槽内限位销 | 默认显示 | `hideWhenFlag: ch01_a04_limit_pin_obtained` | E015 完成 |
| 定位机构底座/空槽 | 常驻 | 无 | 静态 decor |
| 插销到位/卡件对齐细节 | 默认隐藏 | `showWhenFlag: ch01_a04_positioning_mechanism_locked` | E016 完成 |
| 封存柜关闭门板 | 默认显示 | `hideWhenFlag: ch01_a04_positioning_mechanism_locked` | E016 完成 |
| 封存柜开启门板/柜内开口 | 默认隐藏 | `showWhenFlag: ch01_a04_positioning_mechanism_locked` | E016 完成 |
| 柜内维护记录纸条 | 默认显示（仅在柜内开启视觉组中） | `hideWhenFlag: ch01_a04_maintenance_record_found` | E017 完成 |
| 已取出/已读的记录表现 | 默认隐藏 | `showWhenFlag: ch01_a04_maintenance_record_found` | E017 完成 |

实现时必须注意：show/hide 条件是逐个 decor item 判断，不是状态机，也不支持在一个 item 上表达 AND 条件。对于“柜内记录纸条”，应把它放在柜门开启后才可见的视觉组中，并用 E017 flag 切换纸条/空位表现；不得让 E017 flag 单独把记录显示在关闭柜门之外。

如未来视觉方案无法只靠单 flag 的独立元素清晰表达，不要扩展 renderer；先提交局部数据表达方案供制作人审阅。

## 6. 主线隔离核对

当前 `game/data/ch01-story.js` 的 A04 主线仍由 E003（可选首次感知）、E006（导流阀）和 A04→A05 出口进入 A05；A05 E007 的主要玩法前置为 `ch01_diversion_aligned`。当前代码没有引用 E015/E016/E017 或三个 A04 支线状态键。

未来接入时必须维持：
- A04→A05 出口不增加三个支线 flag/事件要求；
- E007 不增加支线 flag 前置；
- A01–A06 自动模拟路线不需要访问三个对象；
- 检查点、阶段推进、主线任务和主线目标不依赖支线完成；
- 玩家可以完全跳过支线，仍完成第一章；
- 支线对象和 marker 不能改变主线交互最近目标选择的正确性，不能让自动驾驶在主线交互点附近误选支线对象。

本轮只读确认当前数据没有支线引用；尚未通过新增对象后的自动驾驶验证，不能把未来隔离要求记为运行时验收通过。

## 7. 当前差距与风险清单

| 项目 | 当前 main 事实 | 未来接入要求 |
|---|---|---|
| E015–E017 | 未进入 `ch01-story.js` | 按登记表加入事件定义，完成时分别设置对应 flag |
| 三个 interactable | 未登记 | 使用登记表的对象 ID 与 observe/operate 类型 |
| 三个 marker | 未进入 A04 地图 | 使用 0086 候选坐标前，先由制作人确认排布 |
| 三个状态 flag | 未进入 FLAGS | 只由对应事件 onComplete 设置 |
| CLUE-005/006 | 未进入 DIALOGUES | 沿用现有 observation lines 结构 |
| E016 缺工具提示 | 当前无该支线目标，故尚无可运行触发链 | 按 0083 单点方案接入，不改变全局 rejection |
| decor 状态切换 | 当前无支线 decor | 仅使用已登记 flag 的 show/hide 条件 |
| 旧存档兼容 | 当前存档校验只接受数据已登记的 ID | 新增状态必须缺省未完成，不要求旧档预置 |
| 支线跳过主线 | 当前主线代码未依赖支线键 | 实施后需以静态依赖审查和定向自动驾驶证据再次确认 |

额外风险：
1. 当前 `findNearestInteractable` 先选最近目标，再做前置判断。未来新增 marker 后，必须再次检查玩家在核心、导流阀及支线对象周围的最近目标竞争；不能只凭 marker 交互圆互不重叠就断言最近目标行为没有副作用。
2. 0086 的三个建议站位距各自 marker 为 40，正好在当前 interactRadius 边界。静态数学上可交互，但任何输入停靠误差都会导致 too_far；未来实施前应优先考虑将实际站位收至 32–36 单位，并复核碰撞/对象轮廓净空。
3. 0086 的坐标和视觉轮廓仍是候选建议，不是制作人批准的地图数据。
4. 当前 E015/E017 是 observe，状态只有在观察文本完成后才更新。视觉反馈必须跟随事件完成，而非事件启动。
5. 旧文档中若把“设计登记”写成“已实现”，以当前 main 源码为准；本文件已明确区分登记表与运行时实现。

## 8. 后续实施前的最小审查/验收清单

### 静态数据
- [ ] INTERACTABLES、A04 markers、EVENTS、FLAGS、DIALOGUES 的 ID 一致。
- [ ] E015/E016/E017 的 requires、onComplete 与事件登记表一致。
- [ ] 三个状态 flag 分别且仅由对应事件完成时设置。
- [ ] CLUE-005/006 使用现有 observation dialogue 结构。
- [ ] A04 decor 每个条件 flag 都已登记，且由至少一个事件设置。
- [ ] showWhenFlag/hideWhenFlag 不在同一 decor item 并用。
- [ ] A04 出口、E007、检查点与主线自动驾驶无支线依赖。

### 交互与状态
- [ ] E015 对话完成前托盘限位销仍可见；完成后隐藏。
- [ ] 未取得限位销时 E016 不完成、不改变任何状态，并且只出现指定提示。
- [ ] E016 成功后机构卡止、柜门开启、记录可见。
- [ ] E017 对话完成前记录仍显示为未读；完成后显示已取出/已读。
- [ ] E015/E016/E017 重复交互不会重复播放、重复发放或回退状态。
- [ ] busy、too_far、already_completed 和其他前置拒绝不误触发 E016 专用提示。

### 存档与实际体验
- [ ] schema v2 结构不变；旧存档缺少三个新 flag/event 时按支线未开始处理。
- [ ] 支线中途退出、存档、恢复后视觉状态与事件完成状态一致。
- [ ] 完整支线和完全跳过支线两条路径分别验证。
- [ ] 自动模拟主线仍能完成 A01–A06。
- [ ] 浏览器标签像素边界、对象识别、交互站位和提示生命周期实际观察。
- [ ] 真人键盘/触屏验收与未来手柄体验保留为独立项目，不替代自动模拟验收。

以上均为未来验收清单，不代表本轮已执行。

## 9. 执行边界与记录

- 已只读核对当前 main 的 `ch01-story.js`、A04 地图、`story.js`、`data-check-story.js`、`save-validation-story.js`、Canvas renderer、第一章事件登记表及 0057/0060 接口工作单。
- 已确认 E015/E016/E017 在设计登记中存在，但当前运行时故事数据尚未实现。
- 已形成三对象状态真值表、事件顺序、重复交互/乱序行为、视觉显隐映射和主线隔离约束。
- 未修改游戏代码、地图、故事数据、事件登记表、存档、测试或工作流。
- 未运行 npm test；未触发 GitHub Actions；未启动浏览器；未执行自动驾驶；未部署。
- 未恢复或派发 0058–0061；本文件不构成开发授权。
- 0086 坐标仍属候选排布建议，尚未被视为已批准实施坐标。

**下一步建议：**先由制作人确认 0086 的坐标/marker 排布作为 A04 设计基线；随后可建立 0088《A04 支线数据接入前的事件登记表、ID 与存档兼容一致性审查》，专门核对登记表、故事数据接入清单和旧存档兼容边界，再决定是否恢复实施工作单。
