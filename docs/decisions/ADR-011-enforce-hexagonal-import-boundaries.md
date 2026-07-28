# ADR-011: Enforce Hexagonal Import Boundaries

**Status:** accepted
**Date:** 2026-06-03
**Related Milestone/User Stories:** M001
**Affected Contexts:** Campaign Record, Campaign Knowledge, Membership and Access, Session Processing

**Amended by:** [ADR-019: Adopt Better Auth for M001 Identity](ADR-019-adopt-better-auth-for-m001-identity.md). ADR-011 remains accepted; Better Auth is now the auth-library example that must stay out of core.

**Extended by:** [ADR-023: Promote Campaign Knowledge to a Bounded Context](ADR-023-promote-campaign-knowledge-to-a-bounded-context.md). Campaign Knowledge is covered by the same automated import-boundary rules.

## Context

ADR-010 accepts hexagonal modules for M001: each context core exposes a service API for driver adapters and defines SPIs for driven adapters. The implementation must prevent framework, persistence, provider, and server-only code from leaking into core domain/application code.

Manual discipline is not enough because SvelteKit remote functions live outside `$lib/server` and may import server-only wiring as driver adapters. The project needs automated import-boundary checks before implementation starts.

Relevant current tooling:

- ESLint `no-restricted-imports` supports restricting static imports by paths or patterns.
- Dependency-cruiser supports forbidden dependency rules with path-based `from` and `to` conditions.
- SvelteKit server-only modules prevent server-only code from being imported into client code, but they do not by themselves enforce all hexagonal boundaries.

Sources: [ESLint no-restricted-imports](https://eslint.org/docs/latest/rules/no-restricted-imports), [dependency-cruiser rules reference](https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md), [SvelteKit server-only modules](https://svelte.dev/docs/kit/server-only-modules).

## Decision

M001 will enforce hexagonal import boundaries through CI and local checks:

- ESLint `no-restricted-imports` will block forbidden package imports in `src/lib/modules/**/core/**`.
- Dependency-cruiser will enforce path/layer rules across `src/lib/modules/**`, `src/lib/server/**`, and `src/routes/**`.
- SvelteKit server-only module conventions remain mandatory for secrets, concrete infrastructure, and server composition roots.
- Boundary checks are required in CI before task implementation can be considered valid.

Baseline forbidden imports from context core:

- SvelteKit and transport/runtime imports: `$app/*`, `@sveltejs/kit`, `RequestEvent`, `redirect`, `fail`, `error`, `json`.
- Server-only imports: `$env/static/private`, `$env/dynamic/private`, `$lib/server/**`.
- Persistence and provider SDKs: Drizzle query/runtime modules, database clients, Better Auth packages/clients, Cloudflare binding clients, R2 adapters, Queues adapters, Mistral SDK/client, future provider SDKs.
- Concrete adapters from `src/lib/modules/**/adapters/**` and `src/lib/server/**`.

Baseline path rules:

- `core/**` may import only same-context `core/**`, shared framework-free value modules if later introduced, and type-only declarations that do not carry infrastructure dependencies.
- `core/domain/**` must not import `core/service.ts`, driver adapters, driven adapters, or infrastructure.
- `core/api.ts`, `commands.ts`, `queries.ts`, `views.ts`, `results.ts`, `errors.ts`, `service.ts`, and `spi.ts` may import domain code, but not concrete adapters.
- Remote functions may import the context core service API and server-only wiring, but must not implement business rules or import driven adapters directly except through wiring.
- `$lib/server/modules/<module>/infra/**` may import the context core and concrete SDK/runtime code to implement SPIs.
- Cross-context access goes through the target context's service API or SPI-facing interface. Direct imports into another context's `infra/**`, `domain/**`, repositories, database schema, or tables are forbidden.
- `src/routes/**`, `+page.server.ts`, `+server.ts`, queue consumers, cron handlers, and admin handlers are driver adapters and must call service APIs rather than concrete repositories/providers.

## Alternatives Considered

- Manual review only: too weak for a boundary that should survive implementation pressure.
- ESLint only: good for package-level bans, but weaker for transitive and path/layer dependency rules.
- Dependency-cruiser only: good for graph rules, but ESLint gives faster local feedback for obvious forbidden package imports.
- TypeScript project references as the primary boundary: useful for larger repos, but more setup than needed for M001 and awkward with SvelteKit's app structure. This can be added later if the modules grow.

## Rationale

The combination gives practical coverage without overcomplicating the initial app:

- ESLint catches obvious forbidden imports close to the developer.
- Dependency-cruiser verifies the architectural dependency graph and path zones.
- SvelteKit server-only modules protect secrets and server-only wiring from browser imports.

This creates an enforceable version of the hexagonal rule: framework and infrastructure can depend inward on core contracts, but core code cannot depend outward on framework or infrastructure.

## Consequences

### Positive

- Prevents route, remote-function, Drizzle, Better Auth, R2, Queue, and Mistral leakage into core modules.
- Makes architecture violations visible in local checks and CI.
- Gives task breakdown a concrete validation target.
- Protects context boundaries despite a single deployable and shared Postgres database.

### Negative / Risks

- Boundary rules need maintenance when the module layout evolves.
- Remote functions require careful exceptions because they are browser-importable driver adapters that may call server-only wiring.
- Some valid type-only imports may need explicit allow rules.
- Dependency-cruiser adds a development dependency and a separate architectural check.

## Reversibility

The exact lint and dependency-cruiser rules are adjustable as implementation reveals edge cases. The requirement for automated boundary enforcement is durable; removing it would weaken ADR-010 and should require a later ADR.

## Validation

Task breakdown and implementation must include:

- An ESLint rule set that blocks forbidden imports in `core/**`.
- A dependency-cruiser configuration that enforces the accepted module graph.
- CI commands that fail on import-boundary violations.
- At least one intentional boundary-violation test or fixture, if practical, proving the checks fail when core imports infrastructure.
- Review evidence that remote functions act only as driver adapters and that core tests run without SvelteKit, Drizzle, Better Auth, R2, Queues, or Mistral.
