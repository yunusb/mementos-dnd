# ADR-021: Replace Lifetime Upload Quota With Rolling Processing Allowance

**Status:** accepted
**Date:** 2026-07-18
**Related Milestone/User Stories:** M002; US-023 through US-027
**Affected Contexts:** Campaign Record, Membership and Access, Session Processing
**Extended by:** [ADR-025: Use Mistral-Only Session Voice Reconciliation](ADR-025-use-mistral-only-session-voice-reconciliation.md)

## Context

ADR-009 protected the pre-billing MVP with a lifetime limit of three accepted uploads per non-admin user per campaign. Live use showed that the proxy is poorly aligned with the cost it protects: accepted uploads remain counted forever, deleted sessions still count, a new campaign creates a fresh quota, and the current implementation can transfer an entire large multipart upload before discovering that the user is blocked. The Better Auth runtime also exposes no reachable admin authority, and quota rejection can leave multipart bytes behind.

The accepted product direction replaces this lifetime content quota with a rolling 30-day processed-audio allowance per authenticated user across all campaigns, plus an independent deployment-wide monetary ceiling and a separate request-throttling control. Billing plans, payments, and purchased allowances remain out of scope.

## Decision

### Ownership

- `Session Processing` owns processing-allowance policy evaluation, rolling usage, active reservations, reconciliation, deployment-wide monetary-ceiling decisions, and allowance audit records. These concepts follow processing attempts and provider usage rather than Campaign Record content.
- `Membership and Access` owns a provider-independent global `Operator Grant`. The grant authorizes allowance overrides and redacted operational/cost visibility only; it does not grant campaign membership or access to private campaign materials.
- `Campaign Record` owns allowance preflight presentation, upload lifecycle, retained raw audio, and multipart/object-storage cleanup. It uses Session Processing service contracts and never reads Session Processing persistence directly.
- Request throttling remains a distinct application-edge abuse-control capability. It is not a bounded context, does not replace core allowance enforcement, and uses an adapter so Postgres can back the local/Hetzner path without introducing Redis.

### Allowance lifecycle

- One user allowance spans all campaigns and considers finalized audio-bearing processing usage within the preceding 30 days plus active reservations.
- Upload initiation may perform an advisory allowance preflight before any bytes transfer. A known denial stops the transfer and returns remaining allowance, renewal timing, and a safe next action without provider internals.
- Multipart completion and trusted media validation remain Campaign Record responsibilities. Accepted raw-audio retention does not consume processing allowance.
- Starting or retrying cost-bearing processing asks Session Processing to reserve allowance. Reservation and durable job/attempt creation are one Session Processing consistency boundary. Concurrent requests must not oversubscribe either the user allowance or deployment monetary ceiling.
- An idempotency key derived from the processing job, step, and attempt prevents duplicate reservation or reconciliation under worker retries and duplicate delivery.
- An audio-bearing Processing Attempt owns one reservation and records its Provider Requests as usage line items. At a known terminal accounting state, their aggregate recorded usage reconciles the reserved audio duration and monetary estimate whether the attempt succeeds or fails. A non-audio Processing Attempt affects the deployment monetary ceiling and usage ledger but does not consume processed-audio minutes.
- A Repair Processing Attempt atomically owns a new reservation sized for its complete replacement Provider Request set before dispatch. Eligible immutable results reused from earlier attempts retain their original usage lineage and add no new processed-audio or monetary usage; a full-plan fallback reserves the complete new plan.
- Attempt execution state and accounting state are distinct. Each originating attempt reconciles its own actual dispatched usage and releases only unused exposure; aggregate/run cost sums each unique Provider Request invocation once by origin, never by membership in a selected result set.
- Each Provider Request invocation intent and origin reservation are durable before the external call. A reservation is released when its Processing Attempt is abandoned before any invocation intent can occur. An ambiguous or unknown invocation keeps the attempt reservation operator-visible until reconciliation rather than being silently released or redispatched.
- If an explicit duplicate request is dispatched while an earlier outcome remains unknown, the replacement has its own reservation and both possible exposures count until each origin is reconciled.
- If allowance becomes unavailable after trusted upload validation, retained raw audio may remain private and the session enters an explicit allowance-unavailable state so processing can resume later without re-upload. Temporary multipart artifacts must still be removed.
- Operator overrides are explicit, scoped to one attempted reservation, and auditable. They may bypass the user's rolling allowance but never the hard deployment monetary ceiling, and they do not bypass campaign access checks. Changing the deployment ceiling is a separate audited operational-policy action.

### Persistence and integration

- Postgres remains the system of record for allowance policy values, rolling usage entries, active reservations, operator grants, override decisions, and deployment monetary usage. Durations use integer time units and money uses integer minor units; floating-point totals are not authoritative.
- Session Processing exposes core-owned queries and commands to inspect availability, reserve allowance while starting/retrying work, reconcile provider usage, release unused reservations, and inspect redacted operator usage.
- Membership and Access exposes core-owned commands and queries to grant, revoke, and resolve operator authority. Better Auth supplies authenticated subject identity only.
- Driver adapters map UI/HTTP/worker input to these service APIs. Core policy does not import SvelteKit, Better Auth, Drizzle, provider SDKs, or concrete rate-limiter implementations.
- Local and Hetzner prototype throttling uses Postgres-backed counters behind an application-edge adapter. A later Cloudflare target may replace the adapter without changing allowance semantics.

### Migration and repair

- The three-accepted-upload check and its UI copy are removed. Existing accepted-upload records remain historical operational facts but no longer decide future allowance.
- Historical rolling usage may be backfilled only from reliable provider usage/attempt records, never inferred from accepted-upload count. The backfill must be idempotent and identify its source.
- Rejected, aborted, expired, and otherwise terminal multipart attempts receive bounded cleanup/reconciliation. The known rejected local attempt and any similar orphaned parts must be removed without deleting retained accepted audio.
- Rollout is backward-compatible: introduce new persistence and read paths, backfill reliable usage, enable new enforcement, then remove old enforcement. Rollback must not resurrect the lifetime quota.

## Alternatives Considered

- Keep the lifetime Campaign Record quota: simplest change, but it protects cost through an inaccurate content proxy, permanently blocks legitimate use, can be bypassed with campaigns, and has already produced wasteful transfers.
- Keep allowance ownership in Campaign Record: makes upload preflight local, but duplicates provider-attempt and retry accounting outside the context that owns those facts.
- Create a Billing or Usage bounded context now: provides a clean future home for plans and purchased allowances, but overbuilds a capability explicitly outside current product scope.
- Put operator roles in Better Auth: convenient for identity, but couples application authority to a replaceable authentication adapter and weakens the existing Membership and Access boundary.
- Use an environment allowlist for operators: quick locally, but weak for audit, revocation, portability, and identity/config drift.
- Add Redis for throttling: viable at larger scale, but unnecessary while Postgres satisfies the accepted local/Hetzner operational shape.

## Rationale

Session Processing already owns Processing Attempts, their Provider Requests, retries, usage, cost metadata, and processing state, so it is the only current context that can reserve and reconcile the resource accurately. Membership and Access keeps privileged authority provider-independent and separate from campaign membership. Campaign Record remains responsible for the private file lifecycle and user-facing capture flow. The design preserves existing hexagonal boundaries, avoids a premature billing context, and remains portable through adapters.

## Consequences

### Positive

- Legitimate ongoing table use no longer reaches a permanent campaign lockout.
- Cost protection follows actual cost-bearing work rather than content count.
- Concurrent attempts cannot spend the same allowance when reservation is implemented transactionally.
- Failed paid attempts, retries, overrides, and uncertain outcomes remain visible and auditable.
- Known denials can stop before large transfers, while post-validation races do not require re-upload.
- Operator authority becomes reachable without granting private campaign access or coupling policy to Better Auth.

### Negative / Risks

- Rolling-window aggregation, active reservations, and deployment ceilings add persistence and concurrency complexity.
- An allowance-unavailable processing state expands UI, retry, and E2E state coverage.
- Reservation reconciliation needs explicit handling for worker crashes and provider outcomes that remain unknown.
- A database-backed operator grant needs a secure bootstrap driver and audit trail.
- Postgres-backed throttling is appropriate for the current target but may need a different adapter at higher scale.

## Reversibility

Allowance quantities, monetary ceilings, reservation tolerances, and throttling thresholds remain bounded operational policy values and can change without changing the product model. A future Billing context can take ownership when plans, purchases, organizations, or entitlements create their own lifecycle. Session Processing usage and reservation records should remain durable even if ownership later moves because they are audit-relevant processing facts.

## Validation

Planning and implementation must prove:

- framework-free allowance policy tests for rolling-window inclusion/exclusion, active reservations, cross-campaign scope, paid failures/retries, non-audio cost, operator override, idempotency, and boundary timestamps;
- repair-accounting tests proving atomic complete-replacement reservation, durable pre-dispatch invocation intents, original lineage for reused results, no duplicate charging, independent attempt settlement/release, unique origin-based run totals, successor full-plan reservation, and simultaneous unknown-original/replacement exposure;
- transactional Postgres integration tests for concurrent reservation, deployment ceiling enforcement, reconciliation, release, unknown outcomes, and reliable idempotent backfill;
- Membership and Access tests proving operator grants are durable, revocable, audited, provider-independent, and do not imply campaign-material access;
- upload and object-storage tests proving known denial before transfer, retained-audio behavior after a post-validation race, and cleanup of terminal multipart artifacts;
- application-edge rate-limit tests that remain distinct from allowance results and do not require Redis;
- member and operator UI/component evidence for remaining time, renewal timing, allowance unavailable, override, and recovery states without provider internals or private content;
- Playwright terminal-flow evidence for preflight denial, successful reservation and processing, retry accounting, later renewal/recovery, and multipart cleanup/durable side effects;
- default fake-provider validation plus an explicitly gated, cost-capped real-provider flow that reconciles actual metadata-only usage without logging private content.
