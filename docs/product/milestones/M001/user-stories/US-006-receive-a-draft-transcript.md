# US-006 - Receive a Draft Transcript

## Status

implemented

## Story

As an `Invited Table Member`, I want processing to produce a draft transcript with best-effort speaker labels, so that the table has searchable supporting material from the session audio.

## Acceptance Criteria

- Given a session has retained raw audio, when transcription succeeds, then a draft transcript is stored for that session.
- Given transcription returns speaker labels, when the draft transcript is stored, then labels are retained as best-effort names or placeholders.
- Given transcription succeeds without reliable speaker labels, when the draft transcript is stored, then transcript availability is not blocked.

## Rules / Edge Cases

- AI-generated transcript output is not canonical until reviewed and published as part of a session record.
- Speaker labels are best-effort and do not block publication.

## Dependencies

- US-002 provides the normal retained audio path in production.
- US-005 provides normal processing state visibility in production.
- For independent validation, use seeded retained audio and stubbed transcription output.

## Non-goals

- Transcript search.
- Transcript editing.
- Speaker mapping.
- Guaranteed diarization.
- Voice samples.

## Open Questions

- None blocking.

## Implementation Evidence

- Completed on 2026-06-12 through `US006-T001` through `US006-T006` in [US-006 Tasks](../../../../work/M001-US-006/TASKS.md).
- Final validation passed for transcript contracts, Campaign Record persistence, fake/local processing storage, member-gated read exposure, member-facing UI, non-member concealment, no-real-provider default behavior, import boundaries, coverage, browser checks, and build.
- Real Voxtral callback and provider-gated validation remain deferred until explicitly scoped provider work.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
