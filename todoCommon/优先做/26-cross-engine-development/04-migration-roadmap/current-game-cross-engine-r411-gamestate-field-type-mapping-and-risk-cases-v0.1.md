# R4.1.1｜GameState 字段类型映射与风险输入预期 V0.1

- 仓库：`ouyangxinwei/ooooGame99`
- 基线分支：`main`
- 基线提交：`6c1abb22a89f5a71406ac452248963c1209cbf71`
- 范围：GameState 八个分区、Save V4 可持久化字段、嵌套数据类型、三种目标语言的概念映射，以及跨语言风险输入/预期结果。
- 方法：静态阅读 `game/rules/state.js`、`game/save/save-validation*.js`、`game/save/save-codec.js`、`game/save/save-migrations.js`、`game/rules/step.js`、`game/data/game-config.js`、相关测试与 AUD-02/R2 文档。
- 限制：本轮不运行测试、不执行目标语言端口、不创建引擎工程、不修改正式游戏代码。本文的输入/预期结果是契约推演，不是新执行结果。

## 1. 结论

**GameState 应被视为“运行时领域状态”，Save V4 则是它的一个受约束持久化投影。** 两者不能简单视为同一套无条件可序列化对象。

- 初始 GameState 固定有八个分区：`progress`、`player`、`flags`、`events`、`world`、`puzzles`、`autopilot`、`rng`。
- Save V4 要求八个分区全部存在；外层、state 和部分嵌套对象采用封闭字段策略。
- Save V4 的 `world` 必须为空对象。运行时 `world` 可持有遭遇战/感知状态；序列化时只主动剔除 `perception`，若仍有遭遇战等内容，后续验证会拒绝。
- Save V4 中大多数字段是必需字段；少数值允许显式 `null`。不能把“允许 null”误写成“字段可省略”。
- JS 运行时对象中有些结构由数据驱动、存在动态键；字段类型可确定，但键集合不是静态枚举。
- 对缺少源码级运行时约束的字段，本文标为 `unknown / needs contract`，不擅自补默认值。

## 2. 证据范围与解释规则

主要证据：

| 文件 | 本次使用的证据 |
|---|---|
| `game/rules/state.js` | 八分区、初始状态构造、autopilot 初值、player 初值、显式 null |
| `game/save/save-validation.js` | Save V4 外层/state/分区字段白名单；坐标、朝向、moving、RNG、谜题、autopilot 校验；world 必须为空 |
| `game/save/save-validation-build.js` | build 七个字段、items、装备、武器等级、技能、计数约束 |
| `game/save/save-validation-story.js` | flags、events、quests、objective、stage 的结构和一致性约束 |
| `game/save/save-codec.js` | 保存时 structuredClone；剔除 world.perception；JSON 编解码；读取后返回独立状态 |
| `game/save/save-migrations.js` | Save V4 版本迁移历史 |
| `game/rules/step.js` | 单步如何更新 progress/player/world/events/puzzles/autopilot；事件有序输出 |
| `game/data/game-config.js` | 初始 build/items 的真实默认结构 |
| `tests/rules/state.test.js` | 八分区存在性与初始状态代表性断言 |
| `todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud02-gamestate-save-v0.1.md` | 运行时与持久化边界的既有审计结论 |
| `todoCommon/优先做/26-cross-engine-development/02-behavior-contracts/current-game-contract-r2-v0.1.md` | 跨语言契约基线 |

解释约定：
- **Save 必需**：有效 Save V4 验证必须有该字段；缺失与显式 null 是两种不同输入。
- **允许 null**：验证器/构造器明确接受 null；不代表字段可缺省。
- **运行时动态**：运行态可能随规则推进而变化，不能仅凭初始构造器推断所有后续状态。
- **unknown**：当前证据不足以给出完整类型或枚举范围，后续需要按规则子系统补充。

## 3. GameState 八分区字段矩阵

### 3.1 顶层分区

| 分区 | 初始状态 | Save V4 | 主要类型 | C++ 概念映射 | C# 概念映射 | GDScript 概念映射 |
|---|---|---|---|---|---|---|
| progress | 存在 | 必需 | 普通对象 | 值结构体 | sealed class / record | typed class / Dictionary DTO |
| player | 存在 | 必需 | 普通对象 | 值结构体 + 子结构 | record/class | typed class / Dictionary DTO |
| flags | 空/规则生成 | 必需 | ID→true 的对象映射 | 有序/排序后的 ID 集合或 map | HashSet / Dictionary | Dictionary / typed collection |
| events | 空/规则生成 | 必需 | event ID→事件状态对象 | ID map + tagged struct | Dictionary + discriminated model | Dictionary + 明确 status |
| world | 空 | 必需且必须为空 | 运行时动态对象 | 不进入持久化 DTO | 不进入持久化 DTO | 不进入持久化 DTO |
| puzzles | 空 | 必需 | puzzle ID→part ID→整数位置 | 嵌套 map | Dictionary | Dictionary |
| autopilot | 存在 | 必需 | 固定字段普通对象 | 值结构体 | record/struct/class | typed class / Dictionary DTO |
| rng | 存在 | 必需 | uint32 语义数值 | uint32 | uint | int + 显式 32-bit mask/校验 |

注意：上表是概念映射。跨语言持久化时应先定义规范 JSON DTO，再映射到各引擎对象；不要直接把 Actor、GameObject、Node、Resource 或 UObject 引用写入 GameState。

### 3.2 progress

| 字段 | Save V4 是否必需 | 类型/约束证据 | null / optional | 说明 |
|---|---|---|---|---|
| chapterId | 必需 | 非空 string | 不允许 null | 稳定章节 ID；需存在于当前数据语义中 |
| areaId | 必需 | 非空 string | 不允许 null | 当前区域 ID；需能解析到 area |
| enteredAreaId | 必需 | string 或 null | **允许 null，不可省略** | 初始状态为 null；第一逻辑步后记录已进入区域 |
| checkpointId | 必需 | 非空 string | 不允许 null | 当前检查点 ID |
| quests | 必需 | 对象映射：quest ID→`active` / `completed` | 不允许 null；可为空对象 | 键为动态稳定 ID；状态是有限字符串枚举 |
| objectiveId | 必需 | string，必须引用 data.objectives | 不允许 null | 当前目标 ID |
| stage | 必需 | string，必须属于 data.stages | 不允许 null | 当前阶段 ID |

### 3.3 player

| 字段 | Save V4 是否必需 | 类型/约束证据 | null / optional | 说明 |
|---|---|---|---|---|
| x / y | 必需 | 有限 number | 不允许 null | 逻辑坐标；JS Number。跨语言先约定 double 语义及比较容差 |
| facing | 必需 | string enum：east/west/north/south | 不允许 null | 不应使用引擎方向对象作为持久化值 |
| moving | 必需 | boolean | 不允许 null | 逻辑移动标记；不是动画播放状态 |
| build | 必需 | 固定七字段对象 | 不允许 null | 见下表 |
| items | 必需 | item ID→正整数数量映射 | 不允许 null；可为空对象 | 只保存拥有数量；装备物品也计入拥有 |

#### player.build

| 字段 | 类型/约束 | null / optional | 目标语言建议 |
|---|---|---|---|
| weaponId | 稳定武器 ID string，且玩家拥有 | 不允许 null | string / FString / StringName（DTO 仍为字符串） |
| equipment | 装备槽位 ID→装备 ID 的对象映射 | 不允许 null；可为空对象 | map/dictionary，键和值均为 string |
| level | 整数，必须匹配 data.levels 中的等级 | 不允许 null | int32 / int |
| exp | 0..1,000,000,000 整数 | 不允许 null | int64 / long |
| weaponLevels | 武器 ID→正整数等级映射；不能超过对应武器升级项数 | 不允许 null；可为空对象 | map/dictionary<string,int> |
| learnedSkills | 有序 string ID 数组；顺序符合技能学习规则；长度小于 level | 不允许 null；可为空数组 | vector/array/list<string> |
| carriedSkillId | null，或已学习的技能 ID | **允许 null，不可省略** | nullable string / Optional string |

#### player.items

- 结构：`{ "<itemId>": count }`。
- count 必须为整数、0..1,000,000,000，且存档中的每个条目必须大于 0。
- 空库存表示空对象，不是 null。
- ID 必须能在当前游戏数据中解析；未知 ID 不应静默替换。

### 3.4 flags / events / puzzles

| 分区/字段 | 类型/约束 | null / optional | 说明 |
|---|---|---|---|
| flags | flag ID→literal true | 不允许 null；可为空对象 | 存档只接受已知 flag 且值必须严格为 true；false 不应作为“未设置”存入 |
| events | event ID→事件状态对象 | 不允许 null；可为空对象 | Save V4 只接受 `{status:"completed"}`；额外键会被拒绝 |
| runtime events | `{status:"in_progress", dialogueId, lineIndex, replies?}` 等 | 运行时形态 | state.js 注释描述了进行中事件，但 Save V4 明确拒绝 in_progress；replies 是否总存在、其完整类型仍需 story 子系统逐项审计 |
| puzzles | puzzle ID→part ID→position index | 不允许 null；可为空对象 | 只包含已触碰谜题；每个谜题必须恰好包含其定义的所有 parts；位置为合法整数索引 |

### 3.5 world

| 场景 | 当前证据 | 持久化处理 |
|---|---|---|
| 新游戏初始 world | `{}` | 空对象 |
| 运行中 perception | 由感知系统加入 | serializeSave 主动剔除 `world.perception` |
| 运行中 encounter | 由战斗规则加入 | 若仍存在，Save V4 的 EMPTY_PARTITIONS 校验拒绝 |
| 其他未来 world 字段 | 未完整枚举 | **unknown**；新增时必须决定运行时/存档语义，不得默认可保存 |

跨引擎建议：world 是运行时临时状态边界，不把引擎场景对象或物理对象引用写入存档。若未来需要战斗中存档，应作为单独的 Save schema 设计，不可直接放宽当前空对象约束。

### 3.6 autopilot

Save V4 要求以下 11 个字段全部存在：

| 字段 | 类型/约束 | null / optional | 说明 |
|---|---|---|---|
| planId | 稳定计划 ID | 不允许 null（有效存档须匹配检查点） | 引用检查点绑定的计划 |
| stepIndex | 非负整数，须匹配检查点 planStepIndex | 不允许 null | 计划步骤索引 |
| phase | idle / running / stuck | 不允许 null | completed 不允许出现在有效存档 |
| routeId | 路线 ID，须匹配计划步骤且能解析到当前区域路线 | 当前有效 Save 不接受无法解析的 null route | 初始构造器可产生 null 路线，但此类状态是否可保存取决于数据和检查点约束 |
| waypointIndex | 非负整数且小于路线 waypoint 数量 | 不允许 null | 当前路线进度 |
| bestDistance | null 或有限且非负 number | **允许 null，不可省略** | 尚无最佳距离时为 null |
| stallSteps | 非负整数 | 不允许 null | 停滞步数 |
| stuckReason | null 或非空 string；phase=stuck 时必须是非空 string，其他阶段必须 null | **条件允许 null，不可省略** | 停滞原因 |
| actionSent | boolean，但有效 Save 必须为 false | 不允许 null | 保存时不能有待处理交互 |
| waitSteps | 非负整数，但有效 Save 必须为 0 | 不允许 null | 保存时不能处于对话等待 |
| seenLineIndex | 当前有效 Save 必须为 null | **字段必需且必须 null** | 不允许保存正在等待的对话行 |

注意：运行时 autopilot 可以处于更多过渡状态；上表的强约束主要描述 Save V4 检查点快照，不应未经分析套用到每个运行时瞬间。

### 3.7 rng

| 字段 | Save V4 是否必需 | 类型/约束 | 说明 |
|---|---|---|---|
| seed | 必需 | 整数，0..0xFFFFFFFF | uint32 语义 |
| state | 必需 | 整数，0..0xFFFFFFFF | uint32 语义的当前状态 |

建议映射：C++ `uint32`；C# `uint`；GDScript 使用 int 存储，但在每次运算/序列化边界显式约束 0..2^32-1 并复现 JS uint32 回绕。禁止直接把语言默认整数溢出当作算法定义。

## 4. Save V4 外层字段矩阵

| 字段 | 必需 | 类型/约束 | null / optional |
|---|---|---|---|
| schemaVersion | 必需 | 当前值为整数 4 | 不允许 null |
| createdAt | 必需 | 非空 string（应用层提供 ISO 时间） | 不允许 null |
| gameVersion | 必需 | 非空 string | 不允许 null |
| checkpointId | 必需 | 非空 string，必须能解析到可保存检查点 | 不允许 null |
| state | 必需 | 完整八分区对象 | 不允许 null |

Save V4 的外层、state、progress/player/autopilot/rng 采用明确键集合；未知额外字段拒绝。每次新增持久化字段必须同时评估 schema 版本、迁移、验证器、fixture 和回归测试。

## 5. 三引擎数据映射原则

| 语义 | Unreal / C++ | Unity / C# | Godot |
|---|---|---|---|
| ID / enum | FString 或 FName；协议层保持 string | string；必要时在规则层映射 enum | String；边界处校验 |
| 有限坐标/距离 | double（若项目选择 float，需明确误差预算） | double 或 float，须统一 | float/double 按项目配置；契约以 JSON number 表示 |
| RNG | uint32 | uint | int + 显式 uint32 运算模拟 |
| 计数/等级 | int32/int64 | int/long | int + 范围校验 |
| 有序列表 | TArray | List<T> / array | Array |
| ID 映射 | TMap 仅查找；遍历时显式排序 | Dictionary 仅查找；遍历时显式排序 | Dictionary 仅查找；遍历时显式排序 |
| nullable 字段 | 显式 bool+value 或可选类型 | nullable/reference optional | null + 类型/存在性检查 |
| 领域状态对象 | 纯 C++ 值类型，避免 UObject 引用 | 纯 C# DTO/record | 纯数据对象/typed DTO，避免 Node 引用 |

共同规则：
1. JSON/行为契约字段名和 ID 语义优先保持一致。
2. 有行为意义的顺序必须使用有序数组；字典遍历不作为隐含顺序。
3. 缺字段、显式 null、零值、false、空对象、空数组分别处理。
4. 引擎对象、纹理、音频、Actor、GameObject、Node、Resource 通过稳定 ID 在宿主侧重新解析。
5. 对象所有权和复制策略必须明确；不能把浅复制误认为深复制。

## 6. 风险输入与预期结果表（设计推演）

下表是建议加入未来跨语言测试集的输入，不是本轮实际执行结果。负向存档样例以“在合法 Save V4 基线副本上只改一项”为原则，避免多错误导致错误码不确定。

| ID | 风险主题 | 输入变化 | 预期行为 | 依据/状态 |
|---|---|---|---|---|
| R411-01 | 缺字段 vs null | 删除 `progress.enteredAreaId` | 拒绝：MISSING_FIELD | requireField 明确要求字段；静态源码证据 |
| R411-02 | 显式 null | `progress.enteredAreaId = null` | 结构层接受；后续一致性仍按当前进度规则检查 | validator 明确允许 null；不等于任意状态均有效 |
| R411-03 | 有限数值 | `player.x = NaN / Infinity` | 拒绝：INVALID_TYPE | requireFinite；JSON 文本本身不能表示 NaN/Infinity，但内存调用可能遇到 |
| R411-04 | 数值类型 | `player.x = "12"` | 拒绝，不做字符串转数值 | Number.isFinite 严格检查 |
| R411-05 | RNG 边界 | seed/state = 0 或 0xFFFFFFFF | 范围检查通过；后续 RNG 序列必须按 uint32 契约逐步一致 | validateRng；序列比较需专门向量 |
| R411-06 | RNG 越界 | seed/state = -1 或 0x100000000 | 拒绝：RNG_INVALID | validateRng 明确限定 0..UINT32_MAX |
| R411-07 | Intent 顺序 | 同一步交换两个有方向影响的 MOVE Intent 顺序 | 不应默认等价；按输入数组顺序处理，输出投影可能不同 | stepGame for-of intents；已有 CASE-01 范围 |
| R411-08 | build nullable | carriedSkillId = null | 结构上允许；空字符串/未知 ID 不等价于 null | validateBuild 明确允许 null 或已学技能 ID |
| R411-09 | autopilot pending | seenLineIndex 非 null，或 actionSent=true / waitSteps>0 | 拒绝：AUTOPILOT_INVALID | Save V4 明确不允许保存待交互/对话状态 |
| R411-10 | world 临时状态 | world={} 与 world.encounter 非空 | 空对象通过该分区检查；非空对象拒绝 | EMPTY_PARTITIONS；战斗状态不在 Save V4 |
| R411-11 | perception 剔除边界 | world 只有 perception | serializeSave 后 perception 被剔除，持久化 world 为空 | save-codec destructuring；不代表其他字段也会自动剔除 |
| R411-12 | 共享引用/快照 | serializeSave(state) 后修改原 state 的嵌套 build/equipment/items | 已生成 save 的嵌套数据不应随原 state 改变 | structuredClone；建议未来加显式测试，本轮未运行 |
| R411-13 | 状态恢复独立性 | deserialize 后修改恢复对象 | 不应反向修改输入 save.state | readSave 返回 structuredClone；既有 AUD-02 记录有对应测试源码 |
| R411-14 | 事件状态 | Save V4 events 中出现 status=in_progress | 拒绝：EVENT_IN_PROGRESS | validateStory；运行时进行中事件不等于可保存状态 |
| R411-15 | 动态 ID | flags 中出现未知 flag ID 或值 false | 拒绝：STORY_INVALID | validateStory 只接受已知 ID 且值严格为 true |

### 6.1 对象复制与别名风险补充

当前可确认：
- 初始 `player.build` 使用 `structuredClone(data.config.startBuild)`，避免直接复用静态配置嵌套对象。
- 初始 `player.items` 使用浅拷贝；当前 startItems 是 ID→数值的扁平映射，因此该层级足够。
- `stepGame` 通过对象展开、局部替换和新顶层对象返回状态；它不代表所有嵌套引用都被无条件深拷贝。
- `serializeSave` 对完整 state 使用 `structuredClone`；恢复路径也返回独立副本。
- `stepGame` 的既有测试覆盖冻结输入和旧状态不变，但本轮没有重新运行，也没有证明每个嵌套字段在所有分支下都不存在共享引用。

跨语言设计要求：对 GameState 明确“不可变值替换”还是“可变对象所有权”策略。建议优先把状态 DTO 视为值快照；资源/场景对象另存在宿主层，以 ID 连接。不要仅凭顶层对象新建就声称深层状态独立。

## 7. 当前缺口与待确认项

1. **事件运行时结构尚未全量冻结**：进行中事件的 dialogueId、lineIndex、replies 等字段需结合 story 模块和对话数据进一步确认。
2. **world 运行时结构不是本轮目标**：只确认 encounter/perception 的存在及 Save V4 空对象边界；其他动态 world 字段留待 R4.2/R4.5。
3. **完整 38 个规则模块字段消费清单尚未建立**：本轮矩阵从构造器与 Save V4 验证入口出发，不代表所有规则模块的运行时读写字段都已逐个追踪。
4. **数值精度策略尚未冻结**：当前 JS 使用 Number；C++/C#/Godot 的最终 float/double 选型要结合几何/碰撞边界用例再决定。
5. **目标语言没有选择**：不在此阶段默认选 C++、C# 或 GDScript 作为首个端口语言。
6. **数据 ID 稳定性**：字段矩阵能说明 ID 引用形态，不能单独证明未来版本永不更名；需结合 AUD-03 与内容迁移策略。

## 8. R4.1.1 验收状态

- [x] 确认八个 GameState 分区及 Save V4 的外层/分区结构。
- [x] 整理 progress、player/build/items、flags/events、puzzles、autopilot、rng 的字段类型与 null/required 语义。
- [x] 区分运行时 world 与 Save V4 空 world。
- [x] 提出 Unreal C++、Unity C#、Godot GDScript 的概念映射，不承诺 API 或兼容性。
- [x] 建立覆盖缺字段/null、数值、RNG、Intent 顺序、world、事件和共享引用的风险输入/预期表。
- [ ] 完成 38 个规则模块按业务子系统的依赖/迁移分组清单。
- [ ] 运行或新增目标语言独立参考模型（当前未授权、未执行）。
- [ ] 选择首个目标语言并批准微型端口（本阶段不做）。

## 9. 下一步建议

建议继续 R4.1.2：基于 38 个规则模块，按业务子系统整理**依赖图、状态读写范围和迁移切片顺序**，同时只对本轮发现的 unknown 字段补证据，不扩张到真实引擎准备。完成后再决定 R4.1 是否足以收敛，还是先补一个引擎无关的独立字段/契约参考模型。

---

**结论状态：R4.1.1 字段矩阵与风险推演文档完成。** 本文是源码静态证据与设计预期，不是本轮测试结果或目标语言兼容性证明。
