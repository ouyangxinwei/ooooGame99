# 共用系统能力索引

- 状态：第一版登记（0034 文档交付）；独立审查与制作人最终验收待完成。
- 最近更新：2026-12-20。
- 适用范围：第一章 A01–A06，均已实现。
- **2026-12-22 核对（0.1.33）：** 全部自动化测试通过，主线和含可选内容的自动演示都能从 A01 走到章节结束。各条目“成熟度”里的 A01–A02、A01–A03 是登记当时的验证范围，相关流程测试现已覆盖 A01–A06。第 4.1、5 节是当时的推进建议，只供追溯。设计有、游戏没有的内容见[差异清单](../03-progress-records/design-development-sync-register-v0.1.md)第 0 节。
- 依据：[共用系统复用登记册与影响范围分析规范 V0.1](reusable-system-registry-and-impact-analysis-v0.1.md)、[工程规范 V0.1](software-development-standard-v0.1.md)、[AGENTS.md](../../AGENTS.md)。

## 1. 使用方法

新地图或系统任务按以下顺序读取：

1. 读取根目录 `AGENTS.md`、本次任务单和任务明确引用的权威规则。
2. 在本索引按系统 ID 定位能力、成熟度、代码入口、测试入口和已验证范围。
3. 读取目标地图的“实现差异与验证”小节，以及本次需求直接相关的数据文件。
4. 只读取涉及的系统代码和测试；接口或依赖不明确时再向外扩展。
5. 开发前记录五项复用检查结论；开发后更新受影响系统条目和地图差异。
6. 变更后按影响范围分析规范 §5–6 选择回归测试，不默认遍历全部历史地图。

**状态用语：**
- **已实现（范围内已验证）**：代码存在，且在条目注明的测试/运行范围内有证据；不代表未列出的地图或真机已验收。
- **已实现（部分验证）**：代码存在，但某些层次只有间接测试或人工浏览器证据。
- **部分支持**：存在可复用基础能力，但仍有明确缺口。
- **已确认缺失**：当前 MPG 代码没有该能力，且现行设计已有明确需求。
- **待设计决定**：是否需要以及具体范围仍未批准。
- **当前无需求**：现行第一章设计未要求，不应提前实现。

**验证维度必须分开：** 自动化测试、本地浏览器运行、线上运行、真机验收。一个维度通过不代表其他维度通过。没有证据时明确写“没有”或“待验收”。

## 2. 共用系统条目

### SYS-RUNTIME｜运行骨架

- **能力摘要：** 原生 ES 模块启动、固定逻辑步长（1/60 秒）、帧循环调度、GameState 构造（七个分区，唯一构造入口）、单个逻辑步的处理顺序、种子随机数、深冻结状态、错误捕获与错误画面。
- **职责边界 / 关联系统：** 提供运行时基础；不拥有玩法规则、地图数据或存档格式。与 SYS-RUN-CONTROL、SYS-VIEWPORT-RENDER、SYS-DEBUG-LOG、SYS-DATA-CHECK 协作。
- **成熟度：** 已实现（A01–A02 范围内已验证）。
- **权威依据：** [工程规范 V0.1](software-development-standard-v0.1.md) §3–5、§8–9、§14；模块头部注释与 [0029](../work-orders/archive/0029-mpg-runtime-foundation-and-first-village-scene.md)。
- **代码入口：** `game/main.js`、`game/app/bootstrap.js`（组装）、`game/app/page.js`（页面和每帧循环）、`game/app/browser.js`、`game/app/session.js`、`game/app/step-scheduler.js`、`game/rules/state.js`（GameState 构造）、`game/rules/step.js`（逻辑步处理顺序，各系统规则在其中依次调用）、`game/core/rng.js`、`game/core/freeze.js`、`game/core/errors.js`、`game/ui/error-screen.js`（错误画面）。
- **测试入口：** 直接：`tests/app/step-scheduler.test.js`、`tests/core/rng.test.js`、`tests/core/freeze.test.js`、`tests/rules/state.test.js`、`tests/rules/step.test.js`；错误画面暂无测试（0029 浏览器运行记录）；间接：`tests/flows/run-control.test.js`、`tests/flows/autopilot-run.test.js` 覆盖会话逻辑与重复运行，不替代浏览器帧循环检查。
- **验证证据：** 自动化：有（0029 起 59 项；0032 交付时全套 173 项通过）；本地浏览器：有（0030 起为动画帧驱动的实际运行；0029 因内置浏览器隐藏时动画帧不触发，以定时器代替观察，见 0029 §6）；线上：有（0029/0032 部署与运行记录）；真机：待制作人验收。
- **适用范围与限制：** A01、A02；逻辑层与绘制分离。当前固定单屏区域，不含滚动摄像机；运行时调度器不是游戏状态，不写入存档。
- **最近变更：** 0032，提交 [bff067e](https://github.com/ouyangxinwei/ooooGame99/commit/bff067e)（`rules/step.js`）；`bootstrap.js`、`rules/state.js` 最近为 0031 [fa498ec](https://github.com/ouyangxinwei/ooooGame99/commit/fa498ec)；`session.js` 最近为 0030 [38aa696](https://github.com/ouyangxinwei/ooooGame99/commit/38aa696)；其余（`main.js`、`step-scheduler.js`、`core/` 三个文件、`error-screen.js`）来自 0029 [5c0c3f0](https://github.com/ouyangxinwei/ooooGame99/commit/5c0c3f0)。

### SYS-RUN-CONTROL｜运行控制

- **能力摘要：** 开始、暂停、继续、从开场重开、从当前有效存档恢复；暂停时停止逻辑步，继续时清空时间累计；遭遇失败后在下一个逻辑步前自动从存档点重开（0036）。
- **职责边界 / 关联系统：** `app/controller.js` 唯一持有 GameState 和运行状态；UI 只调用注入命令。与 SYS-RUNTIME、SYS-SAVE、SYS-AUTOPILOT、SYS-DEBUG-LOG 关联。
- **成熟度：** 已实现（A01–A02 范围内已验证）。
- **权威依据：** [工程规范 V0.1](software-development-standard-v0.1.md) §4.3–4.4、§5.4；[0029](../work-orders/archive/0029-mpg-runtime-foundation-and-first-village-scene.md)、[0030](../work-orders/archive/0030-json-save-and-checkpoint-restart.md)。
- **代码入口：** `game/app/controller.js`、`game/app/player-notices.js`（显示哪条提示）、`game/core/run-status.js`、`game/app/step-scheduler.js`、`game/ui/controls.js`、`game/ui/notice-banner.js`（玩家提示条：显示快照中的最新提示，如导入、存档结果，数秒后隐藏）。
- **测试入口：** 直接/流程：`tests/flows/run-control.test.js`、`tests/app/step-scheduler.test.js`；覆盖开始、暂停、继续、开场重开及暂停期间不补算逻辑步。提示条显示暂无测试（0030 浏览器运行记录）。
- **验证证据：** 自动化：有；本地浏览器：有（控制按钮运行检查，0029/0030）；线上：有（部署版本冒烟，0029/0030）；真机：待制作人验收。
- **适用范围与限制：** 当前 MPG 控制流程；“从开场重新开始”与“从存档点恢复”是不同命令。没有设置菜单、云存档或多槽位。0036：规则事件 `encounter.failed` 让控制器设置“待重开”标记（只在应用层，不进游戏状态和存档），下一个逻辑步前恢复会话存档（没有存档时回到开局），显示提示 `encounter_restarted`；暂停期间不重开，“继续”后执行；任何其他状态替换（恢复、重开、导入）都清除该标记，所以一次失败只重开一次；遭遇失败不是运行错误，运行状态不会变成“已停止（错误）”。测试：`tests/flows/encounter-failure.test.js`。
- **最近变更：** 0036，提交见 [0036 执行记录](../work-orders/archive/0036-a03-forest-encounter-minimum-combat.md)（`app/controller.js`）；0031，提交 [fa498ec](https://github.com/ouyangxinwei/ooooGame99/commit/fa498ec)；基础实现来自 0029，存档恢复来自 0030。

### SYS-VIEWPORT-RENDER｜视口与绘制

- **能力摘要：** 16:9 等比视口布局、Canvas 2D 灰盒绘制、高分屏像素比适配、区域地面/装饰/障碍/标记/目标/角色绘制；遭遇绘制（敌人、预警范围、攻击范围、受击闪烁、生命条、失败文字，0036）。
- **职责边界 / 关联系统：** 只读取冻结状态与地图数据并绘制，不决定移动、碰撞或剧情。与 SYS-AREA、SYS-MOVEMENT、SYS-DEBUG-LOG 关联。
- **成熟度：** 已实现（A01–A02 范围内部分验证）。
- **权威依据：** [MPG 实施方案](../01-roadmap/minimum-playable-game-implementation-plan-v0.1.md) §2；`game/render/canvas-renderer.js` 模块注释。
- **代码入口：** `game/app/viewport.js`、`game/render/canvas-renderer.js`、`game/render/greybox-layer.js`（没有图片时的色块）、`game/render/ruins-layer.js`（A04、A05 的程序画面）、`game/render/combat-layer.js`（遭遇绘制，读取 `rules/queries.getEncounterView`）、`game/data/assets.js`（图片清单）、`game/render/asset-store.js`（加载与选帧）、`game/style.css`、`game/app/bootstrap.js`。
- **测试入口：** 直接：`tests/app/viewport.test.js` 只验证视口计算；Canvas 绘制调用见 `tests/render/`，图片清单见 `tests/data/assets.test.js`。间接/人工：0029、0032 浏览器运行记录检查场景画面与布局。
- **验证证据：** 自动化：有（视口计算、绘制调用、图片清单）；本地浏览器：有（场景画面检查）；线上：有（A01/A02 页面运行）；真机：待制作人验收。
- **适用范围与限制：** 每个区域固定 960×540 逻辑尺寸、单屏；**当前没有滚动摄像机**。坐标和灰盒绘制不是最终美术规格。0037：区域可设 `ground: "ruins"`；装饰可设 `showWhenFlag` / `hideWhenFlag`（按真实旗标显示/隐藏，判断统一走 `rules/queries.isDecorShown`，只读，不影响移动和规则）；源流核心/节点标记按其事件完成状态绘制。
- **最近变更：** 0128，图片改为按 `game/data/assets.js` 清单加载，换图步骤见[图片素材目录](../05-assets-and-tools/art-asset-catalog-v0.1.md)；0036，提交见 [0036 执行记录](../work-orders/archive/0036-a03-forest-encounter-minimum-combat.md)（新增 `combat-layer.js`，绘制器接入遭遇）；绘制器此前由 0032 更新，提交 [bff067e](https://github.com/ouyangxinwei/ooooGame99/commit/bff067e)；视口基础来自 0029（[5c0c3f0](https://github.com/ouyangxinwei/ooooGame99/commit/5c0c3f0)）。

### SYS-MOVEMENT｜移动与碰撞

- **能力摘要：** 固定步长移动、方向归一化、矩形障碍碰撞、区域边界限制、分轴碰撞与沿墙滑动；条件障碍（`openWhenFlag`：旗标为真时不挡路，0035）。
- **职责边界 / 关联系统：** `rules/movement.js` 只计算移动结果；`rules/step.js` 按意图应用移动并传入当前旗标。障碍来自区域数据；是否挡路只由 `isObstacleOpen` 判断，移动、存档位置校验、绘制都调用它；出生点、检查点落点、路线点等静态检查不带旗标，条件障碍按“关闭”处理。
- **成熟度：** 已实现（A01–A03 范围内已验证）。
- **权威依据：** [工程规范 V0.1](software-development-standard-v0.1.md) §5；`game/rules/movement.js` 模块注释；[0035](../work-orders/archive/0035-a03-forest-road-mechanism.md)。
- **代码入口：** `game/rules/movement.js`、`game/rules/step.js`、`game/data/areas/ch01-a01-border-village.js`、`game/data/areas/ch01-a02-dry-creek-trail.js`、`game/data/areas/ch01-a03-dry-creek-forest.js`。
- **测试入口：** 直接：`tests/rules/movement.test.js`、`tests/rules/area-a03.test.js`（条件障碍边界、沿边滑动、打开后从内部移出、存档恢复后的碰撞）；间接：`tests/flows/autopilot-run.test.js`、`tests/rules/area-a02.test.js` 覆盖实际路线、障碍绕行与卡住行为。
- **验证证据：** 自动化：有；本地浏览器：有（A01/A02 自动路线运行）；线上：有（0029/0032 主流程）；真机：待制作人验收。
- **适用范围与限制：** A01–A03；矩形障碍与区域边界；条件障碍只能由旗标单向打开（旗标只会被事件设为真，没有关闭）。没有坡面/多边形碰撞、寻路网格或战斗位移系统。
- **最近变更：** 0035，提交 [31421e8](https://github.com/ouyangxinwei/ooooGame99/commit/31421e8)（`movement.js`、`step.js`、A02/A03 区域数据）；A01 区域数据最近为 0029 [5c0c3f0](https://github.com/ouyangxinwei/ooooGame99/commit/5c0c3f0)。

### SYS-AREA｜区域与切换

- **能力摘要：** 区域数据索引、出口触发矩形、旗标/任务前置、同一逻辑步内更新区域/玩家落点/朝向，并触发目标区域进入事件。
- **职责边界 / 关联系统：** 区域几何与连接定义在 `data/areas`；规则负责检查出口并应用切换。与 SYS-MOVEMENT、SYS-STORY、SYS-CHECKPOINT、SYS-AUTOPILOT 关联。
- **成熟度：** 已实现（A01→A02→A03 已验证）。
- **权威依据：** [0029](../work-orders/archive/0029-mpg-runtime-foundation-and-first-village-scene.md)、[0032](../work-orders/archive/0032-a02-dry-creek-trail-and-water-trace-observation.md)；`game/rules/story.js` 的 `checkExit`。
- **代码入口：** `game/app/game-data.js`、`game/rules/story.js`、`game/rules/step.js`、`game/data/areas/ch01-a01-border-village.js`、`game/data/areas/ch01-a02-dry-creek-trail.js`。
- **测试入口：** 直接/流程：`tests/flows/mainline.test.js`、`tests/rules/area-a02.test.js`、`tests/data/game-data.test.js`；覆盖 A01→A02 同步切换和 A02 终点结果，不覆盖 A02→A03。
- **验证证据：** 自动化：有；本地浏览器：有（0032）；线上：有（0032 A02 跑通）；真机：待制作人验收。
- **适用范围与限制：** 目前装配 A01–A06 六个逻辑区域（0038），A06 复用 A01 障碍和基础装饰。A03 出口进入 A04，A04 出口（要求 `ch01_diversion_aligned`）进入 A05 并开始 Q004；A05 出口要求 `ch01_node_stabilized`，进入 A06 并开始 Q005；A06 结果出口要求 `ch01_completed`；区域可登记 `reservedSpaces`（留给后续任务的空间，数据检查保证其中没有障碍、标记和检查点）。新区域需同时补充区域数据、连接、路线/计划和数据检查。
- **最近变更：** 0035，提交 [31421e8](https://github.com/ouyangxinwei/ooooGame99/commit/31421e8)。

### SYS-INTERACT｜交互

- **能力摘要：** NPC、可观察物与机关（0035）共用 `interact` 意图；按当前区域、最近目标、交互半径、事件状态和前置条件决定开始或拒绝，并提供拒绝原因。
- **职责边界 / 关联系统：** NPC 与可观察物的交互只启动事件，结果在对话/线索读完后由 SYS-STORY 完成；**机关的“操作”事件在交互的同一步完成**（0035 决定 2），完成结果同样由 SYS-STORY 的事件完成逻辑写入。拒绝顺序：没有目标 → 距离太远 → 有事件进行中 → 已完成 → 前置条件不满足。与 SYS-DIALOGUE、SYS-AUTOPILOT 关联。
- **成熟度：** 已实现（A01 NPC、A02/A03 观察点、A03 机关范围内已验证）。
- **权威依据：** [0031](../work-orders/archive/0031-eve-dialogue-and-mainline-entry.md)、[0032](../work-orders/archive/0032-a02-dry-creek-trail-and-water-trace-observation.md)；`game/rules/story.js`。
- **代码入口：** `game/rules/intents.js`、`game/rules/story.js`、`game/rules/step.js`、`game/data/ch01-story.js`。
- **测试入口：** 直接：`tests/rules/story.test.js`、`tests/rules/area-a03.test.js`（操作成功、条件不满足、再次操作为“已完成”）；间接：`tests/flows/mainline.test.js`、`tests/rules/area-a02.test.js`、`tests/flows/autopilot-run.test.js`。
- **验证证据：** 自动化：有；本地浏览器：有（伊芙交互及水痕观察）；线上：有（0031/0032）；真机：待制作人验收。
- **适用范围与限制：** A01 伊芙 NPC、A02 异常水痕观察、A03 障碍观察与道路机关、A04 源流核心（E003 首次感知，普通 interact 的特例映射，见 0037）与导流阀、A05 源流节点（0037）；操作只能单向完成一次（没有可反复切换的开关）；没有战斗交互或感知专用意图。
- **最近变更：** 0035，提交 [31421e8](https://github.com/ouyangxinwei/ooooGame99/commit/31421e8)。

### SYS-DIALOGUE｜对话与观察线索显示

- **能力摘要：** 事件驱动的逐句文本推进；对话进行中禁止移动；对话与观察线索使用不同显示样式。
- **职责边界 / 关联系统：** 规则层维护事件/行索引，UI 只读展示；不负责最终对白写作或演出动画。与 SYS-INTERACT、SYS-STORY、SYS-DEBUG-LOG 关联。
- **成熟度：** 已实现（A01 对话、A02 观察线索范围内已验证）。
- **权威依据：** [0031](../work-orders/archive/0031-eve-dialogue-and-mainline-entry.md)、[0032](../work-orders/archive/0032-a02-dry-creek-trail-and-water-trace-observation.md)。
- **代码入口：** `game/rules/story.js`、`game/rules/queries.js`、`game/ui/story-overlay.js`、`game/data/ch01-story.js`。
- **测试入口：** 直接：`tests/rules/story.test.js`；间接：`tests/flows/mainline.test.js`；对话框 DOM/手机可读性没有专门自动化测试。
- **验证证据：** 自动化：有（规则状态推进）；本地浏览器：有（0031/0032 对话/线索显示）；线上：有（主流程运行）；真机：待制作人验收。
- **适用范围与限制：** 当前只有伊芙占位对白和 A02 占位观察线索；无语音、分支对话、字幕设置或演出时间轴。
- **最近变更：** 0032，提交 [bff067e](https://github.com/ouyangxinwei/ooooGame99/commit/bff067e)。

### SYS-STORY｜事件、旗标、任务、目标与阶段

- **能力摘要：** 数据驱动的事件状态、完成结果（设置旗标、完成任务、开始任务〔0035〕、更新目标）、旗标、任务、目标、阶段和出口前置；包含区域进入事件、立即完成的操作事件和遭遇事件（0036：走进触发区开始、击倒敌人完成，由 SYS-COMBAT 调用 `completeEvent`）。委托、可以走回的出口和捷径（0184，目前只用在 `?trial=explore`）。
- **职责边界 / 关联系统：** `rules/commissions.js` 判断哪个委托还没做完、什么时候结束；`rules/story.js` 是纯状态转换；`data/ch01-story.js` 只放 ID 和数据；不允许 UI/自动驾驶直接写剧情状态。与 SYS-INTERACT、SYS-DIALOGUE、SYS-AREA、SYS-SAVE 关联。
- **成熟度：** 已实现（A01–A02 当前剧情范围内已验证）。
- **权威依据：** [第一章事件登记表](../../design/03-level-design/chapter-01/chapter-01-event-registry-v1.0.md)、[0031](../work-orders/archive/0031-eve-dialogue-and-mainline-entry.md)、[0032](../work-orders/archive/0032-a02-dry-creek-trail-and-water-trace-observation.md)。
- **代码入口：** `game/rules/story.js`、`game/rules/commissions.js`、`game/rules/step.js`、`game/rules/queries.js`、`game/data/ch01-story.js`。
- **测试入口：** 直接：`tests/rules/story.test.js`、`tests/rules/explore.test.js`；间接：`tests/flows/mainline.test.js`、`tests/flows/save-restore.test.js`；A02 专项：`tests/rules/area-a02.test.js`。
- **验证证据：** 自动化：有；本地浏览器：有（A01 主线及 A02 观察）；线上：有（0031/0032）；真机：待制作人验收。
- **适用范围与限制：** 代码包含 E001、E002、E011、E004（0036）、E012、E005、E003、E006、E007（0037）及 Q001–Q004；E008–E010、Q005 已实现（0038）。事件进行中分两种：对话/观察（有 `dialogueId`，主角停住、接受推进意图，`hasDialogueInProgress`）和遭遇（无 `dialogueId`，主角可移动）；两者都让检查点不可存档。当前目标是独立于任务的流程提示。
- **最近变更：** 0036，提交见 [0036 执行记录](../work-orders/archive/0036-a03-forest-encounter-minimum-combat.md)（`rules/story.js` 导出 `completeEvent`、新增 `hasDialogueInProgress`；`data/ch01-story.js` 新增 E004 与旗标）；0035，提交 [31421e8](https://github.com/ouyangxinwei/ooooGame99/commit/31421e8)。

### SYS-CHECKPOINT｜检查点

- **能力摘要：** 区域内矩形触发区、检查点 ID/落点/计划绑定、可存档性判断；抵达可存档检查点后在对应逻辑步结束时保存。
- **职责边界 / 关联系统：** 规则层只报告到达与 saveable；SYS-SAVE 负责序列化和持久化；运行控制负责恢复。与 SYS-AREA、SYS-AUTOPILOT、SYS-SAVE 关联。
- **成熟度：** 已实现（A01–A02 检查点范围内已验证）。
- **权威依据：** [0030](../work-orders/archive/0030-json-save-and-checkpoint-restart.md)、[工程规范 V0.1](software-development-standard-v0.1.md) §7。
- **代码入口：** `game/rules/checkpoints.js`、`game/app/controller.js`、`game/data/checkpoints.js`、`game/rules/step.js`。
- **测试入口：** 直接：`tests/rules/checkpoints.test.js`；间接：`tests/flows/save-restore.test.js`、`tests/flows/autopilot-run.test.js`。
- **验证证据：** 自动化：有；本地浏览器：有（CP02/CP03 流程）；线上：有（0030/0032）；真机：待制作人验收。
- **适用范围与限制：** 当前 A01 的 CP01/CP02、A02 的 CP03、A03 的 CP04/CP05（0036）、A04 的 CP06、A05 的 CP07（0037，要求 `ch01_diversion_aligned`）；对跨多步事件期间的存档安全有规则约束；遭遇进行中或已失败未重开时不可存档（0036）。检查点可登记 `requiresFlags`（该检查点的存档必须含这些旗标，由数据检查和存档校验核对；CP05 要求 `ch01_forest_encounter_done`）。旗标未满足时该检查点不算到达，满足后再经过才到达并存档（`rules/checkpoints.js`）。检查点与存档位置距离未做额外校验（0032 已记录此限制）。
- **最近变更：** 0036，提交见 [0036 执行记录](../work-orders/archive/0036-a03-forest-encounter-minimum-combat.md)（新增 CP05 与 `requiresFlags`，`rules/checkpoints.js` 旗标判断，`rules/step.js` 可存档判断）；0032，提交 [bff067e](https://github.com/ouyangxinwei/ooooGame99/commit/bff067e)（`data/checkpoints.js` 新增 CP03、`rules/step.js`）；`rules/checkpoints.js` 自 0030 [38aa696](https://github.com/ouyangxinwei/ooooGame99/commit/38aa696) 未变。


### SYS-KEYBOARD 键盘输入（0040）

- **能力：** WASD、E、空格、J 转成与自动驾驶相同的意图；Esc 暂停/继续；开始界面选择键盘操作或自动演示，运行中锁定。
- **代码入口：** `game/input/keyboard.js`、`game/core/control-mode.js`、`game/ui/control-hints.js`、`game/app/controller.js`（来源选择）、`game/rules/state.js`（`createCheckpointAutopilot`，键盘存档的自动计划位置）。
- **测试入口：** `tests/input/keyboard.test.js`、`tests/flows/keyboard-run.test.js`。
- **限制：** 不支持改键；新增检查点触发区时，该区域到下一路径点必须畅通（已有测试检查）。

### SYS-TOUCH 触屏输入（0125）

- **能力：** 左侧浮动摇杆移动，右侧交互/继续和攻击按钮，点对话框继续；与键盘同属手动操作，可同时使用。
- **代码入口：** `game/input/touch.js`、`game/input/manual-input.js`、`game/ui/touch-controls.js`。
- **测试入口：** `tests/input/touch.test.js`、`tests/flows/keyboard-run.test.js`。
- **限制：** 真机未验收；按钮位置不可自定义。

### SYS-GAMEPAD 手柄输入（0170）

- **能力：** 标准布局手柄产生与键盘相同的意图，也能操作所有窗口；提示按最后使用的设备显示。
- **代码入口：** `game/input/gamepad-device.js`、`game/core/input-device.js`、`game/app/page.js`（每帧读取）。
- **测试入口：** `tests/ui/screens.test.js`（模拟手柄运行整页）。
- **限制：** 没有用真实手柄试过；不支持非标准布局。

### SYS-MENUS 菜单、地图和设置（0170）

- **能力：** 主菜单、暂停菜单、地图、存档列表、设置；会丢进度的操作先确认。
- **职责边界：** `app/page-screens.js` 决定显示哪个窗口；`ui/menu-window.js` 只画；地图能显示什么由 `rules/world-map.js` 从已完成事件和走过的阶段推出（标记只写 `after` 时，发现后才显示），`render/map-layer.js` 用区域自己的数据画。新区域只加 `data/world-map.js`。
- **测试入口：** `tests/ui/screens.test.js`、`tests/ui/dialogs.test.js`；整页测试用 `tests/fixtures/fake-window.js`。
- **限制：** 没有真机验收。

### SYS-AUTOPILOT｜自动跑图

- **能力摘要：** 按数据计划执行走路（walk）、交互（interact）和战斗（combat，0036）三种步骤，对话进行中自动发送推进意图（这是交互步骤内的行为，不是独立步骤）；以规则层真实状态判定步骤完成；检测无进展、交互拒绝、对话不推进、出口未开放、计划区域不匹配和遭遇超时（卡住原因：`no_progress`、`interaction_rejected`、`dialogue_not_advancing`、`exit_blocked`、`plan_area_mismatch`、`encounter_not_finished`）。战斗步骤只按当前快照产生移动和攻击意图：敌人预警/出招且主角在范围内时退出范围，敌人收招时能打中就攻击、否则上前，其余时间保持在 `keepDistance` 内。
- **职责边界 / 关联系统：** 只生成意图和自动驾驶状态，不直接移动坐标或设置剧情结果。与 SYS-MOVEMENT、SYS-INTERACT、SYS-DIALOGUE、SYS-AREA、SYS-CHECKPOINT 关联。
- **成熟度：** 已实现（A01–A02 当前计划范围内已验证）。
- **权威依据：** [0029](../work-orders/archive/0029-mpg-runtime-foundation-and-first-village-scene.md)、[0031](../work-orders/archive/0031-eve-dialogue-and-mainline-entry.md)、[0032](../work-orders/archive/0032-a02-dry-creek-trail-and-water-trace-observation.md)。
- **0093 全内容演示路线：** 计划步骤可标 `detour: true`（只在 `?route=full` 时执行，主线路线跳过）；新增 `probe` 步骤（尝试一次预期被拒绝的交互以展示提示，无可展示时跳过）。路线选择不写入存档；绕行步骤不得承载检查点、不得作为计划首尾或到达阶段，数据检查对“全部步骤”和“去掉绕行的主线”两条路线分别校验。
- **代码入口：** `game/input/autopilot.js`、`game/data/autopilot-routes.js`、`game/data/checkpoints.js`、`game/app/controller.js`。
- **测试入口：** 直接：`tests/input/autopilot-plan.test.js`、`tests/input/autopilot-combat.test.js`（0036）；流程：`tests/flows/autopilot-run.test.js`、`tests/flows/mainline.test.js`、`tests/flows/full-route.test.js`（0093）。
- **验证证据：** 自动化：有；本地浏览器：有（A01→A02 自动跑通）；线上：有（0032 A02 跑通）；真机：待制作人验收。
- **适用范围与限制：** 计划已覆盖 A01–A06（0037：A04 计划主动完成 E003 再操作导流阀）。只有已定义路线和计划；不做通用寻路、不重新规划、玩家手动输入见“键盘输入”条目。路线被阻塞时报告卡住，不自动绕行未知障碍。战斗打法只针对单个近战敌人。
- **最近变更：** 0036，提交见 [0036 执行记录](../work-orders/archive/0036-a03-forest-encounter-minimum-combat.md)（战斗步骤）；0032，提交 [bff067e](https://github.com/ouyangxinwei/ooooGame99/commit/bff067e)。

### SYS-SAVE｜存档

- **能力摘要：** JSON 存档 schema v2；序列化、结构/语义校验、版本 1→2 迁移、反序列化、本地单槽、导入/导出、从有效存档恢复；本地存储失败时保留会话内存档。
- **职责边界 / 关联系统：** `save/` 只处理存档对象；`app/` 协调逻辑步、存储与状态替换；UI 负责文件选择/下载。与 SYS-CHECKPOINT、SYS-RUN-CONTROL、SYS-STORY 关联。
- **成熟度：** 已实现（A01–A03 存档结构范围内已验证）。
- **权威依据：** [0030](../work-orders/archive/0030-json-save-and-checkpoint-restart.md)、[0031](../work-orders/archive/0031-eve-dialogue-and-mainline-entry.md)、[0032](../work-orders/archive/0032-a02-dry-creek-trail-and-water-trace-observation.md)。
- **代码入口：** `game/save/save-codec.js`、`game/save/save-migrations.js`、`game/save/save-validation.js`、`game/save/save-validation-story.js`、`game/app/save-store.js`、`game/app/session-saves.js`（当前存档的读取、写入、导入和导出）、`game/app/controller.js`。
- **测试入口：** 直接：`tests/save/save-codec.test.js`、`tests/save/save-migration.test.js`、`tests/app/save-store.test.js`；流程：`tests/flows/save-restore.test.js`；样例：`tests/fixtures/saves/v1-ch01-cp02.json`、`v2-ch01-cp02.json`、`v2-ch01-cp03.json`、`v2-ch01-cp04.json`、`v2-ch01-cp05.json`（0036）、`v2-ch01-cp06.json`、`v2-ch01-cp07.json`（0037）；遭遇相关存档测试：`tests/flows/encounter-failure.test.js`。
- **验证证据：** 自动化：有（0030 120 项；0031 152 项；0032 全套 173 项）；本地浏览器：有（导出/导入/恢复检查）；线上：有（0030/0032 冒烟）；真机：待制作人验收。
- **适用范围与限制：** schema v4；一份自动存档加 3 个手动位置（`game/app/save-slots.js`，0170），不含云存档。**存档中的 `world` 分区必须为空**（`game/save/save-validation.js:37-38`，`EMPTY_PARTITIONS`），要等新的 schema 版本定义它之后才能写入；因此在 schema 升级前，世界状态变化只能通过旗标、事件等已校验的分区表达。新增剧情 flag/event 时必须同步 `save-validation-story.js` 的允许值和语义校验，并验证旧样例仍可迁移/恢复；是否需要升 schema 由实际字段结构变化决定，不能仅因新增内容 ID 自动升级。0036：遭遇运行状态放在游戏状态 `world` 中但从不存档（检查点在遭遇中不可存档；`world` 必须为空是第二道保护）；存档校验按检查点的 `requiresFlags` 核对旗标；schema 仍为 2。0037 未改存档结构和校验代码：新增旗标/事件/任务/阶段经现有通用语义校验覆盖。
- **最近变更：** 0036，提交见 [0036 执行记录](../work-orders/archive/0036-a03-forest-encounter-minimum-combat.md)（`save-validation-story.js` 检查点旗标）；0035，提交 [31421e8](https://github.com/ouyangxinwei/ooooGame99/commit/31421e8)（位置校验使用存档自身旗标；事件开始的任务纳入来源规则）；0032 存档一致性校验 [bff067e](https://github.com/ouyangxinwei/ooooGame99/commit/bff067e)；schema v2/迁移来自 0031 [fa498ec](https://github.com/ouyangxinwei/ooooGame99/commit/fa498ec)，基础存档来自 0030 [38aa696](https://github.com/ouyangxinwei/ooooGame99/commit/38aa696)。

### SYS-DATA-CHECK｜数据检查

- **能力摘要：** 启动时校验配置、区域、障碍、检查点、路线、路径连接、交互对象、事件、对白、任务、阶段与出口引用的一致性。
- **职责边界 / 关联系统：** 启动前拒绝不一致的静态数据；不代替运行时规则和完整玩法测试。与 SYS-AREA、SYS-INTERACT、SYS-STORY、SYS-AUTOPILOT、SYS-CHECKPOINT 关联。
- **成熟度：** 已实现（A01–A03 数据范围内已验证）。
- **权威依据：** `game/rules/data-check.js`、`game/rules/data-check-story.js` 模块注释；[工程规范 V0.1](software-development-standard-v0.1.md) §6.6。
- **代码入口：** `game/app/session.js`、`game/app/game-data.js`、`game/rules/data-check.js`、`game/rules/data-check-story.js`、`game/rules/data-check-combat.js`（0036）。
- **测试入口：** 直接：`tests/data/game-data.test.js`、`tests/data/combat-data.test.js`（0036）；间接：`tests/flows/mainline.test.js` 启动会话时调用校验。数据校验通过不代表运行流程通过。
- **验证证据：** 自动化：有；本地浏览器：有（启动成功）；线上：有（部署后正常启动）；真机：待制作人验收。
- **适用范围与限制：** 当前装配 A01–A06 数据。0037 新增：装饰 `showWhenFlag`/`hideWhenFlag` 的旗标必须存在且由事件设置，同一项不能两者同时使用。0035 新增：条件障碍引用的旗标必须存在且由事件设置；计划中的路线和衔接段只有在设置该旗标的交互步骤之后才能穿过条件障碍；操作事件只能对应机关且不带对话；非初始任务只能有一个来源；预留空间中不能有障碍、标记和检查点。限制：不被任何计划引用的路线不检查条件障碍（目前所有路线都被引用）。新增地图、计划、ID、出口和状态时必须补齐对应检查和负向测试。0036 新增：战斗配置与敌人数值为正/正整数；遭遇触发区和敌人起点在预留空间内、起点不被挡、朝向合法、触发区内没有检查点；遭遇事件存在、类型正确且设置旗标；战斗步骤引用的遭遇和事件一致；检查点 `requiresFlags` 的旗标存在；可赢性：预警时长足够退出范围、敌人冷却长于主角整次攻击、敌人收招长于主角起手。
- **最近变更：** 0036，提交见 [0036 执行记录](../work-orders/archive/0036-a03-forest-encounter-minimum-combat.md)；0035，提交 [31421e8](https://github.com/ouyangxinwei/ooooGame99/commit/31421e8)。

### SYS-COMBAT｜战斗与遭遇

- **能力摘要：** 攻击意图（`attack`，起手→出手判定一次→收招，期间不能移动，按朝向判定前方矩形）；基础近战敌人行为（待机→接近→预警〔原地停住、范围固定〕→出招〔只在这一步判定〕→收招→冷却后再接近）；命中扣血、受击无敌、命中闪烁；遭遇开始（主角中心进入触发区）、击倒完成事件、失败（主角生命值归零，停止战斗并产生 `encounter.failed`）。
- **职责边界 / 关联系统：** `rules/combat.js` 是纯状态转换，在 `rules/step.js` 的第 3、4 步调用；战斗状态只在 `world.encounter`，击倒时与事件完成、旗标设置在同一步清空；自动驾驶只产生意图；绘制与面板只读 `getEncounterView`。失败后的重开由 SYS-RUN-CONTROL 负责。与 SYS-MOVEMENT（敌人移动用同一碰撞函数）、SYS-STORY、SYS-CHECKPOINT、SYS-AUTOPILOT、SYS-SAVE 关联。
- **成熟度：** 已实现（A03 单个近战敌人范围内已验证）。
- **权威依据：** [战斗与敌人表现设计 V0.1](../../design/02-gameplay/combat-enemy-and-boss-design-v0.1.md)、[0036](../work-orders/archive/0036-a03-forest-encounter-minimum-combat.md) 决定 1–8。
- **代码入口：** `game/rules/combat.js`、`game/rules/enemy-behaviours.js`（敌人行为，0131）、`game/rules/pursuit.js`（敌人绕过障碍，0180）、`game/rules/enemy-turns.js`（多个敌人轮流出手，0143）、`game/rules/fight-devices.js`（战斗中放水的阀门，0182）、`game/rules/player-stats.js`（主角数值，0129/0130）、`game/data/weapons.js`、`game/data/equipment.js`、`game/data/growth.js`、`game/rules/step.js`、`game/rules/intents.js`、`game/data/ch01-encounters.js`（遭遇与敌人类型）、`game/data/game-config.js`（`combat`、`autopilot` 战斗参数）、`game/rules/queries.js`（`getEncounterView`）。
- **测试入口：** 直接：`tests/rules/combat.test.js`、`tests/rules/enemy-turns.test.js`、`tests/rules/boss-forms.test.js`、`tests/rules/fight-devices.test.js`、`tests/rules/enemy-kinds.test.js`、`tests/input/autopilot-combat.test.js`、`tests/data/combat-data.test.js`；流程：`tests/flows/encounter-failure.test.js`、`tests/flows/mainline.test.js`。
- **验证证据：** 自动化：有（0036 交付时全套 224 项通过；反向验证：去掉“只在出招那一步判定”、去掉受击无敌、让自动驾驶不躲避，各有测试失败）；本地浏览器：有（敌人待机、预警、命中、击倒、失败自动重来、手机横屏）；线上：有（0.1.6 部署后新游戏跑到终点）；真机与战斗手感：待人工验收（没有真人输入）。
- **适用范围与限制：** 一次只一个遭遇，一场最多 3 个敌人（0143，`rules/enemy-turns.js` 管轮流出手和互相让开，目前只用在 `?trial=enemies`）；敌人有林间袭击者和守护者，另有投石装置、奔角兽、持盾守卫（0183，`game/data/enemy-kinds.js`，用在第二、三章和 `?trial=foes`）；Boss 可以有几个形态，危险范围可以是半圆（0147，目前只用在 `?trial=boss`）；战斗中能操作的机关只有放水的阀门（0182，目前只用在 `?trial=devices`）；没有“解除”方式、连招（技能、推开和声音见 SYS-ACTIONS）；主角生命值只在遭遇中存在，不带出战斗、不进存档。所有数值是占位值，待试玩调整。
- **最近变更：** 0036，提交见 [0036 执行记录](../work-orders/archive/0036-a03-forest-encounter-minimum-combat.md)（新增）。

### SYS-BUILD｜物品、装备、成长与背包（0129–0136）

- **成熟度：** 已实现（部分验证）：自动化测试与本地浏览器通过；真机待验收。
- **职责、接口、规则与替换方法：** 见 [模块规格](module-specs/规格-角色构筑与物品.md)。
- **代码入口：** `game/rules/rewards.js`、`game/rules/player-build.js`、`game/rules/player-stats.js`、`game/ui/bag-panel.js`；数据在 `game/data/` 的 weapons、equipment、items、growth、rewards。
- **测试入口：** `tests/rules/rewards.test.js`、`tests/rules/player-build.test.js`、`tests/save/save-build.test.js`。

### SYS-ACTIONS｜使用道具、技能、商店与声音（0137–0142）

- **成熟度：** 已实现（部分验证）：自动化测试与本地浏览器通过；真机与声音效果待验收。
- **职责、接口、规则与替换方法：** 见 [模块规格](module-specs/规格-道具技能商店与声音.md)。
- **代码入口：** `game/rules/item-effects.js`、`game/rules/skill-effects.js`、`game/rules/skill-tree.js`、`game/rules/stamina.js`、`game/rules/shops.js`、`game/app/page-menus.js`、`game/app/page-sound.js`、`game/app/sound-player.js`、`game/app/sound-watcher.js`、`game/ui/shop-panel.js`；数据在 `game/data/` 的 items、skills、skill-tree、shops、sounds、trial。
- **测试入口：** `tests/rules/fight-actions.test.js`、`tests/rules/skill-tree.test.js`、`tests/rules/shops.test.js`、`tests/app/sound-player.test.js`、`tests/app/sound-watcher.test.js`。

### SYS-PUZZLE｜水路谜题和分层提示（0149、0185）

- **能力摘要：** 一套规则管所有谜题：操作部件、按部件位置算出旗标、判断解开、复位、保存。谜题用数据描述；水面、可通行的路、提示都跟着旗标走。主角站的地方会被挡住或淹没时，操作不生效并说明原因。每个谜题有三层提示，从暂停菜单打开；卡住时提醒一次。
- **代码入口：** `game/rules/puzzle-hints.js`、`game/app/puzzle-reminder.js`、`game/rules/puzzles.js`、`game/rules/data-check-puzzles.js`、`game/render/puzzle-layer.js`、`game/data/trial-puzzles.js`；自动演示的步骤类型 `operate`。
- **测试入口：** `tests/rules/puzzles.test.js`、`tests/ui/puzzle-hints.test.js`。
- **适用范围与限制：** 目前只用在 `?trial=puzzles`；第一章的导流仍是普通机关事件。谜题旗标会熄灭，不能当作事件、出口或检查点的条件，那里用谜题事件设置的旗标。

### SYS-DEBUG-LOG｜调试面板与日志

- **能力摘要：** 结构化分级日志、500 条内存环形缓冲、控制台输出、规则事件记录、运行状态/目标/任务/战斗状态（0036）/存档/版本状态面板。
- **职责边界 / 关联系统：** logger 持有诊断缓冲；面板只读快照和日志，不拥有玩法状态；不写入存档。与 SYS-RUNTIME、SYS-RUN-CONTROL、SYS-STORY、SYS-SAVE 关联。
- **成熟度：** 已实现（A01–A02 范围内部分验证）。
- **权威依据：** [工程规范 V0.1](software-development-standard-v0.1.md) §8；`game/core/logger.js`、`game/ui/debug-panel.js` 模块注释。
- **代码入口：** `game/core/logger.js`、`game/ui/debug-panel.js`、`game/ui/controls.js`、`game/app/bootstrap.js`、`game/app/version-check.js`（资源版本检查）、`game/core/version.js`（版本号）。
- **测试入口：** 直接：`tests/core/logger.test.js`、`tests/app/version-check.test.js`；面板 DOM 与刷新/可读性没有专门自动化测试；间接浏览器检查见 0029–0032。
- **验证证据：** 自动化：有（logger 单测；无面板 DOM 自动化）；本地浏览器：有（调试面板运行检查）；线上：有（A01/A02 运行）；真机：待制作人验收。
- **适用范围与限制：** 日志缓冲仅内存、最多 500 条；面板 200ms 刷新（默认 5Hz），最近事件展示规则事件而非全部系统日志；没有远程遥测或日志持久化。
- **最近变更：** 面板最近由 0031 更新，提交 [fa498ec](https://github.com/ouyangxinwei/ooooGame99/commit/fa498ec)；`core/version.js` 版本号最近由 0032 更新 [bff067e](https://github.com/ouyangxinwei/ooooGame99/commit/bff067e)；logger 与版本检查基础来自 0029 [5c0c3f0](https://github.com/ouyangxinwei/ooooGame99/commit/5c0c3f0)。

## 3. 数据驱动扩展点（尽量复用现有规则层）

在现有能力边界内，下列内容优先通过 `game/data/` 增加或调整，不新增系统代码：

| 扩展内容 | 数据入口 | 说明 / 边界 |
|---|---|---|
| 新增静态区域布局、装饰、障碍、标记 | `game/data/areas/*.js` | 复用区域数据结构；新增区域还需在 `game/app/game-data.js` 装配，并补齐数据检查/流程测试；障碍是矩形，可用 `openWhenFlag` 让它在旗标为真时打开（0035）；装饰可用 `showWhenFlag`/`hideWhenFlag` 按旗标显示（0037）。 |
| 区域出口、触发矩形、前置旗标/任务、切换落点 | `game/data/areas/*.js` | 规则已支持同一步切换；需配套目标区域数据和流程计划。 |
| NPC、可观察物、机关及交互半径 | `game/data/ch01-story.js` | 复用 interactables/event/dialogue 数据结构；机关对应 `operate` 事件（立即完成，无对话）。 |
| 对话/观察线索文本和显示样式 | `game/data/ch01-story.js` | 当前支持 dialogue / observation 两种样式，逐句推进。 |
| 事件、旗标、任务、目标、阶段与完成结果 | `game/data/ch01-story.js` | 必须同步 `game/save/save-validation-story.js` 存档语义校验；不能仅靠新增数据实现任意世界状态变化。 |
| 检查点位置、触发区与绑定的自动计划步骤 | `game/data/checkpoints.js` | 新检查点必须验证路线可到达、触发区唯一性和存档一致性。 |
| 自动跑图路线和计划步骤 | `game/data/autopilot-routes.js` | 只支持预设路径点、walk/interact/combat 等现有步骤；不提供寻路和自动重规划。 |
| 遭遇布局、敌人类型数值、主角战斗数值 | `game/data/ch01-encounters.js`、`game/data/game-config.js` | 复用 SYS-COMBAT（0036）；新遭遇需要触发区、完成事件（类型 `encounter`）、计划中的 combat 步骤，并通过可赢性数据检查；新行为（远程、多敌人）不是数据扩展，需要改规则。 |
| 玩家速度、画面逻辑尺寸、自动驾驶阈值等 | `game/data/game-config.js` | 参数变化需按受影响系统回归。 |
| UI 文案 | `game/data/ui-text.js` | 仅文案变化可数据化；新 UI 行为不属于纯数据扩展。 |

## 4. 已知能力缺口（第一章范围）

状态依据当前 `game/`、`tests/` 和第一章 A03–A06 设计文件核对；这里只记录需求和状态，不提出实现方案。

| 区域 | 设计需求 | 当前状态 | 证据 / 设计依据 |
|---|---|---|---|
| A03 | 道路机关操作后改变通路（CH01-E005） | **已实现（0035）**：条件障碍 `openWhenFlag` + 机关 `operate` 事件；A04 导流设施可复用同一能力 | [A03 区域设计](../../design/03-level-design/chapter-01/areas/03-dry-creek-forest.md)；`game/rules/movement.js` 使用区域静态 `obstacles`；`GameState.world` 当前为空，且存档校验要求它为空（`game/save/save-validation.js:37-38`），schema 升级前不能用 `world` 记录机关状态（0035 已决定用旗标 `ch01_forest_gate_open` 记录） |
| A03 | 基础敌人遭遇、普通攻击、受击、失败恢复（CH01-E004） | **已实现（0036）**：SYS-COMBAT；失败后自动回到最近存档；“解除”方式、真人输入、声音未实现；以下依据栏为 0034 登记时的情况 | [A03 区域设计](../../design/03-level-design/chapter-01/areas/03-dry-creek-forest.md)；当前代码树无 combat/enemy 模块；设计注明战斗范围待专项确认；第一章完整内容另有森林/旧水道轻量守护者遭遇的要求（A03 区域设计“场景与事件”、[A05 区域设计](../../design/03-level-design/chapter-01/areas/05-sourceflow-node.md)“玩法边界”），位置与实现同样待战斗专项确认 |
| A04 | 感知意图、局部线索反馈与首次教学（CH01-E003） | **已实现（0037）**：按制作人决定用普通 interact 触发剧情化首次感知（观察事件 + 占位线索）；专用感知意图仍不存在（后续独立感知动作未实现）。以下依据栏为 0034 登记时的情况 | [A04 区域设计](../../design/03-level-design/chapter-01/areas/04-old-waterway-ruins.md)、[事件登记表](../../design/03-level-design/chapter-01/chapter-01-event-registry-v1.0.md)；当前 `game/rules/intents.js` 无感知意图，`game/data/ch01-story.js` 无 E003 |
| A04 | 导流设施状态与有效反馈（CH01-E006） | **已实现（0037）**：机关 `operate` + 旗标 `ch01_diversion_aligned` + 条件障碍（闸门）+ 按旗标显示的水流装饰；未用 `world`。以下依据栏为 0034 登记时的情况 | [A04 区域设计](../../design/03-level-design/chapter-01/areas/04-old-waterway-ruins.md)、[事件登记表](../../design/03-level-design/chapter-01/chapter-01-event-registry-v1.0.md)；当前 `world` 为空，且存档校验要求为空（`game/save/save-validation.js:37-38`），如需用 `world` 记录设施状态须先升级 schema（工程规范 §7 存档实现、§13.2 结构变更须先提案） |
| A05 | 节点状态转换、恢复条件和环境反馈（CH01-E007） | **已实现（0037）**：机关 `operate` + 旗标 `ch01_node_stabilized`（唯一前置 `ch01_diversion_aligned`）+ 按旗标显示的出水渠/设施灯；无音频。以下依据栏为 0034 登记时的情况 | [A05 区域设计](../../design/03-level-design/chapter-01/areas/05-sourceflow-node.md)；当前代码无节点恢复模块或对应事件数据 |
| A06 | 返回路线、恢复后村庄状态复用、结尾对话与章节完成 | **已实现（0038）**：独立区域复用 A01 几何，E008–E010、Q005 与结果出口已接通。 | [A06 区域设计](../../design/03-level-design/chapter-01/areas/06-return-to-village.md)；[0038 记录](../work-orders/archive/0038-a06-return-to-village-and-chapter1-ending.md) |
| 通用 | 手柄输入 | **已实现（0170）**：SYS-GAMEPAD，待真实手柄验证 | [0125](../work-orders/archive/0125-chapter1-touch-controls.md) |
| 通用 | 滚动摄像机 | **当前无需求**：A01/A02 均为单屏 960×540，A03–A06 当前设计未要求超过单屏的地图 | [A03](../../design/03-level-design/chapter-01/areas/03-dry-creek-forest.md)–[A06](../../design/03-level-design/chapter-01/areas/06-return-to-village.md) 区域设计；当前视口固定 16:9 |
| 通用 | 音频播放与事件接入 | **部分支持**：9 种占位音效和总开关已实现（SYS-ACTIONS）；音乐、环境声和音量分组未实现 | [设计—开发同步登记册](../03-progress-records/design-development-sync-register-v0.1.md) 音频模块；[A05 区域设计](../../design/03-level-design/chapter-01/areas/05-sourceflow-node.md)“事件与反馈”要求设施、水流、环境和视听反馈由节点状态驱动；当前 `game/` 无音频模块 |


### 4.1 A04–A06 当前推进建议（自动跑通优先）

本节用于记录 2026-12-20 制作人确认的阶段优先级方向。A04/A05 由 0037 实现，A06 由 0038 实现。

**总原则：** 当前优先让第一章主线通过脚本驱动的自动驾驶真实跑通。自动驾驶必须只产生正常游戏意图，并由现有规则层推进移动、交互、事件、旗标、任务、区域和存档状态；不得直接写入最终结果，不得用预录视频或预设动画冒充流程。真人键盘/触屏输入、真机操作和战斗手感测试暂不作为 A04–A06 开发的前置条件。

**A04｜旧水道遗迹**
- 设计基础已存在：入口维护室、首次感知（CH01-E003）、导流设施操作（CH01-E006）及通往 A05 的主线关系。
- 当前实现缺口：E003 感知意图/教学和对应事件尚未实现；E006 的导流操作尚无完整区域状态与通路反馈。
- 最简推进建议：先检查普通交互、观察和事件系统能否承载首次感知；如确有缺口才增加最小意图能力。导流设施优先复用 E005 已验证的 `operate` 事件、旗标和条件障碍能力，以旗标表达操作结果，不预设需要新的世界状态系统。
- 感知表现、导流谜题复杂度和非必要演出可以先简化；未完成部分必须标注为占位/未完成。

**A05｜源流节点**
- 设计基础已存在：节点恢复条件、CH01-E007 及恢复后的环境反馈方向。
- 当前实现缺口：节点恢复事件、状态转换和环境反馈尚未实现。
- 最简推进建议：优先评估是否可由现有事件/旗标表达“未恢复/已恢复”，并让环境反馈读取该状态；不为占位表现提前引入新的状态系统或升级存档 schema。若实现确实要求持久化新结构，按工程规范 §13.2 先单独提出方案，不在任务执行中擅自改变存档结构。

**A06｜返回村庄**
- 设计基础已存在：返回村庄、CH01-E008、伊芙结尾对话 CH01-E009、第一章完成 CH01-E010。
- 当前实现缺口：A05 返回路线、恢复后村庄状态、结尾对话和章节完成事件尚未装配。
- 最简推进建议：优先复用 A01 村庄地图、现有区域切换、故事事件、对话、旗标和任务系统；对白可先用明确标记的占位文本，第一章完成必须由真实事件/状态触发。

**任务拆分状态：**
- 0037（开发）：[A04 旧水道遗迹与 A05 源流节点恢复任务单](../work-orders/archive/0037-a04-a05-old-waterway-and-sourceflow-restoration.md) 已创建并提交 main，当前待审批；目标是从 A03 出口自动推进到 A05 节点恢复完成。
- 0038（开发）：暂定为 A06 返回村庄 + 第一章结尾，目标是自动返回 A01，完成结尾事件并触发第一章完成；待 0037 完成后再建立正式任务单。
- 自动化测试和脚本跑图是开发任务的主要验证方式，不因此另设真人测试前置任务。验收至少覆盖真实事件/旗标/任务状态、区域切换、存档恢复、旧存档兼容及重复运行一致性；线上运行证据按任务范围记录。

## 5. A03 复用检查演练草稿（非批准结论）

**演练范围：** 模拟开始“A03 枯溪森林深处（上）：道路机关”开发任务。实际输入为本索引、A03 区域设计、当前代码入口和 0029–0032 执行证据，**超出了 0034 任务单第 4 节第 8 项限定的输入**（AGENTS.md、复用登记规范、本索引、A03 区域设计、A03 任务单草稿）。超出的原因：演练时索引尚在编写，障碍是否静态、`world` 是否可用等结论需要直接查代码确认；这些结论现已写入索引条目（SYS-MOVEMENT、SYS-SAVE）和第 4 节缺口，之后的任务按限定输入即可得到同样结论。

**效力：** 本草稿不代替制作人批准，也不提前决定战斗范围。0035 任务单（已批准）第 4 节“复用检查”已覆盖本演练内容，**以 0035 任务单为准**；本节保留为 0034 的交付证据，不再更新。

1. **可直接复用的系统及验证依据**
   - SYS-RUNTIME：固定步长、状态快照、错误处理；A01/A02 已运行，173 项自动化测试通过。
   - SYS-MOVEMENT：矩形障碍、边界和分轴移动；有 `tests/rules/movement.test.js`，A02 绕行路线已运行。
   - SYS-AREA：区域数据、出口前置和同一步切换；A01→A02 已验证；A02→A03 的连接尚未实现，不能把“已有系统”误写成“连接已完成”。
   - SYS-INTERACT / SYS-STORY：普通交互、事件、旗标、任务与阶段；A01 伊芙、A02 水痕观察已验证。
   - SYS-AUTOPILOT：walk/interact 计划和卡住诊断；A01→A02 已自动跑通。
   - SYS-CHECKPOINT / SYS-SAVE：检查点、schema v2、导入导出和恢复；CP02/CP03 已有测试与线上冒烟证据。
   - SYS-DATA-CHECK / SYS-DEBUG-LOG：启动时检查静态数据、日志和调试面板；当前 A01/A02 范围有测试/运行证据。
2. **可沿用的数据模型与配置扩展（新区域仍需装配）**
   - 新建 A03 区域数据：布局、静态装饰、初始静态障碍、机关位置/遭遇区视觉标记、出口触发区；新增区域还需在 `app/game-data.js` 装配，并通过数据检查。
   - 增加 A03 检查点、路线和自动驾驶计划；在现有数据表中登记可由现有交互语义承载的对象、事件、对白/提示、任务/目标/阶段。
   - 这些是内容数据扩展，不代表可以仅靠数据实现敌人/战斗行为或动态障碍；通用移动/碰撞规则本身无需因静态新地图而重写。
3. **确认存在的能力缺口**
   - 道路机关若要求操作后真实打开通路，现有事件/旗标可记录操作结果，但障碍是静态区域数据；当前没有由世界状态驱动的动态障碍能力。不能仅通过增加一个 flag 就宣称道路已打开。
   - 新 MPG 代码没有战斗、敌人、受击或失败重来系统。A03 设计要求轻量遭遇，但具体战斗范围仍待专项设计决定；本演练不擅自定义。
4. **可能受影响的地图/调用方**
   - A02：出口由当前“结果阶段”扩展为通往 A03 的实际切换时，需检查 A02 出口、目标落点、区域进入事件和自动计划衔接。
   - A01：不直接改变 A01 地图数据；但 A01→A02 主线仍是上游回归路径。
   - 存档：A03 新增事件/旗标时，检查 `game/save/save-validation-story.js` 是否允许这些 ID、保存后能否读回；只有结构字段变化才考虑 schema 迁移。
   - 运行/移动/自动驾驶：新路线和计划必须通过启动数据检查；如修改共用接口，扩大回归。
5. **计划回归测试范围**
   - 必跑：`npm test`；`tests/flows/mainline.test.js`、`tests/flows/autopilot-run.test.js`、`tests/flows/save-restore.test.js`、`tests/data/game-data.test.js`。
   - 针对性：`tests/rules/movement.test.js`、`tests/rules/story.test.js`、`tests/rules/area-a02.test.js`，并为 A03 机关状态/新连接/战斗（若获批）新增对应测试。
   - 浏览器检查 A02→A03 真实切换、机关改变碰撞通路、自动计划衔接；真机仍由制作人验收。

## 6. 修改记录

| 日期 | 变更 | 依据 |
|---|---|---|
| 2026-12-20 | 首次登记 13 个系统能力条目、数据扩展点、A03–A06/通用能力缺口及 A03 复用检查演练草稿。 | 0034；0029–0033；当前 `game/` 与 `tests/` 代码/测试入口。 |
| 2026-12-20 | 按 0034 独立审查修正：SYS-SAVE 与 A03/A04 缺口补充 `world` 分区必须为空的存档约束；补登记 `rules/state.js`、`rules/step.js`、错误画面、提示条、版本检查及对应测试；改正 SYS-RUNTIME、SYS-MOVEMENT、SYS-CHECKPOINT、SYS-DEBUG-LOG 的最近变更；说明演练实际输入并注明以 0035 任务单为准；次要：0029 帧循环证据说明、守护者与音频缺口依据、自动跑图步骤与卡住原因。 | 0034 第 7 节独立审查；`git log -- <路径>`；`game/save/save-validation.js`、`game/rules/constants.js`。 |
| 2026-12-20 | 按 0035 回写：SYS-MOVEMENT（条件障碍）、SYS-AREA（A03、预留空间）、SYS-INTERACT（机关与立即完成的操作事件，更新原“交互只启动事件”的边界）、SYS-STORY（事件开始任务、E012/E005、Q003）、SYS-SAVE（CP04 样例、按存档旗标校验位置）、SYS-DATA-CHECK（0035 新检查）；第 3 节扩展点与第 4 节 A03 缺口。 | 0035；提交 31421e8。 |
| 2026-12-20 | 按 0036 回写：新增 SYS-COMBAT；更新 SYS-RUN-CONTROL（失败自动重开）、SYS-VIEWPORT-RENDER（遭遇绘制）、SYS-STORY（遭遇事件、对话与遭遇的区分）、SYS-CHECKPOINT（CP05、`requiresFlags`、遭遇中不可存档）、SYS-AUTOPILOT（战斗步骤、`encounter_not_finished`）、SYS-SAVE（CP05 样例、检查点旗标校验）、SYS-DATA-CHECK（战斗检查）、SYS-DEBUG-LOG（战斗状态行）；第 3 节扩展点与第 4 节 A03 遭遇缺口。 | 0036。 |
| 2026-12-21 | 按 0037 回写：SYS-VIEWPORT-RENDER（遗迹地面、按旗标显示装饰、核心/节点画法）、SYS-AREA（A04/A05、A03 出口改为切换）、SYS-INTERACT、SYS-STORY（E003/E006/E007、Q004、新阶段，废弃 `forest_exit_reached`/`CH01-OBJ-A03-DONE`）、SYS-CHECKPOINT（CP06/CP07）、SYS-AUTOPILOT（A04/A05 计划）、SYS-SAVE（CP06/CP07 样例）、SYS-DATA-CHECK（装饰旗标检查）；第 3 节扩展点与第 4 节 A04/A05 缺口。 | 0037。 |


## 0038 当前能力

- 区域与绘制覆盖 A01–A06。A06 的障碍和基础装饰在 app 装配时复用 A01；恢复后水渠、取水和农田由节点旗标驱动。
- 故事与交互覆盖 E008–E010。Q005 由 A05 出口开始，仅由 E010 完成。结果出口只改变阶段与目标。
- 检查点和自动驾驶覆盖 CP08/CP09、A06 计划；存档 schema 仍为 2，world 不持久化。样例见 tests/fixtures/saves/v2-ch01-cp08.json 和 cp09 样例。
- 存档语义校验核对已完成事件的旗标和任务前置。测试入口 tests/rules/area-a06.test.js、tests/flows/mainline.test.js。
