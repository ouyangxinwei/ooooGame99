# 阶段 2.1（子主题）：移动与几何规则研究

> 状态：静态源码研究已完成；阶段 2.1 的地图/区域切换部分仍待补充。
> 研究对象：当前 `main` 分支的 `game/rules/movement.js`、`geometry.js`、`checkpoints.js`、`step.js`、`constants.js`。
> 研究基准：`40a374645456122a384be3351bacd94666af66a6`（本研究提交之前的 main HEAD）。
> 验证等级：源码静态阅读 + 现有测试/跨引擎向量资产核对；本轮未运行 Node/Python 测试，未运行 Godot，未编译 GDScript。
> 范围：只记录现有行为和迁移约束，不修改正式游戏设计、JavaScript 业务代码或 GDScript 草案。

## 1. 本主题结论

1. 移动规则是纯函数：不持有 GameState、不发事件、不依赖 Node/DOM/Canvas。它接收位置、方向、速度、固定步长、身体半尺寸、区域障碍和剧情 flags，返回新坐标与 moved 标志。
2. 当前移动碰撞采用**正方形身体 + 区域矩形边界 + 矩形障碍 + X/Y 分轴尝试**。这不是 Godot CharacterBody2D 的默认物理响应语义，未来应先保留纯规则模型，再决定是否由引擎物理替代。
3. 碰撞矩形使用严格重叠判断：只接触边缘不算重叠；区域外边界则是身体边缘越界即阻挡。
4. 轴向分别判定使角色能够沿墙滑动；X 轴先判断并应用，再基于更新后的 X 判断 Y，执行顺序是行为契约。
5. 几何模块不仅服务移动，还服务数据校验、战斗攻击范围、预警区域与线段/矩形相交。几何算法应独立于角色节点和场景树。
6. 现有 GDScript 草案整体沿用了原规则，但 `is_zero_approx()` 与 JS 精确零值比较不等价；必须修正或用明确容差决策和行为向量验证后，才可视为语义兼容。
7. 已有 JS 移动测试覆盖 7 个基础行为；另有 CASE-06 独立几何参考测试，声明验证 27 个向量。本轮只读取测试源码，没有执行测试，也未直接展开 CASE-06 向量文件内容。

## 2. 源码与职责

| 文件 | 主要职责 | 关键 API / 调用关系 |
|---|---|---|
| `game/rules/movement.js` | 障碍解锁、玩家身体阻挡、单步移动、朝向 | `isObstacleOpen`、`isBodyBlocked`、`moveBody`、`facingFor`；被 `step.js`、数据校验和战斗/自动驾驶相关规则使用 |
| `game/rules/geometry.js` | 通用几何算法 | `FACING_VECTOR`、`rectsOverlap`、`growRect`、`segmentIntersectsRect`、`isBodyInTelegraph` |
| `game/rules/checkpoints.js` | 检查点触发矩形判定 | `isInsideRect`、`findReachedCheckpoint` |
| `game/rules/step.js` | 在每个固定逻辑步中编排移动并提交玩家位置 | Intent 顺序处理时调用 `moveBody`、`facingFor`；随后进行遭遇、检查点、出口等阶段 |
| `game/rules/constants.js` | 固定逻辑步长 | `STEP_SECONDS = 1 / 60` |

这些模块均不拥有长期状态。位置写入由 `step.js` 将移动结果合并到新的 `player` 对象完成；移动函数自身不修改输入对象。

## 3. 移动规则的精确语义

### 3.1 障碍开放判定

`isObstacleOpen(obstacle, flags = {})`：

- 没有 `openWhenFlag`：障碍不会自动开放。
- 有 `openWhenFlag`：仅当 `flags[flagId] === true` 时开放。
- flag 缺失、false 或其他非 true 值：仍阻挡。
- 静态数据校验若不传 flags，带条件的障碍按关闭处理。

迁移要求：不要把“字段存在”误判为开放；必须保留严格布尔 true 语义。

### 3.2 身体边界和障碍碰撞

玩家身体按中心点 `(x,y)` 和半尺寸 `halfSize` 表示正方形：

- 左/右边：`x - halfSize` / `x + halfSize`
- 上/下边：`y - halfSize` / `y + halfSize`

区域边界：只要左/上小于 0，或右/下大于区域宽高，就阻挡。身体边缘刚好落在区域边界上允许通过。

障碍矩形 `(o.x,o.y,o.w,o.h)` 使用严格重叠：
`right > o.x && left < o.x + o.w && bottom > o.y && top < o.y + o.h`。
因此边缘刚好接触不算重叠；任一方向有正面积重叠才阻挡。

障碍遍历采用 any/some 语义：任意一个仍关闭的障碍与身体重叠，就判定阻挡。

### 3.3 单步位移

`moveBody(position, intent, options)` 的流程：

1. 读取 `dx,dy`，计算向量长度 `Math.hypot(dx,dy)`。
2. 长度严格等于 0：返回原位置、`moved:false`。
3. 长度大于 1：将方向归一化；长度小于或等于 1 不放大。
4. 计算本步距离 `speed * stepSeconds`。
5. 先尝试 X：`x + dx * distance`；若新身体未阻挡，应用 X。
6. 再尝试 Y：使用可能已更新的 X 和原 Y 计算；若未阻挡，应用 Y。
7. `moved` 只根据最终坐标与原坐标是否不相等计算。

固定步长由外部传入，当前 `step.js` 使用 `STEP_SECONDS = 1/60`。移动模块本身不读取真实时间，也不自行循环补步。

### 3.4 朝向

`facingFor(dx,dy,previousFacing)`：

- 两分量都精确为 0：保留上一次朝向。
- 否则比较绝对值；`abs(dx) >= abs(dy)` 时选择东西方向。
- 水平/垂直分量相等时，优先水平轴。
- 向量分量正负决定 east/west/south/north。

注意：朝向依据原始 Intent，而不是碰撞后实际移动方向。因此角色可能被墙挡住，但仍面向输入方向。

## 4. stepGame 中的移动集成边界

`step.js` 在处理 Intent 数组时：

- 每遇到非零 move Intent，先把它记为本步 `direction`；即使之后因对话/攻击锁定而不移动，这个方向仍可能供遭遇更新使用。
- 若对话正在进行，或 `isMovementLocked(world)` 为 true，则跳过位置更新。
- 否则调用 `applyMove`，按当前战斗状态计算行走速度，再传入固定步长、半尺寸、area 和 story flags。
- `applyMove` 更新玩家 x/y、累计 moving 标志，并按 Intent 更新 facing。
- 多个 move Intent 按输入数组顺序处理；不是自动合并为一个方向。后续 Intent 在本步当前已更新位置上继续执行。
- 规则层没有因碰撞而生成“移动拒绝”事件；碰撞表现为对应轴坐标不变。
- 进入对话、攻击/冲刺锁定或遭遇失败后的移动限制由 `step.js` / combat 状态判定，不属于 `moveBody` 的职责。

移动在 step 的 Intent 阶段发生；之后才运行遭遇更新、触发新遭遇、检查点、出口/区域转换、奖励和 Autopilot 事件。不可把移动移到阶段末尾而不重新验证整个步序。

## 5. 几何规则目录

### 5.1 `rectsOverlap(a,b)`

判断两个轴对齐矩形是否存在正面积重叠。边缘接触返回 false。与移动障碍判定一致，采用严格不等式。

### 5.2 `growRect(rect,by)`

四边分别向外扩张 by：
- x/y 各减 by；
- w/h 各增加 2*by。

它不做参数校验；负 by 等价于收缩。调用方应保证参数符合具体业务语义。

### 5.3 `segmentIntersectsRect(a,b,rect)`

使用 Liang–Barsky clipping 判断线段是否接触矩形：

- 线段端点、矩形边界接触均算相交。
- 平行于某边且位于矩形外侧时返回 false。
- 零长度线段也按同一算法处理。
- 算法返回 boolean，不计算交点或距离。

注意与 `rectsOverlap` 的语义不同：矩形矩形边缘接触不算 overlap；线段触碰矩形边界算 intersects。未来不能把两者统一成一个含糊的“碰撞”函数。

### 5.4 `isBodyInTelegraph(body,halfSize,telegraph,margin)`

用途：判断正方形玩家身体是否进入敌方攻击预警区域。

- `telegraph == null`：false。
- `telegraph.length` 为 truthy：按有向矩形 lane 处理。
- 否则按圆形区域处理：先求圆心到玩家 AABB 最近点距离，与 `radius + margin` 比较。
- 存在 truthy `innerRadius` 时，若玩家身体最远角仍完全位于内圆安全区，则返回 false（环形预警的内圈安全区）。
- 存在 `front` 时，再通过身体角点、前向半平面裁切和点到线段距离判断是否进入前半区。
- 默认 margin 为 0。

Lane 分支使用分离轴定理（SAT）风格的四个投影轴：世界 X、世界 Y、front、side。身体按正方形投影；lane 按长度和宽度投影。该算法隐含 front 为有效方向向量、length/width 为合理数值的前提。

## 6. 检查点触发与移动边界的区别

`checkpoints.js` 的 `isInsideRect` 使用玩家**中心点**而非身体 AABB：

- 左边、上边包含（inclusive）。
- 右边、下边不包含（exclusive）。
- `findReachedCheckpoint` 还检查当前 area、requiresFlags、untilFlag，以及是否刚从区域外进入当前 checkpoint。
- 按 `Object.values(data.checkpoints)` 的数据顺序返回第一个匹配检查点。
- 当前 checkpoint 若玩家本步前已经在触发区内，不会每步重复触发；离开后重新进入可以再次触发。

在 `step.js` 中，检查点判断发生在本步移动和遭遇更新之后；会使用 step 开始时的旧玩家位置与本步结束时的新玩家位置。事件/遭遇进行中时可以更新 checkpointId，但 Rule Event 的 `saveable` 会变成 false。移动边界、障碍碰撞和 checkpoint 区域判定是三套不同几何语义，不能混用。

## 7. 已有测试与行为向量

### 7.1 JS 移动单元测试

`tests/rules/movement.test.js` 当前包含 7 项：

1. 速度 × 步长决定移动距离。
2. 对角向量归一化，斜向距离不更快。
3. 区域边界阻挡身体越界。
4. 障碍阻挡；边缘刚好接触后再移动会因重叠而阻挡。
5. X 轴受阻时仍可沿 Y 轴滑动。
6. 零方向不移动。
7. 朝向按主轴决定，静止时保留上一朝向。

这些测试验证的是基础移动模块，不覆盖 step 中的对话/战斗锁定、连续多个 Intent、flag 开门、速度加成或 checkpoint 集成。

### 7.2 独立几何参考

`tests/cross-engine/test_r416_geometry_reference.py` 调用 `scripts/cross_engine_geometry_reference.py`，对 `todoCommon/优先做/26-cross-engine-development/vectors/CASE-06` 断言向量数量为 27。测试源码能证明该测试预期验证 27 个向量，但本轮没有直接读取向量文件或执行 Python 测试，因此不报告向量全部通过。

### 7.3 本轮未执行的测试

- 未运行 `node --test tests/rules/movement.test.js`。
- 未运行 `python -m unittest tests/cross-engine/test_r416_geometry_reference.py`。
- 未运行完整 Node 测试套件。
- 未在 Godot 中解析或执行 `MovementRules.gd`。
- 尚未找到/核对几何模块完整的 JS 单元测试文件；几何行为主要从源码和 CASE-06 参考测试入口确认。

## 8. GDScript 草案复核与迁移风险

现有 `gameGodot/code/MovementRules.gd` 是 L2 静态草案，未导入、解析或运行。其总体算法结构对应 JS，但以下项目必须在真实迁移前处理：

| 项目 | 当前 JS 语义 | GDScript 草案/迁移风险 | 建议 |
|---|---|---|---|
| 零向量 | `length === 0` | `is_zero_approx(direction_length)` 会把足够小的非零向量当作零 | 默认用精确比较；若业务上需要容差，必须形成显式规则并补向量 |
| 朝向静止 | `dx === 0 && dy === 0` | `is_zero_approx(dx/dy)` 可能对极小分量保留旧朝向 | 与移动零向量采用同一明确数值策略 |
| 向量长度 | `Math.hypot` | `Vector2.length()` | 对普通值通常一致；极端数值/精度需行为测试 |
| 浮点比较 | JS 双精度 Number | GDScript float 精度受引擎构建/类型影响 | 关键坐标、边界与距离用共享向量验证，不随意加 epsilon |
| 字典字段 | JS 对象字段直接访问 | Dictionary + float 转换 | 保持缺字段/类型错误处理边界；不要静默把坏数据变为 0 |
| 碰撞实现 | 纯矩形数学判定 | 直接替换为 CharacterBody2D/PhysicsBody 会改变响应、接触和滑动行为 | 首选先保留纯函数规则；如用引擎物理，必须证明输出与契约一致 |
| lane/front | 数学投影、裁切、距离 | Vector2/SAT 及零向量风险 | 明确 front 的有效输入约束，测试 cardinal/diagonal/zero/非单位向量 |
| 边界接触 | 各算法不等式不同 | 引擎碰撞 margin 可能改变边界 | 分别保留 overlap、segment intersects、checkpoint contains 的边界定义 |

**推荐映射：** 规则层继续使用无 Node 依赖的纯 GDScript 静态函数/RefCounted 服务；场景角色节点只负责表现和输入/物理适配，不成为规则真值来源。只有在性能或复杂碰撞需求有证据时，才评估 Godot 物理系统替代纯矩形算法。

## 9. 可复现行为向量清单（迁移验收最低集）

未来应把下列案例做成 JS 与 Godot 共用的输入/输出向量，或用同一套独立 reference model 分别验证：

| ID | 场景 | 期望行为 |
|---|---|---|
| M01 | 速度 60、步长 1/60、向东单位向量 | x 增加 1 |
| M02 | (1,1) 对角方向 | 方向归一化，位移长度仍为 speed×dt |
| M03 | 向量长度小于 1 | 不归一化、不放大 |
| M04 | 精确零向量 | 坐标不变、moved=false |
| M05 | 极小非零向量 | 按 JS 精确零规则处理，不被 approx 擅自归零 |
| M06 | 身体左边刚好为 0 | 允许；再向外则阻挡 |
| M07 | 身体右边刚好等于 area.width | 允许；再向外则阻挡 |
| M08 | 身体边缘刚好接触障碍 | 不算重叠 |
| M09 | 身体与障碍存在极小正面积重叠 | 阻挡 |
| M10 | X 轴被墙挡住、Y 轴可通过 | Y 轴仍移动 |
| M11 | 斜向碰撞，X 可通过、Y 被挡 | 先应用 X，再以新 X 检查 Y |
| M12 | openWhenFlag 缺失/false/true | 前两者阻挡，严格 true 开放 |
| M13 | 同一步连续两个 move Intent | 按输入顺序、逐次更新后位置处理 |
| M14 | 对话或战斗锁移动 | step 层不更新坐标，但非零 direction 仍记录供 encounter |
| M15 | 水平/垂直分量绝对值相等 | facing 优先水平轴 |
| M16 | 被墙阻挡但方向非零 | facing 仍跟随输入方向 |
| G01 | 两矩形边缘接触 | rectsOverlap=false |
| G02 | 线段端点/边缘触碰矩形 | segmentIntersectsRect=true |
| G03 | 线段平行且完全在矩形外 | false |
| G04 | growRect 正/负 by | 每边扩张/收缩 by |
| G05 | telegraph=null | false |
| G06 | 圆形预警与身体 AABB 仅边界接触 | 按距离比较与 radius+margin 语义验证 |
| G07 | innerRadius 安全内圈 | 身体完全在内圈时 false；部分进入环带时 true |
| G08 | front 半区预警 | 身体全部在后半区时 false，跨线时按裁切结果判断 |
| G09 | lane 预警 | 验证 SAT 四轴、长度/宽度和 margin |
| C01 | checkpoint 左/上边界 | 包含 |
| C02 | checkpoint 右/下边界 | 不包含 |
| C03 | requiresFlags 缺失 | 不触发 |
| C04 | untilFlag=true | 不再触发 |
| C05 | 玩家中心从区域外进入 checkpoint | 触发一次；停留不重复触发 |

该清单是研究整理出的迁移验收建议，不代表这些案例已经全部存在于当前测试套件。

## 10. 未决与审查清单

- [ ] 展开 CASE-06 的 27 个原始向量，确认每个 case 对应的几何函数和边界期望。
- [ ] 找到并核对几何函数是否有其他独立 JS 测试，避免漏掉现有测试资产。
- [ ] 运行移动单元测试与 CASE-06 Python 测试，记录真实测试结果。
- [ ] 对照 `MovementRules.gd` 逐项复核类型转换、零值策略和错误输入行为。
- [ ] 对所有 area obstacle 数据验证矩形尺寸、坐标和 openWhenFlag 引用；本轮未对 28 个 area 数据逐一展开。
- [ ] 追踪 `isBodyInTelegraph` 的全部调用点，确认各类 front/lane/ring 参数组合与单位向量约束。
- [ ] 完成阶段 2.1 剩余部分：地图数据、出口触发、区域转换、转换时玩家位置/朝向/enteredAreaId 的同步语义。
- [ ] Godot 真实迁移阶段再确定是否保留纯数学碰撞或采用引擎物理；不得在本轮提前定案。

## 11. 下一步

继续完成阶段 2.1 的地图与区域切换规则研究：读取 area 数据结构、出口定义、`story.js` 的 `checkExit`、`step.js` 的 transition 提交路径及相关测试。重点确认出口触发矩形、条件 flags、交互/leave/next_chapter 的区别、区域切换时位置与朝向如何更新、何时重置 perception，以及 checkpoint/autopilot 如何随章节转换。仍然只做研究，不改游戏规则。
