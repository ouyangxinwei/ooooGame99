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
  - 只写入 `todoCommon/优先做/26-cross-engine-development/vectors/CASE-06/`。
  - 输出 CASE-06.json 与 manifest.json；manifest 记录 SHA-256、向量数量、生成器和源 commit。
- 向量：`todoCommon/优先做/26-cross-engine-development/vectors/CASE-06/CASE-06.json`
- 清单：`todoCommon/优先做/26-cross-engine-development/vectors/CASE-06/manifest.json`
- 独立参考：`scripts/cross_engine_geometry_reference.py`
  - 仅使用 Python 标准库。
  - 不导入 JS、正式游戏模块或生成器。
  - 重放三个函数并逐项比较 expected。
- 回归测试：`tests/cross-engine/test_r416_geometry_reference.py`
  - 已纳入现有统一 Python harness 的 `test_*.py` 自动发现规则。

生成命令（仓库 Node 版本要求以 package.json 为准）：

```bash
CROSS_ENGINE_SOURCE_COMMIT=<source-commit> node scripts/generate-cross-engine-geometry-vectors.mjs
python scripts/cross_engine_geometry_reference.py --vectors-dir todoCommon/优先做/26-cross-engine-development/vectors/CASE-06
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

本轮先在临时目录用 Node `v22.16.0` 生成向量、用 Python `3.13.5` 独立重放；随后补充 GitHub Actions Node 26 验证步骤，直接从仓库正式 `game/rules/geometry.js` 重新生成，并要求 `git diff --exit-code` 确认生成结果与已提交向量完全一致。

- CASE-06：27 项，生成成功。
- 独立 Python 参考重放：27/27 passed。
- SHA-256：`cd6fd4fd8dd12fb3c2586661d855a41d331f919b8f8462171124aae9d4bb0057`。
- Node 26 + Python 3.12 GitHub Actions： [Cross-Engine Reference Validator Run #51557643562](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51557643562) 成功；CASE-06 生成/校验步骤成功，统一 Python harness 76/76 通过，CASE-06 的 27 项独立重放通过，生成后无文件差异。
- CH01 基准向量工作流：[Run #51557643359](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51557643359) 成功。
- 完整游戏 Node 26 测试：[Run #51557643436](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51557643436) 为 820/821 通过、1 项失败。失败集中在既有文档链接检查 `tests/data/tools.test.js`，报告了 6 条无效 Markdown 相对链接；涉及旧的 asset、cross-engine overview、game-common 文档，不涉及本轮新增 CASE-06 文件。该问题没有在本轮顺带修改，避免扩大本次范围。
- 本轮未运行真实 UE/Unity/Godot 工程；未编写 C++/C#/GDScript。

## 6. Geometry 微型端口准入复核

| 准入项 | 结果 |
|---|---|
| 三个纯函数范围清晰 | 通过 |
| 正式源码生成 CASE-06 | 通过（Node 26 CI 重跑，生成后 git diff clean） |
| 27 项独立 Python 逐项比较 | 通过 |
| SHA-256 完整性 | 通过 |
| 零宽/负尺寸关键行为已修正并记录 | 通过 |
| 非有限值、非法结构输入契约 | 未覆盖，作为上层输入边界保留 |
| Node 26 + Python 3.12 CI | 通过（CASE-06 生成、27 项重放、76 项 Python harness） |
| 目标语言实现与编译 | 未开始 |
| 真实引擎验证 | 未开始 |

**决定：批准 Geometry Core Slice 进入目标语言微型端口的设计准备阶段，但不批准本轮直接开始目标语言实现。** Node 26 CI 证据已补齐；下一步比较目标语言成本并提出推荐，等待单独批准。即使之后选择某一种语言，也只实现这三个函数及其 CASE-06 对照，不扩展为完整引擎迁移。

## 7. 下一步建议

R4.1.7 建议聚焦：
1. 根据后续真实目标平台与维护成本，比较 C++、C#、GDScript 的微型端口成本；只提出推荐，不擅自启动工程。
2. 对目标语言数值类型、浮点边界和数据结构映射作最小设计比较。
3. 等待用户单独批准目标语言后，建立同一 CASE-06 的最小实现和逐字段比较。

---

**状态：CASE-06 27 项向量已生成并由独立 Python 模型 27/27 复核；Geometry Core Slice 获准进入目标语言设计准备，不等于目标引擎迁移完成。**
