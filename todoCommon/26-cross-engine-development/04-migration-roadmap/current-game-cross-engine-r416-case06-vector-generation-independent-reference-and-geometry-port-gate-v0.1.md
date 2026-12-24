# R4.1.6｜CASE-06 向量生成、独立参考比较与 Geometry 端口准入复核 V0.1

- 审计基线：`main` commit `ce3d44966e56d7be9485c81bd5a2bf68df372d0e`。
- 目标：将 R4.1.5 的 Geometry 纯函数候选转成可重复生成的 CASE-06 向量，并用独立 Python 参考实现逐项复核。
- 范围：`rectsOverlap`、`growRect`、`segmentIntersectsRect`。不扩展到 `isBodyInTelegraph`、Movement 或完整战斗系统。
- 本阶段不修改正式游戏逻辑，不选择目标语言，不创建真实引擎工程。

## 1. 结论

1. CASE-06 已由新增 Node 生成器从 `game/rules/geometry.js` 的正式导出函数生成，包含 27 个向量。
2. 向量分组：rectsOverlap 9 项、growRect 6 项、segmentIntersectsRect 12 项。
3. 独立 Python 参考实现不导入正式 JS 模块，按相同输入重放，27/27 输出与 expected 一致；manifest SHA-256 校验通过。
4. 这证明当前三函数在该 27 项有限数值测试集上与独立 Python 模型一致，不代表全部输入域、所有 IEEE-754 极端值或其他语言/引擎已验证。
5. Geometry Core Slice 可进入“目标语言微型端口设计准备”，但还不能声称 C++/C#/GDScript 端口已通过；目标语言选择和实际端口仍需单独批准。

## 2. 重要勘误：R4.1.5 对零宽矩形的判断

R4.1.5 的 CASE-06A 草案曾将“零宽矩形”一概标为 `rectsOverlap=false`。实际源码表达式并不保证如此：当零宽矩形的 x 坐标位于另一个矩形内部，且 y 范围重叠时，四个严格比较仍可能全部成立。

因此，本阶段用 G06A-06 固定实际行为：
- A = `{x:0,y:0,w:10,h:10}`
- B = `{x:5,y:0,w:0,h:10}`
- 当前正式函数结果：`true`

这不是说零宽矩形具有正面积，而是说明当前函数只执行四个严格坐标比较，没有单独检查宽高是否大于零。负宽/负高也未规范化，G06A-08/09 记录了当前选定输入的实际 false 结果。迁移实现必须保留可观察表达式语义，不能自行加入面积校验或矩形规范化。

## 3. 文件与生成方式

- 生成器：`scripts/generate-cross-engine-geometry-vectors.mjs`
  - 直接 import 正式 `game/rules/geometry.js` 的三个导出函数。
  - 只写入 `todoCommon/26-cross-engine-development/vectors/CASE-06/`。
  - 输出 CASE-06.json 与 manifest.json；manifest 记录 SHA-256、向量数量、生成器和源 commit。
- 向量：`todoCommon/26-cross-engine-development/vectors/CASE-06/CASE-06.json`
- 清单：`todoCommon/26-cross-engine-development/vectors/CASE-06/manifest.json`
- 独立参考：`scripts/cross_engine_geometry_reference.py`
  - 仅使用 Python 标准库。
  - 不导入 JS、正式游戏模块或生成器。
  - 重放三个函数并逐项比较 expected。
- 回归测试：`tests/cross-engine/test_r416_geometry_reference.py`
  - 已纳入现有统一 Python harness 的 `test_*.py` 自动发现规则。

生成命令（仓库 Node 版本要求以 package.json 为准）：

```bash
CROSS_ENGINE_SOURCE_COMMIT=<source-commit> node scripts/generate-cross-engine-geometry-vectors.mjs
python scripts/cross_engine_geometry_reference.py --vectors-dir todoCommon/26-cross-engine-development/vectors/CASE-06
python scripts/run_cross_engine_risk_harness.py
```

## 4. 向量覆盖

| 分组 | 数量 | 重点 |
|---|---:|---|
| G06A rectsOverlap | 9 | 正常交叠、边/角接触、分离、包含、零宽、负宽/高 |
| G06B growRect | 6 | 正向扩张、零偏移、正常收缩、退化尺寸、负尺寸结果 |
| G06C segmentIntersectsRect | 12 | 穿越、边界/角点接触、平行外侧、零长度线段、近边界、零/负尺寸矩形 |
| **总计** | **27** | 当前函数表达式的有限数值行为 |

非有限值（NaN、Infinity）、缺字段、字符串和 BigInt 不纳入 JSON 向量：JSON 无法忠实表示全部这些输入，且这些输入属于上层数据契约/输入校验问题。它们不应被误认为已验证。

## 5. 已执行验证与边界

本轮在临时工作目录中运行了生成器和独立参考脚本。Node 生成器使用从审计基线源码逐字核对的三个函数实现；生成输出随后由独立 Python 算法重放。结果：

- Node：CASE-06 生成成功，27 vectors。
- Python：27/27 passed。
- SHA-256：`cd6fd4fd8dd12fb3c2586661d855a41d331f919b8f8462171124aae9d4bb0057`。
- 本轮执行环境：Node `v22.16.0`、Python `3.13.5`。
- 仓库 package.json 声明 Node `26.x`；因此本地 Node 版本与仓库要求不一致，需由后续 Node 26 CI 再验证。
- 当前 Python 参考脚本已加入仓库统一 harness 的自动发现路径，但本轮临时目录执行的独立验证不是 GitHub Actions run，也不能声称仓库完整 Python harness 已通过。
- 没有运行完整 Node 项目测试；没有运行真实 UE/Unity/Godot 工程；没有编写 C++/C#/GDScript。

## 6. Geometry 微型端口准入复核

| 准入项 | 结果 |
|---|---|
| 三个纯函数范围清晰 | 通过 |
| 正式源码生成 CASE-06 | 通过（本地审计基线镜像执行；待 Node 26 CI 重跑） |
| 27 项独立 Python 逐项比较 | 通过 |
| SHA-256 完整性 | 通过 |
| 零宽/负尺寸关键行为已修正并记录 | 通过 |
| 非有限值、非法结构输入契约 | 未覆盖，作为上层输入边界保留 |
| Node 26 仓库环境验证 | 待 CI |
| 目标语言实现与编译 | 未开始 |
| 真实引擎验证 | 未开始 |

**决定：批准 Geometry Core Slice 进入目标语言微型端口的设计准备阶段，但不批准本轮直接开始目标语言实现。** 下一步先补 Node 26 CI 证据，并决定目标语言。即使之后选择某一种语言，也只实现这三个函数及其 CASE-06 对照，不扩展为完整引擎迁移。

## 7. 下一步建议

R4.1.7 建议聚焦：
1. 在仓库 Node 26 环境重新运行生成器，确认 JSON/manifest 与已提交结果一致。
2. 运行统一 Python cross-engine harness，确认新增回归测试在 CI 自动发现。
3. 根据后续真实目标平台与维护成本，比较 C++、C#、GDScript 的微型端口成本；只提出推荐，不擅自启动工程。
4. 目标语言获批后，建立同一 CASE-06 的最小实现和逐字段比较。

---

**状态：CASE-06 27 项向量已生成并由独立 Python 模型 27/27 复核；Geometry Core Slice 获准进入目标语言设计准备，不等于目标引擎迁移完成。**
