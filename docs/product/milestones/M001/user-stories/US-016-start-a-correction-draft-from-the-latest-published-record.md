# US-016 - Start a Correction Draft From the Latest Published Record

## Status

proposed

## Story

As an `Invited Table Member`, I want to create an editable correction draft from the latest published record, so that mistakes can be fixed without mutating history.

## Acceptance Criteria

- Given the latest published session record contains a mistake, when an invited table member starts a correction, then an editable draft is created from the latest published version.
- Given a correction draft is created, when an invited table member views the existing published version, then the published version remains unchanged.
- Given older published versions exist, when a correction draft is created from the latest version, then older published versions remain available.

## Rules / Edge Cases

- Published versions are not mutated in place when later found to be wrong.
- Correction-by-new-version is the MVP behavior for published mistakes.
- Correction drafts start from the latest published campaign-log snapshot. Supporting transcript snapshot/reference from the published version remains available as context but is not mutated.

## Dependencies

- US-015 creates the normal published version in production.
- For independent validation, use a seeded published version.

## Non-goals

- Publishing the corrected version.
- Compare/restore UX.
- Mutating an older published version.

## Open Questions

- None blocking.

## Task Breakdown Status

- Planned on 2026-06-14 in [US-016 Tasks](../../../../work/M001-US-016/TASKS.md).
- Implementation is in progress. `US016-T001`, `US016-T002`, `US016-T003`, and `US016-T004` are complete; `US016-T005` is the next active implementation Task for final acceptance, security, validation, review, and lifecycle evidence. Remaining work is tracked in [US-016 Tasks](../../../../work/M001-US-016/TASKS.md).

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
