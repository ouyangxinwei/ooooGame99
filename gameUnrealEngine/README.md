# Unreal Engine 假设迁移研究

- **状态：** 研究框架已建立；尚未创建 Unreal 工程、编译或运行。
- **源码基准：** `3102fb4d628934aabd07728760fca33c6c77d145`（ooooGame99/main，2026-12-24）。
- **源项目：** JavaScript ES Modules + HTML/CSS + Canvas 2D；第一章 A01–A06 已实现。
- **目标语言：** 核心规则 C++，场景/行为编排 Blueprint。
- **难度初判：** **高**，三者中迁移与环境门槛最高；不是不可行。

## 迁移范围

| 当前源码 | Unreal 方向 |
|---|---|
| `game/rules/` | 普通 C++ 规则模块，按需使用 UObject |
| `state.js` / `step.js` | C++ 数据结构 + 固定逻辑步规则服务 |
| `game/data/` | JSON、DataAsset、DataTable |
| `game/app/` | GameInstance / Subsystem / Controller 等 |
| `game/input/` | Enhanced Input，分别验证键盘/触屏/手柄 |
| `game/render/` | Actor/Component、Paper2D 或自定义渲染（需重写） |
| `game/ui/` | UMG / Widget Blueprint（HTML/CSS 需重做） |
| `game/save/` | USaveGame + 现有 JSON 存档转换 |

## 重要约束

当前项目通过浏览器交付。UE 5.9 Web/Wasm 目标目前为实验性支持，官方发行说明指出当前只支持 code-based projects。对本项目而言，Web 交付适配是高风险项，必须在实际版本和工程类型下验证，不能据此认定可直接发布。

核心规则建议用 C++ 建立清晰、可测试的数据与逻辑边界；Blueprint 用于场景、对象行为和编辑器侧编排。纯 Blueprint 复杂图可能难维护，全 C++ 则提高初始编译和环境门槛。

## 第一轮

先映射状态结构和一个纯规则函数，保持固定逻辑步、事件顺序、随机数可复现和自动模拟；再验证最小工程、输入和最小画面。不要一开始迁移整个渲染系统。

## 成熟度

L0 概念；L1 伪代码；L2 目标语言草案（未编译/未运行）；L3 最小工程可编译；L4 运行验证；L5 边界测试通过。当前草案最高 L2。

## 官方资料

- [Unreal C++ programming](https://dev.epicgames.com/documentation/unreal-engine/programming-with-cplusplus-in-unreal-engine)
- [Blueprint vs. C++](https://dev.epicgames.com/documentation/unreal-engine/coding-in-unreal-engine-blueprint-vs-cplusplus)
- [UE 5.9 Web Platform release notes](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-9-release-notes)
