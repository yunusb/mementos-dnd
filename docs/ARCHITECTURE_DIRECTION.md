# Architecture Direction

## Current Direction

M001 uses separate `Campaign Record`, `Membership and Access`, and `Session Processing` bounded contexts inside one deployable application. Campaign Record owns session memory and publication lifecycle. Membership and Access owns campaign membership and authorization decisions for campaign-scoped materials. Session Processing owns asynchronous jobs, provider orchestration, retries, progress, and failure state.

The accepted technical baseline is Cloudflare-first SvelteKit: Svelte 5, SvelteKit full-stack TypeScript on Cloudflare Workers/Pages, Tailwind v4 and shadcn-svelte for UI, Cloudflare R2 for private audio storage, Cloudflare Queues for processing orchestration, external managed Postgres, WorkOS AuthKit, Mistral-only AI processing for M001 with Voxtral transcription and Mistral Small 4 campaign-log generation, provider-limit-aware audio chunking, and PostHog for redacted telemetry/product analytics when useful. Local development is local-first: local Postgres plus fake provider adapters by default, with real providers opt-in through explicit environment gates.

Each bounded-context module follows hexagonal architecture. Context cores expose a service API/use-case interface for driver adapters and define SPI interfaces for driven infrastructure adapters. `API` here means core service API, not HTTP API.

This file is the canonical architecture and technical direction for M001. ADRs preserve durable decision rationale, alternatives, consequences, and validation notes; this file preserves the current executable direction for task breakdown.

Architecture direction follows product direction. `docs/PRODUCT_DIRECTION.md` owns the implementation-agnostic product and product-surface direction, while `docs/DESIGN.md` owns concrete visual context. This document owns the technical choices, boundaries, and runtime constraints that support them.

## Product / Domain Forces

- Raw audio, draft transcripts, draft campaign logs, and published session records are sensitive table materials.
- US-001 makes campaign membership the production prerequisite for all other M001 stories.
- US-002 needs real long-session upload support without turning M001 into a broad media-ingestion platform.
- Long audio processing has its own lifecycle around jobs, chunks, providers, retries, failures, and observability that campaign users should not need to understand directly.
- Sequential draft editing must prevent silent overwrites without introducing real-time collaboration, locks, branches, or merge workflows in M001.
- Future public links, guest access, private DM notes, roles, and billing could make access rules grow independently from session-record rules.
- The current product outcome still needs a fast MVP path without prematurely splitting every candidate context.

## Bounded Contexts and Ownership

| Context | Owns | Exposes | Depends on |
|---|---|---|---|
| Campaign Record | Campaigns, sessions, raw audio references, transcript drafts, campaign log drafts, publication lifecycle, published versions, vocabulary hints. | Commands and queries for session record workflows, guarded by membership access decisions. Processing requests and outcome handlers. | Membership and Access, Session Processing. |
| Membership and Access | Campaign membership, invited table member access policy, access decisions for campaign materials. | Authorization decisions for authenticated person + campaign + material/action; visible campaign/session filters. | External authentication subject identity. |
| Session Processing | Processing jobs, provider orchestration, normalization/chunking, retries, progress/failure state, processing telemetry. | Start processing, inspect status, retry failed step, and emit processing outcomes. | Campaign Record, Transcription System, Summary System. |

## Architectural Constraints

- Every command or query that exposes or changes campaign-scoped materials must first establish the authenticated person and ask Membership and Access for an allow/deny decision.
- For M001, `Campaign Record` and `Membership and Access` are implemented as separate modules in one deployable application, not as separate network services.
- Cross-context calls use explicit in-process interfaces. Do not bypass the Membership and Access public contract with ad hoc membership queries from Campaign Record code.
- Campaign Record must not duplicate role or permission rules beyond storing references needed for campaign/session ownership and auditability.
- Non-members must be denied through normal navigation, direct session links, and discovery/listing paths.
- Raw audio and generated artifacts must not be exposed through stable unauthenticated object URLs.
- M001 accepts one compressed audio file per session upload: `mp3`, `m4a/mp4 audio`, `webm`, or `ogg/opus`; `wav` and other large uncompressed exports are out of scope.
- M001 upload limits are 6 hours maximum duration and 1 GB maximum source file size.
- Long audio upload uses multipart/resumable direct upload practices to private object storage. A session enters `Uploaded` only after multipart completion, validation, and durable raw-audio retention.
- Session Processing owns asynchronous processing jobs, provider calls, normalization/chunking, retries, progress, and failure state.
- Campaign Record owns retained raw audio references and persists successful transcript/campaign-log outcomes as draft campaign materials.
- Processing outcomes must be idempotent so worker retries or duplicate provider callbacks cannot create duplicate drafts.
- Deleting an unpublished session during active processing immediately removes product-accessible campaign materials, abandons the processing job, stops local work, attempts provider cancellation only when supported, and ignores late provider callbacks idempotently.
- Campaign log draft saves use optimistic concurrency. A save must name the base draft revision it was edited from; if that base is not the latest saved draft revision, Campaign Record rejects the save as stale and preserves the latest saved draft unchanged.
- Stale save rejection must not discard the editor's unsaved text on the client. M001 does not auto-merge, lock editing, branch drafts, or provide compare/restore UX.
- Publishing creates an immutable published version that snapshots the latest saved campaign log draft revision and a stable supporting transcript snapshot/reference from publication time. Raw audio remains session-level retained material and is not part of the published version snapshot.
- M001 does not include public links, guest access, private DM notes, spoiler visibility, fine-grained roles, or invitation-management workflows unless later product planning adds them.
- Stack, runtime, UI, persistence, auth, AI, local development, observability, validation, and chunking constraints are defined below and backed by ADR-008 through ADR-017.

## Stack and Runtime

- Application and deployment: Svelte 5 and SvelteKit full-stack TypeScript application on a Cloudflare-first Workers/Pages baseline (ADR-008).
- UI foundation: Tailwind v4 and shadcn-svelte are the accepted UI baseline for M001. shadcn-svelte primitives live under `$lib/components/ui/**`; product-specific presentation components may wrap them outside that folder (ADR-017).
- Runtime boundary: Cloudflare-first, not Cloudflare-only. Add an external processing worker only if provider limits or audio processing needs force it (ADR-008).
- Object storage: Cloudflare R2 for private raw-audio storage, multipart upload completion, and lifecycle cleanup; do not store raw audio on VPS or local runtime disk in production (ADR-003, ADR-008).
- Queueing: Cloudflare Queues for asynchronous Session Processing orchestration, retry scheduling, cleanup jobs, and idempotent worker execution (ADR-004, ADR-008).
- Database: external managed Postgres, preferably Neon. Cloudflare D1 and self-hosted Postgres are not the M001 persistence baseline (ADR-008, ADR-010).
- Persistence tooling: Drizzle-style TypeScript-native schema and migrations, with local Postgres for development and managed Postgres for preview/production (ADR-010).
- Authentication: WorkOS AuthKit for authenticated subject identity; Membership and Access owns campaign membership and access decisions (ADR-001, ADR-008, ADR-010).
- Transcription and diarization: Mistral Voxtral Mini Transcribe is the M001 baseline candidate to benchmark, not an irreversible provider lock (ADR-009, ADR-015).
- Summary generation: Mistral Small 4, model ID `mistral-small-2603`, is the default Summary System model through configuration; `mistral-large-2512` is the benchmark-driven fallback if Small 4 quality is insufficient (ADR-016).
- Structured generation: campaign-log generation uses Mistral custom structured outputs with the core-owned `campaign_log.v1` schema contract, not free-form Markdown or plain JSON mode (ADR-016).
- Google Speech-to-Text: not part of the M001 baseline; keep only as a future fallback if Mistral validation fails (ADR-009).
- Cost posture: optimize for low fixed cost and usage-based processing cost. Treat transcription as the dominant variable cost, use the non-admin accepted-upload guardrail, and provide admin cost visibility (ADR-009, ADR-013).
- Local development: local Postgres plus fake/local adapters for WorkOS/AuthKit, R2, Cloudflare Queues, Voxtral, Mistral summary generation, clocks, IDs, and observability sinks by default. Real providers are opt-in through explicit environment gates (ADR-012).
- Observability and analytics: Postgres operational records are the source of truth for admin cost visibility, provider usage, and audit-relevant operational facts. PostHog may be used on a capped free-tier posture for redacted product analytics, logs, and error tracking (ADR-013).
- Validation: default local/CI gates are typecheck, lint, layered tests with fake/local adapters, import-boundary checks, migration checks against Postgres when schema changes, and build. Real-provider tests are disabled by default and require explicit environment flags plus cost caps (ADR-014).
- Audio chunking: Session Processing uses provider-limit-aware chunking when recordings exceed Voxtral's effective request limit. Chunk duration, overlap, safety margin, and concurrency are configuration/provider-capability driven. Reconstruction uses global timestamps, non-overlap core windows, idempotent chunk outcomes, and conservative provisional speaker labels (ADR-015).

## Integration Direction

The logical dependency is `Campaign Record -> Membership and Access` for authorization. Campaign Record also calls Session Processing to start or retry processing for accepted raw audio. Session Processing calls Transcription System and Summary System providers and emits outcomes back to Campaign Record.

When an unpublished active-processing session is deleted, Campaign Record removes product-accessible materials and asks Session Processing to abandon the job. Session Processing stops local work, records the abandoned state, attempts provider cancellation only if the provider supports it, and treats late provider callbacks as no-ops.

The physical deployment shape for M001 is a modular monolith: separated bounded-context modules in one deployable application, using in-process calls rather than service-to-service networking.

The runtime baseline is Cloudflare-first SvelteKit. The app coordinates request/response workflows through SvelteKit server code, stores raw audio in R2, queues processing work through Cloudflare Queues, and persists application state in external managed Postgres.

For raw audio, Campaign Record coordinates private object storage through an infrastructure adapter. The application should create a bounded upload attempt, issue multipart upload instructions, complete/abort the upload, validate the stored object, and only then create or transition the session to `Uploaded`.

Session Processing should call transcription, diarization, and summary providers through explicit provider adapters. Provider callbacks, polling, retries, and duplicate responses must be idempotent.

For M001, the Transcription System and Summary System provider family is Mistral. If Voxtral's effective single-request limit is lower than the accepted 6-hour session limit, Session Processing owns chunking, sequencing, retrying, and reconstruction behind the provider adapter. Transcription results are normalized to global transcript segments before Campaign Record receives the draft transcript outcome.

Campaign-log generation starts only after the reconstructed transcript is durably available. Session Processing calls Mistral Small 4 through a Summary System adapter using custom structured outputs. The adapter validates `campaign_log.v1`, records provider usage and estimated cost, and emits a draft campaign-log outcome to Campaign Record only after validation succeeds.

Hexagonal dependency direction is inward. Driver adapters call the context service API. Context application/domain policy calls SPIs. Driven adapters implement those SPIs. Cross-context collaboration uses explicit interfaces owned by the target context.

Default implementation layout separates framework-importable driver adapters from server-only wiring: core modules live under `$lib/modules/<module>/core`, remote functions under `$lib/modules/<module>/adapters/drivers/remote/*.remote.ts`, and concrete infrastructure plus composition roots under `$lib/server/modules/<module>/`.

Import-boundary checks must enforce that core depends only inward/on framework-free contracts, remote functions are driver adapters, concrete infrastructure stays under server-only wiring, and cross-context access goes through the target context's service API or explicit interface.

Local development and default CI use the same core APIs/SPIs as production, but with fake driven adapters. Fake adapters must cover successful and failing auth, storage, queue, AI processing, retry, idempotency, redaction, and usage-cost scenarios without requiring external secrets or paid provider calls.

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
- UI primitives generated by shadcn-svelte live under `$lib/components/ui/**`.
- UI/presentation components, pages, and layouts may import shadcn-svelte components.
- Core modules, application services, SPIs, persistence adapters, provider adapters, and server-only infrastructure must not import shadcn-svelte, Tailwind UI helpers, Svelte components, or browser UI code.

## Testing and Validation Direction

Validation follows ADR-014's layered model. Core unit and application tests run without SvelteKit, Drizzle, WorkOS, Cloudflare bindings, Mistral clients, shadcn-svelte, browser APIs, or provider secrets. They use fake SPIs to prove domain policy, use-case orchestration, idempotency, authorization, stale-save behavior, publication snapshots, cost guardrails, and redaction rules. The default validation path includes a coverage gate focused first on framework-free context core/application modules, with thresholds tightened or expanded as implementation matures.

Behavior implementation should be test-driven when applicable. Framework-free core/domain/application changes default to a red-green-refactor loop with fake SPIs; adapters use contract or integration tests first when practical; UI uses test-first coverage for important state, access-control, and error behavior. Mechanical docs/config changes and purely visual layout work may mark TDD not applicable.

Integration tests cover driven adapters and framework adapters at the boundary: Drizzle repositories, local Postgres migrations, remote-function adapters, server wiring with fake/local providers, and import-boundary rules. Integration tests may use local Postgres, but default local validation and CI must not call WorkOS, Cloudflare R2, Cloudflare Queues, Voxtral, Mistral summary APIs, or PostHog Cloud.

Component tests cover app-owned Svelte 5 presentation components and shadcn-svelte wrappers when behavior, accessibility, or state handling is non-trivial. Do not test generated shadcn-svelte primitives as if they were domain behavior; test the product components and UI states that wrap them.

Playwright E2E tests are reserved for critical browser journeys and security-sensitive acceptance criteria. For US-001, E2E coverage should prove invited-member access, non-member denial through direct links, non-member exclusion from discovery/listing paths, and latest official published record visibility. Playwright uses fake/local auth and seeded data by default.

## Data and Consistency Direction

Membership and Access owns membership records and access-policy decisions. Campaign Record owns session materials and publication state. User-facing access checks require current membership information; default behavior is deny when membership cannot be proven. A shared database is acceptable for M001 only if table ownership remains explicit and cross-context writes go through the owning module.

Incomplete, abandoned, oversized, unsupported, or invalid multipart uploads must not create a usable session record. Raw audio retention starts only after an accepted multipart upload is complete, validated, and durably stored.

Session Processing owns processing job records, attempts, provider IDs, progress, and failure state. Campaign Record owns transcript drafts and campaign log drafts created from successful processing outcomes. A shared database is acceptable only if table ownership remains explicit and writes go through the owning module.

Session Processing owns chunk plans, chunk metadata, chunk attempts, provider request IDs, chunk usage/cost metadata, and reconstruction status. Chunk artifacts are private processing artifacts, not campaign materials or published content. Campaign Record receives only completed transcript/campaign-log outcomes through explicit processing outcome handlers.

Campaign Record owns the stored draft campaign log and its schema version. Provider response shapes, prompt formats, model IDs, repair attempts, and staged summary artifacts remain Session Processing/provider-adapter concerns.

Deletion during active processing is eventually consistent across storage/provider boundaries, but strongly consistent for the product surface: after deletion completes, Campaign Record must not expose or recreate the deleted draft, raw audio, transcript, or campaign log.

Physical raw-audio object cleanup should be requested after product deletion and retried by infrastructure cleanup if needed, but it must not block removal from the product-accessible campaign workspace.

Campaign Record owns draft revision history. Saving a campaign log draft appends a new draft revision and advances the latest draft pointer in one atomic operation only when the submitted base revision matches the current latest draft revision. Publication snapshots the latest saved draft revision; stale editor saves after another save or publication must be rejected rather than mutating the published version or overwriting the latest draft.

Campaign Record owns published version history. A published version stores its version number, publication metadata, immutable campaign-log content, source campaign-log draft revision, and stable supporting transcript snapshot/reference. Later draft edits, transcript corrections, or speaker-label changes must not mutate older published versions.

Drizzle migrations must be runnable against local Postgres and validated in CI before schema-changing work is considered complete. Preview and production use managed Postgres migrations, preferably against Neon.

## Operational Direction

Denied access to campaign materials should be observable enough to investigate security and routing mistakes without logging raw audio, transcript, or private campaign-log content.

Upload attempts should be observable by status and failure reason without logging sensitive audio content. Abandoned multipart uploads need cleanup/expiry behavior.

Processing jobs should be observable by job ID, session ID, step, attempt, provider correlation ID, duration, and failure reason without logging raw transcript, raw audio content, or private campaign-log content.

Chunked processing should be observable by job ID, chunk index, global start/end offsets, attempt count, provider correlation ID, status, duration, failure class, and usage/cost metadata without logging chunk audio, transcript content, prompts, or provider responses.

Active-processing deletion should be observable by session ID, processing job ID, deletion actor, abandoned state, local stop outcome, provider cancellation attempt/result, and ignored late callback count without logging private content.

Stale save conflicts should be observable by session ID, editor actor, submitted base draft revision, and latest draft revision without logging campaign-log content.

Publication should be observable by session ID, publishing actor, published version number, source campaign-log draft revision, and supporting transcript snapshot/reference ID without logging private content.

Provider usage should be observable by campaign/session/job, provider, minutes processed, model, request ID, retry count, and estimated cost without logging private content.

Admin cost visibility should expose enough usage metadata to inspect provider spend and guardrail usage without revealing raw transcript, raw audio, or campaign-log content.

Minimum admin cost fields are campaign ID, session ID, processing job ID, user/actor ID, provider, model, processing step, status, processed audio minutes, token counts where available, estimated provider cost, currency, retry count, failure class, accepted-upload count, admin/billing-exempt flag, provider correlation ID, and timestamps.

Real-provider benchmarks and integration tests must be disabled by default, explicitly environment-gated, and cost-limited. Ordinary local validation and CI must not call WorkOS, Cloudflare R2, Cloudflare Queues, Voxtral, or Mistral summary APIs.

Postgres operational records must capture access denials, upload attempts, processing jobs/attempts, provider usage, publication records, and deletion/abandonment outcomes. PostHog telemetry may mirror redacted events for analytics and debugging, but it must not contain raw audio, transcript content, campaign-log content, prompts, provider responses, secrets, or stable unauthenticated object URLs.

Default CI and local validation must preserve evidence for authorization, multipart upload completion/abort, processing retries, idempotent outcomes, stale-save rejection, publication snapshots, cost guardrails, telemetry redaction, test coverage thresholds, import boundaries, migrations, and build correctness.

Transcript reconstruction must be deterministic. The baseline merge rule accepts transcript segments whose midpoint falls inside the chunk's non-overlap core window, with first and last chunks keeping their outer edges. Speaker labels are reconstructed conservatively; ambiguous cross-chunk continuity produces stable provisional labels for later user mapping.

Campaign-log generation must be observable by job ID, provider, configured model ID, schema version, retry count, token counts when available, estimated cost, status, and failure class without logging prompts, raw provider responses, transcript content, or campaign-log content.

Store secrets in Cloudflare or managed-provider secret stores, not repository files. Hosted PostHog Cloud should use the EU region by default unless a later deployment decision changes this.

## Task-Breakdown Constraints

Task breakdown must preserve these details from the accepted architecture direction:

1. Provider benchmark: representative French DnD audio samples, acceptance threshold, fallback criteria, and real-provider cost caps.
2. Cost guardrail semantics: what counts as an accepted upload and how admin exemption is represented.
3. Persistence details: backup/restore expectations, transactional boundaries, migration validation, and explicit table ownership per context.
4. Object storage details: lifecycle cleanup, multipart abort policy, private signed URL policy, and raw-audio retention boundaries.
5. Queue/worker details: retry policy, scheduling/cleanup jobs, idempotency keys, failure inspection, and abandoned-job cleanup.
6. Search: transcript search approach for M001, likely database-backed unless a stronger need appears.
7. Fake-provider tests: single-request transcription, multi-chunk transcription, overlap reconstruction, duplicate callbacks, out-of-order chunk completion, failed chunk retries, abandoned jobs, speaker-label ambiguity, chunk cost aggregation, `campaign_log.v1` validation, retry/repair behavior, source references, uncertainty handling, and summary cost records.
8. Boundary enforcement: include import-boundary checks in local validation and CI; if practical, include an intentional boundary-violation fixture or rule test proving that core-to-infrastructure imports fail validation.
9. UI foundation: initial SvelteKit scaffolding must include Tailwind v4 and shadcn-svelte, with shadcn-svelte imports limited to UI/presentation layers.

## Related Decisions

- [ADR-001: Split Membership and Access From Campaign Record](decisions/ADR-001-split-membership-and-access-from-campaign-record.md)
- [ADR-002: Implement Contexts as Modules in One Deployable Application](decisions/ADR-002-implement-contexts-as-modules-in-one-deployable-application.md)
- [ADR-003: Constrain Long Session Audio Uploads](decisions/ADR-003-constrain-long-session-audio-uploads.md)
- [ADR-004: Split Session Processing From Campaign Record](decisions/ADR-004-split-session-processing-from-campaign-record.md)
- [ADR-005: Delete Unpublished Sessions During Active Processing](decisions/ADR-005-delete-unpublished-sessions-during-active-processing.md)
- [ADR-006: Use Optimistic Concurrency for Campaign Log Draft Saves](decisions/ADR-006-use-optimistic-concurrency-for-campaign-log-draft-saves.md)
- [ADR-007: Snapshot Campaign Log and Transcript on Publication](decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md)
- [ADR-008: Adopt Cloudflare-First SvelteKit Stack for M001](decisions/ADR-008-adopt-cloudflare-first-sveltekit-stack-for-m001.md)
- [ADR-009: Use Mistral Processing and MVP Cost Guardrails](decisions/ADR-009-use-mistral-processing-and-mvp-cost-guardrails.md)
- [ADR-010: Use Hexagonal Modules With Drizzle Postgres](decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md)
- [ADR-011: Enforce Hexagonal Import Boundaries](decisions/ADR-011-enforce-hexagonal-import-boundaries.md)
- [ADR-012: Adopt Local-First Development With Fake Provider Adapters](decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md)
- [ADR-013: Use Postgres Operational Records and PostHog Telemetry](decisions/ADR-013-use-postgres-operational-records-and-posthog-telemetry.md)
- [ADR-014: Define Default Validation Gates](decisions/ADR-014-define-default-validation-gates.md)
- [ADR-015: Use Provider-Limit-Aware Audio Chunking](decisions/ADR-015-use-provider-limit-aware-audio-chunking.md)
- [ADR-016: Use Mistral Small 4 for Campaign Log Generation](decisions/ADR-016-use-mistral-small-4-for-campaign-log-generation.md)
- [ADR-017: Adopt shadcn-svelte UI Foundation](decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Open Questions

- Non-blocking: Should saved transcript corrections trigger or inform campaign-log regeneration in M001?
- Non-blocking: Should processing use latest vocabulary hints, a snapshot at processing start, or a snapshot at retry start?
