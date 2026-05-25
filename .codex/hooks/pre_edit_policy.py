#!/usr/bin/env python3
"""Guard against editing likely secret files through apply_patch/edit tools."""
from __future__ import annotations

import json
import re
import sys

PROTECTED_FILE_PATTERNS = [
    r"(^|/|\s)(\.env(?:\.[^/\s]+)?)(\s|$)",
    r"(^|/|\s)[^/\s]+\.(?:pem|key|p12|pfx)(\s|$)",
    r"(^|/|\s)id_rsa(\s|$)",
    r"(^|/|\s)id_ed25519(\s|$)",
]


def deny(reason: str) -> None:
    print(json.dumps({
        "hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": reason,
        }
    }))


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        payload = {}

    tool_input = payload.get("tool_input") or {}
    text = ""
    if isinstance(tool_input, dict):
        text = "\n".join(str(v) for v in tool_input.values() if isinstance(v, (str, int, float)))

    for pattern in PROTECTED_FILE_PATTERNS:
        if re.search(pattern, text, flags=re.IGNORECASE | re.MULTILINE):
            deny(
                "Blocked edit to a likely secret or credential file. Use a safe template such as .env.example, "
                "or ask the user for explicit approval before editing real credentials."
            )
            return 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
