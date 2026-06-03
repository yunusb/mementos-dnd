# Hexagonal Architecture Planning

Use this reference when architecture work involves hexagonal architecture, clean architecture, ports/adapters, service APIs, SPIs, domain/application/infrastructure boundaries, or import-boundary enforcement.

## Core Concepts

- **Core:** framework-free domain and application policy.
- **Service API:** use-case/query interface exposed by the core for drivers. This does not mean HTTP API.
- **SPI:** outbound interface defined by the core for driven infrastructure.
- **Driver adapter:** framework, UI, HTTP, CLI, queue, cron, webhook, admin, or other inbound mechanism that calls the core service API.
- **Driven adapter:** persistence, provider client, queue publisher, object storage, email, payment, clock, ID generator, observability sink, or other outbound implementation of an SPI.

## Dependency Rule

Dependencies point inward:

```text
Driver adapter -> Core service API -> Core policy -> SPI -> Driven adapter implementation
```

Core code must not depend on framework, transport, persistence, provider SDK, runtime bindings, or concrete adapters.

## Planning Questions

- What core service API does this context expose to drivers?
- What commands, queries, results, views, and typed errors belong to the core?
- What SPIs does the core need for persistence, authorization, storage, queues, providers, clocks, IDs, or observability?
- Which adapters are drivers and which are driven?
- Which types are core-owned versus transport, database, or provider DTOs?
- What import-boundary checks will enforce dependency direction?
- What fake adapters are needed for core/application tests?

## Boundaries to Capture

When recording an architecture decision, state:

- the core module or context;
- the service API exposed by the core;
- the SPIs defined by the core;
- the driver adapters allowed to call the service API;
- the driven adapters allowed to implement SPIs;
- prohibited imports into core;
- validation required to prove the boundary holds.

## Common Red Flags

- Business rules in route handlers, remote functions, controllers, UI components, or queue consumers.
- Core imports framework helpers, request/response types, database query builders, provider SDKs, or server-only env.
- Repository adapters return database records instead of domain objects or core-owned views.
- Provider payloads become domain model types.
- Cross-context code imports another context's repositories, schema, or tables directly.
- Tests can only exercise use cases with real infrastructure.

## Validation

Require at least:

- core tests with fake driven adapters;
- adapter tests or contract tests for important SPIs;
- import-boundary checks for core dependency direction;
- review evidence that drivers only translate input/context, call service APIs, and map results/errors.
