# US-009 - Search the Draft Transcript

## Status

implemented

## Story

As an `Invited Table Member`, I want to search the draft transcript, so that I can recover details from a long session.

## Acceptance Criteria

- Given a draft transcript exists, when an invited table member opens it, then the transcript is visible as draft supporting material.
- Given transcript text contains a searched term, when an invited table member searches the transcript, then matching transcript segments are shown or navigable.
- Given transcript text does not contain a searched term, when an invited table member searches the transcript, then the absence of matching content is visible.

## Rules / Edge Cases

- The transcript is supporting material; the campaign log remains the primary player-facing artifact.

## Dependencies

- US-006 provides the normal draft transcript path in production.
- For independent validation, use a seeded transcript draft; processing does not need to run.

## Non-goals

- Transcript editing.
- Speaker mapping.
- Advanced search filters.

## Open Questions

- None blocking.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
