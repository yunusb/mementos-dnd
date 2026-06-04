# ADR-012: Adopt Local-First Development With Fake Provider Adapters

**Status:** accepted
**Date:** 2026-06-04
**Related Milestone/User Stories:** M001
**Affected Contexts:** Campaign Record, Membership and Access, Session Processing

## Context

M001 depends on Cloudflare R2, Cloudflare Queues, WorkOS AuthKit, Mistral Voxtral transcription/diarization, Mistral summary generation, and Postgres. Real provider calls are costly, slower, harder to reproduce, and unsafe as the default for local development or regular CI.

The accepted architecture is hexagonal, so provider and platform dependencies should sit behind driven adapter SPIs. That makes it possible to run most development and validation against deterministic fake adapters while keeping production wiring pointed at real providers.

## Decision

M001 will use a local-first development baseline:

- The default local app must be runnable without paid or external provider calls.
- Local development uses local Postgres as the required persistent service.
- WorkOS/AuthKit, R2, Cloudflare Queues, Voxtral transcription/diarization, Mistral summary generation, clocks, IDs, and observability sinks must have fake or local adapters suitable for deterministic development and tests.
- Real provider adapters are opt-in through explicit environment variables and integration-test flags. They must not run during ordinary local tests, default CI, or app startup by accident.
- Drizzle migrations must be runnable against local Postgres and validated in CI. Preview/production migrations target managed Postgres, preferably Neon.
- Fake adapters must implement the same core-owned SPIs as real adapters. They must not introduce provider payloads, Cloudflare binding types, WorkOS types, or test-only DTOs into context core APIs.
- Fake storage and queue adapters must cover the M001 behaviors that task breakdown needs to validate: multipart completion/abort, private object access, processing enqueue/dequeue, retries, idempotency, and cleanup signals.
- Fake AI adapters must support deterministic success, partial failure, retry, diarization, chunk-like transcript output, structured campaign-log output, usage metadata, and estimated-cost metadata.

## Alternatives Considered

- Real cloud providers by default in local development: closest to production, but too expensive, slow, stateful, and risky for normal iteration.
- Fully in-memory development with no local Postgres: fastest to start, but it would hide transaction, migration, concurrency, and query behavior that matter for M001.
- Full third-party local emulators for every provider: useful later if adapter behavior becomes complex, but heavier than needed before the first implementation tasks.
- Separate local-only application paths: easier initially, but violates the hexagonal direction by letting test/development behavior bypass the same core SPIs.

## Rationale

This keeps fixed and variable costs low while preserving useful local fidelity. Local Postgres exercises the persistence model, migrations, transactions, and concurrency rules. Fake adapters keep WorkOS, storage, queue, and AI behavior deterministic and cheap.

The decision also reinforces ADR-010 and ADR-011: if fake and real providers share the same SPIs, provider details stay outside core policy and import-boundary checks can enforce that separation.

## Consequences

### Positive

- Developers can run the app and tests without Cloudflare, WorkOS, or Mistral accounts.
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
- Explicit environment gates for real WorkOS, Cloudflare R2, Cloudflare Queues, Voxtral, and Mistral summary adapters.
- CI checks that run without provider secrets.
- Migration validation against Postgres.
- Tests proving fake adapters exercise authorization, multipart completion/abort, processing retries, idempotent outcomes, cost metadata, and redaction rules.
- At least one real-provider benchmark path that is disabled by default and guarded by environment flags and cost limits.
