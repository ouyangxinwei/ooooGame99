# 架构与工程

本主题帮助 AI 在修改前理解现有系统、识别边界与依赖，并优先寻找低风险复用方案。

## 方法入口

- [复用优先原则](reuse-first-principle.md)

后续规划扩展：现有系统审查、架构分析、配置与代码判断、模块边界、接口契约、技术决策记录和影响分析。

## 基本顺序

理解现状 → 检查已有能力 → 评估配置/数据方案 → 比较最小实现方案 → 分析影响和风险 → 记录决策。

不得仅凭局部代码片段推断整个系统架构。需要更多证据时，应先检查相关调用链、数据流和权威文档。

## 任务管理系统架构

- [AI-First 任务管理参考架构](task-management-reference-architecture.md)：权威数据源、逻辑组件、数据流、一致性、权限和渐进实施路线。
- [任务管理载体方案比较](../03-requirement-and-planning/task-management-storage-options.md)：不同存储与工作台方案的能力和代价。

本阶段只定义逻辑架构，不指定数据库、部署方式或 API，也不代表已经批准实施。

## 任务管理数据模型与接口契约

- [AI-First 任务领域数据模型](task-domain-data-model.md)：Task、TaskRelation、Actor、ClaimLease、Decision、AuditEvent、Evidence 等逻辑对象。
- [AI-First 任务管理 API 契约](task-management-api-contract.md)：创建、查询、更新、状态变更、领取、续租、释放、证据、审查和关闭等逻辑操作。
- [任务管理契约一致性检查清单](task-management-contract-conformance.md)：未来评估具体载体/API/工具适配器的设计审查清单，尚未执行。

这些文件只定义平台无关语义，不代表已部署 API 或批准物理数据库 Schema。
