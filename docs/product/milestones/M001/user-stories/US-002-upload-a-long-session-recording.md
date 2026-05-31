# US-002 - Upload a Long Session Recording

## Status

proposed

## Story

As an `Invited Table Member`, I want to upload a long DnD session audio recording, so that the table can generate shared session memory from actual play.

## Acceptance Criteria

- Given an invited table member is in a campaign, when their audio upload is accepted for a session, then the session enters the `Uploaded` state and the raw audio is durably retained by default.
- Given an upload cannot be accepted under the product's current upload constraints, when the invited table member submits it, then they see a clear failure and no usable session record is created from that upload.
- Given the audio is around a long table session length, when upload is accepted, then the user can leave the session page and return later without stopping asynchronous processing.

## Rules / Edge Cases

- The discovery target includes recordings that may be around 6 hours.
- Raw audio retention starts when upload is accepted, not only when transcription begins.
- Exact file size, format, and duration constraints are architecture questions.

## Dependencies

- Campaign membership access from US-001 is required in production.
- For independent validation, use a seeded campaign and invited table member; US-005 processing status is not required.

## Non-goals

- Processing cancellation.
- Partial live results.

## Open Questions

- Non-blocking: Exact upload constraints should be handled in architecture direction.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
