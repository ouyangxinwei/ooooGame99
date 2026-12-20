"""生成任务报告（JSON + Markdown）与敏感内容检查。"""
import json
import os
import re
from pathlib import Path

import wl_store as st
import wl_transcript as tr

KIND_LABEL = {"main": "主会话", "child": "子会话", "subagent": "子代理"}
FIELD_LABEL = {
    "input_tokens": "输入",
    "output_tokens": "输出",
    "cache_read_input_tokens": "缓存读取",
    "cache_creation_input_tokens": "缓存创建",
}
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
KNOWN_LIMITS = [
    "活跃时间为估算值：以 Transcript 记录时间划分回合，包含回合内等待用户批准或回答的时间，可能偏高；不是模型实际计算时间。",
    "每个会话的最后一个回合以最后一条记录为止；会话仍在进行或异常退出时可能不完整。",
    "Git 区间提交与未提交修改默认“归属不确定”，只有人工确认的提交才标为已确认。",
    "测试结果只来自人工补录；未补录即“未采集”。",
    "第一版不使用 Hooks；模型切换、复制类会话、上下文压缩后的 Transcript 行为未经本机验证。",
]


def fmt_dur(seconds):
    if seconds is None:
        return "—"
    s = int(round(seconds))
    return f"{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}（{seconds / 3600:.2f} 小时）"


def build(task, links, manual, now):
    hi = st.parse_ts(task["closed_at"]) if task["closed_at"] else None
    col, sessions = tr.collect_task(links, hi)
    rows, conflicts = col.token_table()
    totals = {f: sum(r[f] for r in rows) for f in tr.FIELDS}
    missing = {f: sum(r[f"missing_{f}"] for r in rows) for f in tr.FIELDS}

    start = st.parse_ts(task["started_at"])
    end = hi or now
    main_iv = [iv for iv in col.intervals if iv["kind"] != "subagent"]
    sub_iv = [iv for iv in col.intervals if iv["kind"] == "subagent"]

    repo = Path(task["repo"])
    start_git = task["start_git"]
    end_git = task["end_git"] or st.git_state(repo)
    commits, anomaly = st.git_commits_between(repo, start_git["sha"], end_git["sha"])
    confirmed = [c.lower() for c in manual["confirmed_commits"]]
    for c in commits or []:
        c["attribution"] = "已确认" if any(c["sha"].startswith(p) for p in confirmed) else "归属不确定"
    shortstat = st.git_shortstat(repo, start_git["sha"], end_git["sha"]) if commits else None

    coverage = dict(col.cov)
    if conflicts:
        coverage["同id_usage不一致_未计入"] = conflicts

    return {
        "report_version": 1,
        "task_id": task["task_id"],
        "number": task["number"],
        "name": task["name"],
        "status": task["status"],
        "generated_at": st.iso(now),
        "tool_version": st.TOOL_VERSION,
        "parser_version": tr.PARSER_VERSION,
        "claude_code_versions": dict(col.versions),
        "time": {
            "started_at": task["started_at"],
            "closed_at": task["closed_at"],
            "wall_clock_seconds": (end - start).total_seconds(),
            "wall_clock_final": hi is not None,
            "active_estimate_seconds": tr.merge_seconds(col.intervals),
            "agent_cumulative_seconds": tr.sum_seconds(col.intervals),
            "main_turns": len(main_iv),
            "subagent_intervals": len(sub_iv),
        },
        "tokens": {"rows": rows, "totals": totals, "missing": missing,
                   "dedup_key": "message.id（任务范围全局去重）"},
        "coverage": coverage,
        "sessions": sessions,
        "git": {
            "start": _git_public(start_git),
            "end": _git_public(end_git),
            "end_is_final": task["end_git"] is not None,
            "commits": commits,
            "anomaly": anomaly,
            "net_change_reference": shortstat,
        },
        "tests": manual["tests"],
        "known_limits": KNOWN_LIMITS,
    }


def _git_public(g):
    return {"sha": g["sha"], "branch": g["branch"], "clean": g["clean"],
            "uncommitted": g["uncommitted"], "recorded_at": g["recorded_at"]}


def render_md(r):
    t = r["time"]
    L = []
    L.append(f"# 工作量报告：{r['number']} {r['name']}")
    L.append("")
    L.append(f"- task_id：`{r['task_id']}`")
    L.append(f"- 状态：{'已结束' if r['status'] == 'closed' else '进行中（阶段报告）'}")
    L.append(f"- 报告生成时间（UTC）：{r['generated_at']}")
    L.append(f"- 工具版本 {r['tool_version']} / 解析器版本 {r['parser_version']}")
    vers = "、".join(f"{v}（{n}）" for v, n in sorted(r["claude_code_versions"].items())) or "—"
    L.append(f"- Transcript 中的 Claude Code 版本（记录数）：{vers}")
    L.append("")
    L.append("## 1. 时间")
    L.append("")
    L.append("| 口径 | 值 | 说明 |")
    L.append("|---|---|---|")
    wall_note = "登记开始至结束" if t["wall_clock_final"] else "登记开始至报告生成时（任务未结束）"
    L.append(f"| 任务墙钟历时 | {fmt_dur(t['wall_clock_seconds'])} | {wall_note}；不代表 Claude Code 工作时长 |")
    L.append(f"| 活跃时间 estimate | {fmt_dur(t['active_estimate_seconds'])} | **估算值**；主会话回合与子代理区间的并集 |")
    L.append(f"| 代理累计时长 | {fmt_dur(t['agent_cumulative_seconds'])} | 各区间直接相加，反映并行工作量，不是墙钟时间 |")
    L.append("")
    L.append(f"主会话回合数 {t['main_turns']}，子代理区间数 {t['subagent_intervals']}。")
    L.append("")
    L.append("## 2. Token")
    L.append("")
    L.append(f"去重规则：{r['tokens']['dedup_key']}；已排除 `<synthetic>` 与 API 错误记录。")
    L.append("")
    head = "| 来源 | 模型 | 消息数 | " + " | ".join(FIELD_LABEL[f] for f in tr.FIELDS) + " |"
    L.append(head)
    L.append("|---|---|---:|" + "---:|" * len(tr.FIELDS))
    for row in r["tokens"]["rows"]:
        vals = " | ".join(f"{row[f]:,}" + (f"（缺 {row['missing_' + f]}）" if row["missing_" + f] else "")
                          for f in tr.FIELDS)
        L.append(f"| {KIND_LABEL.get(row['kind'], row['kind'])} | {row['model']} | {row['messages']:,} | {vals} |")
    tot = r["tokens"]["totals"]
    n_msg = sum(row["messages"] for row in r["tokens"]["rows"])
    L.append(f"| **合计** | — | {n_msg:,} | " + " | ".join(f"**{tot[f]:,}**" for f in tr.FIELDS) + " |")
    L.append("")
    L.append("合计为各行相加（消息已在任务范围内去重，不存在父子重复）。四类 Token 含义不同，不应再相加成一个总数。")
    if any(r["tokens"]["missing"].values()):
        L.append("")
        L.append("注意：存在缺字段的消息，相应合计偏低，缺失不按 0 解释。")
    L.append("")
    L.append("## 3. 覆盖率与异常")
    L.append("")
    if r["coverage"]:
        for k, v in sorted(r["coverage"].items()):
            L.append(f"- {k}：{v}")
    else:
        L.append("- 无记录")
    L.append("")
    L.append("## 4. 关联会话")
    L.append("")
    L.append("| 会话 | 类型 | 关联时刻（UTC） | 找到文件 | 回合数 | 计入子代理 | 因早于关联而排除的子代理 |")
    L.append("|---|---|---|---|---:|---:|---:|")
    for s in r["sessions"]:
        L.append(f"| `{s['session_id'][:8]}` | {KIND_LABEL.get(s['kind'], s['kind'])} | {s['linked_at']} | "
                 f"{'是' if s['found'] else '否'} | {s['turns']} | {s['subagents_included']} | {s['subagents_excluded']} |")
    if not r["sessions"]:
        L.append("| — | — | — | — | 0 | 0 | 0 |")
    L.append("")
    g = r["git"]
    L.append("## 5. Git")
    L.append("")
    L.append(f"- 起点：`{g['start']['sha'][:12]}`（{g['start']['branch']}，工作区{'干净' if g['start']['clean'] else '有未提交修改'}）")
    end_label = "终点" if g["end_is_final"] else "当前（任务未结束）"
    L.append(f"- {end_label}：`{g['end']['sha'][:12]}`（{g['end']['branch']}，工作区{'干净' if g['end']['clean'] else '有未提交修改'}）")
    if g["anomaly"]:
        L.append(f"- 异常：{g['anomaly']}")
    if g["commits"]:
        L.append("")
        L.append("| 提交 | 时间 | 标题 | 归属 |")
        L.append("|---|---|---|---|")
        for c in g["commits"]:
            subj = c["subject"].replace("|", "\\|")
            L.append(f"| `{c['sha'][:8]}` | {c['committed_at']} | {subj} | {c['attribution']} |")
        L.append("")
        L.append(f"区间净变化（仅供参考，不等于任务贡献）：{g['net_change_reference'] or '—'}")
    elif g["commits"] is not None:
        L.append("- 区间内无提交。")
    unc = g["end"]["uncommitted"]
    if unc:
        L.append("")
        L.append(f"未提交修改 {len(unc)} 项（归属不确定）：" + "、".join(f"`{u['path']}`" for u in unc[:30])
                 + ("……" if len(unc) > 30 else ""))
    L.append("")
    L.append("## 6. 测试")
    L.append("")
    if r["tests"]:
        L.append("| 命令 | 执行时间 | 退出码 | 结果 | 补录时间 |")
        L.append("|---|---|---:|---|---|")
        for x in r["tests"]:
            cmd = x["command"].replace("|", "\\|")
            L.append(f"| `{cmd}` | {x.get('ran_at') or '—'} | {x['exit_code']} | {x['result']} | {x['recorded_at']} |")
        L.append("")
        L.append("以上为人工补录。")
    else:
        L.append("未采集（无人工补录记录）。")
    L.append("")
    L.append("## 7. 已知限制")
    L.append("")
    for item in r["known_limits"]:
        L.append(f"- {item}")
    L.append("")
    return "\n".join(L)


def sensitive_terms(task):
    terms = set()
    home = Path.home()
    terms.add(str(home))
    terms.add(str(home).replace("\\", "/"))
    if len(home.name) >= 4:
        terms.add(home.name)
    terms.add(task["repo"])
    terms.add(task["repo"].replace("\\", "/"))
    for key in ("CLAUDE_CODE_USER_EMAIL", "CLAUDE_CODE_ACCOUNT_UUID", "CLAUDE_CODE_ORGANIZATION_UUID"):
        if os.environ.get(key):
            terms.add(os.environ[key])
    return {t for t in terms if t}


def check_sensitive(text, terms):
    """返回发现的问题列表；为空表示通过。"""
    problems = []
    low = text.lower()
    for t in terms:
        if t.lower() in low:
            problems.append("含本机路径、用户名或账号标识")
            break
    if EMAIL_RE.search(text):
        problems.append("含邮箱地址")
    return problems


def to_json(r):
    return json.dumps(r, ensure_ascii=False, indent=2)
