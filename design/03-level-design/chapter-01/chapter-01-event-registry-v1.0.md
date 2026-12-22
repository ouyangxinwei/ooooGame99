# 第一章任务与事件登记表 V1.0

- 职责：登记本章任务、关键事件、逻辑前置和存档恢复关注点。
- 状态：设计级登记表。ID/状态键均为候选建议，程序实现前必须与代码契约核对，不代表当前代码已存在这些字段。
- 代码使用情况（0031，2026-12-20）：`CH01-Q001`、`CH01-E001`、`CH01-E002`、`ch01_intro_talk_done`、`ch01_investigation_started` 已在代码中使用（`game/data/ch01-story.js`），改名需提供存档迁移。`CH01-E002` 的对话 `CH01-DLG-001` 目前是占位对白（内容摘要），待正式对白任务替换。其余 ID 和状态键仍为候选。
- 代码使用情况（0032，2026-12-20）：`CH01-Q002`（由 A01 出口开始，0032 范围内保持进行中，未完成）、`CH01-E011`（A02 观察异常水痕，观察线索 `CH01-CLUE-001` 为占位文本）、`ch01_creek_trace_observed` 已在代码中使用，改名需提供存档迁移。
- 代码使用情况（0035，2026-12-20）：`CH01-Q002` 现由 `CH01-E012` 完成；`CH01-Q003`（由 `CH01-E012` 开始、`CH01-E005` 完成）、`CH01-E012`（A03 发现道路障碍，观察线索 `CH01-CLUE-002` 为占位文本）、`CH01-E005`（A03 道路机关开启，操作即完成，无文字）、`ch01_forest_barrier_found`、`ch01_forest_gate_open` 已在代码中使用，改名需提供存档迁移。对象 ID：障碍 `CH01-OBS-FOREST-BARRIER`（可观察物）、操作点 `CH01-MECH-FOREST-GATE`（机关）。`CH01-E004` 森林遭遇与 `ch01_forest_encounter_done` 仍未实现。
- 代码使用情况（0036，2026-12-20）：`CH01-E004`（A03 森林遭遇，事件类型“遭遇”：走进遭遇触发区开始，击倒敌人完成，不改变任务和目标）与 `ch01_forest_encounter_done` 已在代码中使用，改名需提供存档迁移。对象 ID：遭遇 `CH01-ENC-FOREST`、敌人类型 `CH01-ENEMY-MELEE`（占位名“基础近战敌人（占位）”）、检查点 `CH01-CP05`“道路机关前”（存档必须含该旗标）。A03 出口同时要求该旗标与 `ch01_forest_gate_open`。“解除”方式尚未设计，当前只能击倒。
- 设计修订决定（0033，2026-12-20）：A02 只进行普通观察；首次感知发生在 A04 入口维护室接触仍有微弱反应的源流核心后。沿用 CH01-E003，事件定义为“接触源流核心与首次感知”；ch01_perception_tutorial_done 作为该教学完成状态。两者当前尚未在代码中实现；本任务只统一设计登记，不修改代码。
- 制作人决定（2026-12-20）：E003 通过与源流核心的普通 `interact` 触发一次剧情化首次感知反馈；不新增专用 perception 输入意图。该映射仅适用于 E003，不合并全局 interact/perception 语义；玩家跳过时不伪造完成状态且不得软锁。A05 节点恢复唯一玩法前置为 E006 导流有效；节点可达及交互范围属于正常操作条件。
- 代码使用情况（0037，2026-12-21）：`CH01-E003`（A04 与源流核心普通交互触发剧情化首次感知；观察线索 `CH01-PERC-001` 为占位文本；可跳过，任何事件/出口/检查点都不要求它）、`CH01-E006`（A04 导流阀操作即完成，打开导流闸门，目标改为 `CH01-OBJ-GO-NODE`）、`CH01-E007`（A05 节点恢复操作即完成，唯一前置旗标 `ch01_diversion_aligned`，完成 `CH01-Q004`）、`CH01-Q004`（由 A04→A05 出口开始，即进入 A05 时开始）、`ch01_perception_tutorial_done`、`ch01_diversion_aligned`、`ch01_node_stabilized` 已在代码中使用，改名需提供存档迁移。对象 ID：源流核心 `CH01-OBS-SOURCE-CORE`（可观察物）、导流阀 `CH01-MECH-DIVERSION-VALVE`（机关）、源流节点 `CH01-MECH-SOURCE-NODE`（机关）；条件障碍 `CH01-A04-SLUICE`；检查点 `CH01-CP06`“遗迹入口”、`CH01-CP07`“节点恢复前”（存档必须含 `ch01_diversion_aligned`）。0035 的版本终点阶段 `forest_exit_reached` 与目标 `CH01-OBJ-A03-DONE` 已废弃（不复用）；新阶段 `waterway_ruins`（A04）、`source_node`（A05）、`node_restored`（A05 出口，当前版本终点，A06 未实现）。
- 剧情/玩法权威边界见第一章主设计文档及其引用的专项规则。

## 1. 主线任务（候选 ID）
| ID | 任务 | 起始条件 | 完成条件 | 区域 |
|---|---|---|---|---|
| CH01-Q001 | 调查村庄水源 | 第一章开始 | 伊芙对话完成并建立目标 | A01 |
| CH01-Q002 | 沿枯溪寻找异常 | 离开村庄 | 抵达森林/遗迹入口流程 | A02–A03 |
| CH01-Q003 | 打开旧水道入口 | 找到道路机关（= 观察障碍时发现障碍及附近操作点，`CH01-E012`，0035） | 机关合法开启（`CH01-E005`） | A03 |
| CH01-Q004 | 恢复旧水道节点 | 进入 A05 时开始（A04→A05 出口要求 E006 导流有效；0037 修订，2026-12-21） | E007 节点局部稳定后完成 | A04–A05 |
| CH01-Q005 | 返回村庄确认结果 | 离开节点空间返回村庄时，节点已恢复为出口前置 | E010 完成 | A06 |

## 2. 关键事件（候选 ID）
| ID | 事件 | 前置条件 | 结果 |
|---|---|---|---|
| CH01-E001 | 第一章开场 | 新章开始/读档 | 玩家出现在村庄起点 |
| CH01-E002 | 伊芙告知上游水量下降 | 与伊芙交互 | 建立调查目标 |
| CH01-E003 | 接触源流核心与首次感知（A04） | 进入 A04 入口维护室，与仍有微弱反应的源流核心进行普通 `interact` | 规则层触发剧情化首次感知反馈，获得局部导流异常线索；设置 `ch01_perception_tutorial_done`。不新增 perception 意图，不替代后续独立感知动作 |
| CH01-E004 | 森林基础遭遇（A03，0036） | 进入遭遇区 | 启动真实战斗；击倒敌人时完成，设置 `ch01_forest_encounter_done`；失败时回到最近存档重来 |
| CH01-E005 | 道路机关开启 | 满足机关交互条件 | 障碍改变、通路开放 |
| CH01-E006 | 导流结构调整 | 操作对应设施 | 记录有效导流状态 |
| CH01-E007 | 节点恢复 | `ch01_diversion_aligned` 为 true；节点可达且角色处于正常交互范围（操作条件，不是额外玩法门槛） | 节点局部稳定、环境状态更新 |
| CH01-E008 | 返回村庄反馈 | 进入 A06，出口要求节点稳定 | 设置 ch01_returned_to_village |
| CH01-E009 | 伊芙结尾对话 | Q005 进行中，与 A06 伊芙交互 | 对话读完设置 ch01_epilogue_talk_done |
| CH01-E010 | 第一章完成 | E009 完成，交互观察方向标记 | 设置 ch01_completed，完成 Q005 |
| CH01-E011 | 观察枯溪异常水痕（A02） | `CH01-Q002` 进行中，与异常水痕交互 | 获得局部线索 `CH01-CLUE-001`；设置 `ch01_creek_trace_observed`；非主线前置 |
| CH01-E012 | 发现道路障碍（A03，0035） | `CH01-Q002` 进行中，观察堵住的维护入口 | 获得局部线索 `CH01-CLUE-002`；设置 `ch01_forest_barrier_found`；`CH01-Q002` 完成、`CH01-Q003` 开始 |
| CH01-E013 | 旧设施记录观察（A02，0046；已实现） | `CH01-Q002` 进行中，与 `CH01-OBS-OLD-FACILITY-RECORD` 交互 | `dialogueId=CH01-CLUE-004`；设置 `ch01_old_facility_observed`；非主线前置；Q002 完成后不再开放 |
| CH01-E014 | 动物痕迹观察（A03，0069；已实现） | 在 A03 与 `CH01-OBS-ANIMAL-TRACKS` 交互；不绑定任务 | `dialogueId=CH01-CLUE-007`；不设旗标、任务或目标；非主线前置 |
| CH01-E015 | A04 工具托盘取得限位销（0058；已实现 2026-12-21） | 与 `CH01-OBS-A04-TOOL-TRAY` 交互 | `dialogueId=CH01-CLUE-005`；设置 `ch01_a04_limit_pin_obtained`；非主线前置 |
| CH01-E016 | A04 定位机构卡止（0059；已实现 2026-12-21） | `ch01_a04_limit_pin_obtained` 为 true，与 `CH01-MECH-A04-POSITIONING-LOCK` 交互 | 一次 `operate` 完成；设置 `ch01_a04_positioning_mechanism_locked`；非主线前置 |
| CH01-E017 | A04 封存柜维护记录阅读（0060；已实现 2026-12-21） | `ch01_a04_positioning_mechanism_locked` 为 true，与 `CH01-OBS-A04-SEALED-CABINET` 交互 | `dialogueId=CH01-CLUE-006`；设置 `ch01_a04_maintenance_record_found`；一次性阅读；非主线前置 |

### 2.1 事件奖励（制作人 2026-12-22）

奖励在事件完成的同一步发放，不设旗标，也不是任何事件、任务或出口的前置。规则见[角色构筑、道具、技能与交易设计](../../02-gameplay/character-build-items-and-trade-v0.1.md)。

| 事件 | 奖励 |
|---|---|
| CH01-E011 | 草药包 1 |
| CH01-E013 | 旧测水杆、经验 5 |
| CH01-E014 | 兽牙挂坠、经验 5 |
| CH01-E004（击倒林间袭击者） | 硬树皮 1、旧铜钱 5、经验 10 |

## 3. 候选状态键（不是代码契约）
| 语义 | 候选键 | 存档关注 |
|---|---|---|
| 伊芙开场对话完成 | ch01_intro_talk_done | 是 |
| 调查目标已建立 | ch01_investigation_started | 是 |
| 接触源流核心并首次感知教学完成 | ch01_perception_tutorial_done | 是（已在代码中使用，0037；只能来自已完成的 `CH01-E003`，可跳过） |
| 已观察枯溪水痕 | ch01_creek_trace_observed | 是（已在代码中使用） |
| 已调查 A02 旧设施记录（0046，设计待实施） | ch01_old_facility_observed | 是；候选状态键，实施前须核对现有 flag 白名单/codec；旧存档缺失按 false 处理 |
| A04 已取得旧式维护限位销（0058，已实现） | ch01_a04_limit_pin_obtained | 是；仅由 E015 设置，旧存档缺失按 false 处理 |
| A04 定位机构已卡止（0059，已实现） | ch01_a04_positioning_mechanism_locked | 是；仅由 E016 设置，旧存档缺失按 false 处理 |
| A04 已阅读维护记录（0060，已实现） | ch01_a04_maintenance_record_found | 是；仅由 E017 设置，旧存档缺失按 false 处理 |
| 森林遭遇完成/解除 | ch01_forest_encounter_done | 是（已在代码中使用，0036；只能来自已完成的 `CH01-E004`） |
| 已发现堵住的维护入口 | ch01_forest_barrier_found | 是（已在代码中使用，0035） |
| 道路机关开启 | ch01_forest_gate_open | 是（已在代码中使用，0035；障碍是否挡路由此推导，不另存） |
| 导流结构有效 | ch01_diversion_aligned | 是（已在代码中使用，0037；闸门是否挡路由此推导） |
| 节点局部稳定 | ch01_node_stabilized | 是（已在代码中使用，0037） |
| 已返回村庄 | ch01_returned_to_village | 是 |
| 伊芙结尾对话完成 | ch01_epilogue_talk_done | 是 |
| 第一章完成 | ch01_completed | 是 |

## 4. 状态约束
1. CH01-E003 在 A04 与源流核心进行普通 `interact` 后，由规则层触发剧情化首次感知反馈并记录教学完成。自动驾驶主线路径必须主动完成 E003；玩家主动跳过时不得伪造完成状态，也不得阻断后续主线或造成无提示软锁。E003 的 interact 触发映射仅适用于该剧情事件，不合并全局 interact/perception 语义。
2. 道路机关、导流结构必须通过真实交互改变状态。
3. 节点恢复唯一玩法前置为 `ch01_diversion_aligned` 为 true；节点可达、处于正常交互范围属于操作条件。不得增加其他玩法门槛；自动模式不得直接写入完成 flag。
4. 村庄环境反馈由节点状态驱动。
5. ch01_completed 只能在返回村庄并完成结尾事件后置为 true。
6. 支线状态与主线完成条件分离。

## 5. 自动跑通与日志
自动模式只产生现有系统允许的正常输入意图；0037 的 E003 由自动驾驶通过现有 `interact` 意图与源流核心交互后，由规则层触发剧情化首次感知反馈，不因此新增专用 perception 意图。此映射仅适用于 E003，后续独立感知仍使用其自身语义动作。事件系统根据真实条件触发。关键转换建议记录事件 ID、区域 ID、旧/新状态、触发原因和结果，以定位自动流程卡点。

## 6. 存档恢复
至少覆盖主角的武器、装备、等级、经验和物品，章节/区域/检查点、主线任务和关键事件、道路机关/导流/节点状态、村庄环境状态、伊芙对话状态、章节完成和下一章开放状态。统一采用项目存档 schemaVersion 和版本兼容规则；本表不定义完整 JSON schema。

## 7. 扩展维护
新增事件分配稳定 ID，不重用废弃 ID；登记前置、结果、失败恢复、主支线属性和存档要求，并同步主文档、区域文件、地图连接表和验收清单。

## 0038 实现记录

CH01-E008、E009、E010、Q005、ch01_returned_to_village、ch01_epilogue_talk_done、ch01_completed 已在代码使用。E008 为 A06 进入事件，E009 为普通伊芙交互，E010 为方向标记普通观察。Q005 由 A05→A06 出口开始，只由 E010 完成。E009 不完成任务。CH01-DLG-002 和 CH01-CLUE-003 为占位文本。

## 0046 设计登记补充（2026-12-21；待实施）

- 新增候选对象：`CH01-OBS-OLD-FACILITY-RECORD`，A02，引用现有 marker `CH01-A02-LOOKOUT`，类型 `observable`。
- 新增候选事件：`CH01-E013`，类型 `observe`，`targetId=CH01-OBS-OLD-FACILITY-RECORD`，`dialogueId=CH01-CLUE-004`，完成时设置 `ch01_old_facility_observed`。
- 新增候选线索：`CH01-CLUE-004`，必须沿用现有 `DIALOGUES` 中 `style: observation` 与 `lines` 的数据结构；不得新建对白/线索模型。
- 前置：仅 `CH01-Q002=active`。E012 完成 Q002 后返回 A02，E013 仍不可触发；不重开 Q002，不影响 A02→A03 主线出口。
- 交互规则：先选最近对象，再判断完成状态和前置条件；不会跳过最近但不可用对象。E011 与 lookout 位置预期互不抢占，仍待实施后定向验证；E013 重复交互应被拒绝为 already_completed。
- 以上 ID/字段目前是设计登记，不表示代码已实现。存档兼容需在实施前按当前 schema v2 白名单/codec 核对，不得绕过校验。


## 0049 A03 动物痕迹支路设计登记（已批准继续设计；待实施）

- 设计候选：`A03-EXP-ANIMAL-TRACES`，仅文档标识，不是代码 ID。
- 内容：A03 南侧短支路的可选环境观察，主题为森林动物也在寻找水源；提供环境信息，完成后得兽牙挂坠和经验 5（2026-12-22 修订，原为只提供信息）。
- 正式事件 ID：未分配；不得预先占用 `CH01-E014`。实施工作单确认映射后再按全局编号规则登记。
- 主线关系：不改变 `CH01-E004`、`CH01-E012`、`CH01-E005`，不增加 A03 出口或章节完成前置；自动驾驶主线可跳过。
- 系统复用：优先沿用现有 observable/observe/dialogue/clue/flag；是否需要新 flag 及其存档兼容须在实施前核对，优先复用现有事件完成状态。
- 地图风险：现有南侧支路装饰路径 y=312～408 与遭遇保留空间 y=220～380 重叠；入口与返回路线尚未确认。实施前必须先完成空间布局方案，不得穿越遭遇触发区或调整遭遇空间来迁就支路。
- 本登记只记录设计决定，不代表对象、事件、对白或存档字段已进入代码。详见 [0049 工作单](../../../production/work-orders/0049-chapter1-a03-animal-tracks-optional-exploration-design.md)。


## 0057 制作人批准与 0058–0061 实施登记（2026-12-21）

制作人已批准 A04 入口维护室南侧可选维护侧室进入实施任务拆分。按工程规范 V0.1 §6.5，首次实现某个 ID/状态键的任务负责确认并回写登记；本节为已批准的实施契约，不表示代码已存在。

- 场景对象：
  - `CH01-OBS-A04-TOOL-TRAY`，marker `CH01-A04-TOOL-TRAY`，工具托盘，observable。
  - `CH01-MECH-A04-POSITIONING-LOCK`，marker `CH01-A04-POSITIONING-LOCK`，定位机构，mechanism。
  - `CH01-OBS-A04-SEALED-CABINET`，marker `CH01-A04-SEALED-CABINET`，封存柜，observable。
- 事件：
  - `CH01-E015`：工具托盘 observe；`CH01-CLUE-005`；设置 `ch01_a04_limit_pin_obtained`。
  - `CH01-E016`：定位机构 operate；requires `ch01_a04_limit_pin_obtained`；设置 `ch01_a04_positioning_mechanism_locked`。
  - `CH01-E017`：封存柜 observe；requires `ch01_a04_positioning_mechanism_locked`；`CH01-CLUE-006`；设置 `ch01_a04_maintenance_record_found`。
- `CH01-CLUE-005` 用于限位销用途线索；`CH01-CLUE-006` 用于一次性维护记录。二者沿用现有 observation dialogue 数据结构。
- 三个状态只由对应事件完成时产生；不新增 inventory、顶层 GameState 分区、schema 字段、日志或收藏系统。
- 坐标继续以 0054/0055 候选位置为实施参考：托盘约 (80,340)、定位机构约 (164,340)、封存柜约 (248,340)。维护区域仅用非碰撞 decor；实施前仍需核对最新障碍、交互范围与绘制支持。
- E015–E017 全部是可选支线，不得成为主线出口、检查点、任务完成或 A05 节点恢复的前置条件。
- 实施任务：0058（地图对象与取得）、0059（机关一次操作）、0060（封存柜记录）、0061（集成与定向验证）。
- 代码状态：以上 ID/键名已获批准并登记，仍待对应任务实施；不代表已在 `game/data/ch01-story.js` 中生效。

## 2026-12-21 集中开发记录（0091 + 0046 + 0069）

- 代码：`game/data/ch01-story.js`、`game/data/ch01-encounters.js`、`game/data/areas/ch01-a02-dry-creek-trail.js`、`game/data/areas/ch01-a03-dry-creek-forest.js`。
- `CH01-E013` 已实现：对象 `CH01-OBS-OLD-FACILITY-RECORD`（marker `CH01-A02-LOOKOUT`），线索 `CH01-CLUE-004`，旗标 `ch01_old_facility_observed`，仅 `CH01-Q002` 进行中开放。
- `CH01-E014` 已实现（0057 留给 A03 动物痕迹的编号）：对象 `CH01-OBS-ANIMAL-TRACKS`（marker `CH01-A03-TRACKS`），线索 `CH01-CLUE-007`；不绑定任务，不设旗标，靠事件完成状态防止重复。`CH01-CLUE-005/006` 继续留给 A04 维护侧室（0057）。
- 文本：`CH01-DLG-001`、`CH01-CLUE-001` 按 0090 §3 同步；`CH01-CLUE-002` 按制作人修订改为描述倒下的木头和石块。`CH01-PERC-001`、`CH01-DLG-002`、`CH01-CLUE-003` 未改动。
- 敌人 `CH01-ENEMY-MELEE` 显示名改为“林间袭击者”，ID 与数值不变。
- 存档：schema v2 不变，无迁移；旧存档缺少新事件/旗标时按未调查读取。

- `CH01-E015`/`E016`/`E017` 已实现（0058–0061，2026-12-21）：对象、marker、线索与旗标同上表；E016 带缺限位销专用提示（`missingFlagHint`，0083 决策 B），只在缺 `ch01_a04_limit_pin_obtained` 时显示；E016 成功无文字，靠画面表现。三者都不进入任何出口、主线事件或自动跑图前置。schema v2 不变。
