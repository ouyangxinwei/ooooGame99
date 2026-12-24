# R3.10｜同一存档槽位并发写入与故障恢复模拟实施结果 V0.1

- 对应任务说明：[R3.10 任务说明 V0.1](./current-game-adapter-r310-slot-write-and-recovery-simulation-v0.1.md)
- 实现：`scripts/cross_engine_r310_slot_write_model.py`
- 测试：`tests/cross-engine/test_r310_slot_write_model.py`
- 验证：Cross-Engine Reference Validator [Run #51538784301](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51538784301)
- CH01 行为向量：[Run #51538784230](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51538784230)

## 1. 实施范围

R3.10 新增独立 Python slot-write 模型，不接入正式游戏运行时。模型以 slot、request id、slot sequence、generation、不可变快照、临时记录、校验状态和已提交记录描述保存过程。

保存流程在模型中拆分为：

1. 接受请求并捕获快照。
2. 开始临时数据写入。
3. 完成临时数据写入。
4. 校验临时记录 checksum 和元数据。
5. 按所选策略检查提交资格。
6. 执行一次抽象的内存状态替换。
7. 读取时只接受 checksum 正确的已提交记录。

模型没有调用真实文件 API，也没有创建临时文件或替换磁盘文件。

## 2. 并发策略比较与结论

| 策略 | 模型行为 | 结果 |
|---|---|---|
| FIFO 串行队列 | 同一 slot 的后续请求必须等待前序请求终结后，才能开始临时写入；最终按请求顺序提交 | 语义简单、保护性好，但整个准备过程被串行化 |
| Latest-request-wins | 新请求被接受时，较旧的活动请求立即失去提交资格 | 可避免旧请求成为最终版本，但最新请求失败时不会恢复旧请求；可能放弃本来可提交的旧快照 |
| 并行准备 + 按序提交 | 同一 slot 的多个请求可分别准备临时数据；提交时必须等待所有较早请求提交或进入失败/取消/中断等终态 | 保留准备阶段并行能力，同时防止较旧请求晚到覆盖较新请求 |

**本轮推荐：并行准备 + 按序提交（ORDERED_COMMIT）。**

理由：
- 以 slot sequence 而不是回调完成先后决定最终提交顺序。
- 旧请求不能在新版本之后覆盖 slot。
- 前序请求失败、取消或中断后，后续请求可以继续提交。
- 不像 latest-request-wins 那样，在新请求失败时永久丢弃旧请求。
- 相较严格 FIFO，允许多个请求并行完成快照和临时数据准备；只对最终提交顺序进行仲裁。

这只是引擎无关模拟中的策略建议。真实系统仍需验证目标存储 API 的并发和取消能力，并定义超时/卡死请求如何进入失败终态。

## 3. 故障场景与保护结果

R3.10 新增 21 项测试，覆盖：

- 同一 slot 两次保存的请求顺序与完成顺序交错。
- FIFO 串行写入、ordered commit 并行准备后按序提交。
- latest-request-wins 的旧请求失效，以及新请求失败时不恢复旧请求的风险。
- 快照与调用方后续修改隔离。
- 临时写入开始后中断、写入完成后中断、校验后中断、正式替换前中断。
- 正式替换成功与替换失败。
- 临时数据 checksum 损坏拒绝提交。
- 已提交记录损坏时拒绝 Restore，活动状态保持不变。
- 排队请求取消、失败后重试、旧尝试保持失效。
- generation 变化后旧提交被拒绝。
- 一个 slot 失败不影响另一个 slot。
- 首次保存中断时空 slot 保持不可用。
- 重复提交与非 JSON payload 拒绝。

关键保护结果：
- 只要正式提交没有成功，旧的有效记录仍是 slot 当前版本。
- 临时记录即使已完整或已校验，也不会在恢复时自动升级为正式记录。
- 损坏的临时数据不能覆盖旧有效记录。
- 损坏的正式记录不会被恢复到活动状态。
- 失败、取消、中断和 generation 过期的请求不能继续提交。

## 4. 自动化验证结果

Cross-Engine Reference Validator [Run #51538784301](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51538784301) 成功，工作流各步骤均成功，包括：

- Node 参考模型和 validator 测试。
- CH01 行为向量生成。
- 统一 Python 跨引擎测试 harness。
- CASE-01～CASE-05 Host Stub 回放。
- CASE-01～CASE-05 独立 Python 参考回放。
- manifest、checksum、metadata 和独立 JavaScript replay 校验。

统一 Python harness 日志明确记录：
- Discovered 75 Python cross-engine tests.
- Ran 75 tests.
- 0 failures, 0 errors.

其中本轮 R3.10 测试 21 项全部通过。

CH01 行为向量工作流 [Run #51538784230](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51538784230) 成功。

## 5. 明确未验证事项

本轮结论不能外推为真实持久化保证：

- 未执行真实文件系统读写、临时文件创建、rename/replace 或 fsync。
- 未验证进程被强制终止、操作系统崩溃、断电或磁盘写缓存场景。
- 未验证 Unreal / Unity / Godot 的异步 Save API、线程、生命周期、平台 slot 并发和取消语义。
- 未模拟永久挂起的写入请求、超时仲裁或跨进程同时写同一 slot。
- checksum 仅用于模拟数据完整性检查，不是安全认证机制。
- 未修改正式 `game/save/`、Save V4、迁移规则或游戏状态。

## 6. 下一步判断

R3.10 已覆盖 R3.9 留下的同 slot 写入顺序、临时记录保护和失败恢复模型。当前不建议立即扩张成 R3.11 的更多存储场景。

建议下一步先做一次 R3.0～R3.10 总结审查，整理：
- 已经由源码或自动化模拟验证的行为。
- 仅在模型中成立、尚未经过真实引擎验证的假设。
- 仍然值得保留的风险。
- 是否已具备进入一个最小真实引擎样例（R4）的条件。

真实引擎工程、真实文件系统持久化和设备验证仍需独立安排，不能由本轮 75 项 Python 测试替代。
