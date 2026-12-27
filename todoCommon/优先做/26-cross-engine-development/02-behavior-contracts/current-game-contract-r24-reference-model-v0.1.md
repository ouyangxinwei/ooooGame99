# R2.4｜CASE-03 RNG 与 CASE-04 Scheduler 独立参考模型 V0.1

- 日期：2026-12-24
- 前置：R2.2 行为向量生成器、R2.3 独立 JSON 比较器
- 参考模型：`scripts/cross-engine-reference-model.mjs`
- 测试：`tests/cross-engine/reference-model.test.mjs`
- 正式游戏代码：未修改

## 1. 目标与独立性

为 CASE-03 和 CASE-04 建立第二份独立实现。参考模型不导入 `game/core/rng.js`、`game/app/step-scheduler.js` 或任何 `game/**` 模块；只读取行为向量中的输入，独立计算结果，再交由 R2.3 JSON 比较器逐字段比较。

## 2. CASE-03 RNG

参考模型按 Mulberry32 行为契约实现：
- seed 以无符号 32-bit 归一化；
- 每步 state 增加 `0x6d2b79f5` 并按 uint32 回绕；
- 混合步骤使用 32-bit 整数乘法语义；
- 输出转换为 `[0,1)) 的 double；
- 输入 RNG state 不修改；
- 非整数 seed 返回契约规定的 TypeError 结果。

## 3. CASE-04 Scheduler

独立实现 scheduler accumulator：
- 只累加有限且大于 0 的 elapsed；
- 使用 `1e-6 ms` epsilon 处理浮点边界；
- 每次计算 due steps 并保留余数；
- 超过 maxStepsPerFrame 时执行上限并清空积压；
- reset 清空 accumulator；
- 验证 600 次 `1000/60 ms` advance 均得到恰好 1 step。

## 4. 执行

```sh
node --test tests/cross-engine/reference-model.test.mjs
node scripts/generate-cross-engine-vectors.mjs
node scripts/validate-cross-engine-vectors.mjs \
  --vectors-dir todoCommon/优先做/26-cross-engine-development/vectors/CH01-BASELINE-2026-12-24 \
  --reference-model
```

Node 26 GitHub Actions 工作流执行参考模型单测、重新生成向量、校验 manifest/checksum，并对 CASE-03/04 进行独立重放比较。

## 5. 完成边界

通过表示 CASE-03 RNG 和 CASE-04 scheduler 的独立 JavaScript 参考实现与当前基准向量一致。它尚不等于跨语言实现或真实 Unreal / Unity / Godot 验证；CASE-01、CASE-02、CASE-05 仍未建立参考模型。RNG 仍需未来用至少一种不同语言独立实现，才能进一步发现 JS 特有的整数语义差异。
