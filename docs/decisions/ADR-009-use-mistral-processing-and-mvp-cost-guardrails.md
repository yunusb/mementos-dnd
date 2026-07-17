# ADR-009: Use Mistral Processing and MVP Cost Guardrails

**Status:** accepted
**Date:** 2026-06-02
**Related Milestone/User Stories:** M001, especially US-002, US-005, US-006, US-007, US-008
**Affected Contexts:** Campaign Record, Membership and Access, Session Processing, Transcription System, Summary System

**Amended by:** [ADR-021: Replace Lifetime Upload Quota With Rolling Processing Allowance](ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md). ADR-009 remains accepted for provider selection, long-audio constraints, and the requirement for cost protection; ADR-021 supersedes the lifetime three-accepted-upload rule and admin-exemption representation.

## Context

M001 needs to process realistic DnD session recordings at low cost. Discovery centered on a 6-hour French session with occasional English DnD terms. ADR-008 accepted a Cloudflare-first SvelteKit stack and Voxtral-first transcription benchmarking, with Google Speech-to-Text as a fallback candidate.

The user clarified that sessions are not expected to exceed 6 hours, M001 should chunk audio for Voxtral if required, Google should not be used for now, Mistral should be used for both transcription and summary generation, and the MVP should include cost visibility plus upload guardrails.

## Decision

M001 will use Mistral for both AI processing stages:

- Transcription and diarization use Mistral Voxtral Mini Transcribe as the baseline provider.
- Structured campaign-log generation uses a Mistral text model through the Summary System adapter.
- The exact summary model remains a technical-detail decision; Mistral Small 4 is the current recommended default candidate because it supports structured outputs and has a lower expected cost than larger models.
- Google Speech-to-Text is not part of the M001 baseline. It remains a future fallback only if Mistral cannot satisfy accuracy, reliability, or long-audio requirements after validation.
- M001 maximum upload duration is reduced to 6 hours.
- If Voxtral's confirmed single-request duration limit is below the accepted session duration, Session Processing should chunk or sequence transcription requests behind the provider adapter.
- Chunking must preserve enough timing and speaker-label context to reconstruct a coherent draft transcript.

M001 will also include cost guardrails:

- Non-admin users may create at most 3 accepted uploads per user per campaign before billing/admin controls exist.
- Admin users are exempt from the per-user per-campaign upload limit.
- Rejected, incomplete, invalid, or unsupported uploads do not count against the accepted-upload limit.
- Accepted uploads should count once they reach the product's accepted upload state, even if later deleted, because storage or processing cost may already have been incurred.
- Admin cost visibility is required for processing usage and cost inspection.

## Alternatives Considered

- Keep the 8-hour upload limit from ADR-003: more headroom, but less aligned with the expected session length and more likely to exceed provider limits.
- Use Google for long recordings: operationally plausible, but not desired for M001 because it adds a second transcription provider and likely higher processing cost.
- Lower the product limit to the provider's single-request limit: simpler processing, but would let provider constraints dictate the product surface too tightly.
- No upload guardrail before billing: simpler for implementation, but exposes the MVP to avoidable runaway transcription costs.

## Rationale

The 6-hour limit matches the reference happy path and keeps upload, storage, transcription, and summary costs bounded. Mistral-only processing keeps the provider surface simple for M001 while still requiring explicit adapters so the architecture can change later.

Chunking belongs in Session Processing, not Campaign Record, because chunk boundaries, provider limits, retries, and reconstruction are processing concerns. Campaign Record should receive a stable draft transcript and draft campaign log outcome without knowing whether the provider processed one file or multiple chunks.

Cost guardrails are needed before Stripe billing exists because transcription minutes are the dominant variable cost. Admin visibility gives the operator enough information to understand provider spend without exposing private campaign content in logs.

## Consequences

### Positive

- Reduces maximum per-session transcription exposure.
- Keeps M001 on one AI provider family.
- Preserves product support for realistic long sessions even if Voxtral requires smaller requests.
- Makes runaway usage less likely before billing exists.
- Gives admins enough visibility to diagnose provider cost anomalies.

### Negative / Risks

- Chunking can degrade diarization and transcript continuity if implemented poorly.
- Mistral-only processing increases provider concentration risk for M001.
- Admin exemption creates a privileged path that must be tested and audited.
- The exact summary-generation model and structured output contract still need to be decided before task breakdown.

## Reversibility

The 6-hour upload limit can be raised later if provider validation and product demand justify it. Google or another provider can be added later through the existing Transcription System adapter. Upload guardrails can become billing-plan limits once a Billing context exists.

## Validation

Before task breakdown is considered ready:

- Confirm Voxtral's real API duration and file-size limits.
- Decide the chunking policy for recordings above Voxtral's single-request limit.
- Decide the Mistral summary model and structured campaign-log output schema.
- Define admin cost-visibility fields and redaction rules.
- Define the exact enforcement semantics for the 3 accepted uploads per user per campaign guardrail.
