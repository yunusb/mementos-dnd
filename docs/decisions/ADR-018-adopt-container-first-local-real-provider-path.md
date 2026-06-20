# ADR-018: Adopt Container-First Local Real-Provider Path

**Status:** accepted
**Date:** 2026-06-17
**Related Milestone/User Stories:** M001, post-US-019 real-provider release-readiness gate
**Affected Contexts:** Campaign Record, Membership and Access, Session Processing, Transcription System, Summary System

**Amended by:** [ADR-019: Adopt Better Auth for M001 Identity](ADR-019-adopt-better-auth-for-m001-identity.md) and [ADR-020: Defer Cloud Deployment Until After Local MVP Readiness](ADR-020-defer-cloud-deployment-until-after-local-mvp-readiness.md). ADR-018 remains accepted for container-first sequencing; ADR-019 replaces the WorkOS/AuthKit identity provider with Better Auth; ADR-020 defers cloud deployment planning until M003 or later.

## Context

M001's planned User Stories are implemented with fake/local default validation, but the milestone is not deployable-release-ready because real Voxtral/Mistral processing remains unproven. The next risk is not the member-facing review workflow; it is whether a real long session recording can move through real transcription, diarization, provider-limit-aware chunking/reconstruction, structured campaign-log generation, usage/cost recording, and redacted operational records.

ADR-008 selected a Cloudflare-first deployment baseline. That decision remains useful as one possible cloud target, but Cloudflare-first is no longer the first release-readiness target. The project now needs the smoothest transition from local development to cloud deployment with the lowest early cost. The first target should prove real providers and real processing behavior locally before binding the release-readiness work to Cloudflare R2, Cloudflare Queues, Workers, or Containers.

## Decision

M001 will use a container-first local real-provider path as the first release-readiness target:

- The first real-provider environment is a local Docker/OCI composition, not a cloud deployment.
- The composition runs at minimum an app container, a Session Processing worker container with `ffmpeg`, a Postgres container, and a private local storage adapter or S3-compatible storage adapter.
- Local Postgres is the durable source of truth for application data and may also back the M001 durable queue through an owned processing-job table using row locking, scheduled attempts, idempotency keys, retry state, and redacted operational records.
- Redis is not part of the baseline. It may be added later only for a concrete throughput, cache, pub/sub, or rate-limit need that Postgres cannot satisfy cleanly.
- Better Auth is the authentication library for deployable MVP identity. Local fake auth remains valid for default development and CI, but the real-provider environment must support a real Better Auth path backed by the app's Postgres/Drizzle persistence path behind explicit environment gates.
- Mistral remains the managed AI provider family: Voxtral transcription/diarization and Mistral Small 4 structured campaign-log generation through the core-owned `campaign_log.v1` contract.
- Real provider and connector execution must be opt-in, environment-gated, and cost-capped. Default local validation and CI must continue to avoid paid providers and external secrets.
- Raw-audio storage must stay behind a Campaign Record object-storage SPI. Local development may use a private local filesystem or local object-storage adapter; deployable targets should use private object storage rather than stable unauthenticated URLs.
- The same app and worker container images should be usable locally and on a VPS-style deployment target, with cloud-specific adapters selected through explicit configuration.

Two cloud targets remain valid for M003 or later after the local real-provider path and local MVP product-readiness work are good enough:

- **Hetzner target:** a low-cost Docker Compose deployment on a Hetzner VPS, using Caddy or Nginx for TLS/reverse proxy, app and worker containers, Postgres with persistent volume and backups, Postgres-backed durable queue for M001, Hetzner Object Storage or another S3-compatible private object store for retained raw audio, Better Auth on the app Postgres/Drizzle path, Mistral APIs, and deployment secrets outside the repository.
- **Cloudflare target:** SvelteKit on Workers/Pages, Cloudflare R2 for private raw-audio storage, Cloudflare Queues for orchestration, external managed Postgres such as Neon reached through Hyperdrive when useful, Cloudflare Containers for `ffmpeg`/audio chunking if native processing is required, Better Auth on external Postgres, Mistral APIs, and Cloudflare-managed secrets.

ADR-008 is superseded only for first-target sequencing. Its Cloudflare-first rationale remains relevant when evaluating the Cloudflare cloud target.

## Alternatives Considered

- Keep Cloudflare-first as the immediate release-readiness target: aligns with ADR-008 and gives production-like R2/Queues evidence early, but delays the highest-risk learning behind Cloudflare-specific wiring and makes `ffmpeg`/container constraints part of the first provider validation step.
- Hetzner-first cloud deployment immediately: gives a simple Docker Compose path and predictable low fixed cost, but still adds VPS operations, TLS, backups, security hardening, and deployment concerns before real processing quality is proven locally.
- Fully local fake-provider continuation: cheapest and fastest, but it does not close the M001 release-readiness gap because fake processors cannot prove real transcription, diarization, reconstruction, summary quality, provider usage/cost records, or provider failure behavior.

## Rationale

The container-first path gives the smoothest progression:

1. prove the real provider pipeline locally with controlled cost;
2. keep the app, worker, Postgres, queue, storage, and provider adapters close to the eventual deployment shape;
3. choose Hetzner or Cloudflare after real processing behavior and operational needs are known.

This keeps the architecture portable. Session Processing still owns provider orchestration, chunking, retries, `ffmpeg` execution, usage/cost records, and outcome emission. Campaign Record still owns retained raw-audio references and persisted transcript/campaign-log materials. Membership and Access still owns campaign-scoped authorization.

## Consequences

### Positive

- Proves the riskiest M001 release-readiness path before cloud-specific deployment work.
- Keeps local and VPS deployment shapes close through Docker/OCI containers.
- Avoids Redis and extra managed services until there is evidence they are needed.
- Keeps Cloudflare and Hetzner both viable by preserving storage, queue, auth, AI, and observability adapters.
- Makes `ffmpeg` a normal worker-container concern instead of forcing it into a Worker runtime.

### Negative / Risks

- The architecture now has two cloud target shapes to evaluate later, so task planning must distinguish local real-provider readiness from deployment readiness.
- A Postgres-backed queue is sufficient for M001 but may need replacement or supplementation if processing throughput grows.
- Running Postgres on a single VPS is operationally simple but not highly available; backups and restore drills become required before production claims.
- Cloudflare deployment will still require separate adapter and runtime validation because Workers, Queues, R2, Hyperdrive, and Containers differ from local Docker Compose.
- Real Better Auth/Mistral validation can expose secrets or, for Mistral, incur cost if environment gates are weak.

## Reversibility

This decision is moderately reversible. If local container validation shows that cloud-managed queues/storage are needed earlier, the project can move the first deployment target back to Cloudflare or Hetzner without changing bounded-context ownership. If Postgres-backed queue behavior becomes a bottleneck, Session Processing can add Redis, Cloudflare Queues, or another queue adapter behind the same orchestration boundary.

## Validation

Task breakdown and implementation must include:

- a local container composition for app, worker, Postgres, private storage, and optional reverse proxy;
- explicit configuration modes for fake/default, local real-provider, Hetzner, and Cloudflare targets;
- real-provider gates for Better Auth and Mistral with secrets outside the repository and cost caps for audio minutes and summary tokens where paid providers are involved;
- Postgres-backed durable queue behavior covering enqueue, claim/lock, retry, scheduled attempts, idempotency, abandoned jobs, and late outcomes;
- `ffmpeg` execution inside the worker container for provider-limit-aware chunking or remuxing, preferring segment/remux without re-encoding when possible;
- storage adapter evidence for private raw-audio retention without stable unauthenticated URLs;
- usage/cost operational records for transcription, summary generation, retries, and failures without logging raw audio, transcript, prompts, provider responses, or campaign-log content;
- a later M003-or-after deployment-readiness decision or task set comparing Hetzner and Cloudflare after local real-provider evidence and local MVP product-readiness evidence exist.
