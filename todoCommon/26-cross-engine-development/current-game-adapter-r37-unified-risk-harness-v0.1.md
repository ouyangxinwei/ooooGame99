# R3.7｜统一风险测试入口与模型边界审查 V0.1

## 1. 审查结论

R3.5 与 R3.6 共享 Python 标准库、测试发现机制、CI 环境，以及 generation / lifecycle 等概念；但它们处理的行为域不同：

| 模型 | 主要职责 | 不宜合并的原因 |
|---|---|---|
| R3.5 | 多设备 Intent 仲裁、规则步原子提交、表现订阅者失败隔离 | 关注单个规则 Host 的输入与 step/event 提交语义 |
| R3.6 | World transition、会话保留/替换、MappingProfile | 关注 World 生命周期、会话迁移和坐标变换 |

目前没有足够稳定且非空泛的共同领域接口。强行合并为一个通用 RiskHost 会把不同生命周期、失败语义和状态数据揉在一起，增加耦合。因此保留两套独立模型，不抽象共同父类，也不把坐标映射塞入通用 Host。

## 2. 本轮采用的统一方式

新增 `scripts/run_cross_engine_risk_harness.py`：

- 统一发现并运行 `tests/cross-engine/test_*.py`。
- 覆盖既有 Host Stub、独立 Python 参考模型，以及 R3.5 / R3.6 风险模型测试。
- 输出发现数量、运行数量、失败和错误数量。
- 以 unittest 成功状态作为进程退出码，供 CI 直接判断。

跨引擎专项 workflow 的 Python 单测步骤改为调用该入口。JSON 向量生成、Host Stub 回放、Python 参考模型回放及 JS validator 步骤保持独立，不改变原有验证顺序。

## 3. R3.6 测试缺口修正

审查发现原有 `test_r34_08_transition_order_and_no_advance_during_transition` 虽然定义了一个 transition probe 函数，却没有实际调用它，因此原测试并未验证切换期间的 Advance 拒绝行为。

修正：
- transition 增加可选 `stage_observer` 测试观察钩子。
- 在每个 transition 阶段仍处于 `TRANSITIONING` 时，测试实际调用 Advance，并断言抛出 `TransitionError`。
- 断言所有阶段都执行了观察，且 Advance 计数始终为零。
- 将 `fail_at` 解释为“进入该阶段后、执行阶段动作前失败”。因此在 `attach_new_world` 阶段失败时，旧 World ID 和 owner 保持不变，Host 进入 `FAILED`。

该观察钩子只用于确定性模拟测试，不等同于真实引擎线程锁或并发安全保证。

## 4. 文件变更

- 新增 `scripts/run_cross_engine_risk_harness.py`：统一 Python 测试入口。
- 修改 `scripts/cross_engine_r36_transition_model.py`：加入阶段观察钩子，并调整故障注入边界。
- 修改 `tests/cross-engine/test_r36_transition_model.py`：真实覆盖每个切换阶段的 Advance 拒绝及失败阶段旧 World/owner 保留。
- 修改 `.github/workflows/cross-engine-reference-validator-node26.yml`：统一调用 harness。
- 更新本 README 和跨引擎研究 README。

## 5. 验证边界

- CI 会通过统一入口执行整个 `tests/cross-engine` Python 测试集；最终结果以本次提交触发的 Actions 为准。
- Node 参考模型测试、行为向量生成、Host Stub 回放、Python 参考模型回放、manifest/SHA-256/JS 比较步骤保持原样。
- 没有创建或运行 Unreal 工程，没有执行 Editor、UBT、C++ 编译或 Automation Test。
- 没有修改正式游戏规则、Save V4、游戏资产或主流程。
- 统一的是测试执行入口，不是两个风险模型的运行时架构。

## 6. 后续建议

先等待 R3.7 专项 Actions 成功，再根据真实测试反馈决定是否继续扩展风险场景。当前不建议建立更大的通用模拟框架；真实 Unreal 抽样验证仍需单独阶段和明确环境证据。
