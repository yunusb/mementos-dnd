# US-011 - Map Speaker Labels

## Status

implemented

## Story

As an `Invited Table Member`, I want to rename or map best-effort speaker labels, so that the transcript is easier for the table to review.

## Acceptance Criteria

- Given a draft transcript has best-effort speaker labels or placeholders, when an invited table member opens the transcript, then those labels are visible.
- Given a speaker label is wrong or unclear, when an invited table member maps or renames it and saves, then the corrected label is reflected when the transcript is reopened for that session.
- Given speaker labels remain uncertain, when the transcript is reviewed or published through later stories, then uncertain labels do not block the workflow.

## Rules / Edge Cases

- Speaker labels are best-effort and do not block publication.
- Players should be encouraged to identify themselves at the beginning of recordings.

## Dependencies

- US-006 provides the normal draft transcript path in production.
- For independent validation, use a seeded transcript draft with speaker labels or placeholders.

## Non-goals

- Guaranteed diarization.
- Voice samples.
- Automated player recognition.
- Global speaker recognition across sessions.

## Open Questions

- None blocking.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
