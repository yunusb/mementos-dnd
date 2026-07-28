# ADR-005: Delete Unpublished Sessions During Active Processing

**Status:** accepted
**Date:** 2026-06-01
**Related Milestone/User Stories:** [M001](../product/milestones/M001/M001.md), [US-019](../product/milestones/M001/user-stories/US-019-delete-an-unpublished-draft-during-active-processing.md)
**Affected Contexts:** Campaign Record, Session Processing, Membership and Access
**Extended by:** [ADR-025: Use Mistral-Only Session Voice Reconciliation](ADR-025-use-mistral-only-session-voice-reconciliation.md). [ADR-027: Use A Transactional Outbox For Campaign Knowledge Collaboration](ADR-027-use-a-transactional-outbox-for-campaign-knowledge-collaboration.md) requires deletion to atomically advance any affected Campaign Record knowledge source to an empty/retracted fact set and durable integration intent.

## Context

M001 allows invited table members to delete an unpublished mistaken or private session draft. US-019 extends that rule to sessions still in `Transcribing` or `Generating Campaign Log`. The architecture needs to prevent later processing results from recreating or exposing deleted draft artifacts.

Processing may already be running locally or in an external transcription/summary provider. Provider cancellation support may vary, and late callbacks can arrive after product deletion completes.

## Decision

When an invited table member deletes an unpublished session during active processing:

- Campaign Record immediately removes product-accessible campaign materials for that session, including raw audio references, transcript draft, and campaign log draft if present.
- Physical raw-audio object cleanup is requested after product deletion and retried by infrastructure cleanup if needed; it does not block product-level deletion.
- Campaign Record asks Session Processing to abandon the active processing job.
- Session Processing records the job as abandoned and stops any local work that has not already completed.
- Session Processing attempts provider cancellation only when the active provider supports cancellation.
- Session Processing treats late provider callbacks, worker completions, or retry deliveries for the abandoned job as idempotent no-ops for selection, derived artifacts, outcomes, and deleted product state. Trustworthy content-free origin usage and cleanup metadata still reconcile exactly once.
- Campaign Record must not expose or recreate deleted session artifacts from late processing outcomes.

Full user-visible processing cancellation remains out of scope. This decision is deletion-specific backend abandonment and cleanup behavior.

## Alternatives Considered

- Attempt hard cancellation everywhere before completing deletion: stronger cleanup intent, but makes product deletion depend on provider capabilities and can leave users waiting on external systems.
- Ignore active processing and only hide the session in Campaign Record: simpler, but wastes work and risks late callbacks recreating artifacts unless every outcome path is guarded.
- Block deletion while processing is active: avoids provider race conditions, but fails the accepted private/wrong-upload recovery need.

## Rationale

The product invariant is that private or wrong material stops being available in the campaign workspace. That should not depend on whether an external provider supports cancellation. Abandoning jobs and making late callbacks no-ops gives users immediate product-level deletion while keeping provider cleanup best-effort and explicit.

## Consequences

### Positive

- Deleted active-processing drafts cannot reappear from late provider results.
- Product deletion completes without waiting on provider cancellation.
- Session Processing has explicit ownership of abandoned job state and late callback handling.
- Campaign Record keeps product-accessible materials removed after deletion.

### Negative / Risks

- Provider-side work may continue if cancellation is unsupported or already too late.
- Storage/provider cleanup is eventually consistent outside the product surface.
- Idempotency guards are required on every processing outcome path.
- Observability must distinguish abandoned jobs from failed jobs.

## Reversibility

This decision can evolve into richer cancellation later by adding provider-specific cancellation support or a user-facing cancellation workflow. It becomes harder to reverse if implementation treats deletion as a simple Campaign Record flag without Session Processing abandoned-job state.

## Validation

- Task breakdown must include active-processing deletion scenarios for `Transcribing` and `Generating Campaign Log`.
- Implementation validation must cover late transcription and summary callbacks after deletion, proving they cannot recreate sensitive/product state while trustworthy content-free usage and cleanup metadata reconcile once.
- Implementation validation must confirm deleted sessions do not appear through normal campaign views, direct links, or discovery/listing paths.
- Review must flag any processing outcome handler that can recreate Campaign Record artifacts for an abandoned/deleted session.
