# R3.8｜跨引擎模拟覆盖率与剩余风险盘点 V0.1

- 基线：R3.1 Host Stub、R3.5 输入/规则/表现风险模型、R3.6 World transition/MappingProfile、R3.7 统一 Python 测试入口。
- 目标：核对 R34-01～R34-10 的实际测试断言，补足可在引擎外确定性验证的边界，并列出必须留给真实 Unreal 工程的风险。
- 本轮原则：不合并不同职责的模型；不修改正式游戏规则、Save V4、游戏资产或主流程。

## 1. 审查结论

R3.7 的专项 Actions 已完成且成功（[Run #51506801003](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51506801003)）。随后审阅了 R3.1 Host Stub、R3.5/R3.6 模型、对应单测、R3.4 契约及 CI 工作流。

结论：
1. R34-01～R34-10 均已有至少一个模拟测试入口，但“每项有测试”不等于契约所有子条件均已覆盖。
2. R3.5 与 R3.6 的职责不同，继续保持独立；统一测试入口足够，不建立共同父类或更大的通用 RiskHost。
3. 发现 R3.1 Host Stub 的规则步失败路径没有按后续 R3.4 GAP-02 契约使 generation 失效、清理输入与 scheduler。R3.8 已补齐并增加多步中途失败断言。
4. R3.5 输入轴之前接受 NaN/Infinity 及非离散值；R3.8 将模型输入约束收紧为契约规定的有限离散值 {-1,0,1}。
5. R3.6 MappingProfile 之前只验证输入有限，未验证有限输入运算后是否溢出为 Infinity；R3.8 增加结果有限性检查。
6. R3.6 transition 失败采用 fail-closed 而非事务回滚。R3.8 增加逐阶段故障注入测试，明确哪些阶段失败时 World/session/scheduler 已发生部分变化。

## 2. R34-01～R34-10 覆盖矩阵

| 契约 | 现有主要测试 | 本轮补强 | 当前覆盖判断 |
|---|---|---|---|
| R34-01 多设备输入仲裁 | test_r34_01_merge_cancel_and_dedupe | 非有限/非离散轴拒绝；不同 ingest 顺序得到相同 one-shot 顺序 | 核心合并与排序有覆盖；真实设备按下沿、释放沿、键盘 repeat 仍未覆盖 |
| R34-02 步内输入采样边界 | test_r34_02_step_boundary_input_is_deferred | 无 | 有一个确定性场景；尚未覆盖并发设备事件、缓冲区满载和输入取消 |
| R34-03 设备断连 | test_r34_03_disconnect_clears_only_one_source | 无 | 有来源隔离断连场景；重连、重复断连及断连与 one-shot 竞态未覆盖 |
| R34-04 单步规则失败原子性 | test_r34_04_candidate_mutation_is_not_committed_on_failure、Host Stub 失败路径 | R3.1 Host Stub 失败后 generation 失效、输入清理、scheduler reset 的断言 | 模拟层有覆盖；外部副作用不可由状态副本回滚 |
| R34-05 多步中途失败 | test_r34_05_prior_steps_commit_and_later_steps_stop | Host Stub 验证前序提交保留、失败步停止、失败后清理 | 有多步场景；未覆盖真实引擎帧回调重入 |
| R34-06 表现订阅者隔离 | test_r34_06_subscriber_failure_does_not_block_next_subscriber、Host Stub 表现异常测试 | 无 | 有订阅者级隔离；订阅者重入、动态注册/注销和单订阅者多事件失败策略未覆盖 |
| R34-07 表现失败不重试 | test_r34_07_presentation_failure_does_not_retry_rule_step | 无 | 有规则调用次数断言；真实音频/UI/动画资源失败未覆盖 |
| R34-08 World transition | test_r34_08_transition_invalidates_old_callbacks_and_owner、阶段 Advance 拒绝测试 | 每个 TRANSITIONING 阶段均尝试旧 generation 回调并确认拒绝 | 模拟 token/owner/顺序有覆盖；不等同于真实线程同步或 UE 异步任务取消 |
| R34-09 会话保留/替换及失败 | PRESERVE/REPLACE、原有 attach 阶段失败测试 | 对全部 transition 阶段逐一故障注入，锁定 fail-closed 与部分变更边界 | 逻辑阶段有覆盖；没有回滚/恢复策略，也未验证真实 World Ready/资源重建 |
| R34-10 坐标映射 | 正逆变换、非法 Profile、非有限输入测试 | 有限输入运算溢出时拒绝非有限输出 | 当前五字段 Profile 的数学边界有覆盖；完整 R34 坐标配置仍未实现 |

本表是测试断言映射，不是 line/branch coverage 报告。没有运行 coverage.py 或其他覆盖率工具，因此不报告百分比。

## 3. 本轮代码与测试补强

### 3.1 R3.1 Host Stub 失败路径对齐 GAP-02

修改 scripts/cross_engine_host_stub.py：
- 成功逻辑步递增 step_index。
- 失败时记录 failed_step，保留最后成功提交状态。
- Host 进入 FAILED 并增加 generation，使旧异步结果失效。
- reset scheduler accumulator，清空 held 与 one-shot 输入。
- 记录失败步、此前已提交步数和异常信息。

新增 Host Stub 多步失败测试：
- 第一逻辑步成功并提交状态/事件。
- 第二逻辑步失败，第三步不执行。
- 第一逻辑步结果保留，失败步不提交。
- generation 失效、输入和 accumulator 清理、Host FAILED 均被断言。

### 3.2 R3.5 输入仲裁边界

修改 scripts/cross_engine_r35_risk_model.py：
- held movement 轴值必须是有限数值，且只能为 -1、0、1。
- 拒绝 NaN、Infinity 和非离散轴值，避免非法数值污染方向合并。

新增测试：
- 非有限/非离散输入拒绝。
- 相同 one-shot 集合在不同 ingest 顺序下，按 sequence/priority 产生相同输出。

### 3.3 R3.6 transition 与坐标映射边界

修改 tests/cross-engine/test_r36_transition_model.py：
- transition 的每个阶段均检查旧 generation 回调被拒绝。
- 对全部阶段逐一注入失败，记录失败时 World、session、scheduler 的实际状态；明确 transition 是 fail-closed，不保证回滚。
- 检查失败后 Advance 被拒绝。

修改 scripts/cross_engine_r36_transition_model.py：
- 正向和逆向坐标转换均检查最终结果仍为有限数值。
- 对有限输入计算溢出为 Infinity 的情况抛出 ValueError。

## 4. R3.1 / R3.5 / R3.6 之间的一致性

| 维度 | R3.1 Host Stub | R3.5 RiskHost | R3.6 TransitionHost | 判断 |
|---|---|---|---|---|
| 固定步 scheduler / IntentBuffer | 有 | 无 | 仅有 accumulator 投影 | 职责不同，不应强行合并 |
| 规则步候选状态提交 | 有 | 有 | 不负责规则步 | 共同语义；R3.5 专注失败细节 |
| 规则失败 generation 失效 | R3.8 前缺失；本轮已补齐 | 有 | transition 开始时递增 | 原有差异已按 GAP-02 对齐 |
| 规则失败后输入/时间清理 | R3.8 前缺失；本轮已补齐 | 无 scheduler/input port | transition 时重置 accumulator | Host Stub 负责宿主清理，RiskHost 不模拟该层 |
| 表现订阅者隔离 | 有，记录异常字符串 | 有，带 subscriberId 诊断 | 不负责表现派发 | 诊断粒度不同，不是规则语义冲突 |
| World/session transition | 无 | 无 | 有 | R3.6 独立职责 |
| MappingProfile | 无 | 无 | 有 | R3.6 独立职责 |

R3.1 是宿主编排模拟；R3.5 是输入仲裁与规则/表现失败语义模拟；R3.6 是 World 生命周期及坐标转换模拟。它们不应被描述为一套完整、已经集成的游戏运行时。

## 5. 尚未覆盖的关键风险

### 可继续通过引擎外模拟补强
- 输入来源注册/注销、重复断连、重连和 one-shot 竞态。
- 同一订阅者处理多个事件时的失败粒度、订阅者重入与动态解绑。
- HostStub 在 FAILED 后的显式恢复协议，以及恢复是否必须从已验证 checkpoint 开始。
- Save/Restore 验证失败、generation 失效与异步回调交错的组合场景。
- MappingProfile 完整字段、边界角点/中心点、容差与往返误差预算。
- transition 各阶段的重试/显式恢复决策模型；在策略未确定前不自动实现回滚。

### 必须保留给真实 Unreal 工程验证
- UGameInstanceSubsystem / UWorldSubsystem 与实际 World 生命周期回调顺序。
- World teardown、异步加载、Asset/Actor 创建销毁及真实 Ready 条件。
- UE Delegate 解绑、Actor/Component 引用失效、GC 与异步回调线程边界。
- Enhanced Input 多设备事件、按下沿/释放沿、设备热插拔和操作系统 repeat。
- Game Thread/异步线程之间的同步、竞态和取消语义。
- 真实坐标轴、单位、Actor anchor、碰撞体、相机和逻辑边界校准。
- C++ 编译、UBT、Automation Test、Editor 运行、打包和设备性能。

## 6. 明确限制

- R3.8 只修改跨引擎研究模拟脚本与测试，不修改 game/ 正式规则、Save V4、正式资产或主线流程。
- Python 模拟不能证明 Unreal C++ / Blueprint API 正确。
- R3.6 当前 MappingProfile 是五字段的数学映射原型，尚未达到 R34-10 所列完整工程配置（逻辑尺寸、world plane、单位比例、anchor、tolerance、bounds policy 等）。
- transition 故障矩阵验证的是模型当前的 fail-closed 部分状态；没有自动回滚，也不代表真实引擎资源可以安全保留。
- 本轮不报告代码覆盖率百分比；专项测试通过只证明所列测试断言通过。

## 7. 验收与下一步

R3.8 专项验收以本次提交触发的 Cross-Engine Reference Validator Actions 为准，要求：
1. Node 参考模型/validator 测试成功。
2. Python 统一 harness 成功。
3. CASE-01～CASE-05 Host Stub 回放成功。
4. CASE-01～CASE-05 Python 参考模型回放成功。
5. manifest、SHA-256、元数据和 JS 比较成功。

建议下一阶段先补强引擎无关的 Save/Restore 与异步 generation 交错，以及 MappingProfile 完整配置/校准样例；仍不创建三套引擎工程。真实 Unreal 抽样验证需单独确认工程目录、UE 版本与可运行环境后再启动。
