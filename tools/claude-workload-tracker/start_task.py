"""登记一项需要统计的开发任务。

用法：python start_task.py --number 0036 --name "任务名称" [--repo 仓库路径]
"""
import argparse
import os
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wl_store as st  # noqa: E402


def main(argv=None):
    st.setup_console()
    ap = argparse.ArgumentParser(description="登记任务")
    ap.add_argument("--number", required=True, help="任务编号，如 0036")
    ap.add_argument("--name", required=True, help="任务名称")
    ap.add_argument("--repo", default=".", help="Git 仓库路径（默认当前目录）")
    args = ap.parse_args(argv)
    try:
        if not st.TASK_ID_RE.match(args.number):
            raise st.UserError("任务编号只能包含字母、数字、点、下划线和连字符。")
        repo = Path(args.repo).resolve()
        git = st.git_state(repo)
        now = st.utcnow()
        task_id = f"{args.number}-{now.strftime('%Y%m%dT%H%M%SZ')}"
        if (st.task_dir(task_id) / "task.json").exists():
            raise st.UserError(f"任务已存在：{task_id}，请稍后重试。")
        task = {
            "task_id": task_id,
            "number": args.number,
            "name": args.name,
            "status": "open",
            "started_at": st.iso(now),
            "closed_at": None,
            "repo": str(repo),
            "start_git": git,
            "end_git": None,
            "tool_version": st.TOOL_VERSION,
            "claude_code_version_at_start": st.claude_code_version(),
        }
        st.save_task(task)
    except st.UserError as e:
        print(f"错误：{e}", file=sys.stderr)
        return 2
    print(f"已登记任务：{task_id}")
    print(f"开始时间（UTC）：{task['started_at']}")
    print(f"起始 Git：{git['sha'][:12]}（{git['branch']}，工作区{'干净' if git['clean'] else '有未提交修改'}）")
    print(f"下一步：在每个参与该任务的 Claude Code 会话中执行 link_session.py {task_id}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
