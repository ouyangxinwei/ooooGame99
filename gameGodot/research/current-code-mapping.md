# Godot 当前代码映射

源码基准：`e957a057c41c16bbb87a4fc941238cab0d615395`。这是面向未来的概念映射，按重要模块逐步补充；不构成迁移执行计划。

| 当前模块 | Godot 参考方向 | 参考优先级 | 当前状态 |
|---|---|---|---|
| 纯规则 `game/rules/` | GDScript 普通类 / RefCounted，尽量保持纯逻辑 | 高 | 移动规则草案已有 |
| GameState / `state.js` | 八个 Dictionary 分区；未来视字段稳定度评估类型化子类 | 高 | [GameState.gd](../code/GameState.gd) 草案已有 |
| 固定步进 `step.js` | 独立逻辑步规则服务，与渲染帧率分离 | 高 | 尚未编写代码参考 |
| 数据 `game/data/` | JSON；必要时再考虑 Resource | 中 | 仅概念映射 |
| 输入 | InputMap 与输入适配层 | 中 | 仅概念映射 |
| Canvas 渲染 | Node2D / CanvasItem，自定义绘制需重写 | 后续 | 仅概念映射 |
| HTML/CSS UI | Control / Theme，需要重新组织 | 后续 | 仅概念映射 |
| JSON 存档 | 独立 Save Adapter、schema 版本与迁移 | 中 | 已有 JS 存档审计；未写 Godot 代码 |

## 当前已有示例

- `game/rules/movement.js` → `code/MovementRules.gd`
- `game/rules/state.js` → `code/GameState.gd`

## GameState 的重要边界

GameState 只有八个顶层数据分区，不包含控制器、输入模式、调度器或 UI 通知等应用运行时状态。当前 Save V4 也不是任意时刻的 GameState 快照：world 必须为空，进行中的事件不能保存，并需满足检查点和 autopilot 等验证约束。详细说明见 [GameState 参考](gamestate-reference.md) 及仓库已有 AUD-02 / R4.1.1 审计。

不在当前阶段创建 Godot 工程、准备环境、编译、运行或测试。未来真正迁移时再按当时的 Godot 版本复核 API 和实现。
