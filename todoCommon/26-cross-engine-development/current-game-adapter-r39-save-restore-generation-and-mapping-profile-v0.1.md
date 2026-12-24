# R3.9｜Save/Restore 异步 generation 与完整 MappingProfile 模拟 V0.1

- 基线：R3.1 Host Stub、R3.6 MappingProfile 原型、R3.8 覆盖矩阵与剩余风险清单。
- 目标：在不修改正式游戏存档代码、不启动 Unreal 的前提下，模拟异步保存/恢复竞态，并将坐标映射配置扩展为可校准的版本化 Profile。
- 运行方式：Python 3.12 标准库；由现有 `scripts/run_cross_engine_risk_harness.py` 自动发现测试。

## 1. 审查依据与边界

当前正式游戏存档流程位于 `game/save/save-codec.js`、`save-migrations.js`、`save-validation.js`：
- 存档读取走 parse → migrate → validate → 返回独立 GameState；在状态替换前完成外部存档校验。
- 当前 schema 为 V4，迁移链 V1→V2→V3→V4。
- Save V4 是闭合结构，检查 checkpoint、位置、故事状态、自动驾驶状态与 RNG；world encounter partition 必须为空。
- R3.9 不修改这些正式文件，也不把 Python 测试冒充正式 JS save 测试。

Unreal 官方文档说明 AsyncSaveGameToSlot / AsyncLoadGameFromSlot 使用完成委托；异步加载平台读取可在 worker thread 执行，序列化/对象创建与完成委托在 Game Thread 处理。实际 payload 与 UObject/委托线程约束仍必须在 UE 工程验证：
- [Saving and Loading Your Game in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/saving-and-loading-your-game-in-unreal-engine)
- [UGameplayStatics::AsyncLoadGameFromSlot](https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Runtime/Engine/UGameplayStatics/AsyncLoadGameFromSlot)

## 2. 异步 Save/Restore 模型

新增 `scripts/cross_engine_r39_save_restore_model.py`：
- Save 请求捕获 state 深拷贝快照，后续活动状态变化不改变该快照。
- Save 完成回调携带 request id + generation；状态替换、World generation 变化或 shutdown 后，旧完成通知被拒绝。
- Restore 请求携带 request id + generation；多个请求采用 latest-request-wins，旧请求即使后完成也不能覆盖新请求。
- Restore 回调先检查 lifecycle、generation、request id，再验证候选对象；验证成功后一次性提交。
- 成功 Restore 会 generation++，清空 scheduler accumulator、held/one-shot 输入和待派发表现事件，并使所有旧 Restore 回调失效。
- 非法 Restore 不改变活动 state、generation、scheduler 或输入。
- 重复回调、已被替代的请求、World generation 失效后的旧请求和 shutdown 后回调均拒绝。

重要限制：Save completion gate 只决定是否接受完成通知，不会回滚外部存储系统已经写入的文件。多个异步写同一 slot 的持久化顺序、原子替换和损坏恢复仍需单独设计。

## 3. R3.9 MappingProfile V1

新增 `scripts/cross_engine_r39_mapping_profile.py`，采用闭合 schema：
- `schema_version`：配置版本，目前为 1。
- `profile_id`：可追踪配置标识。
- `logical_size`：逻辑画布尺寸；本项目基线示例 960×540。
- `anchor`：`top_left` 或 `center`。
- `target_origin`：目标三维坐标原点。
- `x_axis` / `y_axis`：逻辑两轴映射到目标三维空间的不同轴；剩余轴固定为映射平面。
- `scale`：每逻辑单位对应的目标单位比例，必须有限且为正。
- `target_unit`：目标单位标签；示例使用 cm，但不是对 Unreal 单位/工程设置的实测结论。
- `invert_y`：逻辑 Y 方向是否反转。
- `bounds_policy`：`allow` / `clamp` / `reject`。
- `round_trip_tolerance`：平面校验和校准样例最大轴向误差阈值。
- `calibration_samples`：逻辑点与预期目标坐标的固定校准样例。

映射函数支持逻辑→目标与目标→逻辑正逆变换；对有限输入计算溢出、错误平面、越界 reject、clamp 等行为显式处理。校准器逐个比较样例，输出最大轴向误差与通过状态。

本 Profile 是引擎无关数学契约。实际项目仍需决定 target unit、Actor anchor、world plane、碰撞体/相机偏移及逻辑边界是否一致；不能把示例 cm 直接视为 UE 工程的最终配置。

## 4. 自动化场景

新增 `tests/cross-engine/test_r39_save_restore_model.py` 共 19 项测试，覆盖：
- Save snapshot 与活动状态后续变化隔离；旧 generation 与 shutdown 回调拒绝。
- 多个 Restore 请求乱序完成时最新请求胜出；旧请求被 supersede、World generation 失效及重复回调拒绝。
- 非法候选状态不改变活动状态、generation、scheduler 与输入。
- 成功 Restore 原子提交并清空 scheduler/input。
- MappingProfile 闭合 schema、版本和数值校验。
- top-left / center anchor、正逆映射、边界策略、映射平面校验、校准样例与错误配置识别。

## 5. 仍未覆盖 / 需要真实引擎验证

引擎外可继续模拟：
- 同一 slot 多个异步 Save 写入乱序、写入中断、临时文件与原子替换。
- Restore 请求与手动状态替换、checkpoint 触发、暂停/恢复的组合交错。
- 失败后的 retry / cancel / user confirmation 产品策略。
- 校准样例覆盖全部轴组合、全部边界和项目实际坐标点。

真实 Unreal 工程必须验证：
- AsyncSaveGameToSlot / AsyncLoadGameFromSlot 委托实际生命周期、线程和 UObject 引用有效性。
- World teardown / GameInstanceSubsystem shutdown 与异步委托完成的先后关系。
- 同一 slot 同时读写在目标平台上的行为；官方 API 文档提示某些平台不支持同时读写。
- 实际 World 单位、轴向、Actor anchor、碰撞体与摄像机校准。
- C++ 编译、UBT、Automation Test、Editor 和打包。

## 6. 验收

R3.9 通过条件：
1. 统一 Python harness 发现并运行全部跨引擎测试。
2. R3.9 新增 Save/Restore 与 MappingProfile 测试全部通过。
3. Node 参考模型/JSON validator、CASE-01～CASE-05 Host Stub 回放及 Python 参考模型回放继续通过。
4. manifest / SHA-256 / JS 结构比较继续通过。

本轮只修改独立研究模型、测试、工作流监听路径与文档；不修改 `game/` 正式规则、Save V4、fixtures 或资产，不创建/运行 Unreal 工程。
