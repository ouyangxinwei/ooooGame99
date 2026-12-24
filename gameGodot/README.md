# Godot 假设迁移研究

- **状态：** 研究框架已建立；尚未创建 Godot 工程、编译或运行。
- **源码基准：** `e957a057c41c16bbb87a4fc941238cab0d615395`（ooooGame99/main，2026-12-24）。
- **源项目：** JavaScript ES Modules + HTML/CSS + Canvas 2D；第一章 A01–A06 已实现。
- **目标语言：** 首轮 GDScript。
- **难度初判：** **低**，三者中最适合先上手。主要原因是 GDScript 简洁、Godot 的 2D/Scene/Node 工作流与当前模块化游戏适配较自然；不是说迁移无需重写。

## 迁移范围

| 当前源码 | Godot 方向 |
|---|---|
| `game/rules/` | GDScript 规则类，尽量保持纯逻辑 |
| `state.js` / `step.js` | GameStateData + 固定逻辑步规则服务 |
| `game/data/` | JSON / Resource 数据 |
| `game/app/` | Main、Session、Controller 节点/服务 |
| `game/input/` | InputMap，键盘/触屏/手柄适配 |
| `game/render/` | Node2D、CanvasItem、自定义绘制（需重写） |
| `game/ui/` | Control、CanvasLayer（HTML/CSS 需重做） |
| `game/save/` | FileAccess / JSON 等（需重写存储适配） |

## 重要约束

当前项目通过浏览器交付。Godot 有 Web 导出目标；首轮选 GDScript，不选 C#，因为 Godot 4 的 C# Web 导出存在限制。Web 导出、移动触屏、手柄、存档兼容都必须实际验证。

## 第一轮（已开始：实验 001）

首个真实模块选择 `game/rules/movement.js`，因为它是无状态纯函数，适合先验证 GDScript 语义映射。

- [实验 001：玩家移动规则](research/first-migration-experiment-001-movement.md)
- [GDScript 对应代码](code/MovementRules.gd)
- [测试向量](prototypes/movement-test-vectors.md)

当前仍为 L2 草案，未导入、编译或运行。

后续再对照 `game/rules/state.js` 建立状态数据类。
2. 迁移一个小型纯规则函数。
3. 保持固定步进、事件顺序、种子随机和自动模拟可比较。
4. 再处理输入、渲染、UI、存档和 Web 导出。

## 成熟度

L0 概念；L1 伪代码；L2 目标语言草案（未编译/未运行）；L3 最小工程可编译；L4 运行验证；L5 边界测试通过。当前草案最高 L2。

## 官方资料

- [GDScript 语言选择](https://docs.godotengine.org/en/stable/getting_started/step_by_step/scripting_languages.html)
- [Nodes / Scenes / Signals](https://docs.godotengine.org/en/latest/getting_started/introduction/key_concepts_overview.html)
- [Web 导出](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html)
