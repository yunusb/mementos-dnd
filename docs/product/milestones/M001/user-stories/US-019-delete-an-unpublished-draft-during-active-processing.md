# US-019 - Delete an Unpublished Draft During Active Processing

## Status

implemented

## Story

As an `Invited Table Member`, I want deletion during active processing to prevent later generated artifacts from reappearing, so that private or wrong material stays removed.

## Acceptance Criteria

- Given an unpublished session draft is in `Transcribing` or `Generating Campaign Log`, when an invited table member deletes the draft, then product-accessible session materials are removed from the campaign workspace.
- Given deletion is requested while processing is active, when deletion completes, then later processing results do not expose or recreate the deleted draft artifacts in the campaign workspace.
- Given invited table members later open the campaign, when the active-processing deletion has completed, then the deleted session draft and its generated artifacts are no longer available.

## Rules / Edge Cases

- Full user-visible processing cancellation remains deferred.
- Backend deletion behavior is accepted in ADR-005: Campaign Record removes product-accessible materials, Session Processing abandons the job, local work stops, provider cancellation is attempted only when supported, and late callbacks are ignored idempotently.
- Provider-side cleanup is best-effort outside the product surface.

## Dependencies

- US-018 defines normal unpublished-draft deletion behavior.
- For independent validation, use seeded unpublished sessions in active processing states; live processing does not need to run.

## Non-goals

- Published-record deletion policy.
- Audit retention.
- Legal hold behavior.
- Full processing cancellation UX.

## Open Questions

- None blocking.

## Design Status

- Story design is ready and reviewed on 2026-06-14 in [US-019 Design](../../../../work/M001-US-019/DESIGN.md).

## Task Breakdown Status

- Drafted and reviewed on 2026-06-14 in [US-019 Tasks](../../../../work/M001-US-019/TASKS.md).
- `US019-T001` is complete.
- `US019-T002` is complete.
- `US019-T003` is complete.
- `US019-T004` is complete.
- `US019-T005` is complete.
- `US019-T006` is complete.
- US-019 final acceptance, security/privacy, product-surface, validation, review, handoff, and lifecycle evidence is recorded in [US-019 Tasks](../../../../work/M001-US-019/TASKS.md).

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
