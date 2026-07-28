# ADR-015: Use Provider-Limit-Aware Audio Chunking

**Status:** accepted
**Date:** 2026-06-04
**Related Milestone/User Stories:** M001, US-005, US-006, US-007, US-008
**Affected Contexts:** Session Processing, Campaign Record
**Extended by:** [ADR-025: Use Mistral-Only Session Voice Reconciliation](ADR-025-use-mistral-only-session-voice-reconciliation.md)

## Context

M001 accepts session recordings up to 6 hours and 1 GB. Voxtral provider request limits can be lower than the accepted product limit and may change over time. Hard-coding a fixed chunk duration in the domain would make the system brittle and provider-shaped.

Session Processing already owns provider orchestration, retries, progress, failure state, and processing telemetry. It should therefore own chunking and transcript reconstruction behind provider adapters, while Campaign Record receives stable draft transcript and campaign-log outcomes.

## Decision

Session Processing will use provider-limit-aware audio chunking:

- Recordings at or below the effective provider request limit may be processed as a single transcription request.
- Recordings above the effective provider request limit are split into ordered chunks using provider capability/configuration, not a hard-coded product constant.
- The effective chunk policy is resolved at processing time from provider capabilities and deployment configuration, including maximum input duration, maximum input size where relevant, target chunk duration, overlap duration, safety margin, and concurrency limit.
- The default policy uses overlapping chunks. The overlap duration is configurable and exists to preserve words, speaker turns, and context at boundaries.
- Each chunk carries durable metadata: processing job ID, chunk index, source audio reference, global start offset, global end offset, overlap window, provider request/correlation ID, status, attempt count, failure class, and usage/cost metadata.
- Chunk artifacts are private, job-scoped processing artifacts. They must not become campaign materials, public URLs, or published record content.
- Chunk transcription results are normalized into core-owned transcript segment types with global timestamps before reconstruction.
- Reconstruction is deterministic. The baseline merge rule accepts transcript segments whose midpoint falls inside the chunk's non-overlap core window, using the first chunk's leading edge and the last chunk's trailing edge as valid core regions.
- Duplicate provider callbacks or retried chunk outcomes are idempotent and must not duplicate transcript segments.
- Speaker labels are reconstructed conservatively. Continuity across chunk overlap may be used when clear; otherwise Session Processing creates stable provisional speaker labels for later user mapping rather than pretending uncertain diarization is exact.
- ADR-025 refines this conservative speaker policy with request-local labels, overlap evidence, bounded temporary reconciliation reels, session-local Voice Groups, and guided human review.
- Campaign-log generation starts only after all required chunks have completed and the current reconstructed transcript/Voice Group lineage is durably sealed.
- Each Provider Request invocation intent is durable before its external call and names its run, numbered plan generation, logical slot, owning attempt/selection revision, idempotency identity, and reserved exposure. An ambiguous dispatch is unknown and cannot be silently repeated.
- Successful chunk requests produce immutable normalized Transcription Request Results. A new Repair Processing Attempt may reference eligible results from the same run and dispatch only missing, failed, or invalid plan items, with a reservation covering replacement exposure only.
- Repair eligibility requires the same run/snapshot, pinned and normalized audio, exact source/core/overlap interval, Base Transcription Request Plan, Canonical Recording Clock/Audio Timebase Mapping, Provider Context Manifest compatibility fingerprint and request profile, provider/model, required timestamp/diarization controls, normalization/output contracts, and reconstruction/reconciliation policy versions. A provider-execution mismatch under unchanged run-level invariants creates a newly reserved successor full-plan generation rather than mixing results; a changed snapshot, pinned retained audio, pipeline scope, or output-contract version requires regeneration.
- The first numbered plan generation, base attempt, complete-plan reservation, and initial run-scoped Transcription Selection Revision are activated atomically. After every required plan item succeeds, that base attempt records the first complete Selected Transcription Result Set before reconstruction. An incomplete base attempt never fabricates a complete set.
- Each repair compare-and-set claims a successor Transcription Selection Revision before dispatch and immediately makes the predecessor selection lineage/set, aggregate jobs, and unsealed outcomes non-current. Only that revision's current owner may record a complete immutable Selected Transcription Result Set, which deterministically rebuilds transcript reconstruction and all downstream speaker/campaign-log aggregates. Exact duplicate outcomes are idempotent, conflicting duplicates are quarantined, and late outcomes may reconcile origin usage but cannot restore predecessor state.
- An incompatible provider-execution full-plan fallback before sealing atomically advances the selection fence and creates a successor plan generation, base attempt, initial owner revision, and full reservation while superseding all prior selection/aggregate state. It preserves the run snapshot, pinned retained-audio identity, pipeline scope, and output-contract version; changing a run-level invariant or retranscribing after Session Processing seals the current lineage requires a new Processing Run.
- The current unsealed selection lineage retains required private result material under a bounded lease/deadline through reconstruction, reconciliation, and seal; expiry fences the lineage and owning attempt before cleanup. A processing job is not transcription-complete until one current complete set has been reconstructed, reconciled, and sealed or the job is abandoned/deleted.

## Alternatives Considered

- Reject recordings above the current provider limit: simpler, but violates the accepted 6-hour product limit.
- Hard-code a fixed chunk duration now: easy to task, but brittle if Voxtral limits, pricing, latency, or accuracy constraints change.
- Always chunk every file, even when below the provider limit: uniform processing, but more requests, more cost records, and more reconstruction risk than needed.
- Move long-audio handling to a separate processing service now: possible later, but premature while the Cloudflare-first modular monolith remains sufficient.

## Rationale

This keeps the product limit stable while letting provider constraints evolve behind Session Processing. It also fits the hexagonal direction: provider limits and payloads stay in driven adapters/configuration, while core policy deals with provider-independent chunk plans, attempts, transcript segments, and reconstruction outcomes.

The non-overlap core-window merge rule gives deterministic reconstruction that is testable with fake providers. Conservative speaker-label reconstruction avoids overclaiming diarization quality and works with the existing M001 speaker-mapping story.

## Consequences

### Positive

- M001 can support 6-hour recordings even if the provider single-request limit is lower.
- Provider limit changes do not require product/domain redesign.
- Chunk retries reduce wasted provider cost after partial failures.
- Eligible successful request results are reused without new allowance or cost while aggregate state is rebuilt safely.
- Transcript reconstruction and cost visibility are testable with fake providers.

### Negative / Risks

- Chunking introduces additional processing state, metadata, retries, cleanup, and cost aggregation.
- Safe partial repair adds immutable request-result provenance, selection-set versioning, eligibility checks, and full aggregate invalidation.
- Overlap can increase provider usage cost.
- Speaker diarization across chunk boundaries may remain imperfect and must be surfaced as provisional when uncertain.
- Audio chunking may require runtime capabilities that should be validated against Cloudflare limits before implementation finalizes.

## Reversibility

The exact target duration, overlap, safety margin, and concurrency values are configuration. If Voxtral later supports full 6-hour inputs reliably and cheaply, the policy can choose a single chunk without changing Campaign Record. If Cloudflare runtime limits make audio splitting impractical, the same Session Processing SPI can be implemented by an external processing worker later.

## Validation

Task breakdown and implementation must include:

- fake-provider tests for single-request processing and multi-chunk processing;
- deterministic reconstruction tests for overlaps, duplicate callbacks, out-of-order chunk completion, immutable successful-result reuse, and replacement results;
- speaker-label continuity tests covering clear overlap and ambiguous overlap;
- failure/retry tests for one failed chunk, multi-generation repair, repair eligibility/ineligibility, immediate predecessor fencing, selection-revision conflicts, atomic full-plan generation fallback, seal-before-emission, unknown/late provider outcomes, durable pre-dispatch invocation intents, bounded retention expiry, and abandoned/deleted processing jobs;
- cost/usage aggregation tests across base and repair attempts proving reused results are not charged twice;
- redaction tests proving chunk artifacts and provider responses are not logged or exposed as campaign materials;
- configuration tests proving chunk duration is provider-limit/config driven, not hard-coded in core policy.
