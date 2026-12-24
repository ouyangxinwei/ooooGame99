# Unity 当前代码映射

源码基准：`3102fb4d628934aabd07728760fca33c6c77d145`。本表是初步映射，后续按实际文件逐项核实。

| 当前模块 | 迁移方式 | 预估难度 |
|---|---|---|
| 纯规则 `game/rules/` | 普通 C# 类/服务 | 中低 |
| GameState 八个分区 | C# 类型化 DTO | 中低 |
| 固定步进 `step.js` | 固定逻辑步服务，不依赖 Update 帧率 | 中 |
| 数据 `game/data/` | JSON，稳定后评估 ScriptableObject | 中 |
| 输入 | Input System Actions | 中 |
| Canvas 渲染 | SpriteRenderer/Tilemap/自定义渲染重写 | 高 |
| HTML/CSS UI | uGUI/UI Toolkit 重做 | 中高 |
| JSON 存档 | persistentDataPath 与版本迁移 | 中 |

必须保持：固定逻辑步顺序、输入意图顺序、种子随机可复现、A01–A06 自动模拟、存档字段语义、键盘/触屏/手柄各自行为。先迁移状态结构和纯规则，不先搬整个 CanvasRenderer。

待验证：Unity 版本、Web Build Support、Web 构建体积和加载、浏览器内存、触屏/手柄及存档兼容。
