# R2.3｜独立只读 JSON 行为向量验证器 V0.1

- 日期：2026-12-24
- 前置：[R2.2｜CH01 行为向量生成器与 Node 26 自动验证 V0.1](../02-behavior-contracts/current-game-contract-r22-vector-generator-v0.1.md)
- 实现：`scripts/validate-cross-engine-vectors.mjs`
- 测试：`tests/cross-engine/reference-validator.test.mjs`
- 工作流：`.github/workflows/cross-engine-reference-validator-node26.yml`
- 正式游戏代码：未修改

## 1. 本阶段边界

R2.3 建立的是独立的 JSON 基线完整性检查与输出比较器。它不导入 `game/**`，不调用 `stepGame`、RNG、scheduler 或 save codec，也不修改向量和正式游戏代码。

因此它可以独立验证：
- manifest 声明的向量文件是否存在、SHA-256 是否一致；
- 向量版本、profile、caseId 等元数据是否一致；
- 外部重放结果是否与向量的 `expected` payload 相同；
- 差异是否能定位到精确 JSON path。

它本身**不是**第二套游戏规则实现，不能单独证明跨语言重放正确。真正的独立行为重放需要后续以契约为依据实现引擎无关参考模型，再将其输出交给本验证器比较。

## 2. CLI

仅校验基线完整性：

```sh
node scripts/validate-cross-engine-vectors.mjs \
  --vectors-dir todoCommon/优先做/26-cross-engine-development/vectors/CH01-BASELINE-2026-12-24
```

比较外部实现输出：

```sh
node scripts/validate-cross-engine-vectors.mjs \
  --vectors-dir <golden-vectors-dir> \
  --actual-dir <replay-output-dir>
```

`actual-dir` 中每个 `CASE-NN.json` 存放该用例的重放结果 payload，应对应 golden vector 的 `expected` 字段，而不是复制完整向量 envelope。

比较规则：
- 对象 key 顺序不敏感；
- 数组顺序敏感；
- 缺失字段、多余字段、类型、值和数组长度均报告；
- 差异以 `$` 开头的 JSON path 标识；
- 校验失败返回非零退出码。

## 3. 测试覆盖

- manifest 与 SHA-256 正确时通过；
- 对象 key 顺序变化不造成误报；
- 数组顺序和值变化产生精确路径差异；
- 文件被修改但 manifest 未更新时拒绝。

## 4. 自动化

新增 Node 26 GitHub Actions 工作流，依次运行验证器单元测试、调用现有生成器生成 CH01 基线，再对生成结果执行独立完整性校验。生成的向量仍作为工作流临时产物，不提交到游戏正式目录。

## 5. 验收限制与后续

本阶段通过后只能声明“独立 JSON 完整性与结构比较工具已建立”。不能声明已完成跨语言规则重放或 Unreal / Unity / Godot 兼容性验证。

下一阶段建议 R2.4：定义引擎无关的最小参考模型，先针对 CASE-03 RNG 和 CASE-04 scheduler 实现独立重放；这两组语义边界较窄，适合先验证跨语言整数溢出、浮点数和固定步调度规则。
