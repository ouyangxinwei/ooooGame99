# Flag ID 专项审计 V0.1

- 范围：静态审阅 `game/rules/story.js`、`game/rules/puzzles.js`、`game/rules/state.js`、`game/save/save-validation-story.js`，以及章节 story/play 数据和谜题测试。
- 证据限制：本轮未执行全仓本地文本/AST 搜索；下列清单是从已读取的章节数据和关键规则中提取的代表性 ID 集合，不宣称全仓穷尽。

## 1. 两类 Flag 来源

### 普通故事/事件 flags
- 主要 writer：`game/rules/story.js:setFlags`（约 L319-L325），由事件开始/完成/选项等流程调用。
- 写入行为：只将 flag 设置为 true；已为 true 的 flag 跳过，避免重复 FLAG_SET 事件。
- 主要 consumer：事件 requires、exit requiresFlags、dialogueVariants、refusalHints、marker visibility、quest requirements、story progress 判断。
- 约束入口：`validateStory`（`game/save/save-validation-story.js`）结合章节事件数据验证故事一致性。
- 重要边界：普通事件旗标通常由事件数据中的 `setFlags`、`flagsFirst` 等规则驱动，不应由 UI 或自动驾驶直接写入。

### Puzzle 派生 flags
- 定义来源：`data.puzzles[*].flags` 中的 `{ id, when }`。
- writer：`game/rules/puzzles.js:withPuzzleFlags`，根据谜题部件位置和依赖条件推导；`operatePuzzle` 操作后重算。
- 初始化/章节变化：`game/rules/state.js:createInitialState` 和 `game/rules/step.js` checkpoint 章节转换会重算。
- 存档读取：`game/save/save-codec.js:readSaveText` 根据 puzzle positions 重算派生 flags。
- 不变量：puzzle flag 的真实来源是 puzzle part positions，不应信任存档中单独提供的派生 flag 值。

## 2. 章节数据中可确认的 Flag ID（非穷尽）

以下是本轮从章节 story/play 文件中检索到的代表性标识，按章节归类；同一 ID 可能同时出现在定义与条件引用中。

- CH01：`ch01_intro_talk_done`、`ch01_investigation_started`、`ch01_forest_encounter_done`、`ch01_forest_gate_open`、`ch01_perception_tutorial_done`、`ch01_node_stabilized`、`ch01_completed`。
- CH02：`ch02_road_fight_done`、`ch02_city_gate_open`、`ch02_commission_taken`、`ch02_corridor_open`、`ch02_split_solved`、`ch02_canyon_solved`、`ch02_level_high`、`ch02_completed`。
- CH03：`ch03_gallery_fight_done`、`ch03_node_one_stable`、`ch03_node_two_open`、`ch03_nodes_balanced`、`ch03_station_solved`、`ch03_pipe_open`、`ch03_linked`、`ch03_completed`。
- CH04：`ch04_outskirts_fight_done`、`ch04_guardian_stopped`、`ch04_core_started`、`ch04_core_stopped`、`ch04_confluence_seen`、`ch04_ending_apart`、`ch04_ending_link`、`ch04_completed`。
- 谜题实验数据：`puzzle_split_solved`、`puzzle_join_c_wet`、`puzzle_join_solved`、`puzzle_ways_open`、`puzzle_pair_solved`、`puzzle_level_low`、`puzzle_level_mid`、`puzzle_level_high`；另有 `trial_puzzle_*_done` 类型的事件结果旗标。

## 3. 测试证据

- `tests/rules/story.test.js)：事件开始前置条件、重复完成拒绝、对话完成写入结果、出口旗标门槛。
- `tests/rules/puzzles.test.js)：谜题状态推导、解谜事件完成一次、reset 复原 flags、重复操作、存档伪造派生 flag 被重算。
- `tests/rules/perception.test.js)：感知学习旗标门槛和感知能力触发。
- `tests/flows/chapter-two.test.js`、`chapter-three.test.js`、`chapter-four*.test.js`：章节推进流程的集成证据（本轮未逐条读取所有断言）。

## 4. 风险与待办

1. **未完成全量 ID 清单**：需要本地 `rg`/AST 扫描全部 `game/data/**`，汇总所有定义、writer、reader、test。
2. **普通旗标是否存在多 writer**：需对每个 `setFlags` 调用点和数据定义做逐 ID 归并。
3. **跨章节引用**：例如 CH02 引用 CH01 的 tutorial flag，属于合法跨章依赖候选，需数据校验和章节流程确认。
4. **完成态命名相似**：`*_complete`、`*_completed` 可能分别是谜题阶段/事件或章节结果，不可仅按命名合并。
5. **动态字符串 ID**：模板字符串生成的旗标无法只靠简单字符串搜索完整捕获，必须检查生成逻辑。

## 5. 当前结论

普通 story flags 和 puzzle-derived flags 已有不同且可辨认的写入机制；谜题派生 flags 有存档重算保护。尚无证据支持引入新的 flag manager。下一步应先完成自动化全量 ID 交叉表，再决定是否存在真正的多源冲突。
