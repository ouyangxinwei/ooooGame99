# Godot 当前代码映射

源码基准：`e957a057c41c16bbb87a4fc941238cab0d615395`。这是面向未来的概念映射，按重要模块逐步补充；不构成迁移执行计划。

| 当前模块 | Godot 参考方向 | 参考优先级 |
|---|---|---|
| 纯规则 `game/rules/` | GDScript 普通类 / RefCounted，尽量保持纯逻辑 | 高 |
| GameState 八个分区 | Dictionary 或类型化数据对象 | 高 |
| 固定步进 `step.js` | 独立逻辑步规则服务，与渲染帧率分离 | 高 |
| 数据 `game/data/` | JSON；必要时再考虑 Resource | 中 |
| 输入 | InputMap 与输入适配层 | 中 |
| Canvas 渲染 | Node2D / CanvasItem，自定义绘制需重写 | 后续 |
| HTML/CSS UI | Control / Theme，需要重新组织 | 后续 |
| JSON 存档 | FileAccess / JSON 适配 | 中 |

## 当前已有示例

- 源模块：`game/rules/movement.js`
- 目标草案：`code/MovementRules.gd`
- 说明：`research/first-migration-experiment-001-movement.md`

## 选择原则

先做纯规则、状态数据和核心流程中最重要且容易独立理解的模块。渲染、UI、输入等引擎耦合较高的内容，当前只记录方向和关键差异，不急于写完整代码。

不在当前阶段创建 Godot 工程、准备环境、编译、运行或测试。未来真正迁移时再按当时的 Godot 版本复核 API 和实现。
