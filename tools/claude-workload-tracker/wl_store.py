"""任务登记、会话关联、Git 只读采集的公共函数（仅标准库）。

依据：production/06-engineering/claude-code-workload-tracking-design-v0.2.md
"""
import datetime
import json
import os
import re
import subprocess
import sys
from pathlib import Path

TOOL_VERSION = "0.1.0"

TASK_ID_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$")


class UserError(Exception):
    """可预期的使用错误：打印信息并以退出码 2 结束。"""


def setup_console():
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8")
        except (AttributeError, ValueError):
            pass


# ---------- 时间 ----------

def utcnow():
    return datetime.datetime.now(datetime.timezone.utc)


def iso(dt):
    return dt.astimezone(datetime.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def parse_ts(value):
    """解析 ISO 8601 时间；无法解析返回 None。无时区的值按 UTC 处理。"""
    if not isinstance(value, str) or not value:
        return None
    try:
        dt = datetime.datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=datetime.timezone.utc)
    return dt


# ---------- 数据目录 ----------

def data_home():
    env = os.environ.get("CLAUDE_WORKLOAD_HOME")
    return Path(env) if env else Path.home() / ".claude-workload"


def tasks_root():
    return data_home() / "tasks"


def task_dir(task_id):
    if not TASK_ID_RE.match(task_id or ""):
        raise UserError(f"task_id 格式不正确：{task_id!r}")
    return tasks_root() / task_id


def write_json_atomic(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, path)


def append_jsonl(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "a", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(obj, ensure_ascii=False) + "\n")


def load_task(task_id):
    path = task_dir(task_id) / "task.json"
    if not path.exists():
        raise UserError(f"任务不存在：{task_id}（请先执行 start_task.py）")
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def save_task(task):
    write_json_atomic(task_dir(task["task_id"]) / "task.json", task)


def read_links(task_id):
    """读取会话关联；同一会话多次关联只保留最早的 linked_at。返回 {session_id: link}。"""
    path = task_dir(task_id) / "sessions.jsonl"
    links = {}
    if not path.exists():
        return links
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                rec = json.loads(line)
            except json.JSONDecodeError:
                continue
            sid = rec.get("session_id")
            ts = parse_ts(rec.get("linked_at"))
            if not sid or ts is None:
                continue
            old = links.get(sid)
            if old is None or ts < parse_ts(old["linked_at"]):
                links[sid] = rec
    return links


def iter_task_ids():
    root = tasks_root()
    if not root.exists():
        return []
    return sorted(p.name for p in root.iterdir() if (p / "task.json").exists())


def load_manual(task_id):
    path = task_dir(task_id) / "manual.json"
    if not path.exists():
        return {"tests": [], "confirmed_commits": []}
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    data.setdefault("tests", [])
    data.setdefault("confirmed_commits", [])
    return data


def save_manual(task_id, data):
    write_json_atomic(task_dir(task_id) / "manual.json", data)


# ---------- 环境 ----------

def claude_code_version():
    """从当前会话环境读取 Claude Code 版本；拿不到返回 None。"""
    m = re.search(r"claude-code_(\d+)-(\d+)-(\d+)", os.environ.get("AI_AGENT", ""))
    if m:
        return ".".join(m.groups())
    m = re.search(r"claude-code[\\/](\d+\.\d+\.\d+)", os.environ.get("CLAUDE_CODE_EXECPATH", ""))
    return m.group(1) if m else None


# ---------- Git（只读） ----------

def git(repo, *args, strip=True):
    proc = subprocess.run(
        ["git", "-C", str(repo), *args],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    out = proc.stdout.strip() if strip else proc.stdout.rstrip("\n")
    return proc.returncode, out


def git_state(repo):
    rc, sha = git(repo, "rev-parse", "HEAD")
    if rc != 0:
        raise UserError(f"不是可用的 Git 仓库：{repo}")
    _, branch = git(repo, "rev-parse", "--abbrev-ref", "HEAD")
    # 不能 strip：首行状态码可能以空格开头（如 " M path"）
    _, status = git(repo, "status", "--porcelain=v1", "--untracked-files=all", strip=False)
    paths = []
    for line in status.splitlines():
        if len(line) > 3:
            paths.append({"status": line[:2].strip(), "path": line[3:]})
    return {
        "sha": sha,
        "branch": branch,
        "clean": not paths,
        "uncommitted": paths,
        "recorded_at": iso(utcnow()),
    }


def git_commits_between(repo, start_sha, end_sha):
    """返回 (commits, anomaly)。起点不是终点祖先时 commits 为 None。"""
    if start_sha == end_sha:
        return [], None
    rc, _ = git(repo, "merge-base", "--is-ancestor", start_sha, end_sha)
    if rc != 0:
        return None, "起点 SHA 不是终点 SHA 的祖先（可能发生回退或分支切换），不计算区间。"
    rc, out = git(repo, "log", "--reverse", "--format=%H%x09%cI%x09%s", f"{start_sha}..{end_sha}")
    if rc != 0:
        return None, "无法读取提交区间。"
    commits = []
    for line in out.splitlines():
        parts = line.split("\t", 2)
        if len(parts) == 3:
            commits.append({"sha": parts[0], "committed_at": parts[1], "subject": parts[2]})
    return commits, None


def git_shortstat(repo, start_sha, end_sha):
    rc, out = git(repo, "diff", "--shortstat", start_sha, end_sha)
    return out if rc == 0 else None
