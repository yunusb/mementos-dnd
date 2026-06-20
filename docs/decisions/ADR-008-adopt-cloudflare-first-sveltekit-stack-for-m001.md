# ADR-008: Adopt Cloudflare-First SvelteKit Stack for M001

**Status:** accepted
**Date:** 2026-06-02
**Related Milestone/User Stories:** M001, especially US-001, US-002, US-005, US-006, US-007, US-008
**Affected Contexts:** Campaign Record, Membership and Access, Session Processing, Transcription System, Summary System

**Amended by:** [ADR-018: Adopt Container-First Local Real-Provider Path](ADR-018-adopt-container-first-local-real-provider-path.md), [ADR-019: Adopt Better Auth for M001 Identity](ADR-019-adopt-better-auth-for-m001-identity.md), and [ADR-020: Defer Cloud Deployment Until After Local MVP Readiness](ADR-020-defer-cloud-deployment-until-after-local-mvp-readiness.md). ADR-008 remains accepted for the Cloudflare cloud target rationale, but Cloudflare is no longer the first release-readiness target, Better Auth replaces the original WorkOS/AuthKit identity-provider choice, and cloud deployment planning is deferred until M003 or later.

## Context

M001 needs a low-cost SaaS deployment path for long DnD session audio upload, transcription, draft campaign-log generation, review, and publication. The accepted product/domain architecture is a modular monolith with separated bounded-context modules, multipart upload to private object storage, asynchronous processing, and strong access checks for sensitive campaign materials.

The stack must keep fixed hosting costs low while preserving a path to production-quality uploads, background processing, Postgres persistence, authenticated identity, and future billing enablement.

Current pricing-sensitive assumptions were checked on 2026-06-02:

- Cloudflare Workers paid plan has a low monthly baseline and includes Worker, Pages Function, KV, Hyperdrive, and Durable Objects usage allowances.
- Cloudflare R2 standard storage has a free tier, low per-GB storage pricing, and no R2 egress bandwidth charge.
- Cloudflare Queues has a free operation allowance on Workers paid.
- ADR-019 replaces the original managed-auth assumption with Better Auth backed by the app's Postgres/Drizzle path.
- Mistral lists Voxtral Mini Transcribe at a low per-minute transcription price.

Reference pricing sources: [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/), [Cloudflare Queues pricing](https://developers.cloudflare.com/queues/platform/pricing/), and [Mistral pricing](https://mistral.ai/pricing/).

## Decision

M001 will use a Cloudflare-first SvelteKit stack as a cloud target option:

- SvelteKit full-stack TypeScript application deployed to Cloudflare Workers/Pages.
- Cloudflare R2 for private raw-audio object storage and multipart upload completion.
- Cloudflare Queues for asynchronous Session Processing orchestration.
- External managed Postgres, preferably Neon, for durable application data.
- Better Auth for authentication identity consumed by Membership and Access, backed by the app's Postgres/Drizzle path.
- Mistral Voxtral Mini Transcribe as the transcription and diarization baseline candidate to benchmark.
- Mistral as the Summary System provider family for structured campaign-log generation.
- Google Speech-to-Text is not part of the M001 baseline; it remains a future fallback only if Mistral cannot satisfy long-audio, accuracy, reliability, or operational requirements after validation.
- Keep provider adapters explicit so transcription, diarization, and summary generation can change without changing Campaign Record or Membership and Access policy.
- Target an initial cost envelope around a low fixed monthly baseline plus roughly per-session transcription cost, with usage caps before billing/admin controls exist.

This was originally accepted as Cloudflare-first, not Cloudflare-only. ADR-018 now makes the first release-readiness target a local container real-provider path and keeps Cloudflare as a potential cloud target. If long-audio processing requires runtime capabilities that normal Workers cannot safely provide, Session Processing should use a worker/container target such as Cloudflare Containers or another external processing worker without changing the product/domain boundaries.

## Alternatives Considered

- SvelteKit plus FastAPI: useful for Python-heavy media processing or custom ML, but adds a second runtime, API boundary, and deployment surface before M001 proves it needs them.
- Hetzner VPS: very low fixed cost, but shifts backups, patching, monitoring, security, and database operations onto the project.
- Render, Railway, or Fly managed deployment: viable, but likely higher fixed cost or more operational overhead for this Cloudflare-oriented upload/storage/queue shape.
- Cloudflare D1 instead of Postgres: keeps more infrastructure inside Cloudflare, but changes the database choice to SQLite semantics and increases schema regret risk for revision history, jobs, idempotency, audit records, and future SaaS billing.
- Google Speech-to-Text as a current fallback provider: strong long-audio option, but not desired for M001 because it adds a second AI provider and likely higher processing cost.

## Rationale

The selected stack minimizes M001 deployment complexity while preserving the accepted modular-monolith architecture. SvelteKit is sufficient for the frontend, server routes, upload orchestration, auth integration, and provider-facing application services. Cloudflare R2 and Queues match the upload and async-processing shape. External managed Postgres avoids self-hosting database operations and avoids committing the product to SQLite semantics.

Better Auth now fits the local-container and Drizzle/Postgres direction better than the originally selected managed-auth provider. Voxtral is attractive enough on price and feature claims to test first, especially for French transcription and diarization, but provider lock-in is intentionally avoided.

## Consequences

### Positive

- Low initial fixed cost and simple deployment surface.
- One primary language and app codebase for M001.
- Private object storage and async queues are first-class from the start.
- Postgres remains available for transactions, revision history, jobs, idempotency, and audit records.
- Future billing can be added as a separate context without moving campaign authorization out of Membership and Access.
- Provider adapters allow switching transcription and summary providers after benchmarking.

### Negative / Risks

- Workers are not suitable for heavy local audio processing, normalization, or custom ML.
- Voxtral documentation currently creates an unresolved long-audio constraint for M001's accepted 6-hour upload limit, so provider validation and chunking policy are required before implementation tasks are final.
- External Postgres means the Cloudflare deployment is not a single-vendor deployment.
- Cloudflare-specific platform primitives create some deployment coupling, although the domain and application modules should remain portable.

## Reversibility

This decision is moderately reversible. SvelteKit, Postgres, R2-compatible storage, and provider adapters can move to another host if needed. Moving away from Cloudflare Queues or Workers would require replacing infrastructure adapters and deployment configuration, but should not alter bounded-context ownership if module boundaries are respected.

The easiest future split is to keep SvelteKit on Cloudflare and add an external Session Processing worker only if long-audio handling or provider integrations require it.

## Validation

For Cloudflare target evaluation:

- Confirm the real Voxtral API limits for file size, duration, diarization, and French accuracy using representative DnD audio.
- Decide how M001 chunks or sequences recordings longer than Voxtral's accepted single-request limit.
- Define the Mistral summary model and structured output contract.
- Define cost guardrails, including per-campaign or per-account upload/session limits before billing exists.
- Confirm local development, CI, migration, fake-provider, and observability expectations for the selected stack.
