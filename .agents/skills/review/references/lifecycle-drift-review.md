# Lifecycle Drift Review

Use when docs disagree about current state, next skill, readiness, or open questions.

## Inspect

- `docs/STATE.md` first;
- `docs/HANDOFF.md`;
- `docs/WORKFLOW_STATE.md`;
- milestone/user-story docs;
- discovery/design/architecture direction docs;
- active work docs.

## Classify

- `current-state conflict` - a doc disagrees with `docs/STATE.md`.
- `stale open question` - resolved later but still listed as open.
- `historical recommendation` - useful history that should not drive current workflow.
- `accepted deferral` - intentionally out of scope.

## Rule

Use `docs/STATE.md` as tentative source of truth, but surface conflicts instead of silently choosing one.

