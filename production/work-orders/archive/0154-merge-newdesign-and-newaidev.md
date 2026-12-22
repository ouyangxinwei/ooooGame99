# 0154：合并 newDesign 与 newAIDev

> **已归档（2026-12-22）。** 最终结果见[归档索引](README.md)；游戏规则以 `design/` 为准。文中的状态和“待实施”是当时的记录。

- 性质：文档整理（不改变已批准设计）
- 状态：已完成（2026-12-22）
- 批准：制作人 2026-12-22 同意合并方案，并要求暂停新功能开发
- 合并前版本：提交 `73ee46c`

## 1. 原因

仓库里有两套设计目录和两份“唯一任务清单”，两个 new 目录还写着“独立维护”，难以判断以哪份为准。

## 2. 去向

| 原位置 | 现在 |
|---|---|
| `newDesign/00-总体规划` 的玩法部分、`02`、`05` | [design/06-proposals](../../../design/06-proposals/README.md) |
| `newDesign/01`、`03`、`04` 和开发原则 | [06-engineering/foundation-proposals](../../06-engineering/foundation-proposals/README.md)；“游戏类型扩展”进提案区 |
| 持续开发规范、执行提示词 | [00-governance](../../00-governance/) |
| `newDesign/07` 任务清单 | [开发任务链](../development-task-chain.md) |
| `newDesign/07` 两份规格 | [module-specs](../../06-engineering/module-specs/) |
| `newDesign/99` | [原设计决策记录](../../03-progress-records/new-design-decision-log.md) |
| `newDesign/00-现有游戏分析`、`06`、旧说明 | [归档](../../90-archive/new-design/README.md) |
| `newAIDev/` | [07-ai-development-system](../../07-ai-development-system/README.md) |

共搬移 80 个文件，没有删除内容。原文用 Git 移动，历史可查。

## 3. 同时处理

- 任务只以任务中心为准，任务链改为它的下级清单。
- 提案、工程提案和归档文件都加上状态说明；提案与正式设计的差异列在提案区首页。
- 从参考研究提炼出[通用设计经验](../../../design/06-proposals/general-design-lessons.md)。
- 更新 `README.md`、`AGENTS.md` 和两份权威索引。
- 修好 43 处合并前就失效的文档链接（只改路径，不改内容）。

## 4. 没有改变

正式设计规则、代码、测试、存档和游戏数据。

## 5. 待定

- 参考游戏研究原文移到哪个独立资料库。
- 哪些提案要采用；何时恢复开发。
