#!/usr/bin/env python3
"""Warn, or optionally continue, when changed work lacks an CDLC (Custom Development Life Cycle) continuity update."""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

STRICT_ENV = "AI_DLC_STRICT_HANDOFF"
EXCLUDED_PREFIXES = (".codex/", ".agents/skills/")
CONTINUITY_MARKERS = (
    "docs/HANDOFF.md",
    "docs/WORKFLOW_STATE.md",
    "docs/work/",
    "docs/MILESTONES.md",
    "docs/ARCHITECTURE_DIRECTION.md",
    "docs/CONTEXT_MAP.md",
)


def git_root(cwd: str) -> Path:
    try:
        out = subprocess.check_output(
            ["git", "rev-parse", "--show-toplevel"], cwd=cwd, text=True, stderr=subprocess.DEVNULL
        ).strip()
        return Path(out)
    except Exception:
        return Path(cwd)


def git_status(root: Path) -> list[str]:
    try:
        out = subprocess.check_output(["git", "status", "--porcelain"], cwd=root, text=True, stderr=subprocess.DEVNULL)
    except Exception:
        return []
    files: list[str] = []
    for line in out.splitlines():
        if not line.strip():
            continue
        path = line[3:].strip()
        if " -> " in path:
            path = path.split(" -> ", 1)[1]
        files.append(path)
    return files


def is_significant(path: str) -> bool:
    return not path.startswith(EXCLUDED_PREFIXES)


def has_continuity_update(files: list[str]) -> bool:
    return any(any(f.startswith(marker) for marker in CONTINUITY_MARKERS) for f in files)


def emit(obj: dict) -> None:
    print(json.dumps(obj))


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        payload = {}

    cwd = payload.get("cwd") or os.getcwd()
    root = git_root(cwd)
    files = git_status(root)
    significant = [f for f in files if is_significant(f)]

    if not significant or has_continuity_update(significant):
        return 0

    message = (
        "CDLC (Custom Development Life Cycle) continuity reminder: repository changes are present, but no obvious handoff/work/"
        "milestone/context continuity doc was changed. Before finishing, either invoke $handoff-writer "
        "or explicitly state why no continuity update is needed for this turn."
    )
    if os.environ.get(STRICT_ENV) == "1" and not payload.get("stop_hook_active", False):
        emit({"decision": "block", "reason": message})
    else:
        emit({"systemMessage": message})
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
