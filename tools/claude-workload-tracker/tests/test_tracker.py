"""统计工具单元测试：只使用虚构的结构样本，不含任何真实 Transcript 内容。

运行：python -m unittest discover -s tools/claude-workload-tracker/tests
"""
import contextlib
import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

TOOL = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(TOOL))

import finish_task  # noqa: E402
import link_session  # noqa: E402
import start_task  # noqa: E402
import wl_report as rp  # noqa: E402
import wl_store as st  # noqa: E402
import wl_transcript as tr  # noqa: E402

FAR_PAST = "2020-01-01T00:00:00.000Z"


def ts(minute, second=0):
    return f"2030-01-01T10:{minute:02d}:{second:02d}.000Z"


def human(t, turn_origin=True):
    r = {"type": "user", "timestamp": t, "message": {"role": "user", "content": "（虚构提示）"},
         "version": "9.9.9"}
    if turn_origin:
        r["turnOrigin"] = "human"
    return r


def tool_result(t):
    return {"type": "user", "timestamp": t, "version": "9.9.9",
            "message": {"role": "user", "content": [{"type": "tool_result", "content": "x"}]}}


def assistant(t, mid, inp, out, cr, cc, model="model-a", **extra):
    return {"type": "assistant", "timestamp": t, "version": "9.9.9", **extra,
            "message": {"id": mid, "model": model, "usage": {
                "input_tokens": inp, "output_tokens": out,
                "cache_read_input_tokens": cr, "cache_creation_input_tokens": cc}}}


def write_jsonl(path, records, extra_lines=()):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        for r in records:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
        for line in extra_lines:
            f.write(line + "\n")


def run(fn, argv):
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        code = fn(argv)
    return code, out.getvalue(), err.getvalue()


class Env(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = Path(self.tmp.name)
        self.home = root / "data"
        self.projects = root / "projects"
        self.repo = root / "repo"
        self.repo.mkdir()
        self._env = {k: os.environ.get(k) for k in (
            "CLAUDE_WORKLOAD_HOME", "CLAUDE_WORKLOAD_PROJECTS_DIR", "CLAUDE_CODE_SESSION_ID",
            "CLAUDE_CODE_CHILD_SESSION")}
        os.environ["CLAUDE_WORKLOAD_HOME"] = str(self.home)
        os.environ["CLAUDE_WORKLOAD_PROJECTS_DIR"] = str(self.projects)
        os.environ.pop("CLAUDE_CODE_SESSION_ID", None)
        os.environ.pop("CLAUDE_CODE_CHILD_SESSION", None)
        self.git("init", "-q", "-b", "main")
        self.git("config", "user.email", "t@example.invalid")
        self.git("config", "user.name", "t")
        self.commit("a.txt", "one", "init")

    def tearDown(self):
        for k, v in self._env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        self.tmp.cleanup()

    def git(self, *args):
        return subprocess.run(["git", "-C", str(self.repo), *args], check=True,
                              capture_output=True, text=True).stdout.strip()

    def commit(self, name, text, msg):
        (self.repo / name).write_text(text, encoding="utf-8")
        self.git("add", name)
        self.git("commit", "-q", "-m", msg)
        return self.git("rev-parse", "HEAD")

    def start(self, number="T01"):
        code, out, _ = run(start_task.main, ["--number", number, "--name", "测试任务", "--repo", str(self.repo)])
        self.assertEqual(code, 0)
        return out.split("已登记任务：")[1].split()[0]

    def link(self, task_id, sid, linked_at=None):
        code, out, err = run(link_session.main, [task_id, "--session-id", sid])
        if code == 0 and linked_at:
            # 测试中把关联时刻改写为固定值，使样本时间可控
            p = st.task_dir(task_id) / "sessions.jsonl"
            lines = [json.loads(x) for x in p.read_text(encoding="utf-8").splitlines()]
            for x in lines:
                if x["session_id"] == sid:
                    x["linked_at"] = linked_at
            p.write_text("".join(json.dumps(x) + "\n" for x in lines), encoding="utf-8")
        return code, out, err


class TestTokens(Env):
    def test_dedup_by_message_id_and_exclusions(self):
        sid = "aaaaaaaa-0000-0000-0000-000000000001"
        proj = self.projects / "proj"
        write_jsonl(proj / f"{sid}.jsonl", [
            human(ts(0)),
            assistant(ts(1), "m1", 2, 10, 100, 5),
            assistant(ts(1), "m1", 2, 10, 100, 5),       # 拆行重复
            assistant(ts(1), "m1", 2, 10, 100, 5),
            tool_result(ts(2)),
            assistant(ts(3), "m2", 1, 20, 200, 0),
            assistant(ts(3), "syn", 0, 0, 0, 0, model="<synthetic>"),
            assistant(ts(3), "err", 9, 9, 9, 9, isApiErrorMessage=True),
            assistant(ts(4), "m3", 1, 1, 1, 1),
            assistant(ts(4), "m3", 1, 999, 1, 1),        # 同 id 不同 usage → 不计入
            {"type": "assistant", "timestamp": ts(5), "message": {"id": "m4", "model": "model-a",
                                                                  "usage": {"input_tokens": 3}}},
        ], extra_lines=["{坏行"])
        col, _ = tr.collect_task({sid: {"linked_at": FAR_PAST, "kind": "main"}}, None)
        rows, conflicts = col.token_table()
        self.assertEqual(conflicts, 1)
        self.assertEqual(len(rows), 1)
        row = rows[0]
        self.assertEqual(row["messages"], 3)                 # m1, m2, m4
        self.assertEqual(row["input_tokens"], 2 + 1 + 3)
        self.assertEqual(row["output_tokens"], 10 + 20)      # m4 缺 output，不当作 0 相加
        self.assertEqual(row["missing_output_tokens"], 1)
        self.assertEqual(col.cov["排除_synthetic"], 1)
        self.assertEqual(col.cov["排除_API错误"], 1)
        self.assertEqual(col.cov["坏行"], 1)
        self.assertEqual(col.cov["重复行_已去重"], 3)

    def test_subagent_split_by_model_and_cross_file_dedup(self):
        sid = "aaaaaaaa-0000-0000-0000-000000000002"
        proj = self.projects / "proj"
        write_jsonl(proj / f"{sid}.jsonl", [human(ts(0)), assistant(ts(1), "p1", 1, 1, 1, 1)])
        write_jsonl(proj / sid / "subagents" / "agent-x.jsonl", [
            human(ts(2)), assistant(ts(3), "s1", 5, 5, 5, 5, model="model-b"),
            assistant(ts(3), "p1", 1, 1, 1, 1)])     # 与主会话重复的 id 只计一次
        col, sessions = tr.collect_task({sid: {"linked_at": FAR_PAST, "kind": "main"}}, None)
        rows, _ = col.token_table()
        groups = {(r["kind"], r["model"]): r["messages"] for r in rows}
        self.assertEqual(groups, {("main", "model-a"): 1, ("subagent", "model-b"): 1})
        self.assertEqual(col.cov["跨文件重复_已去重"], 1)
        self.assertEqual(sessions[0]["subagents_included"], 1)


class TestTime(Env):
    def test_turns_union_and_cumulative_with_out_of_order_lines(self):
        sid = "aaaaaaaa-0000-0000-0000-000000000003"
        proj = self.projects / "proj"
        # 文件顺序乱序；回合1 10:00-10:10，回合2 10:20-10:30
        write_jsonl(proj / f"{sid}.jsonl", [
            human(ts(20)), assistant(ts(10), "a1", 1, 1, 1, 1), human(ts(0)),
            assistant(ts(30), "a2", 1, 1, 1, 1), tool_result(ts(5)),
        ])
        # 子代理 10:05-10:25，与两个回合都重叠
        write_jsonl(proj / sid / "subagents" / "agent-y.jsonl", [
            human(ts(5)), assistant(ts(25), "s", 1, 1, 1, 1)])
        col, sessions = tr.collect_task({sid: {"linked_at": FAR_PAST, "kind": "main"}}, None)
        self.assertEqual(sessions[0]["turns"], 2)
        self.assertEqual(tr.merge_seconds(col.intervals), 30 * 60)          # 并集 10:00-10:30
        self.assertEqual(tr.sum_seconds(col.intervals), (10 + 10 + 20) * 60)

    def test_link_boundary_excludes_earlier_records_and_subagents(self):
        sid = "aaaaaaaa-0000-0000-0000-000000000004"
        proj = self.projects / "proj"
        write_jsonl(proj / f"{sid}.jsonl", [
            human(ts(0)), assistant(ts(1), "old", 100, 100, 100, 100),
            human(ts(10)), assistant(ts(12), "new", 1, 2, 3, 4)])
        write_jsonl(proj / sid / "subagents" / "agent-early.jsonl", [
            human(ts(4)), assistant(ts(11), "e", 7, 7, 7, 7)])
        col, sessions = tr.collect_task({sid: {"linked_at": ts(9), "kind": "main"}}, None)
        rows, _ = col.token_table()
        self.assertEqual([(r["input_tokens"], r["output_tokens"]) for r in rows], [(1, 2)])
        self.assertEqual(sessions[0]["subagents_excluded"], 1)
        self.assertEqual(tr.merge_seconds(col.intervals), 2 * 60)

    def test_subagent_stale_attachments_ignored(self):
        # 回归：子代理开头带入时间较早的附件，不得把子代理判为“早于关联”，也不得拉长区间
        sid = "aaaaaaaa-0000-0000-0000-000000000007"
        proj = self.projects / "proj"
        write_jsonl(proj / f"{sid}.jsonl", [human(ts(10)), assistant(ts(11), "p", 1, 1, 1, 1)])
        write_jsonl(proj / sid / "subagents" / "agent-z.jsonl", [
            {"type": "attachment", "timestamp": ts(1), "isSidechain": True},
            human(ts(20)), assistant(ts(22), "s", 1, 1, 1, 1)])
        col, sessions = tr.collect_task({sid: {"linked_at": ts(5), "kind": "main"}}, None)
        self.assertEqual(sessions[0]["subagents_included"], 1)
        self.assertEqual(sessions[0]["subagents_excluded"], 0)
        sub = [iv for iv in col.intervals if iv["kind"] == "subagent"][0]
        self.assertEqual((sub["end"] - sub["start"]).total_seconds(), 2 * 60)

    def test_close_upper_bound(self):
        sid = "aaaaaaaa-0000-0000-0000-000000000005"
        write_jsonl(self.projects / "p" / f"{sid}.jsonl", [
            human(ts(0)), assistant(ts(1), "in", 1, 1, 1, 1), human(ts(30)), assistant(ts(31), "out", 5, 5, 5, 5)])
        col, _ = tr.collect_task({sid: {"linked_at": FAR_PAST, "kind": "main"}}, st.parse_ts(ts(20)))
        rows, _ = col.token_table()
        self.assertEqual(rows[0]["messages"], 1)

    def test_legacy_transcript_without_turn_origin(self):
        sid = "aaaaaaaa-0000-0000-0000-000000000006"
        write_jsonl(self.projects / "p" / f"{sid}.jsonl", [
            human(ts(0), False), tool_result(ts(1)), assistant(ts(2), "x", 1, 1, 1, 1),
            human(ts(10), False), assistant(ts(11), "y", 1, 1, 1, 1)])
        _, sessions = tr.collect_task({sid: {"linked_at": FAR_PAST, "kind": "main"}}, None)
        self.assertEqual(sessions[0]["turns"], 2)


class TestLinking(Env):
    def test_link_idempotent_and_parallel_tasks_isolated(self):
        t1 = self.start("T01")
        t2 = self.start("T02")
        s1, s2 = "bbbbbbbb-0000-0000-0000-000000000001", "bbbbbbbb-0000-0000-0000-000000000002"
        self.assertEqual(self.link(t1, s1)[0], 0)
        first = st.read_links(t1)[s1]["linked_at"]
        code, out, _ = self.link(t1, s1)
        self.assertEqual(code, 0)
        self.assertIn("未改变", out)
        self.assertEqual(st.read_links(t1)[s1]["linked_at"], first)
        self.assertEqual(self.link(t2, s2)[0], 0)
        self.assertEqual(set(st.read_links(t1)), {s1})
        self.assertEqual(set(st.read_links(t2)), {s2})
        code, _, err = self.link(t2, s1)            # 同一会话不能属于两个任务
        self.assertEqual(code, 2)
        self.assertIn(t1, err)

    def test_session_id_from_env_and_child_kind(self):
        t1 = self.start()
        os.environ["CLAUDE_CODE_SESSION_ID"] = "cccccccc-0000-0000-0000-000000000001"
        os.environ["CLAUDE_CODE_CHILD_SESSION"] = "1"
        self.assertEqual(run(link_session.main, [t1])[0], 0)
        self.assertEqual(st.read_links(t1)["cccccccc-0000-0000-0000-000000000001"]["kind"], "child")

    def test_closed_task_rejects_link_and_close_is_stable(self):
        t1 = self.start()
        self.assertEqual(run(finish_task.main, [t1, "--close"])[0], 0)
        closed_at = st.load_task(t1)["closed_at"]
        self.assertEqual(self.link(t1, "dddddddd-0000-0000-0000-000000000001")[0], 2)
        self.assertEqual(run(finish_task.main, [t1, "--close"])[0], 0)
        self.assertEqual(st.load_task(t1)["closed_at"], closed_at)

    def test_unknown_task(self):
        self.assertEqual(self.link("NOPE-1", "eeeeeeee-0000-0000-0000-000000000001")[0], 2)


class TestReport(Env):
    def test_git_attribution_tests_and_rerun_stable(self):
        t1 = self.start()
        sid = "ffffffff-0000-0000-0000-000000000001"
        self.link(t1, sid, linked_at=FAR_PAST)
        # 时间须早于结束时刻（结束后的记录按设计不计入）
        write_jsonl(self.projects / "p" / f"{sid}.jsonl", [
            human("2025-01-01T10:00:00.000Z"), assistant("2025-01-01T10:01:00.000Z", "m", 1, 2, 3, 4)])
        c1 =self.commit("b.txt", "two", "feat: mine")
        self.commit("c.txt", "three", "feat: someone else")
        (self.repo / "a.txt").write_text("modified", encoding="utf-8")   # 状态行以空格开头
        (self.repo / "dirty.txt").write_text("x", encoding="utf-8")
        self.assertEqual(run(finish_task.main, [t1, "--confirm-commit", c1[:10]])[0], 0)
        code, _, _ = run(finish_task.main, [t1, "--add-test", "--command", "node --test",
                                            "--exit-code", "0", "--result", "通过"])
        self.assertEqual(code, 0)
        self.assertEqual(run(finish_task.main, [t1, "--close"])[0], 0)
        r1 = json.loads((st.task_dir(t1) / "report.json").read_text(encoding="utf-8"))
        attrs = [c["attribution"] for c in r1["git"]["commits"]]
        self.assertEqual(attrs, ["已确认", "归属不确定"])
        self.assertEqual(r1["git"]["end"]["uncommitted"],
                         [{"status": "M", "path": "a.txt"}, {"status": "??", "path": "dirty.txt"}])
        self.assertEqual(r1["tests"][0]["exit_code"], 0)
        self.assertEqual(r1["tokens"]["totals"]["cache_creation_input_tokens"], 4)
        md = (st.task_dir(t1) / "report.md").read_text(encoding="utf-8")
        self.assertIn("估算值", md)
        self.assertNotIn(str(self.repo), md)
        # 结束后重跑结果一致（生成时间除外）
        run(finish_task.main, [t1])
        r2 = json.loads((st.task_dir(t1) / "report.json").read_text(encoding="utf-8"))
        r1.pop("generated_at"), r2.pop("generated_at")
        self.assertEqual(r1, r2)

    def test_tests_default_not_collected_and_rewind_anomaly(self):
        t1 = self.start()
        self.commit("b.txt", "two", "x")
        task = st.load_task(t1)
        task["start_git"]["sha"] = self.commit("c.txt", "3", "y")   # 起点不是终点祖先
        self.git("reset", "-q", "--hard", "HEAD~2")
        st.save_task(task)
        self.assertEqual(run(finish_task.main, [t1])[0], 0)
        md = (st.task_dir(t1) / "report.md").read_text(encoding="utf-8")
        self.assertIn("未采集", md)
        self.assertIn("不是终点 SHA 的祖先", md)

    def test_sensitive_content_blocks_report(self):
        t1 = self.start()
        code, _, err = run(finish_task.main, [t1, "--add-test", "--command", f"cat {Path.home()}/x",
                                              "--exit-code", "1", "--result", "失败"])
        self.assertEqual(code, 2)
        self.assertIn("报告未写出", err)
        self.assertFalse((st.task_dir(t1) / "report.md").exists())

    def test_missing_transcript_is_reported(self):
        t1 = self.start()
        self.link(t1, "99999999-0000-0000-0000-000000000001", linked_at=FAR_PAST)
        self.assertEqual(run(finish_task.main, [t1])[0], 0)
        r = json.loads((st.task_dir(t1) / "report.json").read_text(encoding="utf-8"))
        self.assertEqual(r["coverage"]["会话文件未找到"], 1)
        self.assertFalse(r["sessions"][0]["found"])

    def test_email_detection(self):
        self.assertTrue(rp.check_sensitive("contact a.b@example.com", set()))
        self.assertFalse(rp.check_sensitive("@types/node claude-opus-5-5", set()))


if __name__ == "__main__":
    unittest.main()
