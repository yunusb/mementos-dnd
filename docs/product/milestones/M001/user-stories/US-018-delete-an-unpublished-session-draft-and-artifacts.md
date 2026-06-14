# US-018 - Delete an Unpublished Session Draft and Artifacts

## Status

implemented

## Story

As an `Invited Table Member`, I want to delete an unpublished mistaken or private draft and its artifacts, so that wrong audio or private conversation is removed from the campaign workspace.

## Acceptance Criteria

- Given a session has not been published and is not actively processing, when an invited table member deletes the session draft, then the session draft and product-accessible raw audio, transcript, and generated campaign log are removed from the campaign workspace.
- Given a deleted unpublished draft had generated artifacts, when invited table members later open the campaign, then those artifacts are no longer available.
- Given a session record has already been published, when an invited table member needs deletion, then the unpublished-draft deletion flow does not delete the published record and M001 indicates that published-record deletion is deferred.

## Rules / Edge Cases

- Unpublished mistaken or private drafts can be deleted with their generated artifacts.
- Deletion controls for published session records are deferred.
- M001 requires removal from product-accessible campaign materials; audit retention, legal hold, and provider-side cleanup policy are not defined here.

## Dependencies

- Session is still unpublished.
- For independent validation, use seeded unpublished sessions in non-active pre-publication states; live processing does not need to run.

## Non-goals

- Published-record deletion policy.
- Audit retention.
- Legal hold behavior.
- Active-processing deletion.

## Open Questions

- Non-blocking: Published deletion policy remains deferred.

## Design Status

- Story design is ready and reviewed on 2026-06-14 in [US-018 Design](../../../../work/M001-US-018/DESIGN.md).

## Task Breakdown Status

- Drafted on 2026-06-14 in [US-018 Tasks](../../../../work/M001-US-018/TASKS.md).
- Reviewed on 2026-06-14 with a pass verdict in [US-018 Tasks](../../../../work/M001-US-018/TASKS.md).
- `US018-T001` through `US018-T005` are complete with final acceptance, security/privacy, validation, product-surface, review, and lifecycle evidence recorded in [US-018 Tasks](../../../../work/M001-US-018/TASKS.md).

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
