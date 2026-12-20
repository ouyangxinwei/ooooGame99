"""生成任务报告；可补录测试、确认 Git 提交归属、结束任务。

用法：
  python finish_task.py <task_id>                         生成阶段报告（可反复执行）
  python finish_task.py <task_id> --add-test --command "node --test" --exit-code 0 --result "通过 12/12" [--ran-at 时间]
  python finish_task.py <task_id> --confirm-commit <SHA> [--confirm-commit <SHA> ...]
  python finish_task.py <task_id> --close                 记录结束时间与结束 Git 状态并生成最终报告
  任一用法可加 --export <文件路径>，把通过敏感检查的 Markdown 报告另存一份（例如放入仓库）。
"""
import argparse
import os
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wl_store as st  # noqa: E402
import wl_report as rp  # noqa: E402


def main(argv=None):
    st.setup_console()
    ap = argparse.ArgumentParser(description="生成任务报告")
    ap.add_argument("task_id")
    ap.add_argument("--close", action="store_true", help="结束任务")
    ap.add_argument("--add-test", action="store_true", help="人工补录一条测试结果")
    ap.add_argument("--command", help="测试命令（与 --add-test 一起使用）")
    ap.add_argument("--exit-code", type=int, help="退出码（与 --add-test 一起使用）")
    ap.add_argument("--result", help="结果摘要（与 --add-test 一起使用）")
    ap.add_argument("--ran-at", help="执行时间（可选）")
    ap.add_argument("--confirm-commit", action="append", default=[], help="人工确认属于本任务的提交 SHA")
    ap.add_argument("--export", help="另存 Markdown 报告的路径")
    args = ap.parse_args(argv)
    try:
        task = st.load_task(args.task_id)
        manual = st.load_manual(args.task_id)
        changed = False
        if args.add_test:
            if not args.command or args.exit_code is None or not args.result:
                raise st.UserError("--add-test 需要同时提供 --command、--exit-code 和 --result。")
            manual["tests"].append({"command": args.command, "exit_code": args.exit_code,
                                    "result": args.result, "ran_at": args.ran_at,
                                    "recorded_at": st.iso(st.utcnow())})
            changed = True
        for sha in args.confirm_commit:
            sha = sha.strip().lower()
            if not st.re.fullmatch(r"[0-9a-f]{7,40}", sha):
                raise st.UserError(f"提交 SHA 格式不正确：{sha}")
            if sha not in manual["confirmed_commits"]:
                manual["confirmed_commits"].append(sha)
                changed = True
        if changed:
            st.save_manual(args.task_id, manual)
        if args.close:
            if task["status"] == "closed":
                print(f"任务已于 {task['closed_at']} 结束，沿用原结束记录。")
            else:
                task["end_git"] = st.git_state(Path(task["repo"]))
                task["closed_at"] = st.iso(st.utcnow())
                task["status"] = "closed"
                st.save_task(task)
        report = rp.build(task, st.read_links(args.task_id), manual, st.utcnow())
        md = rp.render_md(report)
        js = rp.to_json(report)
        terms = rp.sensitive_terms(task)
        problems = rp.check_sensitive(md, terms) + rp.check_sensitive(js, terms)
        if problems:
            raise st.UserError("报告未写出：" + "；".join(sorted(set(problems)))
                               + "。请检查提交标题、测试补录或任务名称中的内容。")
        out_dir = st.task_dir(args.task_id)
        st.write_json_atomic(out_dir / "report.json", report)
        with open(out_dir / "report.md", "w", encoding="utf-8", newline="\n") as f:
            f.write(md)
        if args.export:
            dest = Path(args.export)
            dest.parent.mkdir(parents=True, exist_ok=True)
            with open(dest, "w", encoding="utf-8", newline="\n") as f:
                f.write(md)
    except st.UserError as e:
        print(f"错误：{e}", file=sys.stderr)
        return 2
    t = report["time"]
    tot = report["tokens"]["totals"]
    print(f"报告已生成：{out_dir / 'report.md'}" + (f"；另存：{args.export}" if args.export else ""))
    print(f"状态：{'已结束' if report['status'] == 'closed' else '进行中'}；关联会话 {len(report['sessions'])} 个")
    print(f"墙钟 {rp.fmt_dur(t['wall_clock_seconds'])}；活跃 estimate {rp.fmt_dur(t['active_estimate_seconds'])}")
    print("Token（去重后）：" + "，".join(f"{rp.FIELD_LABEL[k]} {v:,}" for k, v in tot.items()))
    if report["coverage"]:
        print("覆盖率/异常：" + "，".join(f"{k} {v}" for k, v in sorted(report["coverage"].items())))
    return 0


if __name__ == "__main__":
    sys.exit(main())
