# 多 AI / 多会话协作

本目录定义多个 AI、多个会话或人机组合共同完成工作的通用方法。重点不是增加代理数量，而是让每个工作包有明确责任、独立交付物、可控写入边界和可复查的整合结果。

## 方法入口

| 文件 | 内容 |
|---|---|
| [role-and-responsibility-design.md](role-and-responsibility-design.md) | 协调者、执行者、研究者、审核者和集成者的职责边界 |
| [task-dispatch.md](task-dispatch.md) | 工作包定义、依赖分析、派发和交付契约 |
| [parallel-execution.md](parallel-execution.md) | 判断是否值得并行、并行批次和执行节奏 |
| [shared-resource-protection.md](shared-resource-protection.md) | 文件所有权、写入隔离、共享资源和并发保护 |
| [integration-and-conflict-resolution.md](integration-and-conflict-resolution.md) | 结果收集、差异审查、冲突解决和集成验收 |
| [collaboration-handoff.md](collaboration-handoff.md) | 跨代理/会话交接格式和状态同步 |
| [validation-and-metrics.md](validation-and-metrics.md) | 低风险试点设计、对照方法、效率/质量度量和成熟度门槛 |

## 验证与成熟度

- [多 AI 协作验证方案与度量 V0.1](validation-and-metrics.md)：只定义未来试点方法，不构成并行执行授权。
- 当前 MAC-01 与本目录方法仍为草稿；没有并行执行/集成实证和效率数据。
- 试点必须先取得目标项目授权；项目若只允许单一写入者，只能进行只读协作准备并由单一写入者集成。

## 实践案例

- [ENG-06｜多 AI 工作包派发](../examples/engineering-practice-cases-v0.1.md#eng-06多-ai-工作包派发与交付)：来源为项目专用 PREP 派发指南；已核查规则文本，尚未观察并行派发全过程。
- [MAC-01｜多 AI 协作实践案例提炼](../examples/multi-agent-collaboration-case-v0.1.md)：提炼工作包派发、任务边界、单一集成者和证据交付；不是并行开发成功案例。

## 基本原则

1. 先判断任务是否真正独立，再决定是否并行；并行不是目标。
2. 每个工作包必须有唯一责任人、明确输入/输出、修改边界和验收标准。
3. 同一文件或共享资源同一时间只允许一个明确的写入责任方。
4. 优先用独立工作区/分支隔离写入；不具备隔离条件时，采用串行执行。
5. 由单一集成者负责整合；执行者不自行覆盖他人的成果。
6. 每个交付物必须带上变更清单、验证证据、未完成项和风险。
7. 审核、集成和最终批准是不同职责；不能把代理数量当作独立性证明。

## 与项目规则的关系

本目录是跨项目通用方法草稿，不覆盖任何项目自己的分支策略、权限、批准流程或工作区约束。实施前必须读取目标项目的权威协作规范。

例如，ooooGame99 当前生效规范规定只使用 main、同一时间由一个会话负责写入；其项目专用 PREP 指南允许不同执行者独立准备，但同一文件由集成者顺序更新。**因此，本目录的方法不能被理解为已经授权 ooooGame99 并行修改代码或创建分支。**

## 成熟度

当前为草稿。来源核查和方法整理已完成；尚未在独立项目中进行完整的多 AI 并行、集成和冲突处理演练。

## 任务领取与并发控制

- [AI 任务领取与并发控制](task-claim-and-concurrency-control.md)：领取协议、租约、心跳、fencing token、过期恢复、幂等和载体实现比较。
- 领取状态与任务生命周期状态分开管理；指派或标签本身不等于排他锁。
- 当前仅为通用方法草稿，不授权任何项目启动多会话并行写入。
