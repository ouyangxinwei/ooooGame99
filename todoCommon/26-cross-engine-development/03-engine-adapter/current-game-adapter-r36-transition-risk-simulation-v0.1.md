# R3.6｜World Transition 与坐标映射风险模拟 V0.1

- 基线：R3.4 风险契约 R34-08～R34-10。
- 范围：引擎无关 Python 模拟，补齐 World transition、会话保留/替换和 MappingProfile。
- 性质：桌面风险模拟，不是 Unreal Engine 实现或真实 World 生命周期验证。

## 1. 新增模型

新增 `scripts/cross_engine_r36_transition_model.py`：

- `WorldTransitionHost`：模拟 ACTIVE / TRANSITIONING / FAILED 生命周期、World ID、唯一 Advance owner、generation 和调度器累积器。
- transition 阶段固定为：暂停旧 World → 旧 generation 失效 → 解绑旧 World → 绑定新 World → 应用会话策略 → 清空 scheduler accumulator → 恢复新 World。
- transition 期间 Advance 被拒绝；切换完成后仅新 owner 可以推进。
- 异步回调携带 generation token；旧 token、非 ACTIVE 状态下的回调会被拒绝。
- `PRESERVE_SESSION` 保留 GameState / RNG / checkpoint 投影；`REPLACE_SESSION` 使用深拷贝的新会话，防止调用方后续修改反向污染 Host。
- 两种策略都会清空 scheduler accumulator，避免旧 World 的时间余量泄漏到新 World。
- 任一阶段失败后 Host 进入 FAILED，不自动恢复旧 World、不自动重试；恢复/回滚策略留待真实宿主需求明确后再设计。

## 2. MappingProfile

Profile V0.1 固定字段：

| 字段 | 约束 |
|---|---|
| `origin` | 目标坐标系三维原点偏移，有限数值 [x,y,z] |
| `x_axis` | 逻辑 X 映射到目标 x/y/z 之一 |
| `y_axis` | 逻辑 Y 映射到目标 x/y/z 之一，且不得与 x_axis 相同 |
| `scale` | [sx, sy]，均为有限正数 |
| `invert_y` | 是否反转逻辑 Y 方向，必须为 boolean |

转换函数：
- `map_logical_to_target(profile, (x,y))`：逻辑二维坐标映射到目标三维坐标。
- `map_target_to_logical(profile, (x,y,z))`：逆向还原逻辑坐标。
- 未知字段、缺字段、轴冲突、非法轴、零/负/非有限 scale、非有限 origin/point 均拒绝。

该 Profile 是显式坐标适配配置，不假定 Unreal 的世界轴、厘米比例或项目坐标约定；真实工程仍须选定并记录 profile。

## 3. 自动化场景

新增 `tests/cross-engine/test_r36_transition_model.py`，覆盖：

| 测试 | 风险场景 | 断言 |
|---|---|---|
| R34-08 | World 切换、旧回调迟到、Advance owner 变化 | generation 失效、旧 owner 拒绝、新 owner 唯一推进 |
| R34-08 | 切换阶段顺序与期间禁止 Advance | 阶段序列固定，TRANSITIONING 时不可推进 |
| R34-09 | PRESERVE_SESSION | GameState/RNG/checkpoint 保留，accumulator 清零 |
| R34-09 | REPLACE_SESSION | 新会话替换且隔离外部可变对象，accumulator 清零 |
| R34-09 | 切换中途失败 | Host 进入 FAILED，不继续推进 |
| R34-10 | 坐标映射和逆变换 | 支持轴映射、Y 反转、scale/origin，往返一致 |
| R34-10 | 非法 Profile | 拒绝缺失/额外字段、重复轴、非法轴、零 scale、NaN/Infinity |
| R34-10 | 非有限坐标输入 | 拒绝 NaN/Infinity |

## 4. 测试与边界

- 本轮新增 8 项 Python unittest；由既有跨引擎专项 workflow 的 unittest discovery 自动发现。
- 本模型是独立风险模拟，不修改 R3.5 模型、原始 Host Stub、正式游戏规则、存档或资产。
- R3.6 仅模拟单一 Advance owner 和 generation 门闩；没有真实线程锁、引擎异步任务、World/Actor/Delegate 对象或资源卸载。
- transition 失败采用 fail-closed：停在 FAILED。没有实现自动回滚，因为回滚是否安全取决于真实资源和引擎生命周期。
- MappingProfile 的三维目标轴仅用于表达坐标映射，不宣称与 Unreal 默认坐标或单位直接一致。
- 未创建/运行 Unreal 工程，未运行 Editor、UBT、C++ 编译或 Automation Test；未做真实物理/渲染验证。

## 5. 下一步

R3.6 完成后，建议先评估 R3.5 与 R3.6 的共同接口和重复逻辑，再决定是否建立统一 Host Risk Harness。不要为了统一而提前引入大型框架；真实 Unreal 验证仍作为独立阶段。
