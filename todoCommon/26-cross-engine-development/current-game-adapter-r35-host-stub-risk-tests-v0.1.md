# R3.5｜Host Stub 风险场景自动化模拟 V0.1

- 基线：R3.4 五项风险契约。
- 本轮范围：将 R34-01～R34-07 的引擎无关行为转为 Python 可执行模拟与单测。
- 结果边界：测试的是独立 Python 风险宿主模型，不是 Unreal Engine，也不修改正式游戏规则。

## 1. 实现

新增 `scripts/cross_engine_r35_risk_model.py`，提供：

- 多来源输入仲裁：方向分量求和并 clamp 到 [-1, 1]；相反方向抵消，同向不叠加速度。
- One-shot action 在一个逻辑步快照中去重，并按固定动作优先级及 sequence 排序。
- 输入来源断连时，只清理该来源 held 状态。
- 规则步使用候选状态副本；失败不提交候选状态/事件，Host 进入 FAILED。
- 多步执行中途失败时保留前序成功提交，停止后续步骤并使 generation 失效。
- 表现订阅者按注册顺序隔离；单个失败不阻止后续订阅者。
- 表现失败只记录诊断，不触发规则重试或 Host FAILED。

新增 `tests/cross-engine/test_r35_risk_model.py`，覆盖 R34-01～R34-07，每项一个专项测试。

## 2. 测试映射

| ID | 模拟场景 | 主要断言 |
|---|---|---|
| R34-01 | 多设备方向合并与 one-shot 去重 | 反向抵消、同向 clamp、动作去重 |
| R34-02 | 步内输入采样边界 | 新输入只在下一步消费 |
| R34-03 | 设备断连 | 只清除断连来源 held 状态 |
| R34-04 | 单步规则失败 | 候选状态不提交，Host FAILED |
| R34-05 | 多步中途失败 | 前序成功保留、失败步不提交、后续停止 |
| R34-06 | 表现订阅者隔离 | 一个订阅者失败不阻止其他订阅者 |
| R34-07 | 表现失败不重试 | Rule step 只调用一次，Host 保持 RUNNING |

## 3. 限制

- 输入模型当前只实现 move、interact、confirm、cancel；新增动作须显式定义优先级与输入种类。
- 设备 key-repeat 的按下沿/释放沿过滤仍由未来设备 Adapter 负责。
- 本模型以候选状态副本模拟原子提交；无法回滚规则核心以外的任意外部副作用。
- 事件失败隔离以订阅者为单位；订阅者内部事件处理策略不在本轮定义。
- 未实现 World/Actor/Delegate 生命周期、会话策略或 MappingProfile 坐标转换。
- 未创建/运行 Unreal 工程，未运行 Editor、UBT、C++ 编译或 Automation Test。

## 4. 验收与下一步

现有跨引擎专项工作流会通过 unittest discovery 自动发现新增 Python 测试，并继续执行 CASE-01～CASE-05 向量回放与校验。是否通过以本次提交后的 Actions 结果为准。

建议 R3.6 补齐 R34-08～R34-10 的引擎无关模拟：World transition 状态机/单一 Advance owner、会话保留或替换策略，以及 MappingProfile 结构校验和往返转换。
