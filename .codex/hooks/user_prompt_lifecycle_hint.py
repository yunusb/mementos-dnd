#!/usr/bin/env python3
"""Add lifecycle routing context for broad prompts and block obvious secret paste accidents."""
from __future__ import annotations

import json
import re
import sys

SECRET_PATTERNS = [
    (r"\bsk-[A-Za-z0-9_-]{20,}\b", "possible OpenAI-style API key"),
    (r"\bgh[pousr]_[A-Za-z0-9_]{30,}\b", "possible GitHub token"),
    (r"\bAKIA[0-9A-Z]{16}\b", "possible AWS access key id"),
    (r"-----BEGIN (?:RSA |EC |OPENSSH |)PRIVATE KEY-----", "possible private key"),
]

BROAD_WORK_PATTERNS = [
    r"\b(implement|build|create|add|design|refactor|rewrite|migrate|ship)\b",
    r"\b(feature|milestone|user stor(?:y|ies)|architecture|bounded context|ddd|domain|event storming|impact mapping)\b",
    r"\b(payment|booking|reservation|checkout|inventory|billing|deployment|terraform|migration)\b",
]


def emit(obj: dict) -> None:
    print(json.dumps(obj))


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        payload = {}

    prompt = payload.get("prompt") or ""
    lower = prompt.lower()

    for pattern, label in SECRET_PATTERNS:
        if re.search(pattern, prompt):
            emit({
                "decision": "block",
                "reason": (
                    f"The prompt appears to contain a {label}. Remove or rotate the secret, then retry "
                    "without pasting credentials into the conversation."
                ),
            })
            return 0

    if "$workflow-router" in lower or "$product-discovery" in lower:
        return 0

    broad_hits = sum(1 for p in BROAD_WORK_PATTERNS if re.search(p, lower))
    if broad_hits >= 2:
        emit({
            "hookSpecificOutput": {
                "hookEventName": "UserPromptSubmit",
                "additionalContext": (
                    "This prompt looks like broad lifecycle work. First classify the stage with "
                    "$workflow-router. If the need is not yet well understood, route to "
                    "$product-discovery and ask one strong question at a time before creating "
                    "Milestones, User Stories, Tasks, architecture direction, or code."
                ),
            }
        })
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
