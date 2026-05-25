#!/usr/bin/env python3
"""Inject a compact CDLC (Custom Development Life Cycle) lifecycle reminder at Codex session start."""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path


def git_root(cwd: str) -> Path:
    try:
        out = subprocess.check_output(
            ["git", "rev-parse", "--show-toplevel"], cwd=cwd, text=True, stderr=subprocess.DEVNULL
        ).strip()
        return Path(out)
    except Exception:
        return Path(cwd)


def existing(paths: list[str], root: Path) -> list[str]:
    return [p for p in paths if (root / p).exists()]


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        payload = {}

    cwd = payload.get("cwd") or os.getcwd()
    root = git_root(cwd)
    docs = existing(
        [
            "AGENTS.md",
            "docs/HANDOFF.md",
            "docs/CONTEXT_MAP.md",
            "docs/MILESTONES.md",
            "docs/ARCHITECTURE_DIRECTION.md",
            "docs/TECHNICAL_DIRECTION.md",
        ],
        root,
    )
    docs_line = f" Existing coordination docs: {', '.join(docs)}." if docs else ""
    context = (
        "CDLC (Custom Development Life Cycle) lifecycle is available. For ambiguous, product, domain, architecture, or multi-step "
        "repository work, use $workflow-router before implementation. Prefer $product-discovery for "
        "unclear needs; $milestone-planner for outcome planning; $architecture-direction for technical "
        "decisions; $task-breakdown for executable work; $handoff-writer after accepted state changes. "
        "Do not skip directly to code unless the request is concrete, low-risk, and already understood."
        + docs_line
    )
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": context}}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
