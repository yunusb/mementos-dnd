# ADR-013: Use Postgres Operational Records and PostHog Telemetry

**Status:** accepted
**Date:** 2026-06-04
**Related Milestone/User Stories:** M001
**Affected Contexts:** Campaign Record, Membership and Access, Session Processing

**Amended by:** [ADR-021: Replace Lifetime Upload Quota With Rolling Processing Allowance](ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md). Postgres remains the system of record; rolling usage, reservations, deployment-ceiling decisions, operator grants, and overrides replace accepted-upload count and the unreachable admin-exemption flag as the current guardrail facts.

## Context

M001 needs enough observability to diagnose authorization mistakes, multipart upload problems, abandoned processing, provider failures, retry behavior, idempotency, and provider spend. Campaign materials are sensitive, so observability must not expose raw audio content, transcript content, or private campaign-log content.

The product also needs operator cost visibility before billing controls exist. That visibility must survive analytics vendor changes and must not depend on a third-party event-retention window.

PostHog is acceptable for low-cost product analytics, redacted logs, and telemetry exploration. As of 2026-06-04, PostHog Cloud advertises a free plan with usage-based pricing beyond free limits, per-product billing limits, US/EU cloud regions, product analytics free volume, and logs free volume. Pricing and limits remain vendor-controlled and must be rechecked before production reliance.

Source: [PostHog pricing](https://posthog.com/pricing).

## Decision

M001 will use a two-layer observability model:

- Postgres is the source of truth for operational records, audit-relevant facts, provider usage, estimated cost, processing allowance, and operator cost visibility.
- PostHog may be used on the free tier for product analytics, redacted logs, error tracking, and operational exploration when useful.
- If hosted PostHog Cloud is used, the EU region is the default choice unless a later deployment decision says otherwise.
- PostHog usage must be capped or billing-limited so observability cannot create surprise spend.
- PostHog events and logs must never include raw audio, transcript content, campaign-log content, provider prompt/response bodies, stable unauthenticated object URLs, secrets, or provider credentials.
- PostHog is not a system of record. Product behavior, processing recovery, operator cost screens, and audit-relevant decisions must read from application-owned Postgres records.
- A fake/no-op PostHog adapter is the default in local development and ordinary CI.

The minimum Postgres operational records for M001 are:

- access decision records for denied access to campaign materials;
- upload attempt records including status, file metadata, validation result, cleanup state, and failure class;
- processing job and attempt records including step, attempt number, status, retry state, failure class, provider correlation ID, and timing;
- provider usage and allowance records including provider, model, job/session/campaign, user/actor, reserved and finalized processed-audio units, tokens when known, request IDs, retry count, estimated cost, rolling-window boundary, reservation/reconciliation state, and operator override context when relevant;
- publication records including publisher, version, source draft revision, and supporting transcript snapshot/reference;
- deletion/abandonment records for active-processing cleanup and ignored late callbacks.

The minimum operator cost visibility fields are:

- campaign ID, session ID, processing job ID, and user/actor ID;
- provider and model;
- processing step and status;
- processed audio minutes and token counts where available;
- estimated provider cost and currency;
- retry count and failure class;
- rolling allowance boundary, active reservation, and reconciliation state;
- deployment monetary-ceiling state and operator override actor/reason;
- provider request/correlation ID;
- created/updated timestamps.

## Alternatives Considered

- Postgres records only: cheapest and durable, but weaker for product analytics and exploratory debugging.
- PostHog only: fast analytics, but not durable enough for operator cost visibility, recovery, audit-relevant records, or vendor independence.
- External observability suite such as Datadog/Sentry from the start: stronger operations tooling, but higher fixed cost and premature for M001.

## Rationale

This keeps product correctness and cost visibility inside the application database while still allowing cheap analytics and log exploration through PostHog. It also fits the hexagonal architecture: observability sinks are driven adapters behind core-owned SPIs, with fake/no-op adapters for local development and tests.

PostHog is useful for understanding product usage and operational patterns, but sensitive campaign content and durable cost data should remain under application control.

## Consequences

### Positive

- Operator cost visibility does not depend on PostHog retention, pricing, or availability.
- Product analytics can start cheaply and evolve without blocking M001 implementation.
- Sensitive campaign content stays out of analytics and logs by design.
- Local development and CI remain deterministic through fake/no-op telemetry adapters.

### Negative / Risks

- Some data is intentionally duplicated between Postgres operational records and PostHog telemetry.
- Telemetry event schemas need discipline to avoid leaking sensitive content.
- PostHog pricing, retention, and free-tier limits can change, so production usage needs billing caps and periodic review.
- Postgres operational tables add schema and migration work.

## Reversibility

PostHog can be removed, self-hosted, or replaced later because it is not the source of truth. Operational records in Postgres are durable and should be retained unless a later data-retention decision supersedes them.

## Validation

Task breakdown and implementation must include:

- A redaction policy for operational records, structured logs, and PostHog telemetry.
- Tests proving sensitive content is not sent to telemetry adapters.
- Fake/no-op telemetry adapters for local development and default CI.
- Operator cost visibility based on Postgres records, not PostHog queries.
- Billing caps or explicit usage limits for PostHog before production use.
- CI or review checks covering provider usage, rolling allowance, reservation, reconciliation, deployment ceiling, and operator override accounting.
