# 0096 视觉与战斗实验切片（第一轮程序 · 占位资源）

- 任务：[0096 Work Order](../../production/work-orders/archive/0096-chapter1-single-screen-high-quality-web-visual-combat-slice.md)
- 接口依据：[0096 美术资源—运行时接口约定 V0.1](../../production/work-orders/archive/0096-asset-runtime-interface-and-developer-prompt-v0.1.md)
- 美术需求：[0096 美术资源需求清单 V0.1](../../production/work-orders/archive/0096-art-asset-requirements-v0.1.md)
- 依据工程规范：software-development-standard-v0.1（实验目录不在规范第 3.1 节 `game/` 范围内，沿用其模块说明、依赖方向、日志、错误、测试与命名条款）
- 性质：**隔离实验原型**。规则、数值、玩家/怪物形象均为 prototype-only，不是正式第一章战斗、角色或敌人设定；不接入正式存档、剧情、玩家入口或部署。

## 本地启动

在**仓库根目录**启动静态服务器（实验会以相对路径只读导入 `game/` 中的纯函数，因此根目录必须是仓库根）：

```text
python -m http.server 8000
```

浏览器打开 `http://localhost:8000/experiments/0096-visual-combat-slice/`。不支持双击打开 HTML（`file://` 下浏览器会拦截 ES 模块）。

美术样张审查（第二轮检查 + 第三轮决定）：

- `http://localhost:8000/experiments/0096-visual-combat-slice/?art=p0`：第一场景背景、光照、玩家、怪物换成仓库 `asset/` 中的 P0 静态样张（原地引用，不复制、不修改）。所有动作暂用同一静态帧。可加 `&size=s|m|l`（显示高度候选）、`&pixelated=1`（强制最近邻）、`&collision=1`（显示碰撞/出口/身体框）、`&lighting=0`（关闭光照层）。
- `http://localhost:8000/experiments/0096-visual-combat-slice/art-review.html`：逐张实测（尺寸、Alpha、包围盒、洋红残边、像素网格、脚底基线）与放大/合成对比。
- 第三轮决定：高清平滑像素风；北/南为两个主要出口；西南小径为装饰；怪物显示高度 44 世界像素。具体出口/碰撞坐标由 0097 完成视觉对照后更新。
- 检查结论：[0096 P0 美术样张检查与真实画面适配报告](../../production/work-orders/archive/0096-p0-art-sample-review-v0.1.md)。

操作：WASD / 方向键移动；J 或空格普通攻击；K 技能；R 重开本场景；当前配置有北、南、东三个出口；东侧是第二轮遗留，去留未定。西南小径按制作人决定仅作装饰，不触发场景切换；画面下方按钮切换 低 / 标准 / 高 画质。地址加 `?log=debug` 输出 DEBUG 日志。

## 测试

```text
node --test "experiments/0096-visual-combat-slice/tests/*.test.js"
```

实验测试不放进根 `tests/`：根 `tests/**` 变更会触发 Pages 部署 workflow，且 `tests/` 结构按规范对应 `game/`。正式回归仍用根目录 `npm test`。

## 重新生成占位图

```text
node experiments/0096-visual-combat-slice/tools/generate-placeholders.mjs
```

脚本只用 Node 内置模块，按 `src/data/manifest.js` 的帧规格和 `src/data/slice-config.js` 的障碍物位置绘制原创占位像素图，输出到 `assets/`。占位图全部为原型临时资源（作者：本项目程序生成；无第三方素材）。

## 目录与职责

| 路径 | 职责 | 允许依赖 |
|---|---|---|
| `src/data/` | P0 样张覆盖层 `art-samples-p0.js`、资源清单 `manifest.js`、实验规则参数与场景布局 `slice-config.js`、画质档 `quality-presets.js`、界面文本 `ui-text.js`（纯数据） | 无 |
| `src/rules/` | 状态创建、玩家/怪物战斗、步进与场景出口（纯函数，无浏览器 API、无随机数、无时间读取） | `data`（经参数传入）、`game/rules` 纯函数 |
| `src/runtime/asset-catalog.js` | 资源 ID → 文件、加载、缓存、并发共享、缺图占位、按场景释放 | 注入的加载器/占位器 |
| `src/runtime/manifest-overlay.js` | 审查用清单覆盖与尺寸预设（纯函数） | 无 |
| `src/runtime/image-stats.js` | 素材像素实测：Alpha、包围盒、洋红残边、网格规整度、脚底基线（纯函数） | 无 |
| `src/animation/animation-player.js` | 动作/朝向解析、镜像、动作回退、帧索引、低帧率显示 | runtime（帧矩形） |
| `src/render/` | 只读快照 → Canvas：视图模型、角色/阴影/预警圈、特效与天气、预烘焙光照层、占位图绘制 | animation、rules 常量 |
| `src/input/keyboard-device.js` | 键盘 → 意图（move/attack/skill），R 键 → 重开命令 | 无 |
| `src/ui/hud.js` | HP、技能冷却、场景名、胜负/加载/缺图提示、画质按钮 | 无（命令由 app 注入） |
| `src/app/art-review-app.js` | 美术样张检查页（`art-review.html`） | data、runtime |
| `src/app/slice-app.js` | 唯一持有当前状态；固定步长循环、场景加载切换、重开、画质、视口尺寸、日志、致命错误停止 | 全部 |

状态唯一写入路径：`rules` 纯函数返回的新状态，或 `createSliceState`（开局 / 重开 / 进入场景）；`app` 替换并深冻结，其余模块只读。

## 复用的正式系统（只读导入，不复制）

| 来自 `game/` | 用途 |
|---|---|
| `rules/movement.js` `moveBody` `facingFor` | 玩家/怪物移动、矩形碰撞、贴墙滑动、朝向 |
| `rules/combat.js` `playerAttackRect` `isBodyInTelegraph` | 普通攻击矩形、技能范围与怪物预警圈命中几何 |
| `rules/checkpoints.js` `isInsideRect` | 场景出口区域判定 |
| `rules/constants.js` `STEP_SECONDS` `STEP_MS` | 1/60 s 固定逻辑步长 |
| `app/step-scheduler.js` | 真实时间 → 逻辑步数（单帧最多 5 步） |
| `app/viewport.js` `fitViewport` | 16:9 等比视口（实验只给 60% 窗口空间，外围留白） |
| `core/logger.js` `core/freeze.js` | 结构化日志、深冻结只读快照 |

未复用：正式 `rules/combat.js` 的遭遇流程 `updateEncounter`（绑定剧情事件、检查点和存档安全，且无技能），以及正式 `app/controller.js`、存档、区域与故事规则。实验战斗规则只在 `src/rules/slice-combat.js` 中实现，标注为实验规则。

## 接口实际形态

### 资源清单（`src/data/manifest.js`）

```js
assets: { "<assetId>": { type: "image", src: "<相对实验根的路径>", width?, height?, optional? } }
actors: { "actor.player": { defaultFacing, shadow: { radiusX, radiusY },
  actions: { "<action>": { "<facing>": Clip | { mirrorOf: "<facing>" }, fallbackAction?: "<action>" } } } }
effects: { "effect.player.skill01": { clip: Clip } }
scenes: { "<sceneId>": { background, lighting, lightingAlpha, weather: "leaves"|"mist", tint, actors: [...], effects: [...] } }
Clip = { assetId, frameWidth, frameHeight, frameCount, fps, loop, anchorX, anchorY, originX?, originY?, drawHeight? }
     | { assetId, frames: [{ x, y, w, h }], frameWidth, frameHeight, fps, loop, anchorX, anchorY, drawHeight? }
asset 可选 smoothing: true（高分辨率素材缩小时平滑缩放；默认最近邻）
```

- 动作 ID：`idle` `walk` `attack` `skill` `hit` `death`；朝向：`south` `north` `east` `west`。
- 解析顺序：所需朝向 → `mirrorOf` 镜像 → `defaultFacing` → 任意已有朝向；动作缺失 → `fallbackAction` → `idle`。
- 锚点 `anchorX/anchorY` 是帧内对齐逻辑脚底位置的像素。逻辑坐标就是脚底，碰撞框是脚底附近的小方块（玩家半宽 6，怪物半宽 8）。
- 帧尺寸、帧数、FPS、图集排布全部是清单数据；当前 32×32 / 48×48 只是占位选择，不是批准规格。
- `optional: true` 的资源（光照层）缺失时跳过并记 INFO；必需资源缺失时用洋红棋盘“MISSING”占位图（尺寸按清单帧规格推算）并记 WARN，HUD 显示缺失 ID。

### 资源目录（`src/runtime/asset-catalog.js`）

`assetIdsForScene(manifest, sceneId)`、`requiredAssetSize(manifest, assetId)`、`createAssetCatalog({ manifest, baseUrl, loadImage, makePlaceholder, logger })` → `ensure(ids)`（只加载未缓存的，复用缓存，并发共享；返回 `{ newlyLoaded, reused, failed }`）、`get(id)` → `{ status, image }`、`release(keepIds)`、`stats()`。

### 动画（`src/animation/animation-player.js`）

`resolveClip(manifest, actorKey, action, facing)` → `{ assetId, frames, fps, loop, anchorX, anchorY, mirrored, fallbackUsed, ... }`；`frameAt(resolved, elapsedSeconds, fpsScale)` → `{ index, frame, finished }`。动画时间取自规则状态的步数计数（`actionSteps` / `aiSteps`），动画不反向影响规则。

### 规则状态与意图

```js
state = { sceneId, step, outcome: "fighting"|"victory"|"defeat", pendingSceneChange: null|{ toSceneId },
  player: { x, y, facing, hp, maxHp, action, actionSteps, skillCooldown, invulnSteps },
  monster: { typeId, x, y, facing, hp, maxHp, ai: "idle"|"chase"|"windup"|"strike"|"recover"|"hurt"|"dead", aiSteps, invulnSteps, telegraph } }
intents = [{ type: "move", dx, dy }, { type: "attack" }, { type: "skill" }]
stepSlice(state, intents, config) -> { state, events }
```

语义事件：`attack-started` `attack-hit` `attack-missed` `skill-started` `skill-effect` `actor-hit` `actor-defeated` `monster-ai-changed` `scene-change-requested`；app 另记 `slice.scene.change.started/completed`。事件只用于表现与日志。未实现逐步的 `actor-moved` 事件（位置每帧从快照读取，避免每步事件/日志）。

### 画质档（`src/data/quality-presets.js`）

| 档 | 内部分辨率 | 动画显示帧率 | 天气粒子 | 命中火花 | 光照层 |
|---|---|---|---|---|---|
| 低 | 480×270（×1） | 50% | 0 | 4 | 关 |
| 标准 | 960×540（×2） | 100% | 28 | 10 | 开 |
| 高 | 1440×810（×3） | 100% | 70 | 18 | 开 |

画质只影响表现，不改变规则步长、命中范围和伤害。

## 当前状态与限制

- 第一轮程序闭环已实现；全部图像为程序生成的原创占位图，不代表目标美术品质。
- 未做：触屏/手柄输入、音频、正式技能序列帧、真实预烘焙光照美术、性能测量（Mac mini M2 / 集显 Windows）、Firefox 对照、制作人试玩。
- 不写 `drawHeight` 时 1 美术像素 = 1 世界像素（世界 480×270）；第二轮已加 `drawHeight`/`smoothing` 以支持高分辨率样张审查，正式像素密度路线待制作人决定。
