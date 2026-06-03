# ADR-003: Constrain Long Session Audio Uploads

**Status:** accepted
**Date:** 2026-06-01
**Related Milestone/User Stories:** [M001](../product/milestones/M001/M001.md), [US-002](../product/milestones/M001/user-stories/US-002-upload-a-long-session-recording.md)
**Affected Contexts:** Campaign Record, Membership and Access

## Context

US-002 requires an invited table member to upload a long DnD session recording. Discovery optimized for a realistic 6-hour French session with occasional English DnD terms. The product needs enough upload capacity for real table recordings while avoiding an early commitment to broad media ingestion, large uncompressed exports, or provider-specific processing limits.

The user accepted the conservative upload option, with the additional constraint that upload should follow multipart upload practices.

Update 2026-06-02: ADR-009 reduced the maximum accepted upload duration from 8 hours to 6 hours to match the expected session length and Mistral-first processing strategy.

## Decision

For M001, accept one compressed audio file per session upload with these constraints:

- accepted formats: `mp3`, `m4a/mp4 audio`, `webm`, and `ogg/opus`;
- excluded formats: `wav` and other large uncompressed exports;
- maximum duration: 6 hours;
- maximum source file size: 1 GB;
- upload style: multipart/resumable direct upload to private object storage;
- accepted upload state: a session enters `Uploaded` only after multipart completion, validation, and durable raw-audio retention.

Rejected, abandoned, incomplete, unsupported, oversized, or invalid uploads must not create a usable session record.

## Alternatives Considered

- Broad long-session upload support with `wav` and larger files: more permissive for user exports, but increases storage, timeout, validation, normalization, and processing risk before M001 needs it.
- Defer exact constraints to downstream transcription provider limits: simpler initially, but produces unpredictable user failures and may waste upload/storage cost before rejection.

## Rationale

Compressed audio formats cover the likely MVP recording path while keeping size, storage, and processing costs bounded. Multipart/resumable upload practices are still required because long compressed recordings can be large enough for browser, network, and timeout failures.

## Consequences

### Positive

- Supports the reference 6-hour session while keeping provider and storage exposure bounded.
- Keeps upload failure behavior explicit and testable.
- Avoids exposing raw audio through the application server or unauthenticated object URLs.
- Reduces M001 storage and processing risk by excluding uncompressed exports.

### Negative / Risks

- Users with only `wav` exports must convert audio before upload.
- Duration validation may require probing uploaded media after multipart completion.
- Multipart upload cleanup/expiry must be included to avoid abandoned private objects.
- A future broader ingestion path may need migration or additional upload policies.

## Reversibility

This is reversible by adding formats, increasing limits, or introducing a conversion/import workflow later. It becomes harder to reverse if M001 code scatters format/size/duration checks outside a single Campaign Record upload policy.

## Validation

- Task breakdown must include member/non-member authorization for upload initiation and completion.
- Implementation validation must cover accepted compressed uploads, unsupported formats such as `wav`, oversized files, over-duration files, incomplete multipart uploads, and abandoned upload cleanup.
- Review must confirm that `Uploaded` is reached only after multipart completion, validation, and durable raw-audio retention.
