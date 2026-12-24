# R2.5｜CASE-03 RNG 与 CASE-04 Scheduler 跨语言复核 V0.1

- 日期：2026-12-24
- 前置：R2.2 行为向量生成器、R2.3 JSON 比较器、R2.4 独立 JavaScript 参考模型
- Python 实现：scripts/cross_engine_reference_model.py
- Python 单测：tests/cross-engine/test_reference_model.py
- 自动化：.github/workflows/cross-engine-reference-validator-node26.yml
- 正式游戏代码：未修改

## 1. 目标

在 R2.4 的独立 JavaScript 参考模型之外，增加一份 Python 标准库实现。Python 模型只读取 CASE-03 / CASE-04 JSON 向量中的输入，独立计算结果，并与向量 expected 逐结构比较。

本阶段验证相同 JSON 行为契约能否由 JavaScript 与 Python 独立重放，不代表已经验证 Unreal C++、Unity C#、Godot GDScript，也不代表真实引擎集成。

## 2. CASE-03：Mulberry32 跨语言语义

Python 实现显式模拟 JavaScript 的 32-bit 运算语义：
- seed 整数归一化为 uint32；
- state 增量按 uint32 回绕；
- 使用掩码、signed int32 转换及低 32-bit 乘法模拟 >>>、^、| 和 Math.imul；
- 输出按 2^32 转换为 Python binary64 浮点数；
- 保持输入 RNG 状态不变；
- 非整数 seed 按既有错误名称和消息投影。

Python 不使用自己的随机数库，而是独立表达既有 Mulberry32 算法及 JavaScript 位运算语义。

## 3. CASE-04：Scheduler 浮点与累积语义

Python 使用 IEEE-754 binary64 浮点数和相同运算顺序复现：
- 只累加有限且大于零的 elapsed；
- 使用 1e-6 ms epsilon；
- 对累计时间计算 floor due steps；
- 正常情况下扣除已执行步数并保留余数；
- 超出 maxStepsPerFrame 时清空积压；
- reset 清空累计时间；
- 对 600 次 1000/60 ms 固定步推进逐次比较。

CI 使用 Node 生成本轮向量，再由 Python 直接读取；Python 不调用 Node 参考模型，也不导入正式游戏模块。

## 4. 自动化验证

工作流顺序：
1. Node 26 执行既有参考模型和 JSON validator 单测。
2. Node 26 从当前源码重新生成 CH01 五组向量与 manifest。
3. Python 3.12 执行独立模型单测。
4. Python 对 CASE-03、CASE-04 独立重放，并与 JSON expected 比较。
5. Node validator 再执行 manifest、SHA-256、元数据及 JavaScript 参考重放检查。

Python 测试使用标准库 unittest，不引入第三方依赖。

## 5. 通过标准与限制

通过标准：
- Python RNG 序列、中间 state、最终 state 和 seed 拒绝结果与 CASE-03 expected 完全一致。
- Python scheduler 的部分累积、积压丢弃、reset 及 600 次固定步 trace 与 CASE-04 expected 完全一致。
- 既有 Node 验证流程仍然通过。

若出现差异，应定位整数溢出、位运算转换、浮点计算顺序或契约字段问题；不得通过放宽比较、硬编码 expected 或跳过字段来制造通过结果。

当前仅覆盖 CASE-03 与 CASE-04。CASE-01、CASE-02、CASE-05 尚无独立 Python 参考实现；其他语言及真实引擎仍未验证。本工作不修改正式游戏代码。
