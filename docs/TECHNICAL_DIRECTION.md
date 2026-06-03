# Technical Direction

## Status

Accepted baseline. M001 product/domain architecture is defined, and the stack/deployment/cost/provider/hexagonal/import-boundary baseline is accepted. Technical direction still needs chunking policy details, the exact Mistral summary model/schema, and remaining engineering standards before task breakdown.

## Current Constraints

- The deployable shape is a modular monolith: one deployable application with separated `Campaign Record`, `Membership and Access`, and `Session Processing` modules.
- Raw audio upload uses multipart/resumable direct upload to private object storage.
- Session Processing needs asynchronous jobs, retries, idempotency, provider integrations, and abandoned-job cleanup.
- Campaign materials are sensitive; membership checks, private storage, and logging hygiene are first-order constraints.

## Accepted Stack and Runtime

- Application: SvelteKit full-stack TypeScript application.
- Deployment: Cloudflare-first deployment using Cloudflare Workers/Pages.
- Object storage: Cloudflare R2 for private raw-audio storage and multipart upload completion.
- Queueing: Cloudflare Queues for asynchronous Session Processing orchestration.
- Database: external managed Postgres, preferably Neon. Cloudflare D1 is not the M001 persistence baseline.
- Authentication: WorkOS AuthKit. Membership and Access consumes the authenticated subject identity and owns campaign membership/access decisions.
- Transcription and diarization: Mistral Voxtral Mini Transcribe is the M001 baseline candidate to benchmark.
- Summary generation: Mistral is the M001 Summary System provider family; the exact text model and structured output contract remain to decide.
- Google Speech-to-Text: not part of the M001 baseline. Keep only as a future fallback if Mistral validation fails.
- Runtime boundary: Cloudflare-first, not Cloudflare-only. Add an external processing worker only if provider limits or audio processing needs force it.
- Persistence tooling: Drizzle-style TypeScript-native schema/migrations with local Postgres for development and managed Postgres, preferably Neon, for preview/production.

## Accepted Cost Posture

- Optimize M001 for low fixed cost and usage-based processing cost.
- Target an initial fixed baseline around the Cloudflare paid minimum plus managed Postgres needs.
- Treat transcription as the dominant variable cost.
- Use cost guardrails before billing/admin controls exist: non-admin users may create at most 3 accepted uploads per user per campaign; admins are exempt.
- Provide admin cost visibility for processing usage and estimated provider cost.
- Do not store raw audio on a VPS or local runtime disk in production.

## Technical Questions To Decide

1. Chunking policy: how Session Processing chunks/sequences recordings when Voxtral's confirmed single-request limit is below 6 hours.
2. Summary generation details: exact Mistral text model, structured output contract, retry behavior, and cost controls.
3. Provider benchmark: representative French DnD audio samples, acceptance threshold, and fallback criteria.
4. Cost guardrail semantics: what counts as an accepted upload, how admin exemption is represented, and which cost fields admins see.
5. Persistence details: backup/restore expectations, migration validation, and transactional boundaries.
6. Object storage details: local development equivalent, lifecycle cleanup, multipart abort policy, and signed URL policy.
7. Queue/workers details: retry policy, scheduling/cleanup jobs, idempotency keys, and failure inspection.
8. Search: transcript search approach for M001, likely database-backed unless a stronger need appears.
9. Observability: structured logs, job diagnostics, audit-relevant events, metrics, and content-redaction rules.
10. Testing/CI: unit, integration, fake-provider, upload, authorization, job, and migration checks required before implementation is considered valid.

## Coding Boundaries

- Keep `Campaign Record`, `Membership and Access`, and `Session Processing` as explicit modules in the SvelteKit codebase.
- Use hexagonal architecture inside each context module.
- Each context core exposes a service API/use-case interface for driver adapters. This is not an HTTP API.
- Each context core defines SPI interfaces for driven adapters.
- SvelteKit remote functions, queue consumers, cron handlers, and admin surfaces are driver adapters.
- Drizzle/Postgres, WorkOS, R2, Cloudflare Queues, Mistral, clocks, IDs, and observability sinks are driven adapters.
- Keep infrastructure adapters for WorkOS, Postgres, R2, Queues, Voxtral, Mistral summary generation, and future fallback providers outside domain policy.
- Do not let Campaign Record query membership tables directly; it must ask Membership and Access.
- Do not expose raw audio or generated artifacts through stable unauthenticated URLs.
- Do not make provider response shapes part of Campaign Record's domain model.
- Domain/application code must not import SvelteKit, Cloudflare bindings, Drizzle query builders, provider SDKs, or concrete adapter implementations.
- Core API and SPI interfaces must use core-owned request/result types or domain types, not SvelteKit events, HTTP request/response objects, database rows, or provider payloads.

## Module Layout Convention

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

- Remote functions live under `$lib/modules/<module>/adapters/drivers/remote/*.remote.ts`, not under `$lib/server`.
- Remote functions may import `$lib/server/modules/<module>/wiring.ts` as driving adapters.
- `$lib/server/modules/<module>/wiring.ts` is the composition root for concrete driven adapters.
- `$lib/server/modules/<module>/infra/**` contains Drizzle/Postgres, WorkOS, R2, Queues, Mistral, and external HTTP adapters.
- Public HTTP APIs and third-party webhooks use `+server.ts` route handlers as external driver adapters.
- Page-local server behavior may use `+page.server.ts` when remote functions are not the right fit.
- Transport schemas such as Zod or Valibot live in adapter code or colocated adapter schema files, not in core domain types.
- Error-to-transport mapping happens in driver adapters, not in core.

## Import-Boundary Enforcement

- Use ESLint `no-restricted-imports` for package-level bans in `src/lib/modules/**/core/**`.
- Use dependency-cruiser for path/layer rules across `src/lib/modules/**`, `src/lib/server/**`, and `src/routes/**`.
- Keep SvelteKit server-only module conventions for secrets, concrete infrastructure, and composition roots.
- CI must fail on import-boundary violations.
- `core/**` must not import SvelteKit, Cloudflare bindings, Drizzle query/runtime modules, WorkOS clients, R2/Queue adapters, Mistral clients, `$lib/server/**`, or concrete adapters.
- `core/domain/**` must not import application services, driver adapters, driven adapters, or infrastructure.
- Remote functions may import core service APIs and server-only wiring, but should not import concrete driven adapters directly or implement business rules.
- Cross-context dependencies must go through the target context's service API or explicit interface, not another context's `infra/**`, database schema, repository, or table model.

## Testing Direction

- Use fake auth, fake storage, fake queue, fake persistence, fake clocks/IDs, and fake provider adapters for deterministic application tests.
- Cover multipart upload completion/abort, authorization denial, stale-save rejection, processing retries, idempotent outcomes, and publication snapshots.
- Add provider integration tests only when explicitly enabled, with real-provider cost limits.
- Add import-boundary checks to local validation and CI.
- If practical, include an intentional boundary-violation fixture or rule test proving that core-to-infrastructure imports fail validation.

## Security and Operations

- Store secrets in Cloudflare/managed-provider secret stores, not repository files.
- Log IDs, states, durations, attempts, provider correlation IDs, and failure classes; do not log raw transcript, raw audio content, or campaign-log content.
- Track provider usage by campaign/session/job so cost anomalies are diagnosable.
- Track accepted-upload guardrail usage by user and campaign without counting rejected, incomplete, invalid, or unsupported uploads.
- Retain enough job state to inspect failed or abandoned processing without replaying private content.

## Open Technical Questions

- First: what exact local development, fake-provider, migration, and observability baseline is required before implementation starts?
- What is the exact Voxtral chunking/reconstruction policy once the API limit is confirmed?
- Which Mistral text model should generate the structured campaign log after transcription?
- Which admin cost fields are required in M001: processed minutes, provider/model, estimated cost, status, retry count, campaign/session/job, user, and billing-exempt flag?
