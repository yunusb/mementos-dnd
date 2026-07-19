# US-026 - Migrate Allowance Data And Clean Terminal Uploads

## Status

implemented

## Story Type

Technical Story / Enabler

## Story

As the product operator, I want existing data and private storage to migrate safely to rolling allowance, so that new enforcement starts from reliable facts without losing accepted audio or retaining terminal multipart waste.

## Primary User Flow

The operator applies the backward-compatible migration to an existing local database, runs the source-marked usage backfill and bounded terminal multipart cleanup, then inspects metadata-only results. Accepted-upload history remains preserved but unenforced, reliable provider usage is represented exactly once, ambiguous history remains visible rather than guessed, the diagnosed terminal orphan is removed, and retained accepted audio remains intact. Durable side effects are migrations, rolling usage/backfill records, cleanup records, and removal of terminal multipart parts. Fake clocks and synthetic storage cases support deterministic branches; this story proves the real local Postgres/private-storage path without calling a paid provider.

## Acceptance Criteria

- Given an existing database with accepted-upload history, when the migration is applied, then historical rows remain available as operational history but cannot deny preflight or processing.
- Given reliable provider usage records within the rolling window, when backfill runs repeatedly, then it creates source-identifiable finalized usage exactly once; ambiguous or incomplete records are not guessed and remain operator-visible.
- Given rejected, aborted, expired, or otherwise terminal multipart artifacts, including the diagnosed rejected local orphan, when cleanup runs repeatedly, then terminal parts are removed and cleanup is recorded without deleting retained accepted audio.
- Given two concurrent Postgres reservation requests that cannot both fit, when they execute, then transactionally at most one succeeds and persisted totals remain within user and deployment bounds.
- Given migration or cleanup is interrupted, when it resumes, then completed work is not duplicated and incomplete work remains safely retryable.
- Given rollback of application code after the additive migration, then the documented rollout does not re-enable lifetime accepted-upload enforcement or delete the new audit records; forward repair remains available.
- Given migration, backfill, and cleanup logs/evidence, then they contain metadata only and no private audio, transcript, campaign-log, prompt, provider payload, secret, or stable private URL.

## Rules / Edge Cases

- Historical cost is never inferred from accepted-upload count.
- Cleanup is bounded to terminal/expired multipart artifacts and is idempotent.
- Migration ordering is additive persistence/read paths, reliable backfill, new enforcement, then old-enforcement removal.

## Dependencies

- ADR-021 defines ownership, migration, and cleanup constraints.
- Uses the accepted local Postgres and private-local-storage path.
- US-027 owns the separate paid-provider accounting proof.

## Non-goals

- Calling Voxtral or Mistral, reviewing generated materials, or claiming provider-path readiness.
- Full-recording content quality, billing, or cloud deployment.
- Deleting retained accepted raw audio or historical accepted-upload facts.

## Open Questions

- Blocking: None.
- Non-blocking: Ambiguous historical usage remains an operator-visible exception rather than blocking migration.

## Source

- Milestone: [M002](../M002.md)
- Product direction: [Processing Allowance Direction](../../../../PRODUCT_DIRECTION.md#processing-allowance-direction)
- Decision: [ADR-021](../../../../decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md)
