# 第一章任务与事件登记表 V1.0

- 职责：登记本章任务、关键事件、逻辑前置和存档恢复关注点。
- 状态：E001–E017、Q001–Q005 和第 3 节状态键均已在代码中使用，改名需提供存档迁移。对白、线索和目标原文见[正式文本](chapter-01-texts-v1.0.md)。
- E018–E021、`ch01_a04_guardian_stopped`、`ch01_a04_branch_board_raised` 于 2026-12-22 批准，已在代码中使用（0.1.35）；E022、E023 同日批准，0.1.48 起使用。
- 路线、自动计划、画面标记和障碍的编号由 `game/data/` 维护，不在本表登记。
- 代码使用情况（0031，2026-12-20）：`CH01-Q001`、`CH01-E001`、`CH01-E002`、`ch01_intro_talk_done`、`ch01_investigation_started` 已在代码中使用（`game/data/ch01-story.js`），改名需提供存档迁移。
- 代码使用情况（0032，2026-12-20）：`CH01-Q002`（由 A01 出口开始，0032 范围内保持进行中，未完成）、`CH01-E011`（A02 观察异常水痕，观察线索 `CH01-CLUE-001`）、`ch01_creek_trace_observed` 已在代码中使用，改名需提供存档迁移。
- 代码使用情况（0035，2026-12-20）：`CH01-Q002` 现由 `CH01-E012` 完成；`CH01-Q003`（由 `CH01-E012` 开始、`CH01-E005` 完成）、`CH01-E012`（A03 发现道路障碍，观察线索 `CH01-CLUE-002`）、`CH01-E005`（A03 道路机关开启，操作即完成，无文字）、`ch01_forest_barrier_found`、`ch01_forest_gate_open` 已在代码中使用，改名需提供存档迁移。对象 ID：障碍 `CH01-OBS-FOREST-BARRIER`（可观察物）、操作点 `CH01-MECH-FOREST-GATE`（机关）。
- 代码使用情况（0036，2026-12-20）：`CH01-E004`（A03 森林遭遇，事件类型“遭遇”：走进遭遇触发区开始，击倒敌人完成，不改变任务和目标）与 `ch01_forest_encounter_done` 已在代码中使用，改名需提供存档迁移。对象 ID：遭遇 `CH01-ENC-FOREST`、敌人类型 `CH01-ENEMY-MELEE`（显示名“林间袭击者”）、检查点 `CH01-CP05`“道路机关前”（存档必须含该旗标）。A03 出口同时要求该旗标与 `ch01_forest_gate_open`。“解除”方式尚未设计，当前只能击倒。
- 设计修订决定（0033，2026-12-20）：A02 只进行普通观察；首次感知发生在 A04 入口维护室接触仍有微弱反应的源流核心后。沿用 CH01-E003，事件定义为“接触源流核心与首次感知”；ch01_perception_tutorial_done 作为该教学完成状态。两者已由 0037 实现。
- 制作人决定（2026-12-20）：E003 通过与源流核心的普通 `interact` 触发一次剧情化首次感知反馈；不新增专用 perception 输入意图。该映射仅适用于 E003，不合并全局 interact/perception 语义；玩家跳过时不伪造完成状态且不得软锁。A05 节点恢复唯一玩法前置为 E006 导流有效；节点可达及交互范围属于正常操作条件。
- 代码使用情况（0037，2026-12-21）：`CH01-E003`（A04 与源流核心普通交互触发剧情化首次感知；观察线索 `CH01-PERC-001`；可跳过，任何事件/出口/检查点都不要求它）、`CH01-E006`（A04 导流阀操作即完成，打开导流闸门，目标改为 `CH01-OBJ-GO-NODE`）、`CH01-E007`（A05 节点恢复操作即完成，唯一前置旗标 `ch01_diversion_aligned`，完成 `CH01-Q004`）、`CH01-Q004`（由 A04→A05 出口开始，即进入 A05 时开始）、`ch01_perception_tutorial_done`、`ch01_diversion_aligned`、`ch01_node_stabilized` 已在代码中使用，改名需提供存档迁移。对象 ID：源流核心 `CH01-OBS-SOURCE-CORE`（可观察物）、导流阀 `CH01-MECH-DIVERSION-VALVE`（机关）、源流节点 `CH01-MECH-SOURCE-NODE`（机关）；条件障碍 `CH01-A04-SLUICE`；检查点 `CH01-CP06`“遗迹入口”、`CH01-CP07`“节点恢复前”（存档必须含 `ch01_diversion_aligned`）。0035 的版本终点阶段 `forest_exit_reached` 与目标 `CH01-OBJ-A03-DONE` 已废弃（不复用）；新阶段 `waterway_ruins`（A04）、`source_node`（A05）；A05 出口的 `node_restored` 后来由 0038 改为 `village_return`，不再使用。
- 剧情/玩法权威边界见第一章主设计文档及其引用的专项规则。

## 1. 主线任务
| ID | 任务 | 起始条件 | 完成条件 | 区域 |
|---|---|---|---|---|
| CH01-Q001 | 调查村庄水源 | 第一章开始 | 伊芙对话完成并建立目标 | A01 |
| CH01-Q002 | 沿枯溪寻找异常 | 离开村庄 | 在 A03 发现道路障碍（`CH01-E012`） | A02–A03 |
| CH01-Q003 | 打开旧水道入口 | 找到道路机关（= 观察障碍时发现障碍及附近操作点，`CH01-E012`，0035） | 机关合法开启（`CH01-E005`） | A03 |
| CH01-Q004 | 恢复旧水道节点 | 进入 A05 时开始（A04→A05 出口要求 E006 导流有效；0037 修订，2026-12-21） | E007 节点局部稳定后完成 | A05 |
| CH01-Q005 | 返回村庄确认结果 | 离开节点空间返回村庄时，节点已恢复为出口前置 | E010 完成 | A06 |

## 2. 关键事件
| ID | 事件 | 前置条件 | 结果 |
|---|---|---|---|
| CH01-E001 | 第一章开场 | 新游戏开始 | 玩家出现在村庄起点；只发生一次，读档回到存档位置 |
| CH01-E002 | 伊芙告知上游水量下降 | 与伊芙交互 | 建立调查目标 |
| CH01-E003 | 接触源流核心与首次感知（A04） | 进入 A04 入口维护室，与仍有微弱反应的源流核心进行普通 `interact` | 规则层触发剧情化首次感知反馈，获得局部导流异常线索；设置 `ch01_perception_tutorial_done`。不新增 perception 意图，不替代后续独立感知动作 |
| CH01-E004 | 森林基础遭遇（A03，0036） | 进入遭遇区 | 启动真实战斗；击倒敌人时完成，设置 `ch01_forest_encounter_done`；失败时回到最近存档重来 |
| CH01-E005 | 道路机关开启 | `CH01-Q003` 进行中（先查看过道路障碍），操作装置；还要先打倒敌人（`CH01-E004`） | 障碍改变、通路开放 |
| CH01-E006 | 导流结构调整 | 操作对应设施；`CH01-E018`、`CH01-E020` 已完成 | 记录有效导流状态 |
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
| CH01-E017 | A04 封存柜维护记录阅读（0060；已实现 2026-12-21） | `ch01_a04_positioning_mechanism_locked` 为 true，与 `CH01-OBS-A04-SEALED-CABINET` 交互 | `dialogueId=CH01-CLUE-006`；设置 `ch01_a04_maintenance_record_found`；只完成一次；非主线前置 |
| CH01-E018 | 旧水道守护者（A04） | 离开维护室、走进导流大厅 | 启动战斗；守护者停下时完成，设置 `ch01_a04_guardian_stopped`；失败时回到最近存档重来；主线必经 |
| CH01-E019 | 查看停下的守护者（A04，可选） | `CH01-E018` 已完成，与停下的守护者交互 | `dialogueId=CH01-CLUE-008`；不设旗标、任务或目标；非主线前置 |
| CH01-E020 | 抬起支渠挡板（A04） | `CH01-E018` 已完成，操作 `CH01-MECH-A04-BRANCH-BOARD` | 一次完成；设置 `ch01_a04_branch_board_raised`；水流不变；主线必经 |
| CH01-E021 | 观察水渠边的水痕（A06，可选） | 进入 A06，与水痕交互 | `dialogueId=CH01-CLUE-009`；不设旗标、任务或目标；没有奖励；非主线前置 |
| CH01-E022 | 观察村口的井（A01，可选） | 与 `CH01-OBS-VILLAGE-WELL` 交互；和伊芙交谈前后都可以 | `dialogueId=CH01-CLUE-010`；不设旗标、任务或目标；没有奖励；非主线前置 |
| CH01-E023 | 观察枯菜地（A01，可选） | 与 `CH01-OBS-VILLAGE-FIELD` 交互；和伊芙交谈前后都可以 | `dialogueId=CH01-CLUE-011`；不设旗标、任务或目标；没有奖励；非主线前置 |

### 2.1 事件奖励（制作人 2026-12-22）

奖励在事件完成的同一步发放，不设旗标，也不是任何事件、任务或出口的前置。规则见[角色构筑、道具、技能与交易设计](../../02-gameplay/character-build-items-and-trade-v0.1.md)。

| 事件 | 奖励 |
|---|---|
| CH01-E011 | 草药包 1 |
| CH01-E013 | 旧测水杆、经验 5 |
| CH01-E014 | 兽牙挂坠、经验 5 |
| CH01-E017 | 经验 5 |
| CH01-E004（击倒林间袭击者） | 硬树皮 1、旧铜钱 5、经验 10 |
| CH01-E018（守护者停下；暂定） | 旧铜钱 10、经验 10 |

## 3. 状态键
| 语义 | 状态键 | 存档关注 |
|---|---|---|
| 伊芙开场对话完成 | ch01_intro_talk_done | 是 |
| 调查目标已建立 | ch01_investigation_started | 是 |
| 接触源流核心并首次感知教学完成 | ch01_perception_tutorial_done | 是（已在代码中使用，0037；只能来自已完成的 `CH01-E003`，可跳过） |
| 已观察枯溪水痕 | ch01_creek_trace_observed | 是（已在代码中使用） |
| 已调查 A02 旧设施记录（0046，已实现） | ch01_old_facility_observed | 是；仅由 E013 设置，旧存档缺失按 false 处理 |
| A04 已取得旧式维护限位销（0058，已实现） | ch01_a04_limit_pin_obtained | 是；仅由 E015 设置，旧存档缺失按 false 处理 |
| A04 定位机构已卡止（0059，已实现） | ch01_a04_positioning_mechanism_locked | 是；仅由 E016 设置，旧存档缺失按 false 处理 |
| A04 已阅读维护记录（0060，已实现） | ch01_a04_maintenance_record_found | 是；仅由 E017 设置，旧存档缺失按 false 处理 |
| 森林遭遇完成 | ch01_forest_encounter_done | 是（已在代码中使用，0036；只能来自已完成的 `CH01-E004`） |
| A04 守护者已停下 | ch01_a04_guardian_stopped | 是；只能来自已完成的 `CH01-E018`，旧存档缺失按 false 处理；已经导流的旧存档按 true 处理 |
| A04 支渠挡板已抬起 | ch01_a04_branch_board_raised | 是；只能来自已完成的 `CH01-E020`，已经导流的旧存档按 true 处理 |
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

CH01-E008、E009、E010、Q005、ch01_returned_to_village、ch01_epilogue_talk_done、ch01_completed 已在代码使用。E008 为 A06 进入事件，E009 为普通伊芙交互，E010 为方向标记普通观察。Q005 由 A05→A06 出口开始，只由 E010 完成。E009 不完成任务。

## 可选支线说明

E013–E017 全部可选，不是任何出口、检查点、任务或节点恢复的前置。支线的目标、流程和画面见 [A02](areas/02-dry-creek-trail.md)、[A03](areas/03-dry-creek-forest.md)、[A04](areas/04-old-waterway-ruins.md)。

## 2026-12-21 集中开发记录（0091 + 0046 + 0069）

- 代码：`game/data/ch01-story.js`、`game/data/ch01-encounters.js`、`game/data/areas/ch01-a02-dry-creek-trail.js`、`game/data/areas/ch01-a03-dry-creek-forest.js`。
- `CH01-E013` 已实现：对象 `CH01-OBS-OLD-FACILITY-RECORD`（marker `CH01-A02-LOOKOUT`），线索 `CH01-CLUE-004`，旗标 `ch01_old_facility_observed`，仅 `CH01-Q002` 进行中开放。
- `CH01-E014` 已实现（0057 留给 A03 动物痕迹的编号）：对象 `CH01-OBS-ANIMAL-TRACKS`（marker `CH01-A03-TRACKS`），线索 `CH01-CLUE-007`；不绑定任务，不设旗标，靠事件完成状态防止重复。`CH01-CLUE-005/006` 继续留给 A04 维护侧室（0057）。
- 文本：`CH01-DLG-001`、`CH01-CLUE-001` 按 0090 §3 同步；`CH01-CLUE-002` 按制作人修订改为描述倒下的木头和石块。`CH01-PERC-001`、`CH01-DLG-002`、`CH01-CLUE-003` 随后由 0088 同步。
- 敌人 `CH01-ENEMY-MELEE` 显示名改为“林间袭击者”，ID 与数值不变。
- 存档：当时 schema 为 2（现为 3），无迁移；旧存档缺少新事件/旗标时按未调查读取。

- `CH01-E015`/`E016`/`E017` 已实现（0058–0061，2026-12-21）：对象、marker、线索与旗标同上表；E016 带缺限位销专用提示（`refusalHints`，原 0083 决策 B），只在缺 `ch01_a04_limit_pin_obtained` 时显示；E016 成功无文字，靠画面表现。三者都不进入任何出口、主线事件或自动跑图前置。
