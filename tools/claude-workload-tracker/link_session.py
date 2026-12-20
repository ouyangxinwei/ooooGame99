"""把当前 Claude Code 会话关联到已登记的任务。

用法（在需要统计的会话内由 Claude 执行）：python link_session.py <task_id>
会话 ID 读取环境变量 CLAUDE_CODE_SESSION_ID；在会话外执行时可用 --session-id 指定。
只统计关联时刻（linked_at）之后的数据；重复执行不会改变最早的关联时刻。
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wl_store as st  # noqa: E402

SESSION_ID_RE = st.re.compile(r"^[0-9A-Za-z-]{8,64}$")


def main(argv=None):
    st.setup_console()
    ap = argparse.ArgumentParser(description="关联会话到任务")
    ap.add_argument("task_id")
    ap.add_argument("--session-id", help="会话 ID（默认读取 CLAUDE_CODE_SESSION_ID）")
    args = ap.parse_args(argv)
    try:
        task = st.load_task(args.task_id)
        if task["status"] != "open":
            raise st.UserError(f"任务 {args.task_id} 已结束，不再接受新的会话关联。")
        sid = args.session_id or os.environ.get("CLAUDE_CODE_SESSION_ID")
        if not sid:
            raise st.UserError("拿不到会话 ID：请在 Claude Code 会话内执行，或用 --session-id 指定。")
        if not SESSION_ID_RE.match(sid):
            raise st.UserError(f"会话 ID 格式不正确：{sid!r}")
        for other in st.iter_task_ids():
            if other != args.task_id and sid in st.read_links(other):
                raise st.UserError(
                    f"该会话已关联到任务 {other}。一个会话只能属于一个任务，请人工决定后处理。")
        existing = st.read_links(args.task_id).get(sid)
        if existing:
            print(f"该会话已关联到 {args.task_id}，关联时刻 {existing['linked_at']}（未改变）。")
            return 0
        rec = {
            "session_id": sid,
            "linked_at": st.iso(st.utcnow()),
            "kind": "child" if os.environ.get("CLAUDE_CODE_CHILD_SESSION") == "1" else "main",
            "claude_code_version": st.claude_code_version(),
        }
        st.append_jsonl(st.task_dir(args.task_id) / "sessions.jsonl", rec)
    except st.UserError as e:
        print(f"错误：{e}", file=sys.stderr)
        return 2
    kind = "由其他会话启动的子会话" if rec["kind"] == "child" else "主会话"
    print(f"已关联：会话 {sid} → 任务 {args.task_id}（{kind}）")
    print(f"关联时刻（UTC）：{rec['linked_at']}；此前的会话记录不计入统计。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
