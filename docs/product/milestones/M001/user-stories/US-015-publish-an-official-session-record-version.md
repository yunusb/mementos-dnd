# US-015 - Publish an Official Session Record Version

## Status

proposed

## Story

As an `Invited Table Member`, I want to publish the latest saved draft as an official version, so that the table has a stable shared record before the next session.

## Acceptance Criteria

- Given a saved draft campaign log exists, when an invited table member confirms publication through a confirmation that identifies the official table-visible record, then a published session record version is created.
- Given a published session record version is created, when the campaign is viewed, then that version becomes the latest official session record.
- Given a session record is published, when the table views it, then the published version number is visible.
- Given Alice has unsaved edits while Bob publishes, when Bob confirms publication, then the published version snapshots the latest saved draft and Alice's unsaved edits remain unpublished in her editor.
- Given any invited table member confirms publication, when the session has a saved draft, then publication is allowed.

## Rules / Edge Cases

- Publishing requires a clear confirmation, not a review checklist.
- Published versions are stable official snapshots.
- Publication snapshot boundaries are accepted in ADR-007: each published version snapshots the campaign log draft revision and a stable supporting transcript snapshot/reference, but not raw audio.

## Dependencies

- US-013 provides the normal latest saved draft path in production.
- For independent validation, use a seeded latest saved draft; editing does not need to run end to end.

## Non-goals

- Approval workflows.
- DM-only publication rights.
- Per-section permissions.

## Open Questions

- None blocking.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
