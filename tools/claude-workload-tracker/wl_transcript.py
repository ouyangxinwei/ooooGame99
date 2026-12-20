"""只读解析 Claude Code 本地 Transcript(JSONL)：Token 去重统计与时间区间。

只读取统计必需字段，不保存任何消息正文或工具输入输出。
依据：claude-code-workload-tracking-design-v0.2.md §6、§7、§10。
"""
import collections
import json
import os
from pathlib import Path

import wl_store as st

PARSER_VERSION = "0.1.0"
FIELDS = ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")
# 时间只用这三类记录。attachment 不用：本机样本中子代理开头会带入时间早于启动时刻的
# queued_command 附件，会把区间错误地向前拉长。
TIME_TYPES = ("user", "assistant", "system")
SYNTHETIC_MODEL = "<synthetic>"


def projects_dir():
    env = os.environ.get("CLAUDE_WORKLOAD_PROJECTS_DIR")
    if env:
        return Path(env)
    cfg = os.environ.get("CLAUDE_CONFIG_DIR")
    base = Path(cfg) if cfg else Path.home() / ".claude"
    return base / "projects"


def find_session_files(session_id):
    root = projects_dir()
    if not root.exists():
        return []
    return sorted(root.glob(f"*/{session_id}.jsonl"))


class Collector:
    """在一个任务范围内累计数据；message.id 在整个任务内全局去重。"""

    def __init__(self):
        self.messages = {}          # message.id -> {"group", "usage", "conflict"}
        self.cov = collections.Counter()
        self.missing_field = collections.Counter()   # (kind, model, field) -> 条数（按去重后消息）
        self.versions = collections.Counter()
        self.intervals = []         # {"kind", "source", "start", "end", "turn", "last"}

    # ----- Token -----
    def add_assistant(self, rec, kind):
        msg = rec.get("message")
        if not isinstance(msg, dict):
            self.cov["assistant_无message"] += 1
            return
        model = msg.get("model") or "未知模型"
        if model == SYNTHETIC_MODEL:
            self.cov["排除_synthetic"] += 1
            return
        if rec.get("isApiErrorMessage"):
            self.cov["排除_API错误"] += 1
            return
        usage = msg.get("usage")
        if not isinstance(usage, dict):
            self.cov["缺usage"] += 1
            return
        mid = msg.get("id")
        if not mid:
            self.cov["缺message_id_未计入"] += 1
            return
        self.cov["assistant行"] += 1
        values = tuple(usage[f] if isinstance(usage.get(f), int) else None for f in FIELDS)
        it = usage.get("iterations")
        if isinstance(it, list) and len(it) > 1:
            sums = tuple(sum((x.get(f) or 0) for x in it if isinstance(x, dict)) for f in FIELDS)
            if sums != values:
                self.cov["iterations多段且与顶层不一致"] += 1
        old = self.messages.get(mid)
        if old is None:
            self.messages[mid] = {"group": (kind, model), "usage": values, "conflict": False}
        else:
            self.cov["重复行_已去重"] += 1
            if old["group"][0] != kind:
                self.cov["跨文件重复_已去重"] += 1
            if old["usage"] != values:
                old["conflict"] = True

    def token_table(self):
        groups = {}
        conflicts = 0
        for m in self.messages.values():
            if m["conflict"]:
                conflicts += 1
                continue
            g = groups.setdefault(m["group"], {"messages": 0, **{f: 0 for f in FIELDS},
                                               **{f"missing_{f}": 0 for f in FIELDS}})
            g["messages"] += 1
            for f, v in zip(FIELDS, m["usage"]):
                if v is None:
                    g[f"missing_{f}"] += 1
                else:
                    g[f] += v
        rows = [{"kind": k, "model": mdl, **v} for (k, mdl), v in sorted(groups.items())]
        return rows, conflicts

    # ----- 文件扫描 -----
    def scan(self, path, kind, lo, hi, source):
        """扫描一个 Transcript 文件中 [lo, hi] 内的记录。返回该文件的时间点列表。"""
        points = []   # (ts, is_turn_start)
        has_turn_origin = False
        raw = []
        try:
            with open(path, encoding="utf-8") as f:
                for line in f:
                    if not line.strip():
                        continue
                    try:
                        rec = json.loads(line)
                    except json.JSONDecodeError:
                        self.cov["坏行"] += 1
                        continue
                    if not isinstance(rec, dict):
                        self.cov["坏行"] += 1
                        continue
                    if "turnOrigin" in rec:
                        has_turn_origin = True
                    raw.append(rec)
        except OSError:
            self.cov["文件不可读"] += 1
            return None
        for rec in raw:
            t = rec.get("type")
            if t not in TIME_TYPES:
                continue
            ts = st.parse_ts(rec.get("timestamp"))
            if ts is None:
                self.cov["缺时间戳"] += 1
                continue
            if ts < lo or (hi is not None and ts > hi):
                self.cov["边界外记录"] += 1
                continue
            if t in ("user", "assistant") and rec.get("version"):
                self.versions[rec["version"]] += 1
            if t == "assistant":
                self.add_assistant(rec, kind)
            points.append((ts, t == "user" and _is_turn_start(rec, has_turn_origin)))
        points.sort(key=lambda p: p[0])
        return points


def _is_turn_start(rec, has_turn_origin):
    if has_turn_origin:
        return rec.get("turnOrigin") in ("human", "peer")
    # 旧版本无 turnOrigin：非 meta、非工具结果的用户输入视为回合开始
    if rec.get("isMeta") or rec.get("isSidechain"):
        return False
    content = (rec.get("message") or {}).get("content")
    if isinstance(content, list):
        return not any(isinstance(x, dict) and x.get("type") == "tool_result" for x in content)
    return isinstance(content, str)


def turns_from_points(points):
    """按回合切分：每个回合开始于回合起点，结束于下一个回合起点之前的最后一条记录。"""
    turns = []
    cur = None
    for ts, is_start in points:
        if cur is None or is_start:
            if cur is not None:
                turns.append(cur)
            cur = [ts, ts]
        else:
            cur[1] = ts
    if cur is not None:
        turns.append(cur)
    return turns


def first_timestamp(path):
    try:
        with open(path, encoding="utf-8") as f:
            for line in f:
                try:
                    rec = json.loads(line)
                except json.JSONDecodeError:
                    continue
                if isinstance(rec, dict) and rec.get("type") in TIME_TYPES:
                    ts = st.parse_ts(rec.get("timestamp"))
                    if ts is not None:
                        return ts
    except OSError:
        return None
    return None


def read_subagent_meta(path):
    meta = path.with_name(path.name[: -len(".jsonl")] + ".meta.json")
    try:
        with open(meta, encoding="utf-8") as f:
            data = json.load(f)
        return {"agent_type": data.get("agentType"), "model": data.get("model")}
    except (OSError, json.JSONDecodeError):
        return {}


def collect_task(links, hi):
    """links: {session_id: link}；hi: 统计截止时间（None 表示不设上限）。"""
    col = Collector()
    sessions = []
    for sid, link in sorted(links.items(), key=lambda kv: kv[1]["linked_at"]):
        lo = st.parse_ts(link["linked_at"])
        kind = link.get("kind", "main")
        files = find_session_files(sid)
        info = {"session_id": sid, "kind": kind, "linked_at": link["linked_at"],
                "found": bool(files), "turns": 0, "subagents_included": 0, "subagents_excluded": 0}
        if not files:
            col.cov["会话文件未找到"] += 1
        for path in files:
            pts = col.scan(path, kind, lo, hi, sid)
            if pts:
                turns = turns_from_points(pts)
                info["turns"] += len(turns)
                for i, (a, b) in enumerate(turns):
                    col.intervals.append({"kind": kind, "source": sid, "start": a, "end": b,
                                          "last": i == len(turns) - 1})
            sub_dir = path.with_suffix("") / "subagents"
            if not sub_dir.is_dir():
                continue
            for sub in sorted(sub_dir.glob("agent-*.jsonl")):
                first = first_timestamp(sub)
                if first is None or first < lo or (hi is not None and first > hi):
                    if first is not None and first < lo:
                        info["subagents_excluded"] += 1
                    continue
                spts = col.scan(sub, "subagent", lo, hi, sid)
                if spts:
                    info["subagents_included"] += 1
                    col.intervals.append({"kind": "subagent", "source": sid,
                                          "start": spts[0][0], "end": spts[-1][0], "last": False,
                                          **read_subagent_meta(sub)})
        sessions.append(info)
    return col, sessions


def merge_seconds(intervals):
    spans = sorted((iv["start"], iv["end"]) for iv in intervals)
    total = 0.0
    cur_a = cur_b = None
    for a, b in spans:
        if cur_a is None:
            cur_a, cur_b = a, b
        elif a <= cur_b:
            cur_b = max(cur_b, b)
        else:
            total += (cur_b - cur_a).total_seconds()
            cur_a, cur_b = a, b
    if cur_a is not None:
        total += (cur_b - cur_a).total_seconds()
    return total


def sum_seconds(intervals):
    return sum((iv["end"] - iv["start"]).total_seconds() for iv in intervals)
