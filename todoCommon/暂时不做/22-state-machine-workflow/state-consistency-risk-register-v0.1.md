# 状态一致性风险登记 V0.1

- 依据：[状态转换覆盖与一致性验证矩阵 V0.1](state-transition-coverage-matrix-v0.1.md)。
- 性质：静态审计风险登记，不代表已发生缺陷。

| ID | 风险/待验证点 | 当前证据 | 影响 | 下一步验证 |
|---|---|---|---|---|
| SM-01 | 普通 flags 与 puzzle 派生 flags 的来源边界需要显式维护 | `completeEvent` 写普通事件结果；`withPuzzleFlags` 根据 puzzle positions 重算派生 flags；save read 会重算 | 若某个 puzzle flag 被其他路径当作普通 flag 写入，可能产生短暂不一致或误导维护者 | 枚举所有 flagId，按普通/派生分类并检索写入点 |
| SM-02 | world 不仅包含 encounter，还可能包含 perception/waterway 等运行时信息 | encounter 生命周期集中在 combat；step 中存在 perception 更新和 reveal waterways | 未梳理完整 world 子域时，不能确认重置、区域切换和恢复时的清理完整性 | 列出 world 所有属性、writer、reader、失效时机 |
| SM-03 | autopilot 有多个规划分支，字段间关系较多 | autopilot planner 返回多个 phase/waypoint/wait/stuck 状态；save validator 校验部分组合 | 某个新增分支可能产生不满足 validator 或不能继续推进的组合 | 建立字段级转换表并映射每个分支的测试 |
| SM-04 | 静态测试定位不等于测试执行结果 | 已定位多个具体 test title/assertion 方向，但本轮未运行命令 | 可能存在当前环境/最新 main 下测试失败或测试漂移 | 在受控环境执行 npm test、npm run check、npm run links，并保存日志/CI run |
| SM-05 | 章节数据中的 flagId、stage、objective 与代码规则之间缺少本轮完整映射 | validator 有 story consistency 检查；本轮未穷尽所有章节数据 | 数据定义变更可能造成未覆盖的合法/非法状态 | 将数据定义、validator、转换 writer 和测试建立逐 ID 对照 |
| SM-06 | session save 与 local storage save 的差异容易被误读 | Controller 支持本地写入失败时保留 session-only save | 刷新/重启后可恢复内容可能不同于当前会话状态 | 在用户可见文档中明确两种保存边界，并保留写失败测试 |
| SM-07 | 代码级“唯一写入模块”结论尚未通过 AST/全仓赋值搜索证明 | 当前通过关键模块静态阅读识别主要写入路径 | 间接对象展开、别名传递或测试辅助代码可能遗漏 | 本地 ripgrep/AST 搜索所有状态字段赋值，再对命中逐项分类 |

## 当前风险判断

- 已有较强防护：存档故事一致性、puzzle flags 重算、遭遇 world 不可存档、失败恢复延迟、自动驾驶 stuck 检测。
- 当前主要缺口是审计可追踪性和字段级测试映射，而不是已证实存在需要替换架构的状态管理缺陷。
- 不建议现在引入统一状态机框架。优先补齐 SM-01、SM-02、SM-03 的字段清单，再根据执行验证结果决定是否需要最小修正。
- 本登记不授权修改运行逻辑或测试；发现问题后应先提交证据和最小修复建议。
