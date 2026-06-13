# US-007 - Receive a Draft Campaign Log

## Status

implemented

## Story

As an `Invited Table Member`, I want processing to produce a structured draft campaign log from the transcript, so that the table has a reviewable memory artifact.

## Acceptance Criteria

- Given a draft transcript exists, when campaign-log generation succeeds, then a draft campaign log is stored for that session.
- Given a draft campaign log is stored, when an invited table member opens it, then it contains the accepted MVP sections from [M001](../M001.md): recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- Given campaign-log generation succeeds, when an invited table member opens the session, then the campaign log is visible as draft content and not as an official published record.

## Implementation Evidence

- Implemented on 2026-06-13 through [US-007 Tasks](../../../../work/M001-US-007/TASKS.md).
- Acceptance, security/redaction, no-real-provider, product-surface, boundary, coverage, integration, browser, build, review, and lifecycle evidence are recorded in `US007-T006`.

## Rules / Edge Cases

- The campaign log is the primary player-facing memory artifact.
- AI-generated campaign log output is not canonical until reviewed and published.

## Dependencies

- US-006 provides the normal draft transcript path in production.
- For independent validation, use a seeded draft transcript and stubbed summary output.

## Non-goals

- Editing campaign log drafts.
- Saving draft revisions.
- Publishing.
- Measuring summary accuracy.

## Open Questions

- None blocking.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
