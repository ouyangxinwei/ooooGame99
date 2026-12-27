# R2.2｜CH01 行为向量生成器与 Node 26 自动验证 V0.1

- 日期：2026-12-24
- 前置文档：[R2.1｜CH01 测试数据基线与行为向量生成规格 V0.1](../02-behavior-contracts/current-game-contract-r21-ch01-profile-v0.1.md)
- 目标：把 CASE-01～CASE-05 的 expected 数据生成工作交给当前游戏真实 Node 实现执行
- 正式游戏代码：未修改
- 生成结果：以 GitHub Actions artifact 为准；本文件提交时不预先宣称生成成功

## 1. 实现内容

### 1.1 只读生成器

新增 `scripts/generate-cross-engine-vectors.mjs`。

生成器直接导入现有模块和 fixture：
- `tests/fixtures/game-data.js`：当前正式游戏数据构建入口。
- `game/rules/state.js`、`game/rules/intents.js`、`game/rules/step.js)：规则状态与 Intent 执行。
- `game/core/rng.js)：固定 seed 随机序列。
- `game/app/step-scheduler.js` 与 `game/rules/constants.js`：调度器与真实固定步长。
- `game/save/save-codec.js`、`game/save/save-errors.js)：存档迁移、序列化、恢复和拒绝路径。
- `tests/fixtures/saves/v1-ch01-cp02.json`、`v2-ch01-cp02.json`：历史存档输入。

生成器只在以下位置写文件：

```text
todoCommon/优先做/26-cross-engine-development/vectors/
  CH01-BASELINE-2026-12-24/
    manifest.json
    CASE-01.json
    CASE-02.json
    CASE-03.json
    CASE-04.json
    CASE-05.json
```

它不写入 `game/`、`data/`、`tests/` 或正式存档。对象 key 在输出时按字典序规范化，数组顺序保留；非有限数值和不支持的运行时值会直接报错，不会静默变成 JSON null。

### 1.2 五组向量覆盖

| Case | 生成内容 |
|---|---|
| CASE-01 | 单 MOVE 与双 MOVE 有序执行；输入状态前后快照、结果状态和事件 |
| CASE-02 | 首次进入区域事件及第二步不重复触发 |
| CASE-03 | seed 42 的 20 次 RNG 中间状态、seed 7 的一次输出、非整数 seed 拒绝 |
| CASE-04 | 累积时间、超限丢弃、reset，以及真实 `STEP_MS` 连续 600 步 |
| CASE-05 | V1/V2 fixture 迁移、当前版本序列化往返、对象独立性、非法 RNG 存档拒绝码 |

每个 case 都记录 profile、source commit、Node 版本、生成器标识和断言说明。manifest 记录五个 JSON 文件的 SHA-256。

## 2. Node 26 自动验证

新增工作流：

`.github/workflows/cross-engine-ch01-vectors-node26.yml`

触发条件：
- main 推送或 Pull Request 修改生成器、游戏规则/数据、相关测试、profile 文档或工作流本身。
- 也可在 GitHub Actions 页面手动执行。

执行步骤：
1. 检出当前仓库。
2. 使用 `package.json` 的 `engines.node` 设置 Node 26。
3. 执行 CASE-01～CASE-05 对应的五个现有测试文件。
4. 执行生成器。
5. 将五个 JSON 和 manifest 上传为 Actions artifact，保留 30 天。

此工作流不安装第三方依赖、不提交生成文件、不部署游戏、不启动 Unreal / Unity / Godot。

## 3. 运行与验收状态

- [x] 生成器已加入仓库。
- [x] 输出目录在写入前创建。
- [x] Node 26 专项工作流已加入仓库。
- [x] GitHub Actions 执行成功（Run #6，commit `c26651a7afe3b9a24ae786386d2eda5558fa3c19`）。
- [x] 五个基准测试文件全部通过（71 tests，0 fail）。
- [x] 五个 JSON 和 manifest 已成功上传为 Actions artifact。
- [x] 人工抽查五组行为结果，六个 JSON 均可解析，manifest 中五个 SHA-256 全部匹配。

真实向量生成已通过本轮 Actions 和 artifact 抽查。上述证据只证明当前 CH01 profile 的五组基准向量已生成并通过所列检查，不代表已建立跨语言独立参考验证器，也不代表真实引擎兼容性。

## 4. 本轮真实执行证据

- GitHub Actions：[Cross-Engine CH01 Behavior Vectors - Node 26 / Run #6](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51493011365)
- 执行 commit：`c26651a7afe3b9a24ae786386d2eda5558fa3c19`
- Node：`v26.15.0`
- 现有基准测试：71 passed，0 failed。
- 向量生成：CASE-01～CASE-05 全部生成；manifest 共记录 5 个 case 文件。
- artifact：[下载 CH01 行为向量 ZIP](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51493011365/artifacts/17730293754)
- artifact ID：`17730293754`；大小：8,528 bytes；有效期至 2027-01-23 02:37 UTC（GitHub Actions artifact 保留期 30 天）。
- artifact ZIP SHA-256：`91b89dedf969ea59e1d3447ba9ef1c7ba854acfa2449a6d32b36d7c19256ebd6`。

抽查结果：
- CASE-01：单步和双 Intent 用例的输入状态前后快照一致；玩家 X 坐标从 60 分别推进到 61.5 和 63。
- CASE-02：首次事件顺序为 `area.entered → event.completed`，第二步事件数组为空。
- CASE-03：seed 42 的 20 个输出全部落在 `[0, 1)`。
- CASE-04：600 次真实固定步长 advance 全部返回 1 step 且未丢弃。
- CASE-05：V1/V2 的 `migratedFrom` 分别为 1/2；当前版本往返的 `migratedFrom` 为 null；非法 RNG state 被拒绝，错误码为 `save.rng_invalid`。
- 六个 JSON 文件全部解析成功，manifest 内每个 case 的 SHA-256 与实际文件内容一致。

注意：向量当前作为 Actions artifact 保存，尚未作为六个独立文件提交到 Git 跟踪目录；artifact 有期限。后续若将它们作为长期契约基线使用，应在独立复核后纳入版本控制。


### 4.2 全量项目测试的独立结果

本轮生成器新增到 `scripts/` 后，仓库原有的全量 Node 26 测试工作流也被触发。该工作流 [Run #92](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51492732533) 结果为 **821 tests：820 passed、1 failed**。失败项是既有文档链接检查（`tests/data/tools.test.js`），报告两条断链：
- `production/05-assets-and-tools/image-generation-batch-plan-v0.1.md` → `../../../game/asset/README.md`
- `todoCommon/27-game-common/README.md` → `./step-scheduler-audit-g0.md`

这两条断链与本次跨引擎向量生成器无关，本轮没有修改这些文档或测试。跨引擎专项工作流中的 5 个基准测试文件仍为 **71 passed、0 failed**。因此本轮结论是：R2.2 专项测试和向量生成通过；全量项目测试仍有上述 1 项独立失败，不能表述为全仓测试全部通过。

## 5. 下一步

工作流成功后，下载 artifact，检查五组 JSON 的字段、事件顺序、RNG 中间值、600 步 scheduler trace、存档迁移结果和 manifest 校验和。之后再建立独立只读参考验证器：它只读取向量、按契约比较实际输出，并输出精确 JSON path 差异，不调用或修改正式游戏逻辑。
