# R3.1｜引擎无关最小 Host Stub V0.1

- 日期：2026-12-24
- 基线：R3.0 三引擎最小宿主适配原型设计
- 实现语言：Python 3.12（标准库）
- 入口：`scripts/cross_engine_host_stub.py`
- 单元测试：`tests/cross-engine/test_host_stub.py`
- 行为向量：`CH01-BASELINE-2026-12-24`，CASE-01～CASE-05
- 本轮边界：只新增研究工具、模拟宿主和专项测试；不修改正式游戏代码、规则、存档 schema 或 fixture。

## 1. 目标与结论

R3.1 把 R3.0 中的宿主职责变成可执行的轻量模拟。它验证宿主层的调度、输入消费、状态提交、表现事件隔离和生命周期边界，并通过已有五组行为向量调用独立 Python 参考模型。

这不是第二套完整游戏实现，也不是 Unreal / Unity / Godot 运行时。规则算法仍由 `scripts/cross_engine_reference_model.py` 中已有的窄范围独立模型负责；Host Stub 负责把这些行为放进共同宿主边界。不会导入 `game/` 正式运行时代码。

## 2. 文件与职责

| 文件 | 职责 |
|---|---|
| `scripts/cross_engine_host_stub.py` | FixedStepScheduler、IntentBuffer、HostStub 生命周期/状态提交/事件派发、向量驱动入口 |
| `tests/cross-engine/test_host_stub.py` | 宿主时序、输入、异常隔离、恢复和销毁边界测试 |
| `scripts/cross_engine_reference_model.py` | 提供 CASE-01～CASE-05 独立参考投影；本轮不复制或改写它 |
| `.github/workflows/cross-engine-reference-validator-node26.yml` | 生成向量后执行 Host Stub 回放步骤 |

## 3. Host Stub 行为

### 3.1 固定步调度

- 默认逻辑步为 `1000 / 60 ms`，每帧最多 5 步。
- `advance(elapsed)` 返回实际步数和 `dropped`。
- 超过上限时执行上限步数、清空积压并记录宿主诊断。
- pause、resume、state replacement、shutdown 均清空 accumulator。
- 非 RUNNING 状态的帧回调不推进逻辑步。

### 3.2 Intent 缓冲

- 一次性 Intent 采用 FIFO，消费一次后清空。
- held Intent 在每个逻辑步持续提供，适用于持续移动。
- 一次性动作与持续状态分开存储。
- pause、resume、replace state、shutdown 清理输入。
- 输入缓冲只接收普通 Intent 数据，不保存引擎事件对象。

本轮只验证单源 Intent 的消费规则，不定义键盘、触屏、手柄之间的优先级和冲突仲裁。

### 3.3 状态与事件提交

每个逻辑步按以下顺序执行：

1. 消费当前逻辑步的有序 Intent。
2. 调用注入的 `step_once(state, intents)`。
3. 将返回的新状态复制并提交为当前权威状态。
4. 保存本步事件序列。
5. 按订阅顺序通知表现订阅者。

表现订阅者异常被记录在 `presentation_errors`，不回滚已经提交的状态，也不重放规则步。规则步自身异常则进入 FAILED 并向调用方抛出。

### 3.4 生命周期与异步失效

- 状态包括 CREATED、RUNNING、PAUSED、FAILED、SHUTDOWN。
- `replace_state` 在验证/复制候选状态后整体替换，增加 generation，清空输入、事件缓存和 scheduler。
- `accept_async_result(generation, apply)` 仅接受 RUNNING 且 generation 匹配的结果。
- `shutdown` 幂等；关闭后不接受新输入、逻辑步或订阅者。

### 3.5 Save / Restore 原子边界

`restore_state(candidate, validator)` 先复制并验证候选状态，验证成功才调用状态替换。验证失败向调用方抛错，当前状态和 generation 保持不变。Stub 不负责平台文件读写，也不重新实现完整 Save V4 codec。

## 4. CASE-01～CASE-05 向量驱动

执行方式：

```bash
python scripts/cross_engine_host_stub.py \
  --vectors-dir todoCommon/优先做/26-cross-engine-development/vectors/CH01-BASELINE-2026-12-24
```

入口读取生成器产生的 manifest 和五组 JSON 输入，调用独立 Python 参考模型，再通过 Host Stub / 对应端口执行宿主边界检查，输出规范化 JSON 回放摘要。

| 用例 | R3.1 覆盖方式 | 明确不覆盖 |
|---|---|---|
| CASE-01 | 使用参考移动投影作为注入的单步 RuleSession 结果；验证宿主只消费一次性 Intent、提交状态 | 不在 Host Stub 中再次实现移动/碰撞算法；不等于完整 stepGame 重放 |
| CASE-02 | 将参考模型的首步/次步结果交给 Host Stub；验证事件派发顺序和无重复派发 | 不重现所有事件副作用、故事逻辑或表现效果 |
| CASE-03 | 通过既有独立 RNG 参考模型验证 seed/序列投影 | 不模拟引擎 RNG API 或随机性能 |
| CASE-04 | 通过 Host Stub Scheduler 对固定 600 步及 backlog/drop 边界进行驱动检查 | 不验证真实引擎帧时间或物理帧 |
| CASE-05 | 通过候选状态验证、非法恢复拒绝和有效状态替换检查宿主原子边界 | 不重写完整 Save V4 codec，不验证平台文件权限/云存档 |

注意：CASE-01/02 的规则结果来自独立参考模型，而不是 Host Stub 自己计算；CASE-03/05 的规则/存档投影也沿用已存在的独立模型。R3.1 证明的是宿主边界和已锁定行为投影可以组合运行，不应宣传成五组规则均由 Host Stub 独立重写。

## 5. 自动化测试

新增 8 项标准库 `unittest`：

1. 单帧可推进 0～5 个逻辑步。
2. 超限积压丢弃、reset 清 accumulator。
3. 一次性动作只消费一次，held movement 持续消费。
4. 表现订阅者异常不回滚状态。
5. pause/resume 清 accumulator 与输入缓存。
6. replace state 增加 generation 并拒绝过期异步结果。
7. shutdown 幂等且拒绝新工作。
8. 非法恢复不替换当前有效状态。

CI 在生成 CH01 向量后运行 Host Stub 向量回放；既有 Python 参考模型、Node validator 与 SHA-256 检查仍然保留，各步骤职责独立。

## 6. 运行与验证边界

通过本轮专项测试最多可以得出：
- Host Stub 的单元测试覆盖上述 8 项宿主行为。
- CASE-01～CASE-05 的向量输入可被宿主回放入口读取，并完成对应的参考模型/端口检查。
- JSON 向量完整性仍由原有 validator 检查。

不能据此得出：
- Unreal C++、Unity C#、Godot GDScript 已编译或运行。
- 三种引擎的生命周期、输入 API、物理、场景树或资源系统已经验证。
- 完整游戏规则已在 Python 中重写，或所有 CASE 均由 Host Stub 独立实现。
- 真实设备、图形性能、构建、打包或发布已验证。

## 7. 下一阶段建议

R3.1 完成后，先审阅 Host Stub 与 R3.0 端口定义是否匹配，再决定是否进入 R3.2。R3.2 应从一个引擎开始做最小适配骨架或伪 Stub，不能仅为“凑齐三引擎”而创建三个完整工程。任何真实引擎代码和正式游戏改动仍需单独界定范围。
