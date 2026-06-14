# US-012 - Review Draft Campaign Log Sections

## Status

implemented

## Story

As an `Invited Table Member`, I want to review the draft campaign log sections, so that I can assess the structured memory artifact before it becomes official.

## Acceptance Criteria

- Given a draft campaign log exists, when an invited table member opens it, then the draft campaign log is visible as non-canonical draft content.
- Given a draft campaign log exists, when an invited table member opens it, then it contains the accepted MVP sections from [M001](../M001.md): recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- Given generated output is wrong or incomplete, when an invited table member reviews the draft, then the draft remains editable through later campaign-log editing behavior and is not treated as the official record.

## Rules / Edge Cases

- AI-generated output is not canonical until reviewed and published.
- The campaign log is the primary player-facing memory artifact.

## Dependencies

- US-007 provides the normal draft campaign log path in production.
- For independent validation, use a seeded campaign log draft.

## Non-goals

- Saving campaign log revisions.
- Publishing.
- Compare or restore workflows.

## Open Questions

- None blocking.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
