# ADR-012: Adopt Local-First Development With Fake Provider Adapters

**Status:** accepted
**Date:** 2026-06-04
**Related Milestone/User Stories:** M001
**Affected Contexts:** Campaign Record, Membership and Access, Session Processing

**Amended by:** [ADR-018: Adopt Container-First Local Real-Provider Path](ADR-018-adopt-container-first-local-real-provider-path.md) and [ADR-019: Adopt Better Auth for M001 Identity](ADR-019-adopt-better-auth-for-m001-identity.md). ADR-012 remains accepted for default development and CI. ADR-018 adds a separate opt-in local container environment for real connectors, and ADR-019 replaces WorkOS/AuthKit with Better Auth.

## Context

M001 depends on private object storage, asynchronous processing queues, Better Auth, Mistral Voxtral transcription/diarization, Mistral summary generation, and Postgres. Cloudflare R2 and Cloudflare Queues remain Cloudflare target adapters, while ADR-018 adds local/Hetzner-compatible storage and Postgres-backed queue targets. Real provider calls are costly, slower, harder to reproduce, and unsafe as the default for local development or regular CI.

The accepted architecture is hexagonal, so provider and platform dependencies should sit behind driven adapter SPIs. That makes it possible to run most development and validation against deterministic fake adapters while keeping production wiring pointed at real providers.

## Decision

M001 will use a local-first development baseline:

- The default local app must be runnable without paid or external provider calls.
- A separate local real-provider mode may run in Docker/OCI containers with Better Auth and Mistral connectors enabled through explicit environment gates and cost caps where applicable; this mode is not the default local app or default CI path.
- Local development uses local Postgres as the required persistent service.
- Better Auth, object storage, queues, Voxtral transcription/diarization, Mistral summary generation, clocks, IDs, and observability sinks must have fake or local adapters suitable for deterministic development and tests.
- Real provider adapters are opt-in through explicit environment variables and integration-test flags. They must not run during ordinary local tests, default CI, or app startup by accident.
- Drizzle migrations must be runnable against local Postgres and validated in CI. Preview/production migrations target managed Postgres, preferably Neon.
- Fake adapters must implement the same core-owned SPIs as real adapters. They must not introduce provider payloads, Cloudflare binding types, Better Auth types, or test-only DTOs into context core APIs.
- Fake storage and queue adapters must cover the M001 behaviors that task breakdown needs to validate: multipart completion/abort, private object access, processing enqueue/dequeue, retries, idempotency, and cleanup signals.
- Fake AI adapters must support deterministic success, partial failure, retry, diarization, chunk-like transcript output, structured campaign-log output, usage metadata, and estimated-cost metadata.

## Alternatives Considered

- Real cloud providers by default in local development: closest to production, but too expensive, slow, stateful, and risky for normal iteration.
- Fully in-memory development with no local Postgres: fastest to start, but it would hide transaction, migration, concurrency, and query behavior that matter for M001.
- Full third-party local emulators for every provider: useful later if adapter behavior becomes complex, but heavier than needed before the first implementation tasks.
- Separate local-only application paths: easier initially, but violates the hexagonal direction by letting test/development behavior bypass the same core SPIs.

## Rationale

This keeps fixed and variable costs low while preserving useful local fidelity. Local Postgres exercises the persistence model, migrations, transactions, concurrency rules, and Better Auth persistence shape. Fake adapters keep auth, storage, queue, and AI behavior deterministic and cheap.

The decision also reinforces ADR-010 and ADR-011: if fake and real providers share the same SPIs, provider details stay outside core policy and import-boundary checks can enforce that separation.

## Consequences

### Positive

- Developers can run the app and tests without Cloudflare, external auth-provider, or Mistral accounts.
- CI can validate most behavior without secrets or provider spend.
- Provider behavior can be simulated deterministically for retries, failures, cost guardrails, and idempotency.
- Real-provider checks remain available as explicit integration tests or benchmarks.

### Negative / Risks

- Fake adapters can drift from real provider behavior if contract tests and real-provider benchmarks are neglected.
- Multipart upload and queue semantics may need careful simulation to avoid false confidence.
- The wiring layer needs explicit environment-mode selection and guardrails to avoid accidentally using real providers.
- Local development still requires Postgres, which adds a setup dependency.

## Reversibility

The exact fake adapter implementations are replaceable. If real-provider behavior becomes too different from fake behavior, the project can add provider-specific contract tests, local emulators, or a stronger preview environment without changing the core architecture.

## Validation

Task breakdown and implementation must include:

- Local setup that starts with local Postgres and fake providers by default.
- Explicit environment gates for real Better Auth, object-storage, queue, Voxtral, and Mistral summary adapters, including target-specific Cloudflare or Hetzner/S3-compatible adapters when enabled.
- CI checks that run without provider secrets.
- Migration validation against Postgres.
- Tests proving fake adapters exercise authorization, multipart completion/abort, processing retries, idempotent outcomes, cost metadata, and redaction rules.
- At least one real-provider benchmark path that is disabled by default and guarded by environment flags and cost limits.
