# US-010 - Correct Draft Transcript Text

## Status

implemented

## Story

As an `Invited Table Member`, I want to edit and save transcript corrections, so that later review uses corrected text instead of raw generated text.

## Acceptance Criteria

- Given a draft transcript exists, when an invited table member edits generated transcript text and saves, then the corrected text is saved as the current draft transcript.
- Given corrected transcript text has been saved, when an invited table member later opens the transcript, then the corrected text is visible.
- Given an invited table member starts editing transcript text but does not save, when another member opens the transcript, then the unsaved edit is not visible as saved transcript content.

## Rules / Edge Cases

- Transcript corrections are draft supporting material until a session record is published.
- Published versions keep their own stable supporting transcript snapshot/reference; later transcript corrections do not mutate older published versions.

## Dependencies

- US-006 provides the normal draft transcript path in production.
- For independent validation, use a seeded transcript draft; processing does not need to run.

## Non-goals

- Campaign-log editing.
- Automatic summary regeneration.
- Real-time collaboration.

## Open Questions

- Non-blocking: A later product/architecture decision may decide whether saved transcript corrections inform a future campaign-log regeneration workflow. Automatic summary regeneration is out of M001.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
