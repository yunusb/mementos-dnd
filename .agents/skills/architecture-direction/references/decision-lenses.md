# Decision Lenses

Use this only when architecture trade-offs are non-trivial.

## Product and domain forces

- User impact: what user behavior or business outcome must improve?
- Domain invariants: what must always be true?
- Ownership: which bounded context owns the rule, data, command, or event?
- Lifecycle: what states can the concept enter, and who can change them?
- Language stability: are terms stable enough to encode in code and docs?

## System forces

- Correctness: what failure would create wrong business state?
- Consistency: strong consistency, eventual consistency, or explicit compensation?
- Latency: interactive user path, background path, or batch path?
- Throughput: expected load and burst behavior.
- Availability: what must keep working during partial failure?
- Durability: what data must not be lost?
- Idempotency: what can be retried safely?
- Ordering: do events/commands need ordering guarantees?
- Observability: what must be logged, traced, metered, or alerted?

## Security and compliance forces

- Authentication and authorization boundaries.
- Tenant isolation and ownership checks.
- Sensitive data handling and retention.
- Auditability and non-repudiation.
- Abuse, fraud, and operational misuse risks.
- Regulatory or contractual constraints.

## Delivery forces

- Reversibility: how hard is the decision to undo?
- Migration: can the system move safely from current to target state?
- Backward compatibility: APIs, events, data, clients, integrations.
- Team familiarity: can the team operate and maintain the solution?
- Cost: infrastructure, licensing, implementation, and operations.
- Time to value: what is the smallest direction that preserves future options?

## Decision pressure test

For important choices, answer:

1. What breaks if this decision is wrong?
2. Can we defer the decision without blocking progress?
3. Can we make the decision reversible?
4. What evidence would change the recommendation?
5. Does this need an ADR, or is guidance enough?
