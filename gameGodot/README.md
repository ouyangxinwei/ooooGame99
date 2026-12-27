# Godot 代码参考库

- **用途：** 为未来可能的 Godot 迁移积累重要模块的实现代码参考，不是当前迁移工程。
- **既有 GDScript 参考草案基准：** `e957a057c41c16bbb87a4fc941238cab0d615395`（ooooGame99；Movement、GameState、Intent、Step、Save codec 对应 JS 文件已复核 blob SHA 一致；其他未核对模块仍需按各自研究基准复核）。
- **当前研究基准：** `cf780f704e27b265876c49297fe125bbade3e032`（ooooGame99）。
- **阶段 1：** 1.1–1.5 已完成，静态研究验收通过；详见 [阶段 1 完成审查](research/01-current-architecture/03-stage1-completion-review.md)。
- **第一轮结构盘点：** [01-current-architecture/01-structure-inventory.md](research/01-current-architecture/01-structure-inventory.md)。
- **目标语言：** GDScript。
- **上手难度初判：** 低—中；这是学习和理解门槛判断，不代表未来迁移工作量。
- **当前原则：** `code/` 和 `research/` 只写重要模块的代码草案与必要说明，不要求能运行。能运行的只有 `project/` 里的小范围试做（制作人 2026-12-27 同意）。

统一规则见仓库根目录 [ENGINE-CODE-REFERENCE-GUIDELINES.md](../ENGINE-CODE-REFERENCE-GUIDELINES.md)。

## 能运行的试做：从 A01 村庄走到 A03 出口

任务和结果见 [0213](../production/work-orders/0213-godot-trial-a02-a03.md)、[0215](../production/work-orders/0215-godot-autowalk-and-a03-fight.md) 和 [0216](../production/work-orders/0216-godot-village-talks-and-gate.md)。用 Godot 4.8 普通版（不是 .NET 版）打开 `project/project.godot`，按 F5 运行。

启动后不用按键：角色自己在 A01 和伊芙对话，到 A02 查看水痕，在 A03 打倒林间袭击者、查看落石、操作装置开门，走到通往 A04 的出口，显示“演示结束”，全程约 52 秒。

| 按键 | 作用 |
|---|---|
| P 或 Esc | 暂停、继续 |
| R | 从 A01 重新开始 |
| Tab | 在自动行走和键盘之间切换 |
| WASD、J、E、空格 | 键盘操作时移动、攻击、交互、继续对话 |
| F1 | 显示碰撞范围和战斗触发范围 |

战斗打输了，会回到最近的存档点重来。存档点只记在内存里，不写文件。

| 位置 | 内容 |
|---|---|
| `project/rules/` | 移动、出口、对话和任务、战斗、敌人、绕路、存档点和自动行走的规则，对应 `game/rules/` 和 `game/input/autopilot.js` |
| `project/scenes/` | 画面和按键 |
| `project/data/`、`project/assets/` | 从 `game/` 导出的数据和图片，不要手改 |
| `tools/export-data.js` | 重新导出；加 `--check` 只检查是否过期 |
| `tools/check-parity.js` | 和真正的 JS 规则逐步对照，后面写 Godot 控制台程序（`..._console.exe`）的路径，约 45 秒 |
| `project/tests/demo.gd` | 不按键，看演示能不能走到结束 |
| `project/tests/controls.gd` | 暂停、继续、重新开始、切换键盘、用键盘对话、打输重来 |
| `project/tests/walk_through.gd` | 用移动键从 A02 走到 A03 |

运行后三个测试（无窗口、加快速度）：`Godot控制台程序 --headless --fixed-fps 60 --path gameGodot/project --script res://tests/demo.gd`。去掉前两个选项就是有窗口的正常速度，最后加 `-- 文件夹` 会保存截图。

`game/` 改了 A01–A03、对话、任务、移动、林间袭击者、基础攻击、自动行走的路线或规则、相关图片后，要重新导出并再对照一次。导出时遇到试做没有的规则会停下报错。

## 当前已有参考代码

| 当前 JS 源模块 | Godot 参考代码/说明 | 说明 |
|---|---|---|
| `game/rules/movement.js` | [MovementRules.gd](code/MovementRules.gd) | 纯规则函数的 GDScript 对照草案 |
| `game/rules/state.js` | [GameState.gd](code/GameState.gd) | 八个状态分区的数据结构草案 |
| `game/rules/step.js` | [step-flow-reference.md](research/step-flow-reference.md) | 固定逻辑步和八阶段编排说明；暂不写空壳 StepGame |
| `game/rules/intents.js` | [IntentData.gd](code/IntentData.gd) | 16 种 Intent 类型和字段的 GDScript 数据工厂草案 |

- [移动规则实现说明](research/first-migration-experiment-001-movement.md)
- [GameState 状态数据结构参考](research/gamestate-reference.md)
- [固定逻辑步进与 StepGame 编排](research/step-flow-reference.md)
- [004 Intent 输入数据契约](research/intent-input-contract.md)
- [当前模块映射](research/current-code-mapping.md)

## 后续整理方式

按重要性逐个选择真实存在的 JS 模块；先读懂源代码和数据结构，再写对应 GDScript 草案。优先考虑规则清晰、引擎依赖低、未来可复用的模块。每个示例都标明源文件、源码基准和关键语义。

当前代码仅用于提前理解 Godot 中可能的实现方式。未来真正迁移时，需要按当时 Godot 版本重新检查语法、API、架构和项目需求；不能把当前草案视为可直接运行的成品。

## 下次继续研究

- [HANDOFF 工作交接说明](HANDOFF.md)：下次开始时先读这里，按明确的下一步从阶段 1 源码盘点继续。

## 长期研究计划

本目录的目标是为未来可能的高质量 Godot 开发提前积累稳定的业务理解，而不是现在就启动完整迁移。

- [Godot 长期迁移研究路线与范围控制](research/00-research-roadmap.md)：研究目标、稳定/易变内容的深度划分、建议文件结构、阶段步骤与工时估算、替代方案原则、完成标准和版本更新原则。

**研究深度原则：** 深入研究跨引擎且长期稳定的游戏规则、状态/数据语义、核心流程、Intent 契约、存档语义和模块边界；适度研究 Godot 的场景、节点、输入适配与表现层映射；对具体版本、API、插件、编辑器设置和平台细节只做轻量记录，留到真正开发时按届时选定的 Godot 版本复核。

**维护原则：** 原游戏源码发生变化时，只更新受影响的研究内容；Godot 版本变化时，优先复核版本敏感实现，不轻易推翻引擎无关的研究结论。所有代码仍是参考草案，未经目标版本编译、运行和测试，不视为可运行迁移成果。


## 全量迁移前研究计划

- [详细研究执行计划](research/01-research-execution-plan.md)：8 阶段、44 个细分步骤、逐步工时和验收标准；基础研究预算 106–160 小时，含缓冲建议 127–192 小时。
- [长期研究路线与范围控制](research/00-research-roadmap.md)：研究深度、范围边界和长期维护原则。
- [HANDOFF 工作交接](HANDOFF.md)：当前进度与下一步执行入口。

当前只做研究、分析和参考资料整理，不修改正式 JS 游戏设计/业务代码，不启动完整 Godot 迁移工程。`project/` 的小范围试做除外。
