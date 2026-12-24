# Unity 假设迁移研究

- **状态：** 研究框架已建立；尚未创建 Unity 工程、编译或运行。
- **源码基准：** `3102fb4d628934aabd07728760fca33c6c77d145`（ooooGame99/main，2026-12-24）。
- **源项目：** JavaScript ES Modules + HTML/CSS + Canvas 2D；第一章 A01–A06 已实现。
- **目标语言：** C#。
- **难度初判：** **中**。C# 对有软件工程经验的人可控，但 Unity 生命周期、组件组织、UI 与渲染需适应。

## 迁移范围

| 当前源码 | Unity 方向 |
|---|---|
| `game/rules/` | 普通 C# 规则类，避免全部塞入 MonoBehaviour |
| `state.js` / `step.js` | C# 状态 DTO + 固定步进规则服务 |
| `game/data/` | JSON，之后评估 ScriptableObject |
| `game/app/` | Bootstrap、Session、Controller 服务 |
| `game/input/` | Input System Actions，分别映射键盘/触屏/手柄 |
| `game/render/` | SpriteRenderer、Tilemap、Camera、2D Renderer（需重写） |
| `game/ui/` | uGUI 或 UI Toolkit（HTML/CSS 需重做） |
| `game/save/` | JSON + persistentDataPath / 序列化适配 |

## 重要约束

当前项目通过浏览器交付。Unity 有 Web 构建目标，需要安装 Web Build Support。必须实际验证构建体积、加载速度、浏览器内存、触屏和手柄。

## 第一轮

先迁移状态数据结构和一个纯规则函数；保持固定逻辑步、事件顺序、随机数可复现和 A01–A06 自动模拟。规则层先使用普通 C# 类，Unity 生命周期限制在输入、场景、渲染和 UI 边界。

## 成熟度

L0 概念；L1 伪代码；L2 目标语言草案（未编译/未运行）；L3 最小工程可编译；L4 运行验证；L5 边界测试通过。当前草案最高 L2。

## 官方资料

- [Unity Web 构建与优化](https://unity.com/how-to/profile-optimize-web-build)
- [Unity 6 Web 入门](https://learn.unity.com/tutorial/getting-started-with-unity-web?version=6.0)
- [Unity Web 构建文档](https://docs.unity.cn/cn/current/Manual/webgl-building.html)
