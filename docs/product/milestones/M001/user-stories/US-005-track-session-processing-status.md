# US-005 - Track Session Processing Status

## Status

implemented

## Story

As an `Invited Table Member`, I want to see durable processing status for a long-running session, so that I understand where the workflow is and whether it needs attention.

## Acceptance Criteria

- Given audio has been uploaded, when processing starts, then the session shows a `Transcribing` state.
- Given transcription succeeds and campaign-log generation starts, when an invited table member opens the session, then the session shows a `Generating Campaign Log` state.
- Given draft transcript and campaign log generation have succeeded, when an invited table member opens the session, then the session shows a `Ready for Review` state.
- Given transcription or campaign-log generation fails, when the failure is recorded, then the session enters a `Failed` state with the failed step identified.
- Given a session has a processing state, when an invited table member leaves and later reopens the session, then the latest durable state is visible.

## Rules / Edge Cases

- Processing status is expressed through lifecycle states, not percentage progress in M001.
- Failed processing should be clear enough for users to know whether they can retry.
- Session Processing owns durable processing status; Campaign Record displays it to invited table members.

## Dependencies

- US-002 creates the normal `Uploaded` session path in production.
- For independent validation, use a seeded session and stubbed state transitions.

## Non-goals

- Provider choice.
- Queue design.
- Cost controls.
- Observability implementation.
- Partial live results.

## Open Questions

- None blocking.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
