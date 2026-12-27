# GitHub Actions 工作流说明

本目录用于存放 GitHub Actions 自动化工作流配置文件（YAML）。每个工作流应明确触发范围和职责。

## 当前文件

### deploy-prototype.yml

**用途：先运行正式项目测试，测试通过后把游戏站点部署到 GitHub Pages。**（文件名沿用旧名称，以免影响已有引用。）

主要执行过程：
1. `main` 分支中的正式游戏相关文件变更时自动触发；也可以在 GitHub Actions 页面手动启动。
2. 检出仓库代码，按 `package.json` 中 `engines.node` 指定的版本安装 Node.js（当前为 Node 26）。
3. 运行正式项目测试。
4. 选择部署目录并部署到 GitHub Pages。

此工作流负责正式站点部署。其详细触发条件、测试门禁与部署规则以工作流文件本身为准。

### test-game-node26.yml

**用途：运行全部正式测试，不部署。** 推送到 `main` 且 `game/`、`tests/`、`design/`、`production/`、`scripts/` 或 `package.json` 有变化时运行；也可以手动启动。只改设计文件时也会检查。

### 只能手动启动的旧流程

`0097-generate-scene-overlay.yml`、`0120-a01-background-review.yml` 和 `prepare-character-sprites.yml` 是已经用完的图片生成流程。它们会直接提交到 `main`，所以从 0202 起只能手动启动。

### cross-engine-ch01-vectors-node26.yml

**用途：从当前正式游戏实现生成 CH01 跨引擎行为向量，不建立或启动任何真实引擎工程。**

触发方式：
- main 推送或 Pull Request 修改跨引擎研究文档、向量生成器、游戏源码/数据、相关测试或工作流。
- 也可在 GitHub Actions 页面手动启动。

执行过程：
1. 使用 `package.json` 的 Node 26 版本基线。
2. 运行 CASE-01～CASE-05 对应的现有正式测试文件。
3. 执行 `scripts/generate-cross-engine-vectors.mjs`，生成五个 JSON 和 manifest。
4. 将生成目录上传为 30 天有效的 Actions artifact。

**边界：**生成器只写入 `todoCommon/优先做/26-cross-engine-development/vectors/`；工作流不提交生成文件、不修改正式游戏代码、不部署、不运行 Unreal / Unity / Godot。只有工作流成功且 artifact 存在，才能认定向量生成阶段完成。

### c01-reference-model-node26.yml

**用途：只验证 C01 引擎无关参考模型在项目 Node.js 26 基线下的自动化测试。**

触发方式：
- 推送到 `main` 时，C01 参考模型目录、该工作流文件或 `package.json` 发生变化。
- Pull Request 修改上述路径时。
- 在 GitHub Actions 页面手动选择该工作流并执行。

执行过程：
1. 只读检出仓库。
2. 通过 `package.json` 的 `engines.node` 字段设置 Node.js 版本，不另设第二个版本号来源。
3. 输出实际 Node.js 版本。
4. 在 C01 参考模型目录执行 `node --test c01-reference-model.test.mjs`。

**边界：**
- 不执行 `npm install`，不安装第三方依赖。
- 不运行游戏正式项目测试，不上传 Pages artifact，不调用部署 action。
- 不修改或替代 `deploy-prototype.yml`；两者是独立工作流。
- 该工作流通过只代表 C01 参考模型测试在 Node.js 26 下通过，不代表 Godot、Unity、Unreal 或真实游戏场景验证通过。

## 变更约定

- 修改部署工作流须遵守[软件开发规范](../../production/06-engineering/software-development-standard-v0.1.md)第 13.2 节及第 14 节。
- 修改 C01 专项验证工作流不得扩大为正式游戏部署或引擎构建。

### 0120-a01-background-review.yml

**用途：把正式 A01 背景 PNG 转成可复核的原图审查图、逻辑坐标叠加图和映射参数 JSON。**

触发方式：
- 只能在 GitHub Actions 页面手动启动（0202 起）。

边界：
- 只生成审查证据，不改游戏运行时代码、碰撞、剧情或存档。
- 生成结果提交到 `production/work-orders/assets/`；流程只能手动启动，所以不会循环运行。
- 宽高比接近只代表可建立初始坐标投影，不代表真实美术地标映射已经人工确认。

- **0120 A01 背景审查工作流补充：**除原图和逻辑叠加图外，还生成 obstacle / 地标局部放大 contact sheet，以及源图像素↔逻辑坐标裁剪索引。局部图只用于人工边界审查，不会自动更改碰撞配置。
