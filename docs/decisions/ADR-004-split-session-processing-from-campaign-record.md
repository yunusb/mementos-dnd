# ADR-004: Split Session Processing From Campaign Record

**Status:** accepted
**Date:** 2026-06-01
**Related Milestone/User Stories:** [M001](../product/milestones/M001/M001.md), [US-005](../product/milestones/M001/user-stories/US-005-track-session-processing-status.md), [US-006](../product/milestones/M001/user-stories/US-006-receive-a-draft-transcript.md), [US-007](../product/milestones/M001/user-stories/US-007-receive-a-draft-campaign-log.md), [US-008](../product/milestones/M001/user-stories/US-008-retry-a-failed-processing-step.md)
**Affected Contexts:** Campaign Record, Campaign Knowledge, Session Processing

**Amended by:** [ADR-023: Promote Campaign Knowledge to a Bounded Context](ADR-023-promote-campaign-knowledge-to-a-bounded-context.md) moves future recognition-hint ownership from Campaign Record to Campaign Knowledge. [ADR-024: Capture Immutable Processing Context Per Run](ADR-024-capture-immutable-processing-context-per-run.md) defines the run-scoped processing input, retry, and regeneration boundary. [ADR-025: Use Mistral-Only Session Voice Reconciliation](ADR-025-use-mistral-only-session-voice-reconciliation.md) adds sealed lineage-bearing outcomes and partial transcription repair. The original M001 ownership history remains unchanged.

## Context

M001 needs long-running transcription and campaign-log generation after an invited table member uploads retained raw audio. The processing work has its own lifecycle: jobs, steps, attempts, provider calls, chunking, retries, failures, progress, telemetry, and provider callback behavior.

Earlier discovery kept `Session Processing` as a candidate future context. The accepted architecture direction is to split it now as a current bounded context module inside the same deployable application, because provider/job ownership is blocking implementation planning.

## Decision

Create `Session Processing` as a current bounded context for M001.

`Session Processing` owns processing jobs, processing steps, attempts, provider orchestration, normalization/chunking, retries, progress, failure state, provider IDs, and processing telemetry.

`Campaign Record` owns campaigns, sessions, retained raw audio references, transcript drafts, campaign log drafts, publication, published versions, and legacy vocabulary hints. Campaign Record starts processing for accepted raw audio, receives sealed lineage-bearing processing outcomes, and persists valid transcript/campaign-log outcomes as draft campaign materials.

`Session Processing` integrates with Transcription System and Summary System providers. Campaign Record does not call those providers directly.

## Alternatives Considered

- Keep processing inside Campaign Record: simpler early code, but mixes user-facing session-record policy with provider/job operational concerns.
- Create Session Processing as a separate deployable service now: stronger runtime isolation, but premature for M001 and inconsistent with ADR-002's modular-monolith direction.

## Rationale

Processing has enough distinct language, lifecycle, and operational risk to justify a separate context boundary. Keeping it as a module in one deployable application preserves delivery speed while giving task breakdown a clear owner for provider calls, retries, idempotency, and failure state.

## Consequences

### Positive

- Provider/job complexity has a clear owner.
- Campaign Record can stay focused on session memory, draft materials, publication, and versioning.
- Retry and failure behavior can be designed without leaking provider details into campaign-record workflows.
- Future service extraction remains possible if processing load, queues, or provider integrations justify it.

### Negative / Risks

- Processing outcomes need explicit contracts with Campaign Record.
- Idempotency must be designed carefully to avoid duplicate transcript or campaign-log drafts.
- Active-processing deletion semantics still need a later architecture decision.
- If module boundaries are ignored, provider concerns can still leak into Campaign Record code.

## Reversibility

This is reversible while documentation-only. After implementation, reversing the split would require moving job tables, provider adapters, retries, progress reporting, and processing tests into Campaign Record. Evidence that would change this decision: provider orchestration remains trivial and the context boundary adds more coordination cost than clarity.

## Validation

- Task breakdown must assign provider calls, job lifecycle, retries, progress, and failure state to Session Processing.
- Implementation validation must cover successful processing outcomes, failed transcription, failed campaign-log generation, retry from failed step, and duplicate callback/worker retry idempotency.
- Review must flag direct Campaign Record calls to Transcription System or Summary System as architecture violations.
