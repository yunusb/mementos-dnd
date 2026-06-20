# ADR-020: Defer Cloud Deployment Until After Local MVP Readiness

**Status:** accepted
**Date:** 2026-06-20
**Related Milestone/User Stories:** M001, US-021, future M003 cloud planning
**Affected Contexts:** Campaign Record, Membership and Access, Session Processing

## Context

M001 closed the local Docker/OCI bounded-fixture real-provider readiness gap through US-020, but the app is not yet good enough to claim the original M001 MVP outcome. The current product surface, local-stack workflow, durable screenshot evidence, and broader recording-quality evidence need improvement before the project spends effort on Hetzner, Cloudflare, TLS, backups, cloud object storage, queues, production operations, or cloud-specific runtime validation.

ADR-018 kept Hetzner and Cloudflare as valid post-local deployment targets. That remains true, but choosing a cloud target immediately after US-020 would optimize for deployment before the local MVP product experience is credible enough to deserve deployment.

## Decision

M001 remains open until local MVP product readiness is proven.

- The remaining M001 work should make the local stack and product experience credible across the critical campaign-record user flows.
- M001 must include durable desktop/mobile screenshot or rendered-screen evidence for meaningful product surfaces before local MVP completion is claimed.
- M001 must avoid fake/static/demo-data readiness claims: seeded or sanitized validation data is allowed only when the real product path and owner are named.
- M001 must define and execute a longer-fixture or accepted representative-fixture quality gate before claiming broad local MVP readiness beyond the 30-second US-020 smoke path.
- The executable runtime target remains local: SvelteKit app, Session Processing worker, Postgres, private local storage adapter, Better Auth path, Mistral connectors behind explicit gates, `ffmpeg`, and default fake/local validation.
- The remaining M001 work should preserve cloud portability through existing ports/adapters, container images, import boundaries, and configuration discipline, but it must not create cloud deployment Tasks unless a later accepted decision changes the sequence.
- Hetzner and Cloudflare deployment target selection is deferred until M003 or later.

## Alternatives Considered

- Move product-excellence work to M002: cleaner milestone bookkeeping, but it dodges the original M001 MVP promise and lets M001 look complete while the actual product is not good enough.
- Choose Hetzner next: closest to the local container path and likely the lowest-friction cloud prototype, but it would pull the project into VPS operations, TLS, backups, secrets, object storage, and production-readiness work before the product surface is good enough.
- Choose Cloudflare next: keeps the original low-cost cloud rationale alive and gives stronger cloud-native storage/queue evidence, but it would require separate adapter/runtime validation while the local product experience still needs serious improvement.
- Keep M001 open for local MVP readiness: directly attacks the current quality problem, keeps real-provider evidence alive locally, and avoids spending the next work on infrastructure that users should not care about yet.

## Rationale

The highest-value next risk is product quality in the local stack, not deployment. A cloud deployment would not fix weak user flows, poor UI, insufficient screenshot evidence, fragile local operations, or incomplete longer-fixture confidence. M001 should become worthy of deployment before a later milestone chooses a cloud target.

This direction also avoids the CDLC failure mode where fake/local story evidence is read as milestone completion. The remaining M001 work should use nearby Technical Stories / Enablers and task-level release evidence rather than deferring real-path proof to a late, vague integration bucket.

## Consequences

### Positive

- Keeps M001 honest against its original MVP outcome.
- Focuses the next work on visible product quality and local-stack reliability.
- Avoids premature cloud-specific complexity.
- Preserves the proven local container path as the executable target.
- Keeps Hetzner and Cloudflare viable for M003 by preserving ports/adapters and container portability.
- Makes durable UI evidence and Playwright validation central to M001 completion.

### Negative / Risks

- M001 stays open longer.
- No hosted prototype comes out of this continuation unless the decision is changed later.
- Cloud-specific bugs, backup behavior, TLS/proxy behavior, and managed object-storage behavior remain unproven until M003 or later.
- "MVP ready" must be made concrete in US-021 Tasks; otherwise this can become another vague quality bucket.

## Reversibility

This decision is reversible if a concrete external need appears before M003, such as stakeholder access requiring hosted review, a provider integration that cannot be validated locally, or a product-quality question that depends on cloud behavior. Reversal should be explicit and should update this ADR, `docs/ARCHITECTURE_DIRECTION.md`, and `docs/STATE.md`.

## Validation

M001 continuation planning and task breakdown must prove this decision is respected by:

- keeping M001 active until local MVP product-readiness evidence exists;
- requiring durable desktop/mobile product-surface evidence for meaningful UI work;
- keeping critical browser journeys in Playwright validation when user flows are changed;
- keeping real-provider and longer-fixture checks environment-gated and cost-capped;
- preserving fake/local default validation for normal development and CI;
- recording every validation substitution with a real-path owner;
- avoiding Hetzner, Cloudflare, TLS, production backups, cloud object storage, cloud queue, and production operations Tasks unless a later accepted decision changes the sequence.
