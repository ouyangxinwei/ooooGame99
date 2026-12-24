# 状态管理最小修正决策 V0.1

- 依据：[状态管理完整性审计 V0.1](state-management-completeness-audit-v0.1.md)
- 性质：基于当前可读取源码与测试证据的维护决策建议；不授权实施代码修改。

## 决策总表

| ID | 事项 | 当前决策 | 理由 / 下一步 |
|---|---|---|---|
| DEC-01 | 引入统一状态机框架 | **不做** | 现有规则模块已分别拥有状态转换，存档 validator 有一致性约束；未发现需要替换架构的证据。 |
| DEC-02 | 新建 Flag Manager | **不做** | 普通 flags 与 puzzle 派生 flags 已有不同来源和校验；先补全量 ID 交叉表。 |
| DEC-03 | Flag ID 全量交叉表 | **补审计，不改运行逻辑** | GitHub 代码搜索本轮无有效结果，缺本地 rg/AST；不能据此判断多 writer 或悬空 ID 不存在。 |
| DEC-04 | World manager / 生命周期重构 | **不做** | encounter 与 perception 生命周期已有各自规则与测试；完整性缺口主要是全仓子域盘点证据不足。 |
| DEC-05 | World 属性全量清单 | **补审计** | 需要本地全仓搜索所有创建、赋值、删除、读取和序列化点，确认是否只有已知两个子域。 |
| DEC-06 | Autopilot ARRIVED | **暂缓代码修正，优先确认 writer** | 常量声明并在规划入口短路，但本轮已读生产路径未见生产分支。先全仓搜索生产赋值与引用；若确无 writer，再决定移除死状态还是补充明确的到达语义。 |
| DEC-07 | Autopilot stallSteps / waitSteps | **暂不改字段设计；补充机械化映射** | walk/combat 共用 stallSteps 有不同的局部计数规则；nextStep 会清零，当前测试覆盖部分行为。先列出所有写入/清零点与边界测试。 |
| DEC-08 | 状态转换测试 | **补测试映射；是否新增测试待证据确认** | 关键行为已有具体断言；ARRIVED、字段级边界仍缺测试证据。不能把测试定位等同于执行通过。 |
| DEC-09 | 执行测试与 CI 证据 | **待在受控环境执行** | 本轮仅通过 GitHub 读取文件，未运行 npm test / check / links，也未触发 Actions。 |

## 建议的最小后续顺序

1. 在有仓库 checkout 的环境执行全仓 `rg` / AST 搜索，输出 Flag、World、Autopilot 三张写入点清单。
2. 优先确认 ARRIVED 的所有引用与生产赋值；若没有 writer，再提交一项窄范围清理提案。
3. 对确认缺少断言的状态转换补充针对性测试，不先改生产代码。
4. 执行现有测试与静态检查，保留 commit SHA、命令、退出码和 CI 结果。
5. 只有在测试或运行证据确认真实缺陷后，才提出最小代码修正，并由制作人另行批准。

## 本阶段明确不做

- 不引入 XState 或其他状态机依赖。
- 不合并 story flags 与 puzzle-derived flags。
- 不将 encounter/perception 强行统一为同一生命周期管理器。
- 不重写 Autopilot 状态结构。
- 不修改任何游戏逻辑、数据或测试文件。
