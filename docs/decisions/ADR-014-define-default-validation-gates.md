# ADR-014: Define Default Validation Gates

**Status:** accepted
**Date:** 2026-06-04
**Related Milestone/User Stories:** M001
**Affected Contexts:** Campaign Record, Membership and Access, Session Processing

**Amended by:** [ADR-019: Adopt Better Auth for M001 Identity](ADR-019-adopt-better-auth-for-m001-identity.md). ADR-014 remains accepted; Better Auth replaces WorkOS in validation examples.

## Context

M001 has sensitive campaign materials, multipart upload flows, asynchronous processing, provider integrations, migration-sensitive persistence, and strict hexagonal import boundaries. Before implementation tasks are created, the project needs a shared validation baseline so every task can preserve a clear path to completion evidence.

The project also uses fake/local adapters by default and real providers only through explicit gates, so CI must validate core behavior without requiring Better Auth real-session secrets, Cloudflare, Mistral, PostHog, or other paid/external provider secrets.

## Decision

M001 uses the following default validation gates for local checks and CI:

- test-driven development for behavior implementation when applicable, especially framework-free core/domain/application behavior;
- typecheck;
- lint;
- tests with fake/local adapters by default, split by test layer where useful;
- coverage checks for framework-free core/application behavior with explicit thresholds;
- import-boundary checks;
- migration check against Postgres when schema changes;
- build;
- real-provider tests disabled by default and gated by explicit environment flags plus cost caps.

The accepted test layers are:

- unit tests for framework-free domain objects, policies, value objects, and application services;
- application tests for use-case orchestration with fake SPIs and no SvelteKit, Drizzle, Better Auth, Cloudflare, Mistral, or browser runtime;
- integration tests for driven adapters, repository contracts, migrations, remote-function adapters, and local Postgres behavior;
- component tests for app-owned Svelte 5 presentation components and shadcn-svelte wrappers when component behavior is non-trivial;
- Playwright E2E tests for critical browser journeys, acceptance criteria, and security-sensitive paths such as direct-link denial and discovery/listing filtering;
- opt-in real-provider benchmarks or integration tests only when explicitly enabled with environment flags and cost caps.

Implementation tasks must preserve validation paths for:

- campaign-material authorization and denial;
- multipart upload completion and abort;
- processing retries and idempotent outcomes;
- stale-save rejection;
- publication snapshots;
- cost guardrails and admin cost records;
- telemetry/log redaction;
- import-boundary enforcement.

Implementation reviews must distinguish true TDD from post-hoc validation. Red-green-refactor evidence is expected for behavior work unless the task records why TDD is not applicable.

## Alternatives Considered

- Minimal gate with typecheck and tests only: cheaper to set up, but too weak for the accepted hexagonal, migration, and privacy constraints.
- Full deployment/e2e gate from the start: stronger signal, but premature before the first implementation tasks and likely to slow early iteration.
- Targeted Playwright E2E only for acceptance and security-sensitive paths: accepted as the right balance between user-flow evidence and early iteration speed.
- Real-provider integration tests in default CI: closest to production, but expensive, flaky, and incompatible with the local-first/fake-adapter baseline.

## Rationale

The accepted gate gives useful coverage for M001's main failure modes without forcing a heavy release pipeline too early. It also makes task breakdown concrete: each task can name which parts of the validation gate it must satisfy and which fake-provider scenarios it must cover.

Real-provider checks remain valuable, but they should run only as explicit benchmarks or opt-in integration tests with cost controls.

## Consequences

### Positive

- Task completion can be evaluated with consistent evidence.
- CI can run without external provider secrets or provider spend.
- Import-boundary and migration failures are caught before they become architectural drift.
- Privacy-sensitive telemetry and logging behavior gets an explicit validation path.

### Negative / Risks

- Initial project setup needs more tooling than a minimal SvelteKit app.
- Fake-provider tests can still miss provider-specific behavior.
- Migration checks require Postgres availability in local development and CI.
- Playwright tests add setup cost and must remain focused on critical journeys to avoid a slow, brittle suite.
- Build checks may need Cloudflare-specific configuration once deployment wiring exists.

## Reversibility

Individual commands and tools can change as the implementation stack matures. Weakening the gate by removing typecheck, lint, tests, coverage checks, import-boundary checks, migration checks, or build checks should require a later architecture decision.

## Validation

Task breakdown and implementation must include:

- concrete package scripts or CI jobs for each accepted gate;
- separate or clearly filterable commands for unit/application tests, integration tests, component tests, and E2E tests once the scaffold exists;
- a coverage command in the default validation path, initially focused on framework-free context core/application modules and allowed to expand as UI and adapter behavior stabilizes;
- default CI that uses fake/local adapters and no provider secrets;
- explicit environment flags and cost caps for real-provider tests;
- migration validation against Postgres when schema changes;
- import-boundary checks that fail on core-to-infrastructure violations;
- Playwright E2E coverage for member access, non-member denial through direct links and discovery/listing, and latest official published record visibility when a User Story exposes those flows;
- redaction tests for logs and telemetry adapters.
