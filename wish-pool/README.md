# 许愿池（Wish Pool）

- 用途：持续收集尚未批准、尚未排期的想法与灵感。
- 维护规则：[许愿池收集、整理与转化流程 V0.1](workflow-v0.1.md)。
- 当前记录：2 条。
- 下一个可用编号：**WP-0003**。

## 使用边界

本文件是唯一正式许愿池记录。记录不等于设计批准、开发承诺或 Work Order。当前实际制作范围仍以[第一章当前唯一重点制作规则](../production/00-governance/chapter-1-first-priority-policy-v0.1.md)为准。

## 想法记录

### WP-0001｜工作量统计工具：处理 Esc 中断、重新打开会话，减少手动操作

- 日期：2026-12-20
- 分类：开发工具 / 制作管理（Claude Code 工作量统计工具）
- 来源：制作人在 0036 结束、查看最终工作量报告后提出
- 状态：待整理
- 关联：[工作量统计工具](../tools/claude-workload-tracker/README.md)；[0036 工作量统计试点登记](../production/03-progress-records/0036-workload-tracking-pilot-registration.md)
- 制作人原始表达：
  - “记录token消耗的应用还需要考虑esc 和再开等情况”
  - “现在这个新追加的token统计是每次都制动执行吗？”
- 整理摘要：（集中整理时补充）
- 备注：
  - 提出时的现状（第一版 0.1.0）：Esc 中断后在同一会话继续，消耗仍会计入，但“中断”与“上下文压缩后”的记录形态未专门验证；恢复会话或开新会话续做时，必须每个会话手动执行一次关联，漏做就不计入；工具不自动执行任何步骤，报告只在要求时生成，测试只能人工补录。
  - AI 在对话中提到的可能方向（不是制作人决定）：新会话自动关联、中断有专门记录。

### WP-0002｜经典动作冒险游戏解谜机制研究与多引擎实现积累

- 日期：2026-12-21
- 分类：游戏玩法研究 / 通用机制库 / 多引擎技术积累
- 来源：制作人提出，希望将恶魔城、光之继承者、波斯王子等经典动作冒险游戏中的解谜环节作为研究灵感，并为每个开发阶段积累 Godot、Unity、Unreal Engine 对应的基础实现代码与常见问题。
- 状态：研究中（C01 V0.2 规格已确认；引擎无关参考模型 18 项测试通过，待决定首个引擎适配）
- 关联：[解谜机制研究与多引擎技术积累规划 V0.1](../production/06-engineering/puzzle-mechanics-cross-engine-study-plan-v0.1.md)；[解谜机制研究资料库](../production/06-engineering/puzzle-study/README.md)；当前不创建 Work Order，不启动引擎开发。
- 制作人原始表达（整理转述）：
  - 希望在许愿池中引入一个较大的解谜研究主题，参考恶魔城、光之继承者、波斯王子等游戏的解谜环节。
  - 希望每一个开发阶段都能积累一份对应 Godot、Unity、Unreal（虚幻引擎）的基础代码，以及开发中可能遇到的问题。
- 整理摘要（初步，不代表设计批准）：
  - 研究重点是从经典作品中提炼可迁移的通用解谜设计经验，不复刻第三方作品的具体关卡、地图、角色、剧情、美术、谜题文本或其他可识别表达。
  - 初步机制分类可包括：空间与路径、环境互动、机关联动、道具组合、能力门槛、时间与时机、物理规则、逻辑推理、探索线索及综合谜题。
  - 技术积累按机制建立跨引擎对照：Godot（Node / Scene / Signal / GDScript）、Unity（GameObject / Component / C# / Event）、Unreal Engine（Actor / Component / Blueprint / C++）。具体采用方式以后续验证为准，不预设三引擎实现完全等价。
  - 每份阶段性资料可包含：机制目标与规则、对象关系与状态流程、引擎场景/组件结构、最小代码示例、测试案例、常见问题与排查、三引擎差异及复用边界。
  - 可先以“压力板触发石门”等原创最小案例验证事件触发、碰撞检测、状态切换和多机关组合；是否实施及先做哪种机制，留待集中整理和制作人决定。
  - 研究资料与代码样例应使用原创或明确许可的内容；该愿望记录不改变《沉寂之境》当前第一章优先范围，也不代表已经决定正式采用 Godot、Unity 或 Unreal Engine。
- 备注：
  - 已于 2026-12-21 整理形成研究规划 V0.1，明确机制分类、标准研究卡、跨引擎样例要求、阶段路线、成熟度标记、原创性隔离和启动条件。
  - 已建立 S0 资料：[P01–P10 通用机制目录](../production/06-engineering/puzzle-study/mechanism-catalog-v0.1.md)、[统一研究卡模板](../production/06-engineering/puzzle-study/templates/mechanism-study-card-template-v0.1.md)、[首批候选机制清单](../production/06-engineering/puzzle-study/initial-candidate-mechanisms-v0.1.md)。当前完成的是分类与研究框架，不代表具体机制研究、三引擎代码或实际运行验证已开始。是否进入 S1、启动引擎样例或转为正式游戏设计，仍由制作人分别决定。
  - 制作人已确认推进 S1 的首个候选 C01；已确认[压力板触发石门机制研究卡 V0.2](../production/06-engineering/puzzle-study/mechanisms/C01-pressure-plate-stone-gate-study-card-v0.2.md)。另建立[引擎无关可执行参考模型](../production/06-engineering/puzzle-study/C01-executable-reference-harness-v0.1.md)，T01–T18 在 Node.js v22.16.0 下 18/18 通过；Node.js 26 基线、真实引擎碰撞/场景行为和人工试玩仍未验证。该样例不属于正式游戏代码，不代表选择正式引擎，也不授权创建三引擎工程、正式 Design、Work Order 或第一章机关开发。

## 长期主题规划

以下主题分别在独立文件夹中维护。这里仅提供统一入口；各主题的详细规划、调研和后续设计在对应文件夹内逐步扩展。

- [01｜多技术栈与跨技术架构规划](01-multi-tech-stack/README.md)：关注不同前后端技术栈、接口交互、模块复用及系统集成。
- [02｜多语言与国际化规划](02-i18n/README.md)：关注中文、日语、英语等语言支持，以及语言资源与程序逻辑分离。
- [03｜数据库与数据模型规划](03-database-architecture/README.md)：关注数据建模、关系、持久化、存档、迁移及数据库技术适配。

以上均为长期规划主题，不代表已经批准具体技术选型或启动开发。现有 WP 编号记录仍统一维护在本文件中；许愿池收集与转化规则继续见 [workflow-v0.1.md](workflow-v0.1.md)。
