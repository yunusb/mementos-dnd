# Lifecycle Drift Review

Use when docs disagree about current state, next skill, readiness, or open questions.

## Inspect

- `docs/STATE.md` first;
- compatibility pointers `docs/HANDOFF.md` and `docs/WORKFLOW_STATE.md`, only to verify that they point at `docs/STATE.md` or to surface any competing current state;
- milestone/user-story docs;
- discovery/design/architecture direction docs;
- active work docs.

## Classify

- `current-state conflict` - a doc disagrees with `docs/STATE.md`.
- `stale open question` - resolved later but still listed as open.
- `historical recommendation` - useful history that should not drive current workflow.
- `accepted deferral` - intentionally out of scope.
- `release-readiness gap` - Milestone outcome, success signals, architecture direction, or ADRs still require a real path currently covered only by fake/local/seeded behavior. This is acceptable while continuing independent User Stories only if the gap remains visible with owner/timing or a later planning gate.

## Rule

Use `docs/STATE.md` as tentative source of truth, but surface conflicts instead of silently choosing one.
