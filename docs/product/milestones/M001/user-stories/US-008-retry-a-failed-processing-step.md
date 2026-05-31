# US-008 - Retry a Failed Processing Step

## Status

proposed

## Story

As an `Invited Table Member`, I want to retry failed transcription or campaign-log generation from the failed step, so that recovery does not require starting over.

## Acceptance Criteria

- Given transcription fails after raw audio was retained, when an invited table member retries the failed step, then retry uses the retained raw audio and does not require re-upload.
- Given campaign-log generation fails after a transcript exists, when an invited table member retries the failed step, then retry uses the existing transcript and does not rerun successful transcription.
- Given a retry succeeds, when an invited table member opens the session, then the session continues from the retried step's successful result.
- Given a retry fails again, when an invited table member opens the session, then the failed step remains visible and retry remains available if the failure is retryable.

## Rules / Edge Cases

- Retry from failed step is in scope; cancellation is deferred.
- Failed processing should be clear enough for users to know whether they can retry.

## Dependencies

- US-005 defines durable failed-step visibility in production.
- US-006 and US-007 define normal successful processing outputs in production.
- For independent validation, use seeded failed states and stubbed retry outcomes.

## Non-goals

- Processing cancellation.
- Provider choice.
- Queue design.
- Cost controls.
- Observability implementation.

## Open Questions

- Non-blocking: Processing provider and job architecture should be resolved in architecture direction.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
