# ADR-010: Use Hexagonal Modules With Drizzle Postgres

**Status:** accepted
**Date:** 2026-06-02
**Related Milestone/User Stories:** M001
**Affected Contexts:** Campaign Record, Campaign Knowledge, Membership and Access, Session Processing

**Amended by:** [ADR-019: Adopt Better Auth for M001 Identity](ADR-019-adopt-better-auth-for-m001-identity.md). ADR-010 remains accepted; provider examples now use Better Auth instead of WorkOS/AuthKit.

**Extended by:** [ADR-023: Promote Campaign Knowledge to a Bounded Context](ADR-023-promote-campaign-knowledge-to-a-bounded-context.md). Campaign Knowledge follows the same hexagonal module rules.

## Context

M001 uses a modular monolith with separate bounded-context modules in one SvelteKit deployable. The accepted runtime is container-first local real-provider validation with Cloudflare and Hetzner as later target options. The implementation needs to keep product/domain policy independent from SvelteKit routes, Cloudflare bindings, Drizzle queries, Better Auth, R2, Queues, and Mistral clients.

The user explicitly requested hexagonal architecture in the API/SPI sense described by BeyondXScratch's practical guide: the core domain/application exposes a service API for drivers and defines SPIs for driven infrastructure. In this ADR, `API` does not mean HTTP API.

Reference guide: [Hexagonal Architecture: the practical guide for a clean architecture](https://beyondxscratch.com/2017/08/19/hexagonal-architecture-the-practical-guide-for-a-clean-architecture/).

SvelteKit remote functions are the preferred SvelteKit driving adapter for browser-to-server interactions in M001. SvelteKit documentation describes remote functions as server-side functions exported from `.remote.ts` files, called from the app and transformed into generated fetch calls on the client. Remote files can be placed anywhere in `src` except inside `src/lib/server`. Remote functions are not the domain API; they adapt UI calls into core service API calls.

Reference: [SvelteKit Remote functions](https://svelte.dev/docs/kit/remote-functions).

## Decision

Each current context module will follow a hexagonal architecture:

- The context core exposes a service API for use cases and queries.
- SvelteKit remote functions, queue consumers, cron handlers, and admin surfaces are driver adapters that call the core service API.
- The context core defines SPIs for persistence, authorization lookups, object storage, queueing, provider calls, clocks, IDs, and observability.
- Infrastructure adapters implement those SPIs for Drizzle/Postgres, Better Auth, R2, Cloudflare Queues, Mistral, and other platform services.
- Domain/application code must not import SvelteKit, Cloudflare bindings, Drizzle query builders, provider SDK clients, or concrete infrastructure adapters.
- Cross-context collaboration uses explicit in-process ports/interfaces, not ad hoc imports into another context's repositories or tables.
- API and SPI interfaces must use core-owned request/result types or domain types, not SvelteKit events, HTTP request/response objects, database rows, or provider payloads.

The default module layout is:

```text
src/
  routes/
    <route>/
      +page.svelte
      +page.server.ts
    api/<resource>/+server.ts

  lib/
    modules/<module>/
      core/
        api.ts
        commands.ts
        queries.ts
        views.ts
        results.ts
        errors.ts
        service.ts
        spi.ts
        domain/
          entities.ts
          value-objects.ts
          policies.ts
          services.ts
          events.ts
          errors.ts
      adapters/
        drivers/
          remote/
            <feature>.remote.ts

    server/
      modules/<module>/
        infra/
          schema.ts
          models.ts
          mapper.ts
          repo-drizzle.ts
          client-http.ts
          publisher.ts
        wiring.ts
```

Remote functions live outside `$lib/server` so they can be imported by UI code and transformed by SvelteKit. They may import server-only wiring from `$lib/server/modules/<module>/wiring.ts`. `+page.server.ts`, `+server.ts`, queue consumers, cron handlers, and admin-specific handlers remain driver adapters and should call the same core service API.

For persistence:

- M001 uses Postgres as the database.
- Local development uses local Postgres.
- Preview/production uses managed Postgres, preferably Neon.
- Schema and migrations use Drizzle-style TypeScript-native schema/migration tooling unless later implementation evidence shows incompatibility with Cloudflare Workers.
- Database tables remain owned by their bounded context even when they live in the same database.

## Alternatives Considered

- Route-handler-centric SvelteKit implementation: fast initially, but risks coupling domain policy to framework routes and Cloudflare runtime details.
- Placing remote functions under `$lib/server`: close to server wiring, but incompatible with SvelteKit's documented remote-function placement rules.
- Repository-first layering without explicit ports: simpler to explain, but weaker protection against persistence/provider leakage into domain policy.
- Prisma-first persistence: mature and ergonomic, but introduces more runtime/tooling complexity for the Cloudflare Workers posture than is needed at this stage.
- Direct cross-context table access: convenient in a shared database, but violates the accepted context ownership model.

## Rationale

Hexagonal modules let M001 keep a low-cost single deployable while preserving clean domain boundaries. The core can be tested with fake adapters, and infrastructure decisions remain replaceable if Cloudflare, Neon, Better Auth, R2, Queues, or Mistral need to change.

Drizzle-style migrations fit the TypeScript-first stack and Postgres baseline while keeping persistence explicit. Local Postgres keeps development close to production database semantics.

## Consequences

### Positive

- Domain/application behavior is testable without SvelteKit, Cloudflare, Postgres, R2, Queues, Better Auth, or Mistral.
- Provider and platform choices remain isolated behind adapters.
- Context ownership is enforceable despite a shared database and one deployable application.
- Task breakdown can create implementation tasks around ports, adapters, and tests without starting from framework routes.

### Negative / Risks

- More initial structure than a route-handler-only implementation.
- Developers must maintain discipline around import direction.
- Some simple operations may feel verbose because they pass through ports instead of direct infrastructure calls.
- Drizzle/Cloudflare/Neon compatibility must be validated during implementation setup.
- SvelteKit remote functions are currently experimental, so implementation must isolate them as adapters and avoid treating them as durable core contracts.
- Remote functions cannot live under `$lib/server`, so import-boundary checks need to distinguish `.remote.ts` driver adapters from normal browser-importable modules.

## Reversibility

The hexagonal boundary is intentionally durable. Individual adapters, migration tooling, or provider implementations can be replaced without changing use-case ports if the boundaries are respected. Moving away from hexagonal modules would be expensive and should require a later ADR.

## Validation

Task breakdown and implementation review must confirm:

- Each bounded context has an explicit core service API/use-case interface for drivers.
- Each bounded context defines outbound SPIs for persistence and external services it needs.
- SvelteKit remote functions, Cloudflare, Drizzle, Better Auth, R2, Queues, and Mistral appear in adapters, not core domain/application policy.
- Tests can exercise core use cases with fake driven adapters.
- Cross-context access goes through explicit interfaces owned by the target context.
- Remote functions live outside `$lib/server`, import server-only wiring only as an adapter concern, and do not expose that wiring to core or UI code.
