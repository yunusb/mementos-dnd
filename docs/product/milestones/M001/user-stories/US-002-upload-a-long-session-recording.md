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
- Upload constraints are accepted in ADR-003 and ADR-009: one compressed audio file, `mp3`, `m4a/mp4 audio`, `webm`, or `ogg/opus`, up to 6 hours and 1 GB, uploaded through multipart/resumable direct upload practices.
- Non-admin users may create at most 3 accepted uploads per user per campaign before billing/admin controls exist; admins are exempt.
- `wav` and other large uncompressed exports are out of M001 scope.
- A session enters `Uploaded` only after multipart completion, validation, and durable raw-audio retention.

## Dependencies

- Campaign membership access from US-001 is required in production.
- For independent validation, use a seeded campaign and invited table member; US-005 processing status is not required.

## Execution Tasks

- Detailed task plan: [US-002 TASKS.md](../../../../work/M001-US-002/TASKS.md)
- Current task status: `US002-T001`, `US002-T002`, `US002-T003`, `US002-T004`, and `US002-T005` complete; implementation continues.
- Current implementation task: `US002-T006`.

## Non-goals

- Full user-visible processing cancellation.
- Partial live results.

## Open Questions

- None blocking.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
