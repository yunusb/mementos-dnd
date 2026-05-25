# CDLC (Custom Development Life Cycle) Codex hooks

These hooks are optional deterministic guardrails for the CDLC (Custom Development Life Cycle) lifecycle. They complement skills; they do not replace skills.

## Included hooks

- `SessionStart`: injects a compact CDLC (Custom Development Life Cycle) lifecycle reminder.
- `UserPromptSubmit`: blocks obvious pasted secrets and nudges broad work through `$workflow-router` / `$product-discovery`.
- `PreToolUse` for `Bash`: blocks destructive local commands and remote mutation commands unless explicitly overridden.
- `PreToolUse` for edits: blocks edits to likely real credential files.
- `Stop`: warns when repository changes exist without an obvious continuity/handoff update.

## Explicit override environment variables

Use only after explicit user approval:

```bash
AI_DLC_ALLOW_DESTRUCTIVE=1 <command>
AI_DLC_APPROVED_REMOTE_MUTATION=1 <command>
```

To make the Stop hook force an extra continuation turn when handoff appears missing:

```bash
AI_DLC_STRICT_HANDOFF=1 codex
```

## Trust

Codex requires non-managed command hooks to be reviewed and trusted before they run. Use `/hooks` in Codex CLI to inspect and trust project hooks.
