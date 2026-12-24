# Unity 当前代码映射

源码基准：`e957a057c41c16bbb87a4fc941238cab0d615395`。这是面向未来的概念映射，按重要模块逐步补充；不构成迁移执行计划。

| 当前模块 | Unity 参考方向 | 参考优先级 |
|---|---|---|
| 纯规则 `game/rules/` | 普通 C# 类 / 服务 | 高 |
| GameState 八个分区 | C# 类型化 DTO | 高 |
| 固定步进 `step.js` | 与渲染帧率分离的逻辑步服务 | 高 |
| 数据 `game/data/` | JSON；必要时再考虑 ScriptableObject | 中 |
| 输入 | Input System Actions 的概念映射 | 中 |
| Canvas 渲染 | SpriteRenderer / Tilemap / 自定义渲染重写 | 后续 |
| HTML/CSS UI | uGUI / UI Toolkit 重做 | 后续 |
| JSON 存档 | 持久化路径和版本迁移的概念映射 | 中 |

先做重要的纯规则和状态数据示例；引擎耦合较高的部分先记录方向，不急于写完整代码。不准备 Unity 环境、不创建工程、不编译、不运行、不测试。未来实际迁移时再按当时版本复核。
