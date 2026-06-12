# US-004 - Use Vocabulary Hints During Processing

## Status

implemented

## Story

As an `Invited Table Member`, I want saved vocabulary hints to be used during transcription and summary generation, so that generated drafts handle campaign terms better.

## Acceptance Criteria

- Given a campaign has saved vocabulary hints, when transcription starts or retries for that campaign, then those hints can be supplied as preferred vocabulary context.
- Given a campaign has saved vocabulary hints, when summary generation starts or retries for that campaign, then those hints can be supplied as preferred vocabulary context.
- Given no vocabulary hints exist, when transcription or summary generation starts, then processing can still proceed.

## Rules / Edge Cases

- Vocabulary hints improve context but do not guarantee generated output quality.
- The primary expected language is French with occasional English DnD vocabulary.

## Dependencies

- US-003 provides saved vocabulary hints in production.
- For independent validation, use seeded hints and a fake processing request that records supplied context.

## Non-goals

- Measuring transcript or summary accuracy.
- Full glossary management.
- Session-specific hints.

## Open Questions

- Non-blocking: A later product/architecture decision may choose latest hints, snapshot at processing start, or snapshot at retry start. M001 only requires that saved hints can be supplied to processing.

## Implementation Status

- Current task status: `US004-T001` through `US004-T004` completed.
- Validation status: acceptance, no-hints, retry-shaped context compatibility, fake/local provider-boundary, import-boundary, no-real-provider, and redaction evidence is recorded in the task plan.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
