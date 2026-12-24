# Unreal Engine 当前代码映射

源码基准：`3102fb4d628934aabd07728760fca33c6c77d145`。本表是初步映射，后续按实际文件逐项核实。

| 当前模块 | 迁移方式 | 预估难度 |
|---|---|---|
| 纯规则 `game/rules/` | 普通 C++ 规则模块 | 中高 |
| GameState 八个分区 | C++ 数据结构 / 按需 USTRUCT | 中 |
| 固定步进 `step.js` | 独立固定步服务，验证 Tick 调度 | 高 |
| 数据 `game/data/` | JSON，之后评估 DataAsset/DataTable | 中 |
| 输入 | Enhanced Input | 中 |
| Canvas 渲染 | Actor/Component、Paper2D 或自定义渲染重写 | 高 |
| HTML/CSS UI | UMG 重做 | 中高 |
| JSON 存档 | USaveGame 与现有格式转换 | 中高 |
| Web 发布 | UE 5.9 Web/Wasm 实验性目标，需先验证项目类型和限制 | 很高 |

必须保持：固定逻辑步顺序、输入意图顺序、种子随机可复现、A01–A06 自动模拟、存档字段语义、键盘/触屏/手柄各自行为。先迁移状态结构和纯规则，不先搬整个 CanvasRenderer。

待验证：UE 版本与源码/二进制工程差异、C++ 编译链、Web/Wasm 项目限制、构建体积、内存、移动浏览器、触屏/手柄及存档。
