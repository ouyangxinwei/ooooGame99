# R2.7｜CASE-05 Save Migration / Restore Python 独立复核 V0.1

- 日期：2026-12-24
- 前置：R2.2 五组 CH01 行为向量、R2.5 Python RNG/Scheduler、R2.6 Python Movement/Area Entry
- 当前存档 schema：V4
- Python 实现：`scripts/cross_engine_reference_model.py`
- Python 测试：`tests/cross-engine/test_reference_model.py`
- 向量生成器：`scripts/generate-cross-engine-vectors.mjs`
- CI：`.github/workflows/cross-engine-reference-validator-node26.yml`
- Actions：[R2.7 Node 26 + Python 3.12 验证 Run #15](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51497940774)（completed / success）

## 1. 目标

为 CASE-05 增加独立 Python 参考复核，覆盖仓库固定 V1、V2 存档 fixture 迁移到 schema V4 的结构语义、当前格式往返投影、恢复对象独立性，以及非法 RNG 状态拒绝。

## 2. 向量输入

生成器将两个固定 fixture 的 JSON 内容写入 CASE-05 input，而不再只记录文件路径。这样 Python 重放使用向量中固定的输入快照，不会因 CI 工作目录或后续 fixture 文件变化而隐式改变输入。

## 3. Python 参考模型范围

Python 标准库独立实现：
- V1→V2：补充 CH01 任务、目标、阶段、首次进入事件状态及 autopilot 默认字段。
- V2→V3：补充初始 build 与 items。
- V3→V4：补充 weaponLevels、learnedSkills、carriedSkillId 和 puzzles。
- 对 V1/V2 两个固定 fixture 比较 schemaVersion、迁移来源及存档/状态稳定字段投影。
- 对当前版本数据执行 JSON 深拷贝往返，比较序列化、恢复和读回投影，并检查恢复对象不是序列化对象的同一引用。
- 对非整数 RNG state 复核稳定拒绝码 `save.rng_invalid`。

## 4. 比较策略与边界

本参考模型不导入正式 JavaScript 存档模块，也不尝试在 Python 重写完整存档验证器。比较集中在 CASE-05 的迁移与恢复契约投影；不声称覆盖所有结构校验、checkpoint / route / story / puzzle / position 约束、内容重定位副作用、所有错误优先级或任意版本的迁移。

恢复对象独立性在 Python 中通过深拷贝对象身份检查；向量侧比较保存的布尔断言。非法 RNG 仅验证本用例固定的非整数值及稳定错误码。

## 5. 自动化验证

Node 26 生成 CASE-01～CASE-05；Python 3.12 独立复核五组用例；JavaScript 参考模型继续复核 CASE-03 / CASE-04；原有 manifest、SHA-256、元数据和向量结构校验继续执行。R2.7 专项工作流已在 [Actions Run #15](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51497940774) 完成，所有步骤成功。

通过标准：CASE-05 的 Python 迁移/恢复投影与 Node 生成的 expected 对应投影一致，且 CASE-01～CASE-04 不回归。

## 6. 未覆盖事项

- 未重写完整 schema V4 验证器。
- 未覆盖任意 schema 历史版本、畸形对象和全部拒绝码。
- 未独立重写 save relocation 及所有内容数据依赖。
- 未运行真实引擎或跨语言生产存档互操作。
- 未修改正式游戏存档代码或 fixture。
