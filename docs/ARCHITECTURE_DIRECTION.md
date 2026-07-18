# Architecture Direction

## Current Direction

Mementos DnD uses separate `Campaign Record`, `Membership and Access`, and `Session Processing` bounded contexts inside one deployable application. Campaign Record owns session memory, private upload lifecycle, and publication lifecycle. Membership and Access owns campaign membership, campaign-material authorization, and provider-independent global Operator Grants. Session Processing owns asynchronous jobs, provider orchestration, retries, progress/failure state, rolling processing allowance, reservations, usage reconciliation, and deployment monetary-ceiling decisions.

The accepted technical baseline is container-first for the proven local M001 release-readiness target: Svelte 5 and SvelteKit full-stack TypeScript packaged for local Docker/OCI execution, Tailwind v4 and shadcn-svelte for UI, Paraglide JS for M002 French/English app-interface localization, local Postgres for durable application data and the initial durable processing queue, a Session Processing worker container with `ffmpeg`, private raw-audio storage behind an object-storage SPI, Better Auth for deployable authenticated identity backed by the app's Postgres/Drizzle persistence path, Mistral-only AI processing for M001 with Voxtral transcription and Mistral Small 4 campaign-log generation, provider-limit-aware audio chunking, and Postgres operational records for usage/cost visibility. Default development and CI remain fake/local and no-real-provider by default; US-020 proved the bounded local container real-provider path with Better Auth/Mistral connectors enabled through environment gates and cost caps.

M001 is complete for its accepted local-only target. Post-M001 work may improve the local product and operational model without expanding that historical readiness claim. Hetzner and Cloudflare remain possible M003-or-later deployment targets and must not be selected or implemented unless a later accepted decision changes the sequence.

Each bounded-context module follows hexagonal architecture. Context cores expose a service API/use-case interface for driver adapters and define SPI interfaces for driven infrastructure adapters. `API` here means core service API, not HTTP API.

This file is the canonical architecture and technical direction for M001 and the accepted cloud-deferral sequencing. ADRs preserve durable decision rationale, alternatives, consequences, and validation notes; this file preserves the current executable direction for task breakdown.

Architecture direction follows product direction. `docs/PRODUCT_DIRECTION.md` owns the implementation-agnostic product and product-surface direction, while `docs/DESIGN.md` owns concrete visual context. This document owns the technical choices, boundaries, and runtime constraints that support them.

## Product / Domain Forces

- Raw audio, draft transcripts, draft campaign logs, and published session records are sensitive table materials.
- US-001 makes campaign membership the production prerequisite for all other M001 stories.
- US-002 needs real long-session upload support without turning M001 into a broad media-ingestion platform.
- Long audio processing has its own lifecycle around jobs, chunks, providers, retries, failures, and observability that campaign users should not need to understand directly.
- Sequential draft editing must prevent silent overwrites without introducing real-time collaboration, locks, branches, or merge workflows in M001.
- Future public links, guest access, private DM notes, roles, and billing could make access rules grow independently from session-record rules.
- The current product outcome still needs a fast MVP path without prematurely splitting every candidate context.
- The next release-readiness risk is local product quality: whether the app feels coherent, usable, privacy-safe, and reliable across the critical M001 flows when exercised through the local stack.
- Full-recording or longer-fixture quality remains unproven beyond the bounded US-020 real-provider fixture.
- Cloud deployment should stay deferred until M003 or later so post-M001 product and operational work does not spend its energy on TLS, VPS operations, R2, Queues, Containers, production backups, or cloud-specific runtime behavior before the accepted planning gate.
- The target architecture should keep the local-to-cloud transition smooth without letting future deployment targets dominate M001 completion planning.
- Ongoing table use must not end in a permanent content lockout, while cost-bearing processing still needs bounded, auditable protection before billing exists.
- Known allowance denial should happen before large transfers; concurrent races, paid failures, retries, and uncertain provider outcomes must remain correct and recoverable.
- The app-owned interface must work completely in French and English without coupling UI locale to private campaign-content language or destabilizing authenticated campaign URLs.

## Bounded Contexts and Ownership

| Context               | Owns                                                                                                                                                                                               | Exposes                                                                                                                                                   | Depends on                                                                    |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Campaign Record       | Campaigns, sessions, raw audio references, upload/cleanup lifecycle, transcript drafts, campaign log drafts, publication lifecycle, published versions, vocabulary hints.                          | Commands and queries for session record workflows, allowance preflight composition, guarded upload completion, processing requests, and outcome handlers. | Membership and Access, Session Processing.                                    |
| Membership and Access | Campaign membership, invited table member access policy, access decisions for campaign materials, global Operator Grants and their audit lifecycle.                                                | Campaign authorization decisions; visible campaign/session filters; grant, revoke, and resolve operator authority without exposing campaign content.      | External authentication subject identity.                                     |
| Session Processing    | Processing jobs, provider orchestration, normalization/chunking, retries, progress/failure state, rolling allowance, reservations, usage reconciliation, deployment ceiling, processing telemetry. | Inspect allowance, reserve while starting/retrying processing, reconcile/release usage, inspect redacted operator cost state, emit processing outcomes.   | Membership and Access, Campaign Record, Transcription System, Summary System. |

## Architectural Constraints

- Every command or query that exposes or changes campaign-scoped materials must first establish the authenticated person and ask Membership and Access for an allow/deny decision.
- For M001, `Campaign Record` and `Membership and Access` are implemented as separate modules in one deployable application, not as separate network services.
- Cross-context calls use explicit in-process interfaces. Do not bypass the Membership and Access public contract with ad hoc membership queries from Campaign Record code.
- Campaign Record must not duplicate role or permission rules beyond storing references needed for campaign/session ownership and auditability.
- Better Auth supplies authenticated identity only. Global Operator Grants are durable Membership and Access records; they authorize allowance overrides and redacted operational views but never imply campaign membership or private-material access.
- Non-members must be denied through normal navigation, direct session links, and discovery/listing paths.
- Raw audio and generated artifacts must not be exposed through stable unauthenticated object URLs.
- M001 accepts one compressed audio file per session upload: `mp3`, `m4a/mp4 audio`, `webm`, or `ogg/opus`; `wav` and other large uncompressed exports are out of scope.
- M001 upload limits are 6 hours maximum duration and 1 GB maximum source file size.
- Long audio upload uses multipart/resumable direct upload practices to private object storage. A session enters `Uploaded` only after multipart completion, validation, and durable raw-audio retention.
- Session Processing owns asynchronous processing jobs, provider calls, normalization/chunking, retries, progress, and failure state.
- Session Processing owns rolling 30-day processed-audio allowance, active reservations, provider-usage reconciliation, and deployment-wide monetary-ceiling decisions. Campaign Record must not recreate these decisions from accepted-upload counts.
- Allowance reservation and durable processing job/attempt creation form one Session Processing consistency boundary. Idempotency keys must prevent duplicate reservation and reconciliation.
- Application-edge request throttling is distinct from allowance policy. The local/Hetzner adapter uses Postgres; Redis remains deferred until concrete throughput evidence requires it.
- Campaign Record owns retained raw audio references and persists successful transcript/campaign-log outcomes as draft campaign materials.
- Processing outcomes must be idempotent so worker retries or duplicate provider callbacks cannot create duplicate drafts.
- Deleting an unpublished session during active processing immediately removes product-accessible campaign materials, abandons the processing job, stops local work, attempts provider cancellation only when supported, and ignores late provider callbacks idempotently.
- Campaign log draft saves use optimistic concurrency. A save must name the base draft revision it was edited from; if that base is not the latest saved draft revision, Campaign Record rejects the save as stale and preserves the latest saved draft unchanged.
- Stale save rejection must not discard the editor's unsaved text on the client. M001 does not auto-merge, lock editing, branch drafts, or provide compare/restore UX.
- Publishing creates an immutable published version that snapshots the latest saved campaign log draft revision and a stable supporting transcript snapshot/reference from publication time. Raw audio remains session-level retained material and is not part of the published version snapshot.
- M001 does not include public links, guest access, private DM notes, spoiler visibility, fine-grained roles, or invitation-management workflows unless later product planning adds them.
- The first real-provider target is the US-020 local container environment that runs the app, Session Processing worker, Postgres-backed queue, private storage adapter, Better Auth connector, Mistral connector, and `ffmpeg`-based chunking/remuxing path through explicit environment gates.
- Post-M001 work keeps the executable target local-first: default fake/local validation, opt-in real-provider local stack validation, durable browser evidence, and product-surface review. It must not expand the completed M001 claim into Hetzner, Cloudflare, or production readiness.
- Redis is not part of the M001 baseline. Add Redis only if a later architecture decision identifies a concrete queue throughput, cache, pub/sub, or rate-limit need that Postgres cannot satisfy cleanly.
- Interface locale is a SvelteKit presentation/runtime concern, not a new bounded context or core domain value. Context cores expose stable typed codes/data; driver and presentation layers map app-owned copy and formatting through the active locale. User-authored and generated campaign materials pass through unchanged.
- Stack, runtime, UI, localization, persistence, auth, AI, local development, observability, validation, chunking, allowance, and post-M001 sequencing constraints are defined below and backed by ADR-008 through ADR-022.

## Stack and Runtime

- Application and deployment: Svelte 5 and SvelteKit full-stack TypeScript application packaged for Docker/OCI local execution first, with adapters kept portable enough for Hetzner VPS containers or Cloudflare Workers/Pages plus Containers later (ADR-018).
- UI foundation: Tailwind v4 and shadcn-svelte are the accepted UI baseline for M001. shadcn-svelte primitives live under `$lib/components/ui/**`; product-specific presentation components may wrap them outside that folder (ADR-017).
- UI localization: M002 uses Paraglide JS with tracked French and English source catalogs and compiler-generated, type-safe message functions. French is the base/fallback locale. Resolution order is explicit cookie preference, supported browser language, then base locale. M002 does not use locale-prefixed URLs, a database locale preference, or experimental per-locale bundles (ADR-022).
- Runtime boundary: container-first and cloud-portable. US-020/US-021 proved the bounded local Docker/OCI real-provider and product-readiness path. Post-M001 work stays local-stack focused; M003 or a later accepted gate chooses whether Hetzner, Cloudflare, or another deployment target should be implemented (ADR-018, ADR-020).
- Local runtime modes: M001 supports two local execution lanes with provider options. Local dev mode runs Docker Postgres plus host Node/Vite app and host Session Processing worker watch mode for hot reload. Local build mode runs app, worker, and Postgres through Docker Compose. Each lane supports `provider=fake` and `provider=mistral`; `provider=mistral` means real Voxtral transcription/diarization plus real Mistral Small 4 campaign-log generation, not STT-only. Better Auth is the intended local dev/build identity path; existing fast E2E may keep fake-local auth until their setup helpers are migrated. Local storage remains private filesystem storage behind the object-storage SPI; MinIO/S3-compatible local storage is not executable until an S3 adapter task implements it.
- Local real-provider composition: app container, Session Processing worker container with `ffmpeg`, Postgres container, private raw-audio storage adapter, and optional reverse proxy. Better Auth and Mistral connectors are opt-in through explicit environment gates and cost caps where applicable (ADR-012, ADR-014, ADR-018, ADR-019).
- Hetzner future target: single-VPS Docker Compose remains a low-cost M003-or-later cloud option. It would run Caddy or Nginx for TLS/reverse proxy, app and worker containers, Postgres with persistent volume and backups, Postgres-backed processing queue, Hetzner Object Storage or another S3-compatible private object store for retained raw audio, Better Auth using the app Postgres/Drizzle path, Mistral APIs, and deployment secrets outside the repository (ADR-018, ADR-019, ADR-020).
- Cloudflare future target: SvelteKit on Workers/Pages, Cloudflare R2 for private raw-audio storage, Cloudflare Queues for asynchronous processing orchestration, external managed Postgres such as Neon reached through Hyperdrive when useful, and Cloudflare Containers for `ffmpeg` or audio processing that does not fit normal Workers limits remain M003-or-later options (ADR-008, ADR-018, ADR-020).
- Object storage: raw audio must stay behind a Campaign Record object-storage SPI. Local real-provider validation may use a private local filesystem or local S3-compatible adapter; Hetzner should prefer Hetzner Object Storage or another S3-compatible private object store; Cloudflare uses R2. Stable unauthenticated object URLs remain forbidden (ADR-003, ADR-008, ADR-018).
- Queueing: Session Processing uses a Postgres-backed durable queue for the first local and Hetzner prototype path, using explicit job/attempt rows, row locking, retry scheduling, idempotency keys, and abandoned-job handling. Cloudflare Queues remains the Cloudflare target queue adapter. Redis is deferred until justified by a concrete non-Postgres need (ADR-004, ADR-018).
- Database: Postgres remains the persistence baseline. Local and Hetzner prototype targets may use containerized Postgres with durable volumes and backups; Cloudflare target uses external managed Postgres, preferably Neon. Cloudflare D1 is still not the M001 persistence baseline (ADR-010, ADR-018).
- Persistence tooling: Drizzle-style TypeScript-native schema and migrations, with local Postgres for development and validation. Managed Postgres remains preferred when the deployment target needs higher availability or lower operational burden (ADR-010, ADR-018).
- Authentication: Better Auth for authenticated subject identity and session management, backed by the app's Postgres/Drizzle persistence path. Membership and Access owns campaign membership and access decisions; Better Auth is not the campaign-authorization policy engine (ADR-001, ADR-008, ADR-010, ADR-019).
- Transcription and diarization: Mistral Voxtral Mini Transcribe is the M001 baseline candidate to benchmark, not an irreversible provider lock (ADR-009, ADR-015).
- Summary generation: Mistral Small 4, model ID `mistral-small-2603`, is the default Summary System model through configuration; `mistral-large-2512` is the benchmark-driven fallback if Small 4 quality is insufficient (ADR-016).
- Structured generation: campaign-log generation uses Mistral custom structured outputs with the core-owned `campaign_log.v1` schema contract, not free-form Markdown or plain JSON mode (ADR-016).
- Google Speech-to-Text: not part of the M001 baseline; keep only as a future fallback if Mistral validation fails (ADR-009).
- Cost posture: optimize for low fixed cost and usage-based processing cost. Treat transcription as the dominant variable cost; use a per-user cross-campaign rolling 30-day processed-audio allowance, active reservations, an independent deployment monetary ceiling, and redacted operator visibility instead of a lifetime accepted-upload quota (ADR-009, ADR-013, ADR-021).
- Local development: the normal developer stack uses local Postgres and private local storage. Fake provider mode remains the no-cost default for transcription and campaign-log generation; Better Auth is available as the local identity path through the shared Postgres/Drizzle runtime. Real Mistral mode must enable both Voxtral and Mistral Small 4 gates together through explicit environment variables and cost caps. Fake-local auth remains allowed only for fast compatibility tests and should not be confused with the Better Auth runtime lane (ADR-012, ADR-014, ADR-018, ADR-019).
- Observability and analytics: Postgres operational records are the source of truth for operator cost visibility, provider usage, allowance/reservation/reconciliation facts, and audit-relevant operational decisions. PostHog may be used on a capped free-tier posture for redacted product analytics, logs, and error tracking (ADR-013, ADR-021).
- Validation: default local/CI gates are typecheck, lint, layered tests with fake/local adapters, import-boundary checks, migration checks against Postgres when schema changes, build, and critical Playwright browser journeys when relevant. Real-provider and real-connector tests are disabled by default and require explicit environment flags plus cost caps. US-020/US-021 proved the bounded local container real-provider and product-readiness path. Cloud deployment readiness remains unclaimed until an M003-or-later deployment gate proves it (ADR-014, ADR-018, ADR-020).
- Audio chunking: Session Processing uses provider-limit-aware chunking when recordings exceed Voxtral's effective request limit. Chunk duration, overlap, safety margin, and concurrency are configuration/provider-capability driven. Reconstruction uses global timestamps, non-overlap core windows, idempotent chunk outcomes, and conservative provisional speaker labels. `ffmpeg` execution belongs in the Session Processing worker container or Cloudflare Container target, not in normal Worker request handlers (ADR-015, ADR-018).

## Integration Direction

The logical dependency is `Campaign Record -> Membership and Access` for campaign authorization and operator-authority resolution. Campaign Record calls Session Processing to inspect allowance and start or retry processing for accepted raw audio. Session Processing calls Transcription System and Summary System providers and emits outcomes back to Campaign Record.

Before multipart transfer, the upload driver may compose an advisory Session Processing allowance query with Campaign Record upload validation. Known denial stops before bytes transfer. After trusted media validation, Campaign Record retains accepted raw audio and asks Session Processing to start work. Session Processing atomically reserves allowance with durable job/attempt creation. If a concurrent race makes allowance unavailable, the private retained audio remains recoverable in an explicit allowance-unavailable state while multipart temporaries are removed; later retry reuses the retained audio.

Each cost-bearing provider attempt reconciles its idempotent reservation with recorded usage. Audio-bearing attempts affect the rolling processed-audio allowance; every paid attempt affects the deployment monetary ceiling. Abandonment before provider dispatch releases the reservation. Unknown provider outcomes remain reserved and operator-visible until reconciled. A scoped operator override may bypass user allowance only; the hard deployment ceiling requires a separate audited policy change.

When an unpublished active-processing session is deleted, Campaign Record removes product-accessible materials and asks Session Processing to abandon the job. Session Processing stops local work, records the abandoned state, attempts provider cancellation only if the provider supports it, and treats late provider callbacks as no-ops.

The physical application shape for M001 remains a modular monolith: separated bounded-context modules in one application codebase, using in-process calls rather than service-to-service networking for context collaboration. Runtime packaging may use multiple containers for operational concerns: app, worker, Postgres, private storage adapter, and reverse proxy.

Authenticated identity is established by SvelteKit/server driver adapters through Better Auth. Context cores and Membership and Access consume core-owned authenticated-subject types, not Better Auth request/session/provider DTOs. Better Auth persistence belongs in server-only infrastructure and Drizzle/Postgres migrations, while campaign membership, material access policy, and global Operator Grants remain Membership and Access behavior. Operator grant/revoke actions use an explicit administrative driver, are audited, and are not exposed as a public self-service UI.

Paraglide's SvelteKit middleware owns request-local locale resolution and HTML `lang`/`dir` transformation at the outer request boundary. Better Auth request-local population remains inside that boundary and keeps its identity-only responsibility. The strategy is `cookie -> preferredLanguage -> baseLocale`; changing locale writes the server-visible preference and reloads only through a deliberate UI action. Campaign, auth, API, and remote-function URLs remain unprefixed and keep their current contracts. The middleware must preserve request isolation and never use a mutable process-global locale.

The first runtime baseline is local container-first. The app coordinates request/response workflows through SvelteKit server code. Session Processing consumes durable processing jobs from the configured queue adapter. Local and Hetzner prototype targets use Postgres-backed queue rows; Cloudflare target uses Cloudflare Queues. Raw audio is stored through the Campaign Record object-storage SPI; local validation can use private local storage, Hetzner can use S3-compatible object storage, and Cloudflare uses R2.

For raw audio, Campaign Record coordinates private object storage through an infrastructure adapter. The application should create a bounded upload attempt, issue multipart upload instructions where the target supports them, complete/abort the upload, validate the stored object, and only then create or transition the session to `Uploaded`.

Session Processing should call transcription, diarization, and summary providers through explicit provider adapters. Provider callbacks, polling, retries, and duplicate responses must be idempotent.

For M001, the Transcription System and Summary System provider family is Mistral. If Voxtral's effective single-request limit is lower than the accepted 6-hour session limit, Session Processing owns chunking, sequencing, retrying, and reconstruction behind the provider adapter. Transcription results are normalized to global transcript segments before Campaign Record receives the draft transcript outcome.

Campaign-log generation starts only after the reconstructed transcript is durably available. Session Processing calls Mistral Small 4 through a Summary System adapter using custom structured outputs. The adapter validates `campaign_log.v1`, records provider usage and estimated cost, and emits a draft campaign-log outcome to Campaign Record only after validation succeeds.

Deployment target integration differs by runtime. For current post-M001 work, only the local target is executable scope; Hetzner and Cloudflare remain future deployment target notes:

- Local real-provider target: Docker/OCI composition runs app, worker, Postgres, and private storage. The worker container owns `ffmpeg` execution, provider-limit-aware chunking/remuxing, Mistral calls, usage/cost recording, and outcome emission. Postgres stores application data, durable queue state, operational records, and idempotency keys.
- Hetzner future target: deploy the same app and worker containers with Docker Compose on a VPS. Caddy or Nginx terminates TLS and proxies to the app. Postgres runs as a container with a persistent volume and scheduled backups. The queue remains Postgres-backed for the prototype path. Retained raw audio should use Hetzner Object Storage or another S3-compatible private object store; local VPS disk is acceptable only for prototype data with explicit backup/retention limits.
- Cloudflare future target: deploy SvelteKit request handling to Workers/Pages, use R2 for private raw audio, Queues for job orchestration, external managed Postgres through normal Postgres adapters and Hyperdrive where useful, and Cloudflare Containers for `ffmpeg` processing. Normal Workers should not perform heavy `ffmpeg` work.

Hexagonal dependency direction is inward. Driver adapters call the context service API. Context application/domain policy calls SPIs. Driven adapters implement those SPIs. Cross-context collaboration uses explicit interfaces owned by the target context.

Default implementation layout separates framework-importable driver adapters from server-only wiring: core modules live under `$lib/modules/<module>/core`, remote functions under `$lib/modules/<module>/adapters/drivers/remote/*.remote.ts`, and concrete infrastructure plus composition roots under `$lib/server/modules/<module>/`.

Import-boundary checks must enforce that core depends only inward/on framework-free contracts, remote functions are driver adapters, concrete infrastructure stays under server-only wiring, and cross-context access goes through the target context's service API or explicit interface.

Local development and default CI use the same core APIs/SPIs as deployable targets, but with fake driven adapters. Fake adapters must cover successful and failing auth, storage, queue, AI processing, retry, idempotency, redaction, and usage-cost scenarios without requiring external secrets or paid provider calls. The local real-provider target is a separate opt-in validation path, not the default test path.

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
- `$lib/server/modules/<module>/infra/**` contains Drizzle/Postgres, Better Auth, object storage, queue, Mistral, `ffmpeg` process, Cloudflare, Hetzner/S3-compatible, and external HTTP adapters.
- Public HTTP APIs and third-party webhooks use `+server.ts` route handlers as external driver adapters.
- Page-local server behavior may use `+page.server.ts` when remote functions are not the right fit.
- Transport schemas such as Zod or Valibot live in adapter code or colocated adapter schema files, not in core domain types.
- Error-to-transport mapping happens in driver adapters, not in core.
- UI primitives generated by shadcn-svelte live under `$lib/components/ui/**`.
- UI/presentation components, pages, and layouts may import shadcn-svelte components.
- Core modules, application services, SPIs, persistence adapters, provider adapters, and server-only infrastructure must not import shadcn-svelte, Tailwind UI helpers, Svelte components, or browser UI code.

## UI Composition, Styling, and Design-Token Direction

The accepted UI foundation uses Atomic Design as a responsibility model rather than a mandatory repository-wide folder taxonomy. shadcn-svelte primitives under `$lib/components/ui/**` are the lowest reusable layer; app-owned product atoms and molecules express stable Campaign Record presentation concepts; organisms compose complete archive, Chronicle, Evidence, History, processing, and state regions; templates own page-level structure; SvelteKit routes load data and compose templates without owning reusable presentation.

Tailwind v4 theme variables are the implementation API for design tokens. The token model has three responsibilities:

1. Reference values centralize raw palette, typography, spacing, measure, radius, and motion values.
2. Semantic aliases name product roles such as canvas, surface, record, content, border, primary action, draft, official, processing, supporting, and blocked state.
3. Component variants map stable component props to complete, statically detectable Tailwind utility strings through app-owned Svelte components and `tailwind-variants`.

`src/routes/layout.css` is the global foundation layer. It may contain Tailwind/shadcn/font imports, light/dark runtime token values, `@theme` mappings, minimal document defaults, accessibility-wide media behavior, and rare low-level custom utilities that Tailwind does not express coherently. It must not become a second component implementation layer.

The UI styling boundary is:

- Product component appearance lives with the owning Svelte component as Tailwind utilities or static variants. Repeated cross-file presentation becomes a shadcn-backed primitive, an app-owned product component, or a deliberate custom utility—not a hidden global selector.
- Product component selectors, compatibility selectors, and product-layer `!important` declarations do not belong in global CSS. Browser-wide accessibility overrides may use `!important` only when the cascade requires it and the exception is explicit.
- Raw color literals remain inside the token source. Components consume semantic Tailwind utilities instead of palette literals or direct `var(...)` expressions.
- Conditional variants map props to complete class strings. Dynamically interpolated Tailwind class fragments are not allowed because source detection cannot guarantee their generation.
- Arbitrary values are reserved for genuine one-off layout constraints. Repeated typographic, spacing, focus, measure, or motion values must become theme tokens or component variants.
- shadcn-svelte source remains app-owned under `$lib/components/ui/**`; product-specific wrappers stay outside that directory so generated primitives do not absorb Campaign Record semantics.
- CSS class names are not browser-test contracts. Tests prefer roles, accessible names, `data-slot`, or deliberate test IDs; rendered-screen evidence remains responsible for visual conformance.

No design-token exchange pipeline or new design-system dependency is baseline. DTCG-compatible JSON or a transformation tool is deferred until a second consumer such as a design tool or another platform needs the same source tokens. This clarification extends ADR-017 and is reversible implementation direction, so it does not require a new ADR.

Implementation references are the official [Tailwind theme-variable guidance](https://tailwindcss.com/docs/theme), [utility reuse and component guidance](https://tailwindcss.com/docs/styling-with-utility-classes), [static source-detection constraints](https://tailwindcss.com/docs/detecting-classes-in-source-files), [shadcn-svelte theming guidance](https://www.shadcn-svelte.com/docs/theming), and Brad Frost's [Atomic Design composition model](https://atomicdesign.bradfrost.com/chapter-2/). The [DTCG format specification](https://www.designtokens.org/TR/2025.10/format/) is a future interoperability reference, not an implementation requirement.

## Testing and Validation Direction

Validation follows ADR-014's layered model. Core unit and application tests run without SvelteKit, Drizzle, Better Auth, Cloudflare bindings, Mistral clients, shadcn-svelte, browser APIs, or provider secrets. They use fake SPIs to prove domain policy, use-case orchestration, idempotency, authorization, stale-save behavior, publication snapshots, cost guardrails, and redaction rules. The default validation path includes a coverage gate focused first on framework-free context core/application modules, with thresholds tightened or expanded as implementation matures.

Behavior implementation should be test-driven when applicable. Framework-free core/domain/application changes default to a red-green-refactor loop with fake SPIs; adapters use contract or integration tests first when practical; UI uses test-first coverage for important state, access-control, and error behavior. Mechanical docs/config changes and purely visual layout work may mark TDD not applicable.

Integration tests cover driven adapters and framework adapters at the boundary: Drizzle repositories, local Postgres migrations, remote-function adapters, server wiring with fake/local providers, container-mode wiring, queue adapters, storage adapters, Better Auth wiring, and import-boundary rules. Integration tests may use local Postgres, but default local validation and CI must not require Better Auth real-session secrets, social-provider credentials, Cloudflare R2, Cloudflare Queues, Voxtral, Mistral summary APIs, Hetzner services, or PostHog Cloud.

Component tests cover app-owned Svelte 5 presentation components and shadcn-svelte wrappers when behavior, accessibility, or state handling is non-trivial. Do not test generated shadcn-svelte primitives as if they were domain behavior; test the product components and UI states that wrap them.

Localization validation compiles both catalogs, rejects missing/invalid messages, and checks that app-owned presentation copy uses generated message functions rather than ad hoc locale conditionals. SSR integration tests must prove two concurrent requests can render different locales without bleeding locale state. Component and Playwright evidence covers both French and English, locale persistence, localized dates/durations/numbers, `html[lang]`, accessible names, stable private URLs, and deliberate handling of unsaved edits during a language change.

Playwright E2E tests are reserved for critical browser journeys and security-sensitive acceptance criteria. Specs should live under `e2e/tests/<feature>/<flow>.spec.ts` and be named by product capability or user flow rather than User Story number. The default E2E runner allocates app/Postgres ports per run, starts its own local runtime, and tears it down so concurrent runs do not clash. Fast local E2E may use fake-local auth and seeded data by default while real Better Auth flow coverage is introduced through explicit setup helpers. Real-provider E2E remains gated and cost-capped; `provider=mistral` covers both Voxtral and Mistral Small 4.

## Data and Consistency Direction

Membership and Access owns membership records, access-policy decisions, global Operator Grants, and grant/revoke audit facts. Campaign Record owns session materials and publication state. User-facing access checks require current membership information; default behavior is deny when membership cannot be proven. Operator authority is evaluated separately and never substitutes for campaign membership. A shared database is acceptable only if table ownership remains explicit and cross-context writes go through the owning module.

Incomplete, abandoned, oversized, unsupported, or invalid multipart uploads must not create a usable session record. Raw audio retention starts only after an accepted multipart upload is complete, validated, and durably stored.

Session Processing owns processing job records, attempts, provider IDs, progress, failure state, rolling usage entries, active reservations, reconciliation outcomes, and deployment monetary-ceiling state. Campaign Record owns transcript drafts and campaign log drafts created from successful processing outcomes. A shared database is acceptable only if table ownership remains explicit and writes go through the owning module.

Rolling allowance evaluation includes finalized audio-bearing usage in the preceding 30 days plus active reservations for the authenticated person across all campaigns. Reservation and processing job/attempt creation are transactional and serialized at the user allowance and deployment-ceiling scopes. Durations use integer time units and monetary values use integer minor units. Accepted-upload count is not an allowance input.

Existing accepted-upload rows remain historical facts. Migration may backfill rolling usage only from reliable provider usage/attempt records through an idempotent source-marked process. Terminal multipart attempts are reconciled and cleaned without deleting retained accepted audio.

M002 locale preference is a presentation cookie, not domain persistence. No Campaign Record, Membership and Access, or Session Processing table stores the interface locale. Session/transcript/campaign-log language fields remain content facts and are not rewritten when interface locale changes.

Session Processing owns chunk plans, chunk metadata, chunk attempts, provider request IDs, chunk usage/cost metadata, and reconstruction status. Chunk artifacts are private processing artifacts, not campaign materials or published content. Campaign Record receives only completed transcript/campaign-log outcomes through explicit processing outcome handlers.

Campaign Record owns the stored draft campaign log and its schema version. Provider response shapes, prompt formats, model IDs, repair attempts, and staged summary artifacts remain Session Processing/provider-adapter concerns.

Deletion during active processing is eventually consistent across storage/provider boundaries, but strongly consistent for the product surface: after deletion completes, Campaign Record must not expose or recreate the deleted draft, raw audio, transcript, or campaign log.

Physical raw-audio object cleanup should be requested after product deletion and retried by infrastructure cleanup if needed, but it must not block removal from the product-accessible campaign workspace.

Campaign Record owns draft revision history. Saving a campaign log draft appends a new draft revision and advances the latest draft pointer in one atomic operation only when the submitted base revision matches the current latest draft revision. Publication snapshots the latest saved draft revision; stale editor saves after another save or publication must be rejected rather than mutating the published version or overwriting the latest draft.

Campaign Record owns published version history. A published version stores its version number, publication metadata, immutable campaign-log content, source campaign-log draft revision, and stable supporting transcript snapshot/reference. Later draft edits, transcript corrections, or speaker-label changes must not mutate older published versions.

Drizzle migrations must be runnable against local Postgres and validated in CI before schema-changing work is considered complete. Local and Hetzner prototype environments may use containerized Postgres. Cloudflare target uses managed Postgres migrations, preferably against Neon. Any self-hosted production Postgres path must include backup, restore, migration, and rollback validation before release-readiness is claimed.

## Operational Direction

Denied access to campaign materials should be observable enough to investigate security and routing mistakes without logging raw audio, transcript, or private campaign-log content.

Upload attempts should be observable by status and failure reason without logging sensitive audio content. Abandoned multipart uploads need cleanup/expiry behavior.

Allowance decisions should be observable by user ID, job/attempt ID, campaign/session IDs when applicable, decision, reserved and reconciled integer usage, renewal boundary, override actor, and failure class without logging campaign content. Request-throttle events remain distinguishable from allowance denials.

Processing jobs should be observable by job ID, session ID, step, attempt, provider correlation ID, duration, and failure reason without logging raw transcript, raw audio content, or private campaign-log content.

Chunked processing should be observable by job ID, chunk index, global start/end offsets, attempt count, provider correlation ID, status, duration, failure class, and usage/cost metadata without logging chunk audio, transcript content, prompts, or provider responses.

Active-processing deletion should be observable by session ID, processing job ID, deletion actor, abandoned state, local stop outcome, provider cancellation attempt/result, and ignored late callback count without logging private content.

Stale save conflicts should be observable by session ID, editor actor, submitted base draft revision, and latest draft revision without logging campaign-log content.

Publication should be observable by session ID, publishing actor, published version number, source campaign-log draft revision, and supporting transcript snapshot/reference ID without logging private content.

Provider usage should be observable by campaign/session/job, provider, minutes processed, model, request ID, retry count, and estimated cost without logging private content.

Operator cost visibility should expose enough usage metadata to inspect provider spend, rolling allowance, active reservations, deployment ceiling, reconciliation state, and override use without revealing raw transcript, raw audio, or campaign-log content.

Minimum operator cost fields are campaign ID, session ID, processing job ID, processing attempt ID, user/actor ID, provider, model, processing step, status, reserved and finalized processed-audio units, token counts where available, estimated provider cost in minor units, currency, retry count, failure class, rolling-window boundary, reservation/reconciliation state, operator override actor/reason, provider correlation ID, and timestamps.

Real-provider benchmarks and integration tests must be disabled by default, explicitly environment-gated, and cost-limited where paid providers are involved. Ordinary local validation and CI must not require Better Auth real-session secrets or call Cloudflare R2, Cloudflare Queues, Hetzner services, Voxtral, or Mistral summary APIs. The local container real-provider environment is the named opt-in path for proving real connectors before cloud deployment readiness.

Postgres operational records must capture access denials, upload attempts, processing jobs/attempts, provider usage, publication records, and deletion/abandonment outcomes. PostHog telemetry may mirror redacted events for analytics and debugging, but it must not contain raw audio, transcript content, campaign-log content, prompts, provider responses, secrets, or stable unauthenticated object URLs.

Default CI and local validation must preserve evidence for authorization, multipart upload completion/abort, processing retries, idempotent outcomes, stale-save rejection, publication snapshots, cost guardrails, telemetry redaction, test coverage thresholds, import boundaries, migrations, and build correctness.

Transcript reconstruction must be deterministic. The baseline merge rule accepts transcript segments whose midpoint falls inside the chunk's non-overlap core window, with first and last chunks keeping their outer edges. Speaker labels are reconstructed conservatively; ambiguous cross-chunk continuity produces stable provisional labels for later user mapping.

Campaign-log generation must be observable by job ID, provider, configured model ID, schema version, retry count, token counts when available, estimated cost, status, and failure class without logging prompts, raw provider responses, transcript content, or campaign-log content.

Store secrets in environment-specific secret stores, not repository files. Local `.env` values are developer-local only and must remain out of version control. Hetzner deployments should use host/container secret management outside the repo; Cloudflare deployments should use Cloudflare-managed secrets. Hosted PostHog Cloud should use the EU region by default unless a later deployment decision changes this.

## Task-Breakdown Constraints

Task breakdown must preserve these details from the accepted architecture direction:

1. First release-readiness target: local Docker/OCI composition with app, Session Processing worker, Postgres, private storage adapter, explicit fake/default and real-provider modes, `ffmpeg`, Better Auth connector, Mistral connector, and cost caps where paid providers are involved.
2. Provider benchmark: representative French DnD audio samples, acceptance threshold, fallback criteria, and real-provider cost caps.
3. Real-provider User Story/gate: prove real Voxtral/Mistral transcription, diarization, chunking/reconstruction, `campaign_log.v1` generation, usage/cost records, and redacted operational records locally before claiming M001 release readiness.
4. Processing allowance: Session Processing-owned rolling usage/reservations/reconciliation and deployment ceiling; Membership and Access-owned Operator Grants; Campaign Record preflight and cleanup; application-edge Postgres throttling; reliable backfill; orphan multipart repair; no accepted-upload-count enforcement.
5. Persistence details: backup/restore expectations, transactional boundaries, migration validation, explicit table ownership per context, and whether the target uses local container Postgres, self-hosted Hetzner Postgres, or managed Postgres.
6. Object storage details: lifecycle cleanup, multipart abort policy, private signed URL policy, raw-audio retention boundaries, and target adapter choice for local filesystem/local S3-compatible storage, Hetzner Object Storage, or Cloudflare R2.
7. Queue/worker details: Postgres-backed queue for local/Hetzner prototype, Cloudflare Queues for Cloudflare target, retry policy, scheduling/cleanup jobs, idempotency keys, failure inspection, and abandoned-job cleanup.
8. `ffmpeg` processing details: worker-container ownership, no normal Worker `ffmpeg` path, remux/segment without re-encoding when possible, temp-file cleanup, resource limits, and privacy-safe diagnostics.
9. Search: transcript search approach for M001, likely database-backed unless a stronger need appears.
10. Fake-provider tests: single-request transcription, multi-chunk transcription, overlap reconstruction, duplicate callbacks, out-of-order chunk completion, failed chunk retries, abandoned jobs, speaker-label ambiguity, chunk cost aggregation, `campaign_log.v1` validation, retry/repair behavior, source references, uncertainty handling, and summary cost records.
11. Boundary enforcement: include import-boundary checks in local validation and CI; if practical, include an intentional boundary-violation fixture or rule test proving that core-to-infrastructure imports fail validation.
12. UI foundation: initial SvelteKit scaffolding must include Tailwind v4 and shadcn-svelte, with shadcn-svelte imports limited to UI/presentation layers.
13. Localization: Paraglide JS compiler/runtime integration; complete tracked `fr`/`en` catalogs; French fallback; cookie, browser-language, then base resolution; unprefixed stable routes; request-local SSR isolation; typed presentation messages; no mutation of campaign-content language; dual-locale component/E2E/product-surface evidence.
14. Post-M001 scope: preserve the accepted local-only readiness boundary, durable UI/product-surface evidence, critical Playwright flows, local stack reliability, no-fake-data claims, and explicit real-provider gates. Do not create cloud deployment Tasks before M003 unless a later accepted decision explicitly changes the sequence.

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
- [ADR-018: Adopt Container-First Local Real-Provider Path](decisions/ADR-018-adopt-container-first-local-real-provider-path.md)
- [ADR-019: Adopt Better Auth for M001 Identity](decisions/ADR-019-adopt-better-auth-for-m001-identity.md)
- [ADR-020: Defer Cloud Deployment Until After Local MVP Readiness](decisions/ADR-020-defer-cloud-deployment-until-after-local-mvp-readiness.md)
- [ADR-021: Replace Lifetime Upload Quota With Rolling Processing Allowance](decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md)
- [ADR-022: Adopt Paraglide JS for French and English Interface Localization](decisions/ADR-022-adopt-paraglide-js-for-french-and-english-interface-localization.md)

## Open Questions

- Non-blocking: Should saved transcript corrections trigger or inform campaign-log regeneration in M001?
- Non-blocking: Should processing use latest vocabulary hints, a snapshot at processing start, or a snapshot at retry start?
