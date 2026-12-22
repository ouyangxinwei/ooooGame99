# 0059 第一章 A04 定位机构一次操作与封存柜开放状态

> **已归档（2026-12-22）。** 最终结果见[归档索引](README.md)；游戏规则以 `design/` 为准。文中的状态和“待实施”是当时的记录。

## 0. 任务元数据
- 任务编号：0059
- 状态：已实现（2026-12-21，与 0058、0060、0061 同批，提交见 0061 §8）；真人操作与制作人试玩待验收
- 路线：A线
- 所属阶段/章节/功能：CH01-A04 可选维护侧室；定位机构机关
- 专业领域/部门：程序、关卡数据
- 优先级：中（可选内容；不得阻塞主线）
- 创建日期 / 最近更新：2026-12-21
- 执行责任人：待分配（唯一）
- 参与角色：程序、关卡设计、测试
- 审查者：待分配
- 集成责任人：待分配
- 制作人审批：已批准（批准进入 A04 维护侧室实施任务拆分；2026-12-21）
- 依据工程规范版本：V0.1（`production/06-engineering/software-development-standard-v0.1.md`）

## 1. 背景与目标
在 0058 已交付的工具托盘和限位销取得状态基础上，实现定位机构的一次 operate。玩家取得限位销后与定位机构 interact，一次完成“插入限位销并卡止”；随后封存柜开放。缺少限位销时必须有明确反馈，不能无反应。

## 2. 任务关系
- 父目标/拆分来源：0051、0056、0057。
- 前置依赖：0058 完成并交付 `CH01-OBS-A04-TOOL-TRAY`、`CH01-E015`、`ch01_a04_limit_pin_obtained` 及三个 marker 的实际实现。
- 后续任务：0060（封存柜维护记录）；0061（集成验证）。
- 关系类型：DEPENDS_ON / HANDOFF_TO。
- 输入来源：0056 §2–4、0057 §1/§4/§5、当前 `game/rules/story.js` 交互契约。

## 3. 执行者开始前必须阅读
- `AGENTS.md`；`production/06-engineering/README.md`。
- `production/06-engineering/software-development-standard-v0.1.md`：§3.2、§4.1–4.4、§5.1–5.3、§6、§7、§8、§10、§13.2、§15。
- `production/06-engineering/reusable-system-registry-and-impact-analysis-v0.1.md`、`system-capability-index.md`。
- 0056、0057、0058；`game/rules/story.js`、`game/data/ch01-story.js`、A04 区域数据、故事/交互测试、存档测试。

## 4. 执行指令（可直接复制给 AI/开发者）

### 目标
实现一次普通 interact 即完成的定位机构，不增加多阶段机关或通用谜题系统。

### 具体工作
1. 新增定位机构 interactable：对象 ID `CH01-MECH-A04-POSITIONING-LOCK`，marker ID `CH01-A04-POSITIONING-LOCK`，事件 ID `CH01-E016`。
2. 事件类型使用现有 `operate`，目标为定位机构；前置仅为 `ch01_a04_limit_pin_obtained` 为 true；完成时设置 `ch01_a04_positioning_mechanism_locked`。
3. E016 一次 interact 即完成。表现语义为“将限位销对准定位槽、插入并卡止”；不要求玩家输入旋转方向、选择刻度或执行多步操作。
4. 缺少限位销时，定位机构必须给出清楚的缺少工具反馈。先核对当前 `precondition` 拒绝结果在 UI/提示层的实际呈现；如果只显示技术 detail 或不够玩家可理解，优先复用现有 notice/交互反馈。只有现有能力确实无法满足时才提交最小方案，未经批准不改通用交互契约。
5. 完成后用 `showWhenFlag` / `hideWhenFlag` 的现有装饰能力或其他已存在的表现方式，让定位机构呈现“已卡止”状态；不要让静态地图数据成为运行时状态的来源。
6. 封存柜的开放表现应由 `ch01_a04_positioning_mechanism_locked` 驱动。可用关闭/开启两套非碰撞 decor，或 marker label 状态；不能通过修改障碍来封闭/开放维护室。
7. 更新事件登记表，记录 E016、对象 ID、状态键、前置和完成结果。
8. 增加规则测试：未取得限位销时交互被拒绝且不产生完成状态；取得后一次操作完成；重复操作返回已完成；存档往返保留机关状态。

### 修改范围
- 允许修改：`game/data/ch01-story.js`、`game/data/areas/ch01-a04-old-waterway-ruins.js`、事件登记表、必要的 `tests/rules/`、`tests/data/`、`tests/save/`。
- 不得修改通用交互逻辑或 UI 提示层，除非先报告最小必要改动并获得批准。

### 接口与协作约定
- E016 为 `operate`，`requires.flags=["ch01_a04_limit_pin_obtained"]`，完成时设置唯一机关状态 flag。
- 机关完成 flag 只能由 E016 设置；不得由封存柜事件或渲染层设置。
- 保持 schemaVersion=2，不新增 `world` 字段或 inventory。
- 封存柜可调查条件在 0060 中使用 E016 产生的 flag。

### 禁止事项
- 不实现多阶段旋转、计时、随机组合、连续输入或可复用谜题状态机。
- 不消耗限位销，不引入物品栏或通用 use intent。
- 不修改 E003、E006、E007、A04→A05、CP06/CP07、A05/A06。
- 不扩大到主线导流设施或通用机关重构。

## 5. 交付物与 Definition of Done
- E016 与对象/marker/flag 在数据与事件登记表中一致。
- 一次 interact 完成机关卡止，机关和封存柜的表现随真实 flag 变化。
- 缺少限位销的玩家反馈明确且不会改变状态。
- 规则/数据/存档测试覆盖前置、完成、重复交互与往返恢复。
- `npm test` 全部通过并附输出摘要。
- 浏览器实际运行验证缺工具反馈、成功操作、柜门开启；未执行标记待实际测试。
- 工程检查符合规范 §15。

## 6. 交付报告
填写修改文件、测试输出、浏览器验证状态、未完成项、commit SHA，并将 E016 完成状态和柜门开启条件交给 0060/0061。

## 7. 禁止误报
本任务完成不代表维护记录已加入，也不代表整个可选支线已完成或制作人已验收。
