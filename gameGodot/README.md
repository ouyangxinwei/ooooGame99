# Godot 代码参考库

- **用途：** 为未来可能的 Godot 迁移积累重要模块的实现代码参考，不是当前迁移工程。
- **源码基准：** `e957a057c41c16bbb87a4fc941238cab0d615395`（ooooGame99）。
- **目标语言：** GDScript。
- **上手难度初判：** 低—中；这是学习和理解门槛判断，不代表未来迁移工作量。
- **当前原则：** 只写重要模块的代码草案与必要说明；不准备开发环境、不创建完整工程、不编译、不运行、不测试。

统一规则见仓库根目录 [ENGINE-CODE-REFERENCE-GUIDELINES.md](../ENGINE-CODE-REFERENCE-GUIDELINES.md)。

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
