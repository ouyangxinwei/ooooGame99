# Godot 当前代码映射

原始概念映射基准：`e957a057c41c16bbb87a4fc941238cab0d615395`。\n当前复核基准：`cf780f704e27b265876c49297fe125bbade3e032`。关键源文件 movement/state/intents/step/save-codec 与原始基准 blob SHA 完全一致；当前模块边界和依赖见 [阶段 1.4–1.5 审计](01-current-architecture/02-module-dependency-and-state-flow.md)。这是概念映射，不构成迁移执行计划。

| 当前模块 | Godot 参考方向 | 参考优先级 | 当前状态 |
|---|---|---|---|
| 纯规则 `game/rules/` | GDScript 普通类 / RefCounted，尽量保持纯逻辑 | 高 | 移动规则草案已有 |
| GameState / `state.js` | 八个 Dictionary 分区；未来视字段稳定度评估类型化子类 | 高 | [GameState.gd](../code/GameState.gd) 草案已有 |
| 固定步进 `step.js` | 规则层单步编排与宿主 accumulator 分离 | 高 | [八阶段参考](step-flow-reference.md) 已整理；未写空壳 StepGame |
| Intent `intents.js` | 稳定类型 ID、字段契约与统一数据工厂 | 高 | [IntentData.gd](../code/IntentData.gd) 草案和 [004 研究](intent-input-contract.md) 已整理 |
| 输入适配器 `game/input/` | 键盘/自动驾驶/未来手柄统一产出 Intent；Controller 每步选择单一来源 | 中 | Intent 输入边界已整理；未实现 Godot InputMap/适配器 |
| 数据 `game/data/` | JSON；必要时再考虑 Resource | 中 | 仅概念映射 |
| Canvas 渲染 | Node2D / CanvasItem，自定义绘制需重写 | 后续 | 仅概念映射 |
| HTML/CSS UI | Control / Theme，需要重新组织 | 后续 | 仅概念映射 |
| JSON 存档 | 独立 Save Adapter、schema 版本与迁移 | 中 | 已有 JS 存档审计；未写 Godot 代码 |

## 当前已有示例

- `game/rules/movement.js` → `code/MovementRules.gd`
- `game/rules/state.js` → `code/GameState.gd`
- `game/rules/step.js` → `research/step-flow-reference.md`（架构参考，非目标代码）
- `game/rules/intents.js` → `code/IntentData.gd` + `research/intent-input-contract.md`

## StepGame 的边界

StepGame 是单逻辑步的纯规则编排入口；固定步长 accumulator、暂停/恢复、输入来源、存档通知和 UI/声音处理属于宿主控制层。当前规则顺序是 Intent → 区域进入事件 → 现有遭遇更新 → 新遭遇触发 → Checkpoint → 出口/区域切换 → Rewards → Autopilot 事件。详细内容见 [step-flow-reference.md](step-flow-reference.md)，固定步调度细节复用仓库已有 AUD-05。

## Intent 输入边界

Intent 是无来源标记的普通数据；键盘与 Autopilot 都产出同一类型的 Intent 数组。Controller 每个逻辑步只选择一种来源：manual 模式取键盘输入并原样传递 autopilot 状态，autopilot 模式使用自动驾驶返回的 intents 和下一份 autopilot 状态。详见 [intent-input-contract.md](intent-input-contract.md)。

不在当前阶段创建 Godot 工程、准备环境、编译、运行或测试。未来真正迁移时再按当时的 Godot 版本复核 API 和实现。
