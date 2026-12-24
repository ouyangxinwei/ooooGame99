# Unreal Engine 当前代码映射

源码基准：`e957a057c41c16bbb87a4fc941238cab0d615395`。这是面向未来的概念映射，按重要模块逐步补充；不构成迁移执行计划。

| 当前模块 | Unreal 参考方向 | 参考优先级 |
|---|---|---|
| 纯规则 `game/rules/` | 普通 C++ 规则模块 | 高 |
| GameState 八个分区 | C++ 数据结构；必要时再考虑 USTRUCT | 高 |
| 固定步进 `step.js` | 独立逻辑步服务，未来再决定与 Tick 的关系 | 高 |
| 数据 `game/data/` | JSON；必要时再评估 DataAsset / DataTable | 中 |
| 输入 | Enhanced Input 概念映射 | 中 |
| Canvas 渲染 | Actor / Component、Paper2D 或自定义渲染重写 | 后续 |
| HTML/CSS UI | UMG 重做 | 后续 |
| JSON 存档 | USaveGame 与现有格式转换的概念映射 | 中 |
| Web 发布 | 未来版本和项目类型确定后再单独评估 | 后续 |

先做重要的纯规则和状态数据示例；引擎耦合较高的部分先记录方向，不急于写完整代码。不准备 Unreal 环境、不创建工程、不编译、不运行、不测试。未来实际迁移时再按当时版本、项目类型和 API 复核。
