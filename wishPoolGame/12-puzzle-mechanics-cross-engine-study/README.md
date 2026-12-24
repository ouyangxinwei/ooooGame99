# 解谜机制研究与多引擎技术积累

- **事项编号：** 12
- **所属目录：** `wishPoolGame/`
- **当前状态：** 研究中（C01 V0.2 规格已确认；引擎无关参考模型 18 项测试通过；Unreal Engine 5.6 Blueprint 适配样例计划已建立，尚未开始引擎实现）
- **来源：** 制作人于 2026-12-21 提出，希望研究经典动作冒险游戏中的解谜环节，并为不同开发阶段积累 Godot、Unity、Unreal Engine 对应的基础实现代码与常见问题。

## 1. 目标

以经典动作冒险、探索和平台跳跃作品作为机制研究灵感，抽象可迁移的解谜设计经验；使用原创的最小案例，逐步积累引擎无关规则规格、测试案例及不同引擎的实现学习资料。

本事项既服务《沉寂之境》的未来玩法研究，也积累跨引擎技术知识。它不代表本作正式引擎选择，也不改变当前第一章优先范围。

## 2. 研究范围

- 机制类别可包括空间与路径、环境互动、机关联动、道具组合、能力门槛、时间与时机、物理规则、逻辑推理、探索线索及综合谜题。
- 可研究 Godot（Node / Scene / Signal / GDScript）、Unity（GameObject / Component / C# / Event）、Unreal Engine（Actor / Component / Blueprint / C++）的实现差异。
- 每项机制资料应记录目标体验、对象关系、规则与状态流程、伪代码、测试案例、引擎实现结构、运行步骤、常见问题、成熟度和原创性说明。
- 以“压力板触发石门”等原创最小案例验证触发事件、碰撞检测、状态切换和多机关组合。

## 3. 原创性与内容边界

- 研究聚焦可迁移的设计问题和机制原则，不复刻第三方作品的具体地图、关卡流程、谜题组合、角色、剧情、原作文本、美术、音视频或代码。
- 参考作品只保留必要的公开来源链接和简短事实观察；研究成果使用自己的语言和原创案例。
- 进入本作正式设计前，必须独立提出原创方案，检查与本作世界观、能力体系、操作方式和当前章节需求的适配性，并由制作人明确批准。

## 4. 当前已有资料与进度

### 研究规划

- [解谜机制研究与多引擎技术积累规划 V0.1](../../production/06-engineering/puzzle-mechanics-cross-engine-study-plan-v0.1.md)：研究目标、机制分类、研究卡标准、跨引擎路线、成熟度和启动条件。
- [解谜机制研究资料库](../../production/06-engineering/puzzle-study/README.md)：当前研究资料的统一入口。
- [P01–P10 通用机制目录](../../production/06-engineering/puzzle-study/mechanism-catalog-v0.1.md)。
- [统一研究卡模板](../../production/06-engineering/puzzle-study/templates/mechanism-study-card-template-v0.1.md)。
- [首批候选机制清单](../../production/06-engineering/puzzle-study/initial-candidate-mechanisms-v0.1.md)。

### C01：压力板触发石门

- [C01 机制研究卡 V0.2](../../production/06-engineering/puzzle-study/mechanisms/C01-pressure-plate-stone-gate-study-card-v0.2.md)：规格已获制作人确认，成熟度仍为 L1。
- [引擎无关可执行参考模型](../../production/06-engineering/puzzle-study/C01-executable-reference-harness-v0.1.md)：T01–T18 在 Node.js v22.16.0 与 v26.15.0 下均 18/18 通过。
- [Unreal Engine 5.6 Blueprint 适配样例计划](../../production/06-engineering/puzzle-study/C01-unreal-56-blueprint-adapter-sample-plan-v0.1.md)：计划已建立，尚未创建引擎工程或代码。

**证据边界：** Node.js 参考模型通过不等于真实引擎碰撞、场景行为或人工试玩已验证。Godot、Unity 样例尚未开始；Unreal Engine 5.6 适配计划尚未执行。

## 5. 当前不代表的事项

- 不代表已批准正式游戏设计或第一章机关开发。
- 不代表已经选择 Godot、Unity 或 Unreal Engine 作为本作正式引擎。
- 不代表已批准建立三套引擎工程或跨引擎兼容层。
- 不代表机制研究资料等同于游戏内功能。
- 不自动创建 Work Order，不改变第一章当前唯一内容制作重点。

## 6. 后续推进原则

1. 优先完成当前已确认研究规格的证据补齐与复核。
2. 每次只选择一个足够小、可验证的机制案例。
3. 引擎适配前明确引擎版本、环境、范围和验收门槛，并取得制作人确认。
4. 研究结果如拟用于本作，先检查现有系统与复用可能，再形成原创设计提案。
5. 正式设计、Work Order、开发和验收分别按项目治理流程执行。

## 7. 原始需求保留

本事项由原先许愿池中的“经典动作冒险游戏解谜机制研究与多引擎实现积累”记录整理而来。原始意图、研究范围和已完成进度已迁入本文件；旧 WP 编号体系不再使用。
