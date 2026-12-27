# 当前游戏开发中的跨引擎预适配研究



## 目录结构

本目录按研究阶段分层，文件名及文档版本保持不变：

```text
26-cross-engine-development/
├── README.md
├── 00-overview/                 # 研究总览与初始基线（R0）
├── 01-current-game-audit/       # 当前游戏代码与架构审计（AUD-01～AUD-10）
├── 02-behavior-contracts/       # 行为契约、向量与跨语言参考模型（R2～R2.7）
├── 03-engine-adapter/           # 引擎宿主适配、风险模拟与测试（R3.0～R3.10）
└── 04-migration-roadmap/        # R4 迁移路线、核心逻辑分析与迁移验收（R4.0～R4.1.4）
```

- 00-overview/：保存 R0 初始审计基线。
- 01-current-game-audit/：集中保存 AUD-01 至 AUD-10 专项审计。
- 02-behavior-contracts/：集中保存 R2 及 R2.1～R2.7 行为契约和参考模型文档。
- 03-engine-adapter/：集中保存 R3.0 及 R3.1～R3.10 宿主适配、风险模拟与测试文档。
- 04-migration-roadmap/：集中保存 R4 总体路线、R4.1 核心逻辑分析及 R4.1.1～R4.1.4 字段、模块、验收矩阵与运行时依赖审计文档。

- 类型：长期规划 / 候选待研究主题
- 当前研究对象：正在开发中的游戏项目（优先以 ooooGame99 为样例）
- 主要引擎范围：Unreal Engine、Unity、Godot
- 当前阶段：R0 / AUD-01～AUD-10 静态审计完成；R2～R2.7 行为契约、CASE-01～CASE-05 行为向量及独立参考模型已建立；R3.0～R3.10 跨引擎宿主映射、风险模拟与自动化测试已完成阶段收敛。R3.10 基线的 Cross-Engine Reference Validator（[Run #37](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51538962631)）和 CH01 Behavior Vectors（[Run #39](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51538962521)）均成功；统一 Python harness 75/75 通过，其中 R3.10 专项 21/21 通过。阶段总结见 [R3.0～R3.10 总结审查与 R4 进入条件](./03-engine-adapter/current-game-adapter-r3-summary-review-r310-v0.1.md)。当前进入 R4 路线设计阶段：只确定跨引擎迁移路线、差异、风险与验收原则；暂不准备实际环境、不创建引擎工程、不启动真实引擎验证。详见 [R4 跨引擎迁移总体路线与风险预演计划](./04-migration-roadmap/current-game-cross-engine-r4-roadmap-and-risk-plan-v0.1.md)。
- 当前限制：现阶段开发设备没有独立显卡，运行完整 3D 引擎编辑器、复杂场景和图形性能测试可能较吃力。因此当前研究不以启动真实引擎或完成图形验证为前提。
- 状态：候选待研究；R0 初步审计报告已提交，但不是完整逐文件审计或真实引擎兼容性测试。本文件不代表已经批准迁移、采用多引擎架构或开始真实引擎开发。

## 1. 为什么建立这个主题

当前游戏仍在持续开发。用户希望在不打断现有开发、不依赖当前设备运行完整引擎的前提下，提前了解现有游戏与 Unreal Engine、Unity、Godot 对接时可能遇到的问题。

当前重点不是马上把游戏迁移到某个引擎，也不是让三个引擎同时运行同一款游戏，而是先通过代码审查、接口设计和模拟代码，回答以下问题：

1. 现有游戏的哪些规则、数据和系统可以独立于当前运行环境？
2. 哪些实现与当前 Web 技术、浏览器 API 或现有框架紧密耦合？
3. 如果未来使用 Unreal、Unity 或 Godot，哪些部分可以复用，哪些部分需要适配或重写？
4. 在暂时无法充分运行真实引擎的情况下，能否用轻量级模拟代码提前暴露接口、数据契约和逻辑层面的问题？

## 2. 当前研究范围

### 2.1 三个主要引擎

| 引擎 | 当前定位 |
|---|---|
| Unreal Engine | 主要研究对象之一；重点关注未来游戏场景、角色、Gameplay 能力及 C++ / Blueprint 侧的适配边界 |
| Unity | 主要研究对象之一；重点关注组件化组织、C# 逻辑、场景与资源组织等适配边界 |
| Godot | 主要研究对象之一；重点关注节点/场景体系、脚本与数据组织等适配边界 |

以上仅表示研究范围，不表示已完成技术比较，也不表示已选定任何一个引擎。

### 2.2 其他引擎

如后续发现其他引擎，只记录名称、版本、值得关注的特性及发现来源。除非制作人重新确认范围，否则不为其他引擎建立适配模拟代码，不纳入本阶段的验证工作。

### 2.3 与现有通用主题的边界

- 01 多技术栈与跨技术架构：讨论一般软件系统、语言和前后端之间的技术协作。
- 13 跨平台与设备兼容性：讨论操作系统、浏览器、设备、屏幕和输入环境的兼容。
- 本主题 26：聚焦当前游戏从现有实现走向 Unreal、Unity、Godot 时的代码耦合、接口契约、模拟适配及未来验证准备。

本主题只维护当前跨引擎预适配研究，不扩展为通用引擎百科或完整多引擎框架。

## 3. 当前阶段：先审计，再写适配模拟代码

### A. 现有游戏代码与设计审计

- 当前初步结果：[当前游戏跨引擎预适配｜R0 初步代码基线审计 V0.1](./00-overview/current-game-audit-r0-v0.1.md)。报告基于当前仓库入口和代表性模块，明确区分初步判断与待核验事项。
- [AUD-01｜game/rules 全量模块依赖边界审计 V0.1](./01-current-game-audit/current-game-audit-aud01-rules-dependency-v0.1.md)：覆盖规则目录 38 个 JS 文件；未发现直接浏览器/渲染/引擎 API 依赖，仍需后续确认传递依赖、运行时假设和跨语言语义。
- [AUD-02｜GameState 与存档可序列化边界审计 V0.1](./01-current-game-audit/current-game-audit-aud02-gamestate-save-v0.1.md)：梳理八个 GameState 分区、schema V4、可持久化字段、运行时排除项及版本迁移规则。
- [AUD-03｜静态数据契约与资源引用审计 V0.1](./01-current-game-audit/current-game-audit-aud03-data-contracts-v0.1.md)：审阅数据模块组织、稳定 ID/引用、区域逻辑与表现混合、图片资源清单、音效数据及相关校验/测试源码；未执行测试或真实引擎验证。
- [AUD-04｜坐标、碰撞、移动与渲染坐标耦合审计 V0.1](./01-current-game-audit/current-game-audit-aud04-coordinate-collision-render-coupling-v0.1.md)：审阅逻辑坐标、矩形碰撞、固定步移动、触发区域、Canvas 缩放与二维遮挡；明确逻辑几何可复用候选及表现/引擎侧适配边界。未执行测试或真实引擎验证。
- [AUD-05｜固定逻辑步进与引擎更新循环映射审计 V0.1](./01-current-game-audit/current-game-audit-aud05-fixed-step-engine-loop-v0.1.md)：审阅 60Hz 规则步、时间累积、每帧补步上限、超限丢步、暂停/恢复及逐步输入消费；未运行测试或真实引擎验证。
- [AUD-06｜Intent 输入意图与设备输入适配审计 V0.1](./01-current-game-audit/current-game-audit-aud06-intent-input-adapters-v0.1.md)：审阅键盘、触屏、手柄、菜单输入、自动驾驶和每逻辑步 Intent 消费；未运行测试或真实设备/引擎验证。
- [AUD-07｜音频、资源、文件存储与视口能力注入隔离审计 V0.1](./01-current-game-audit/current-game-audit-aud07-audio-assets-storage-viewport-v0.1.md)：审阅音频播放、图片资源加载、存档与设置持久化、文件导入导出及视口缩放的环境依赖和注入边界；未运行测试或真实引擎验证。
- [AUD-08｜测试与运行环境依赖边界审计 V0.1](./01-current-game-audit/current-game-audit-aud08-test-runtime-dependencies-v0.1.md)：审阅 80 个测试文件的组织、Node 26 测试入口、CI 环境、文件系统与浏览器替身依赖；未执行测试或真实浏览器/引擎验证。
- [AUD-09｜主流程编排、生命周期与系统边界审计 V0.1](./01-current-game-audit/current-game-audit-aud09-orchestration-lifecycle-boundaries-v0.1.md)：审阅启动组装、会话/控制器、页面帧循环、事件分发、错误路径及资源销毁边界；未执行测试或真实引擎验证。
- [AUD-10｜跨引擎预适配综合结论、优先级与最小行为契约候选 V0.1](./01-current-game-audit/current-game-audit-aud10-cross-engine-readiness-conclusion-v0.1.md)：汇总 AUD-01 至 AUD-09，明确首个最小行为闭环、核心/宿主边界、生命周期验收条件、阶段门槛及真实引擎待验证事项；未运行测试或真实引擎。
- [R2｜最小跨引擎行为契约草案与确定性用例候选 V0.1](./02-behavior-contracts/current-game-contract-r2-v0.1.md)：区分规则行为、宿主调度和持久化三层契约，整理 GameState、Intent、Rule Events、RNG、Scheduler、Save/Restore 的候选语义，并从现有测试/fixture 选出 5 个确定性用例；本轮未生成正式 JSON 向量、未运行测试。
- [R2.1｜CH01 测试数据基线与行为向量生成规格 V0.1](./02-behavior-contracts/current-game-contract-r21-ch01-profile-v0.1.md)：锁定 CH01-BASELINE-2026-12-24 profile、CASE-01～CASE-05 固定输入及输出投影。
- [R2.2｜CH01 行为向量生成器与 Node 26 自动验证 V0.1](./02-behavior-contracts/current-game-contract-r22-vector-generator-v0.1.md)：加入只读生成器和独立 Actions 工作流；Node 26 运行通过（71 passed），五组向量及 manifest 已上传并完成抽查（[Actions Run #6](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51493011365)，[下载 artifact](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51493011365/artifacts/17730293754)）；全量项目测试另有一项既有文档链接检查失败，详见 R2.2 报告。
以当前游戏真实仓库为依据，逐步检查：

- 游戏规则、数值计算、战斗逻辑和状态流转。
- 角色、敌人、技能、道具及相关数据结构。
- 场景、地图、实体、动画、特效和 UI 的组织方式。
- 输入、时间、随机数、存档、资源加载和事件机制。
- 对浏览器、DOM、Canvas、Web API、当前框架或第三方库的直接依赖。
- 自动化测试、模拟运行、日志和构建流程。

审计结果需要明确标记：

- **可复用候选**：规则、数据或算法可能不依赖特定引擎。
- **需要适配**：概念可保留，但需要通过目标引擎 API 或生命周期重新实现。
- **预计重写**：与当前 Web 环境或框架深度绑定，不能直接迁移。
- **尚无法判断**：缺少证据，需要后续样例或真实引擎验证。

不得仅凭文件名、设计描述或推测，就认定某项能力已经实现或能够跨引擎复用。

### B. 引擎适配模拟代码（假代码）

在不启动真实引擎的情况下，选择少量代表性能力，定义最小接口，并为 Unreal、Unity、Godot 分别建立概念性 Stub / Mock 实现。

可考虑的样例包括：

- 角色移动与输入意图。
- 场景切换或关卡状态。
- 游戏事件的发布与接收。
- 配置数据读取。
- 存档数据的序列化与恢复。
- 时间、随机数等外部服务的替代实现。

模拟代码的目标是检查：

1. 接口是否清晰，输入和输出是否明确。
2. 游戏规则是否错误地依赖某个引擎的对象或生命周期。
3. 三种引擎在概念映射上是否存在明显差异。
4. 数据契约、状态转换和边界条件是否能够通过自动化测试。
5. 适配层是否确有价值，还是直接按引擎分别实现更简单。

**模拟代码不等于真实引擎代码。** 它不能证明目标引擎 API 正确、编辑器可运行、场景资源兼容、性能达标或最终能够成功打包。文档和测试报告必须标明模拟范围及未验证事项。

### C. 适配问题与风险记录

将审计和模拟中发现的问题整理为可追踪记录，例如：

- 当前代码依赖浏览器对象，目标引擎没有直接对应物。
- 游戏逻辑与渲染、场景或输入代码混在一起。
- 数据结构可以复用，但资源引用方式不同。
- 异步加载、事件顺序或对象生命周期存在差异。
- 某个抽象接口增加了复杂度，却没有带来实际复用收益。

每个问题应尽量包含：证据位置、问题描述、影响范围、当前判断、建议处理方式和待验证内容。没有证据的内容标记为假设，不写成已确认问题。

## 4. 当前设备条件下的工作边界

### 当前可以优先进行

- 阅读现有仓库代码、设计文档和测试。
- 梳理游戏系统、模块依赖和引擎耦合点。
- 定义引擎无关的数据契约和最小接口。
- 编写语言无关伪代码、接口草案及轻量级模拟实现。
- 为模拟实现编写自动化逻辑测试。
- 比较 Unreal、Unity、Godot 的概念差异并形成问题清单。
- 记录未来需要真实引擎验证的事项。

### 暂不作为当前阶段前提

- 完整运行大型 3D 编辑器和复杂场景。
- 制作高质量材质、灯光、动画和特效。
- 进行真实图形渲染、帧率和 GPU 性能测试。
- 完成真实引擎项目的完整构建、打包和发布。
- 宣称已经完成任何引擎的兼容性认证。

设备条件变化后，可以挑选轻量、低风险的真实引擎样例提前试验；不必机械地等到所有研究完成才启动编辑器。

## 5. 建议的渐进路线

| 阶段 | 工作内容 | 主要产物 | 完成判断 |
|---|---|---|---|
| R0：范围与现状 | 固定三种主要引擎；盘点当前游戏真实实现 | 范围说明、系统清单、证据索引 | 清楚知道审计对象和边界 |
| R1：耦合审计 | 分析代码依赖、数据结构和运行时假设 | 可复用 / 需适配 / 预计重写 / 未知清单 | 关键判断有代码或文档证据 |
| R2：最小接口设计 | 选择一个小能力，定义输入、输出和边界 | [行为契约草案 V0.1](./02-behavior-contracts/current-game-contract-r2-v0.1.md)、5 个确定性用例候选 | 草案已提交；正式 schema 和 JSON 行为向量待生成 |
| R3：三引擎模拟 | 先定义共同宿主端口和三引擎职责映射，再实现轻量 Stub / Mock | [R3.0 适配原型设计](./03-engine-adapter/current-game-adapter-r3-engine-host-design-v0.1.md)、模拟代码、差异记录 | 同一组测试可比较各宿主实现的行为；真实引擎验证另行记录 |
| R4：自动化验证 | 对规则、数据契约和状态边界执行测试 | 测试结果、未覆盖项 | 逻辑层问题可重复验证 |
| R5：真实引擎抽样验证 | 在条件允许时选择一个最小样例，进入真实引擎验证 | 引擎工程样例、构建/运行证据 | 明确区分模拟结论与真实运行结论 |

这是建议路线，不是已批准的开发排期。每个阶段应根据实际发现决定是否继续；不需要为了完成路线而制造额外抽象或工作量。

## 6. 关键维护原则

1. **不打断现有游戏开发**：跨引擎研究以审计和独立小样例为主，不擅自重构主游戏。
2. **先看真实代码**：先确认现状，再讨论未来引擎适配；不把推测写成事实。
3. **先做轻量模拟**：当前阶段不要求真实引擎编辑器或独立显卡成为前置条件。
4. **不建设过度通用框架**：只围绕已发现的耦合问题设计最小接口。
5. **尊重引擎差异**：Unreal、Unity、Godot 不必强行使用相同代码结构。
6. **模拟和真实验证分开**：Stub / Mock 通过，只能说明模拟契约符合测试，不能说明真实引擎适配成功。
7. **复用优先但不强求**：稳定规则和数据优先考虑复用；引擎专属表现层和运行时逻辑允许重写。
8. **结论必须有证据**：记录仓库路径、测试结果、引擎版本和验证环境。
9. **项目决定归项目**：是否迁移、是否采用某引擎、是否调整主游戏架构，均需单独取得制作人批准。

## 7. 当前待研究事项

- [x] 固定 Unreal Engine、Unity、Godot 为当前主要研究范围。
- [x] 完成当前游戏主要模块分区与代表性代码入口的初步盘点（见 R0 审计报告；非逐文件完整审计）。
- [x] 初步识别 Web / 浏览器环境耦合较明显的区域（Canvas、DOM、浏览器服务等；具体依赖仍待逐项核验）。
- [x] 完成 AUD-01：规则目录 38 个 JS 模块的直接依赖边界静态审计（未发现直接浏览器/渲染/引擎 API 依赖；详见专项报告）。
- [x] 完成 AUD-02：GameState 八个分区、存档 schema V4、运行时排除状态及迁移规则的静态审计（未运行测试；详见专项报告）。
- [x] 完成 AUD-03：静态数据契约与资源引用审计（静态审阅已完成；未执行测试、资产导入或真实引擎验证，详见专项报告）。
- [x] 完成 AUD-04：坐标、碰撞、移动与渲染坐标耦合静态审计（未运行测试或真实引擎验证，详见专项报告）。
- [x] 完成 AUD-05：固定逻辑步进与引擎更新循环映射静态审计（未运行测试或真实引擎验证，详见专项报告）。
- [x] 完成 AUD-06：Intent 输入意图与键盘、触屏、手柄、菜单输入及自动驾驶适配边界静态审计（未运行测试、未使用实体设备或真实引擎验证，详见专项报告）。
- [x] 完成 AUD-06 专项报告：[Intent 输入意图与设备输入适配审计 V0.1](./01-current-game-audit/current-game-audit-aud06-intent-input-adapters-v0.1.md)。
- [x] 完成 AUD-07：音频、资源、文件存储与视口能力注入隔离静态审计（未运行测试或真实引擎验证，详见专项报告）。
- [x] 完成 AUD-07 专项报告：[音频、资源、文件存储与视口能力注入隔离审计 V0.1](./01-current-game-audit/current-game-audit-aud07-audio-assets-storage-viewport-v0.1.md)。
- [x] 完成 AUD-08：测试与运行环境依赖边界静态审计（80 个测试文件；未执行测试或真实浏览器/引擎验证，详见专项报告）。
- [x] 完成 AUD-08 专项报告：[测试与运行环境依赖边界审计 V0.1](./01-current-game-audit/current-game-audit-aud08-test-runtime-dependencies-v0.1.md)。
- [x] 完成 AUD-09：主流程编排、生命周期与系统边界静态审计（未运行测试或真实引擎验证，详见专项报告）。
- [x] 完成 AUD-09 专项报告：[主流程编排、生命周期与系统边界审计 V0.1](./01-current-game-audit/current-game-audit-aud09-orchestration-lifecycle-boundaries-v0.1.md)。
- [x] 完成 AUD-10：跨引擎预适配综合结论、优先级与最小行为契约候选（静态审计收尾；未运行测试或真实引擎验证，详见专项报告）。
- [x] 完成 R2 最小跨引擎行为契约草案 V0.1：规则行为、宿主调度、持久化三层边界及规范化比较规则（未冻结正式 schema）。
- [x] 从现有测试与 fixture 中筛选 5 个确定性行为用例候选（尚未生成正式 JSON 向量）。
- [x] 锁定 CH01 test-data profile、CASE-01 至 CASE-05 固定输入和字段投影（见 R2.1；尚未生成向量）。
- [x] 实现 CASE-01 至 CASE-05 只读 JSON 向量生成器和 Node 26 专项工作流（见 R2.2）。
- [x] Node 26 基准测试通过（71 passed，0 failed），五组 JSON 向量生成并完成关键字段及 SHA-256 抽查（artifact 暂存 30 天）。
- [x] 建立独立只读 JSON 向量完整性校验与结构比较器（R2.3）；当前只验证 SHA-256、元数据和外部 replay payload 差异，不实现游戏规则重放。
- [x] 建立 CASE-03 / CASE-04 独立 Python 参考模型（R2.5）；Python 使用标准库复现 uint32 / int32 / Math.imul 语义和 scheduler binary64 累积，并直接比较 Node 生成的 JSON expected。
- [x] 建立 CASE-01 / CASE-02 独立 Python 行为投影复核（R2.6）；覆盖移动碰撞/Intent 顺序与首次区域进入事件，不复制完整游戏引擎。
- [x] 建立 CASE-03 RNG 与 CASE-04 Scheduler 的独立 JavaScript 参考模型（不导入正式 game 模块）；Node 26 Actions 验证待确认。
- [x] 用 Python 标准库独立实现 CASE-03 RNG 与 CASE-04 Scheduler 参考模型，并加入 Node 26 + Python 3.12 跨语言 CI（R2.5；专项 Actions 已通过）。
- [x] 扩展 Python 独立参考模型至 CASE-01（移动 Intent 投影）与 CASE-02（区域进入事件投影），并纳入 Node 26 + Python 3.12 CI（R2.6；专项 Actions 已通过，Run #8）。
- [x] 建立 CASE-05 存档迁移与恢复的 Python 独立结构投影复核（R2.7；Node 26 + Python 3.12 专项 Actions 已通过，Run #15）。
- [x] 扩展 Python 独立参考模型至 CASE-05：V1/V2→V4 结构迁移、当前版本往返投影、独立恢复对象及非法 RNG 状态拒绝（R2.7；Node 26 + Python 3.12 专项 Actions 已通过，Run #15）。
- [x] 完成 R3.0 三引擎最小宿主适配原型设计：共同端口、Unreal / Unity / Godot 映射、生命周期、坐标/物理边界与 CASE-01～CASE-05 验收协议（未创建真实引擎工程）。
- [x] 实现 R3.1 引擎无关最小 Host Stub：固定步调度、Intent 缓冲、状态提交、表现事件隔离、生命周期、异步 generation 与原子恢复；新增 8 项单测及 CASE-01～CASE-05 向量回放（见 [R3.1 Host Stub V0.1](./03-engine-adapter/current-game-adapter-r31-host-stub-v0.1.md)）。R3.1 规则投影复用独立 Python 参考模型，不代表完整规则重写或真实引擎验证。
- [ ] 按设备与工程成本决定是否建立 R3.2 三引擎独立适配骨架。
- [ ] 评估其他目标语言及真实引擎验证。
- [x] 汇总未来需要真实引擎/设备验证的事项（见 AUD-10）；实际验证仍待后续阶段。

以上均为候选待办，尚未代表已完成审计或已批准开发任务。

## 8. 后续文档拓展建议

当某一部分开始有真实内容时，再按需在本目录下建立文档，避免提前创建大量空目录：

- `engine-scope.md`：三种主要引擎的版本与研究范围。
- `current-game-audit.md`：现有游戏代码和架构审计。
- `adapter-contracts.md`：引擎无关接口、数据契约和边界。
- `adapter-prototypes/`：Unreal、Unity、Godot 的模拟代码或示例。
- `compatibility-findings.md`：差异、问题、风险和证据。
- `automated-validation.md`：模拟代码的自动化验证方法。
- `future-engine-validation.md`：未来真实引擎抽样验证计划。

这些是后续可能的组织方式，不要求现在一次性建立。

## 关联主题

- [通用待办库](../README.md)
- [多技术栈与跨技术架构](../01-multi-tech-stack/README.md)
- [跨平台与设备兼容性](../../已完成/13-cross-platform-compatibility/README.md)


## 8. R3.2｜Unreal Engine 单引擎适配骨架设计

- [R3.2｜Unreal Engine 5.6 最小宿主适配骨架设计 V0.1](./03-engine-adapter/current-game-adapter-r32-unreal-host-skeleton-v0.1.md)：本阶段只选择 Unreal，定义建议模块目录、纯 C++ 规则核心、GameInstanceSubsystem 组合根候选、单一固定步宿主、Intent/表现/Save V4 边界，以及未来真实 UE 工程的逐步实施与验收顺序。
- 当前状态：设计文档已完成；没有创建 `.uproject`、可编译 C++、UE 资源或 Unity/Godot 实现。未运行 Unreal Editor、UBT、Automation Test 或打包。R3.2 不代表 Unreal API 或真实引擎兼容性已经验证。
- 下一步门槛：先审阅本设计与实际 UE 5.6 工程条件；只有单独批准后才创建空白 C++ 验证工程。优先验证纯 C++ Core 与 Scheduler，再接入 Subsystem、输入、表现和存档。


## 9. R3.3｜Unreal 适配风险模拟

- [R3.3｜Unreal 适配风险模拟与故障场景推演 V0.1](./03-engine-adapter/current-game-adapter-r33-unreal-risk-simulation-v0.1.md)：基于 R3.1 Host Stub 与 R3.2 Unreal 骨架设计，桌面推演 15 个场景，覆盖帧率/backlog、暂停恢复、输入冲突、World/Actor 生命周期、异步 generation、表现派发失败、规则步中途失败、Save/Restore、双 Tick、物理与坐标映射。
- 主要发现：需要补齐多设备输入仲裁、规则步中途失败语义、表现事件失败策略、坐标映射 profile、World transition 事务顺序五项契约。
- 本轮仅为桌面推演和文档更新；未修改 Host Stub/正式游戏代码，未创建或运行 Unreal 工程，未执行编译或引擎测试。
- 下一步建议：先补齐 P0/P1 契约，再将可在引擎无关层验证的故障场景转成 Host Stub 测试；真实 UE 生命周期与 API 事项留到独立批准的引擎阶段。


## 10. R3.4｜Unreal 适配五项风险契约补齐

- [R3.4｜Unreal 适配五项风险契约补齐 V0.1](./03-engine-adapter/current-game-adapter-r34-unreal-risk-contracts-v0.1.md)：将 R3.3 识别的五项缺口细化为引擎无关契约，覆盖多设备输入仲裁、规则步中途失败、表现事件订阅者失败、坐标映射 profile 结构、World transition 事务顺序。
- 后续候选测试：R34-01～R34-10，覆盖输入合并/去重/断连、单步原子失败、多步失败停止、表现订阅者隔离、World transition、会话策略和坐标转换。
- 本轮仅提交文档；未修改 Host Stub、正式游戏代码、参考模型或测试；未创建/运行 Unreal 工程。坐标具体轴向/比例/锚点以及 World 会话保留/替换由真实项目规格决定。
- 下一步建议：R3.5 将完全引擎无关的 R34 场景转成 Python Host Stub 测试，真实 Unreal 生命周期/API/坐标接线继续留待未来引擎验证。


## 12. R3.5｜Host Stub 风险场景自动化模拟

- [R3.5｜Host Stub 风险场景自动化模拟 V0.1](./03-engine-adapter/current-game-adapter-r35-host-stub-risk-tests-v0.1.md)：新增独立 Python 风险模型和 R34-01～R34-07 单测，覆盖多设备输入仲裁、步内输入采样、设备断连、规则步原子失败、多步失败停止、表现订阅者隔离及失败不重试。
- 模型：`scripts/cross_engine_r35_risk_model.py`；测试：`tests/cross-engine/test_r35_risk_model.py`。现有专项 workflow 的 unittest discovery 会自动纳入测试。
- 本轮没有修改正式游戏规则、存档、资产或原有 Host Stub；没有创建/运行 Unreal 工程。测试通过只表示 Python 风险模型符合这些模拟断言。
- 尚未实现：R34-08/09 World transition 与会话策略、R34-10 MappingProfile；建议下一步 R3.6 处理。

### R3.6｜World Transition 与坐标映射风险模拟

- 已完成：R34-08～R34-10 引擎无关模拟，覆盖 World transition 阶段顺序、唯一 Advance owner、generation 迟到回调门闩、PRESERVE_SESSION / REPLACE_SESSION、失败 fail-closed，以及 MappingProfile 校验和正逆坐标变换。
- 模型：`scripts/cross_engine_r36_transition_model.py`；测试：`tests/cross-engine/test_r36_transition_model.py`；说明：[R3.6 风险模拟 V0.1](./03-engine-adapter/current-game-adapter-r36-transition-risk-simulation-v0.1.md)。既有专项 workflow 的 unittest discovery 会自动纳入新增测试。
- 本轮只新增独立模拟模型、测试和文档；未修改正式游戏规则、存档、原始 Host Stub 或 R3.5 模型，未创建/运行 Unreal 工程。模拟通过不代表真实引擎生命周期或坐标系已经验证。


### R3.7｜统一 Python 测试入口与风险模型边界审查

- 审查结论：R3.5 输入仲裁/规则步/表现派发与 R3.6 World transition/会话策略/坐标映射属于不同职责边界，不合并为单一 RiskHost，也不抽取目前没有稳定共同语义的继承层或通用状态对象。
- 采用轻量统一方式：新增 `scripts/run_cross_engine_risk_harness.py`，统一发现并执行 `tests/cross-engine/test_*.py`，覆盖 Host Stub、参考模型、R3.5 与 R3.6；专项 workflow 改为调用该入口。模型仍独立，测试入口统一。
- 复核时发现 R3.6 原有“切换期间禁止 Advance”测试没有实际调用 transition 阶段内的断言。R3.7 为 transition 增加可选阶段观察钩子，逐阶段真实尝试 Advance；并将故障注入定义为阶段动作执行前，确保 attach 阶段失败时旧 World/owner 不被提前替换。
- 本轮没有合并或重写 R3.5/R3.6 模型，没有修改正式游戏规则、存档或资产。统一 harness 是测试编排入口，不是运行时框架；所有结果仍是 Python 模拟，不代表真实引擎验证。


## R3.8｜跨引擎模拟覆盖率与剩余风险盘点

- [R3.8 覆盖矩阵、边界测试补强与剩余风险清单 V0.1](./03-engine-adapter/current-game-adapter-r38-coverage-and-residual-risks-v0.1.md)
- R3.8 在 R3.7 专项 Actions 成功后开展：补强 R34-01 输入轴合法性与输入顺序、R34-08 过期回调拒绝、R34-09 各 transition 阶段 fail-closed 行为、R34-10 映射结果溢出，以及 R3.1 Host Stub 的规则步失败清理/Generation 失效。
- 本轮新增的模拟测试仍属于 Python 引擎无关模型；不代表 Unreal C++、Editor、UBT、World/Actor 生命周期、真实异步线程、物理或打包已验证。覆盖矩阵不使用未经执行的代码覆盖率百分比。


## R3.9｜Save/Restore 异步 generation 与完整 MappingProfile 模拟

- [R3.9 Save/Restore 异步 generation 与完整 MappingProfile 模拟 V0.1](./03-engine-adapter/current-game-adapter-r39-save-restore-generation-and-mapping-profile-v0.1.md)
- 新增独立 Python 模型：`scripts/cross_engine_r39_save_restore_model.py`、`scripts/cross_engine_r39_mapping_profile.py`；新增 `tests/cross-engine/test_r39_save_restore_model.py`，覆盖异步保存快照、恢复请求乱序、generation 失效、非法恢复原子性、重复/迟到回调、MappingProfile V1 校验、边界策略、正逆变换与校准样例。
- 现有 Python harness 自动发现测试；专项 workflow 增加两个 R3.9 模型脚本的 push / pull_request path filters。
- 不修改正式 Save V4 或游戏规则，不代表真实 Unreal async save/load、线程、UObject 生命周期、目标平台 slot 并发或真实坐标校准已验证。


## R3.10｜同一存档槽位并发写入与故障恢复模拟

- [R3.10 任务说明 V0.1](./03-engine-adapter/current-game-adapter-r310-slot-write-and-recovery-simulation-v0.1.md)：定义同一 slot 并发 Save 策略比较、临时数据提交阶段、故障注入场景、旧有效存档保护不变量及验收标准。
- [R3.10 实施结果 V0.1](./03-engine-adapter/current-game-adapter-r310-slot-write-and-recovery-result-v0.1.md)：新增独立 Python slot-write 模型与 21 项测试；FIFO、latest-request-wins、并行准备+按序提交均完成模拟比较，推荐并行准备+按序提交。
- 验证：Cross-Engine Reference Validator Run #51538784301 成功；统一 Python harness 75/75 通过（其中 R3.10 为 21/21）；CH01 行为向量 Run #51538784230 成功。
- 边界：不修改正式 Save V4，不进行真实文件 IO；模型中的提交是抽象内存状态转移，不代表操作系统原子替换、断电持久性或真实引擎存储 API 已验证。


## R4｜跨引擎迁移总体路线设计与风险预演

- [R4 跨引擎迁移总体路线与风险预演计划 V0.1](./04-migration-roadmap/current-game-cross-engine-r4-roadmap-and-risk-plan-v0.1.md)
- R4 形成完整迁移蓝图，不启动真实引擎开发；研究 Unreal Engine、Unity、Godot 的系统映射、复用/适配/重写边界、迁移顺序、风险、回退和验收方式。
- R4.1～R4.8 分别研究核心逻辑、数据与存档、游戏循环、输入、场景与生命周期、表现层、资源系统、测试与发布。
- 每个主题采用“现状证据 → 三引擎概念差异 → 故障场景 → 轻量模拟/桌面推演 → 迁移契约与验收标准”的流程。
- 当前明确不做：硬件与工具链检查、安装引擎、创建真实引擎工程、真实引擎 API 验证、图形性能测试、正式游戏代码改造。
- R4 完成标准：形成系统复用/重写矩阵、三引擎映射表、风险登记册、存档与版本策略、迁移阶段图、验收和回退标准。完成后再单独决定是否进入 R5。

## R4.1｜核心逻辑与规则迁移

- [R4.1 核心逻辑与规则迁移分析 V0.1](./04-migration-roadmap/current-game-cross-engine-r41-core-logic-language-migration-analysis-v0.1.md)
- 本阶段基于当前规则源码、AUD-01/AUD-03、R2 行为契约及 CASE-01～CASE-05 跨语言复核结果，区分可保留的规则语义、需要按目标语言重实现的逻辑、引擎宿主适配和表现层重写。
- 初步结论：优先迁移行为契约与数据语义，不承诺直接共享 JavaScript 源码；重点风险为数值/整数语义、对象与集合语义、事件和 Intent 顺序、空值表达、错误处理及状态复制。
- 当前只完成源码证据分析和设计级风险预演；没有编写 Unreal C++、Unity C#、Godot GDScript 代码，没有运行真实引擎，也没有修改正式游戏代码。


## R4.1.1｜GameState 字段类型映射与风险输入预期

- [R4.1.1｜GameState 字段类型映射与风险输入预期 V0.1](./04-migration-roadmap/current-game-cross-engine-r411-gamestate-field-type-mapping-and-risk-cases-v0.1.md)
- 本阶段基于 `state.js`、Save V4 验证器/编解码/迁移代码、规则步入口、初始配置、相关测试源码及 AUD-02/R2 文档，整理八个 GameState 分区与 Save V4 外层字段的 required/null/type 语义。
- 明确区分运行时 GameState 与持久化投影：运行时 `world` 可包含临时状态，但 Save V4 要求 `world` 为空；进行中的事件与 autopilot 待处理交互也不能进入有效存档。
- 建立 15 项风险输入/预期结果，覆盖缺字段与显式 null、有限数值、RNG uint32 边界、Intent 顺序、build nullable、world 临时状态、事件状态和对象快照/恢复独立性。
- 当前完成的是静态源码审阅与桌面推演；未运行测试，未创建引擎工程，未编写 C++/C#/GDScript，未修改正式游戏代码。事件运行时完整结构、world 全字段和 38 个规则模块的依赖/迁移分组仍待补充。


## R4.1.2｜规则模块依赖图、状态读写范围与迁移切片

- [R4.1.2｜规则模块依赖图、状态读写范围与迁移切片 V0.1](./04-migration-roadmap/current-game-cross-engine-r412-rule-module-dependency-state-scope-and-migration-slices-v0.1.md)
- 本轮以当前 main 文件树审阅 `game/rules/*.js`，实际清点 40 个模块。发现 AUD-01 正文记载 38 个、清单实际列出 39 个，当前目录另有 `data-check-choices.js`，因此以当前 40 个文件作为后续迁移基线。
- 整理 40 个模块的主要职责、静态 import 关系、GameState 八分区主要责任归属，并分析 `stepGame` 的固定阶段顺序、状态提交边界和外部 autopilot 输入。
- 推荐按基础协议/几何移动、角色成长经济、剧情谜题感知、战斗、状态构造与主步进、查询与数据校验分片迁移；不按文件逐个机械搬运。
- 当前仅为静态源码审阅与设计推演；未运行测试、AST 分析、目标语言编译或真实引擎验证，未修改正式游戏代码。逐字段完整读写集合、RNG 全仓库消费路径和动态调用图仍待补证据。


## R4.1.3｜规则迁移验收矩阵与首个微型端口候选

- [R4.1.3｜规则迁移验收矩阵与首个微型端口候选 V0.1](./04-migration-roadmap/current-game-cross-engine-r413-rule-migration-acceptance-matrix-and-first-port-candidate-v0.1.md)
- 将 CASE-01～CASE-05 映射到 Slice 0～6，并区分直接覆盖、间接触及、宿主调度/存档旁路与尚无向量的范围。
- 为七个迁移切片定义输入、输出、状态范围、顺序、不变量、失败语义和现有证据缺口。
- 比较 RNG 与 Geometry/Movement 两个首个微型端口候选；建议 RNG 优先，但不在本阶段写目标语言代码，也不选择 C++/C#/GDScript。
- 建立目标语言微型端口的准入门槛；当前仍未批准目标语言端口、未创建真实引擎工程、未修改正式游戏代码、未运行测试。
- 下一步建议追踪 RNG 全仓库消费位置及 GameState 写回路径，解决 R412-04 和首个端口准入中的关键未知项。


## R4.1.4｜RNG 全仓库消费路径与状态写回审计

- [R4.1.4｜RNG 全仓库消费路径与状态写回审计 V0.1](./04-migration-roadmap/current-game-cross-engine-r414-rng-consumption-and-state-writeback-audit-v0.1.md)
- 静态扫描当前 main 的 314 个 JS、8 个 MJS、29 个 Python、5 个 HTML 文件，并逐段复核 RNG 定义、初始化、规则步状态写回和 Save V4 恢复路径。
- 结论：正式运行时目前只初始化并持久化 GameState.rng，没有发现 nextRandom() 的生产玩法消费调用；因此修正 R4.1.3 的 RNG 首个活跃规则端口优先级。
- 本轮未运行测试、AST/动态调用图或真实引擎验证，未修改正式游戏代码。下一步转向 Geometry 纯函数向量准备。

## R4.1.5｜Geometry 纯函数行为向量与首个活跃规则端口准入评估

- [R4.1.5｜Geometry 纯函数行为向量与首个活跃规则端口准入评估 V0.1](./04-migration-roadmap/current-game-cross-engine-r415-geometry-contract-vectors-and-port-readiness-v0.1.md)
- 基于当前 main 的 `geometry.js`、`data-check.js`、`data-check-combat.js`、`combat.js` 和相关测试，审阅 `rectsOverlap`、`growRect`、`segmentIntersectsRect` 三个纯函数及其生产调用方。
- 明确 `rectsOverlap` 严格正面积交叠（边/角接触为 false），`segmentIntersectsRect` 采用闭边界（边/角接触为 true），`growRect` 不做负尺寸归一化；提出 CASE-06A/B/C 候选向量。
- 有条件推荐 Geometry Core Slice 为首个活跃规则微型端口，但 CASE-06 尚未生成、独立参考比较尚未执行，目标语言未选择。
- 本轮仅静态审阅和桌面推演；未运行测试、未修改正式游戏代码、未创建真实引擎工程。下一步建议 R4.1.6 生成 CASE-06 JSON/manifest 并进行独立参考比较。


## R4.1.6｜CASE-06 向量生成、独立参考比较与 Geometry 端口准入复核

- [R4.1.6｜CASE-06 向量生成、独立参考比较与 Geometry 端口准入复核 V0.1](./04-migration-roadmap/current-game-cross-engine-r416-case06-vector-generation-independent-reference-and-geometry-port-gate-v0.1.md)
- CASE-06 含 27 项向量：rectsOverlap 9 项、growRect 6 项、segmentIntersectsRect 12 项；由 Node 生成器从正式 geometry 模块导出函数生成，并记录源 commit 与 SHA-256。
- 新增独立 Python 标准库参考模型和统一 harness 回归测试；本地审计基线镜像执行结果 27/27 通过，SHA-256 为 `cd6fd4fd8dd12fb3c2586661d855a41d331f919b8f8462171124aae9d4bb0057`。
- 重要勘误：R4.1.5 将某个零宽矩形例子预判为 false 不准确；当前 `rectsOverlap` 对内部位置的零宽矩形可返回 true，CASE-06A 已冻结该真实表达式行为。
- 有条件批准 Geometry Core Slice 进入目标语言微型端口设计准备；Node 26 + Python 3.12 CI 已通过，CASE-06 生成后无文件差异，Python harness 76/76 通过。目标语言实现和真实引擎验证仍未开始。完整游戏测试另有 1 项文档链接检查失败（820/821），涉及 6 条既有文档相对链接，不属于本轮 CASE-06 改动。
