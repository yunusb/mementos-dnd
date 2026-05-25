#!/usr/bin/env python3
"""Block high-risk shell commands unless an explicit override env var is present."""
from __future__ import annotations

import json
import os
import re
import shlex
import sys

ALLOW_DESTRUCTIVE = "AI_DLC_ALLOW_DESTRUCTIVE"
ALLOW_REMOTE_MUTATION = "AI_DLC_APPROVED_REMOTE_MUTATION"

DANGEROUS_PATTERNS = [
    (r"\brm\s+-[A-Za-z]*r[fF]?[A-Za-z]*\s+(/|~|\$HOME|\.\.?\s*$|\*)", "destructive rm target"),
    (r"\brm\s+-[A-Za-z]*r[fF]?[A-Za-z]*\s+.*\b\.git\b", "removing git metadata"),
    (r"\bgit\s+reset\s+--hard\b", "git reset --hard"),
    (r"\bgit\s+clean\s+-[^\n]*[fdx][^\n]*\b", "git clean destructive cleanup"),
    (r"\bdocker\s+system\s+prune\b", "docker system prune"),
    (r"\bdropdb\b|\bDROP\s+DATABASE\b", "database drop"),
]

REMOTE_MUTATION_PATTERNS = [
    (r"\bterraform\s+(apply|destroy)\b", "Terraform remote mutation"),
    (r"\bpulumi\s+(up|destroy)\b", "Pulumi remote mutation"),
    (r"\bkubectl\s+(apply|delete|replace|scale|rollout\s+restart)\b", "Kubernetes mutation"),
    (r"\baws\s+cloudformation\s+(deploy|delete-stack|create-stack|update-stack)\b", "CloudFormation mutation"),
    (r"\baws\s+s3\s+rm\b", "S3 deletion"),
    (r"\bgh\s+release\s+delete\b", "GitHub release deletion"),
    (r"\bgit\s+push\s+[^\n]*--force", "force push"),
]


def extract_command(payload: dict) -> str:
    tool_input = payload.get("tool_input") or {}
    command = tool_input.get("command") if isinstance(tool_input, dict) else None
    return command if isinstance(command, str) else ""


def deny(reason: str) -> None:
    print(json.dumps({
        "hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": reason,
        }
    }))


def has_env_override(command: str, var_name: str) -> bool:
    if os.environ.get(var_name) == "1":
        return True
    try:
        parts = shlex.split(command)
    except Exception:
        parts = command.split()
    return any(p == f"{var_name}=1" for p in parts)


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        payload = {}

    command = extract_command(payload)
    if not command:
        return 0

    for pattern, label in DANGEROUS_PATTERNS:
        if re.search(pattern, command, flags=re.IGNORECASE | re.MULTILINE):
            if has_env_override(command, ALLOW_DESTRUCTIVE):
                return 0
            deny(
                f"Blocked {label}. Re-run only after explicit approval by prefixing the command with "
                f"{ALLOW_DESTRUCTIVE}=1, and explain why it is safe."
            )
            return 0

    for pattern, label in REMOTE_MUTATION_PATTERNS:
        if re.search(pattern, command, flags=re.IGNORECASE | re.MULTILINE):
            if has_env_override(command, ALLOW_REMOTE_MUTATION):
                return 0
            deny(
                f"Blocked {label}. Remote infrastructure, deployment, production, or force-push mutations "
                f"require explicit approval. Re-run with {ALLOW_REMOTE_MUTATION}=1 only after the user approves."
            )
            return 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
