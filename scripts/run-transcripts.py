#!/usr/bin/env python3
"""无窗口运行 update-transcripts.bat，由 Task Scheduler 用 pythonw 调用，避免弹控制台窗口。"""
import os, subprocess, sys
from pathlib import Path
from automation_common import NO_WINDOW, ProcessLock, write_status

if sys.stdout is None:
    sys.stdout = open(os.devnull, "w", encoding="utf-8")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w", encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bat = os.path.join(ROOT, "scripts", "update-transcripts.bat")


def rotate_log(path, max_bytes=200_000, keep_lines=1000):
    try:
        if path.stat().st_size > max_bytes:
            lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
            path.write_text("\n".join(lines[-keep_lines:]) + "\n", encoding="utf-8")
    except OSError:
        pass


def kill_tree(pid):
    if os.name == "nt":
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(pid)], capture_output=True, creationflags=NO_WINDOW, timeout=30)


# CREATE_NO_WINDOW：不创建新控制台窗口
def main():
    lock = ProcessLock(Path(ROOT) / "logs" / "repository-lock.log")
    if not lock.acquire():
        print("仓库正被另一个自动任务使用，稍后重试")
        return 1
    try:
        rotate_log(Path(ROOT) / "transcript-log.txt")
        write_status("transcript", "running")
        proc = subprocess.Popen(["cmd", "/c", bat], cwd=ROOT, creationflags=NO_WINDOW)
        try:
            code = proc.wait(timeout=3 * 3600)
        except subprocess.TimeoutExpired:
            # Kill the full cmd.exe subtree before releasing the repository lock.
            kill_tree(proc.pid)
            proc.kill()
            proc.wait(timeout=30)
            raise
        write_status("transcript", "success" if code == 0 else "failed", exit_code=code)
        return code
    except Exception as exc:
        write_status("transcript", "failed", error=str(exc))
        return 1
    finally:
        lock.release()


if __name__ == "__main__":
    sys.exit(main())
