# AGENTS.md

## Purpose

This repository uses a Custom Development Life Cycle (CDLC) for product, architecture, task planning, and implementation. Start with the lifecycle docs before changing product plans, architecture, tasks, or code.

## Source of Truth

- Current lifecycle state: `docs/STATE.md`
- Product direction: `docs/PRODUCT_DIRECTION.md`
- Visual design context: `docs/DESIGN.md`
- Architecture and technical direction: `docs/ARCHITECTURE_DIRECTION.md`
- Context map: `docs/CONTEXT_MAP.md`
- Milestones and User Stories: `docs/product/milestones/`
- Accepted decisions: `docs/decisions/`

Do not rely on chat history when these docs answer the question. If docs and chat conflict, surface the conflict and route to the appropriate lifecycle skill.

## Workflow Rules

- Use `workflow-router` first for ambiguous, product, domain, architecture, workflow, or multi-step repository work.
- Use `product-direction` when actors, product outcome, domain terms, business rules, bounded-context ownership, UX direction, information hierarchy, responsive behavior, state design, visual design context, or story-level UI design need to be defined.
- Keep `docs/PRODUCT_DIRECTION.md` implementation-agnostic: do not put UI component libraries, frameworks, route structure, providers, or implementation file paths there. Keep concrete visual-system context in `docs/DESIGN.md`.
- Use `architecture-direction` after product direction is stable enough for technical direction, boundaries, deployment, persistence, integrations, cost, security, and ADRs.
- Use `milestone-planner` for Milestones, User Stories, and acceptance criteria.
- Use `task-breakdown` only after Milestone/User Stories, relevant product direction or story design, and architecture constraints are stable enough.
- For UI-facing User Stories, create or update `docs/work/<milestone-story>/DESIGN.md` before frontend task breakdown, or explicitly record why design is not applicable.
- Do not implement before accepted Tasks exist, unless the user asks for a concrete, low-risk mechanical edit.
- Use `review` before implementation when the plan needs critique, and after implementation when validation, product-surface quality, or risks need review.
- Use `retrospective` after a completed task set, milestone, failed workflow, incident, user-reported process failure, or significant drift when lessons and process improvements need to be captured.
- Use `handoff-writer` after accepted decisions, tasks, implementation, validation, or risks change.
- Use `tdd` for behavior implementation when applicable. Framework-free core/domain/application behavior should be test-first by default; record red-green-refactor evidence or explain why TDD is not applicable.
- Do not let seeded data, fake/local adapters, or mocked providers substitute for deployable MVP readiness. Independent User Stories may use fakes/mocks to preserve INVEST-style independence, but every substitution must name the real product path it stands in for and the owner that will close or defer it. Prefer story-integrated real-path work or nearby Technical Stories / Enablers over a late milestone-wide integration bucket. Route to `architecture-direction`, `task-breakdown`, or `review` when the owner, timing, or release impact is unclear; do not claim deployable MVP readiness until the real path is closed or explicitly deferred.
- For user-facing or release-relevant work, name the `Primary User Flow`: actor, start state, user action sequence, promised terminal product state, and durable side effects. Screenshots, reachable surfaces, handoff screens, component tests, adapter tests, and seeded state can support this evidence, but they do not replace terminal flow evidence unless the handoff itself is the promised terminal behavior.
- For meaningful UI-facing work, keep durable product-surface evidence. Use desktop and mobile screenshots or an equivalent rendered-screen artifact mapped to `docs/DESIGN.md` and story design. Use sanitized data or redaction for sensitive material; text assertions and no-overflow checks alone are not enough to claim product-surface readiness.
- Before claiming UI-facing story, milestone, MVP, or release readiness, run a final product-surface review against `docs/DESIGN.md`, the relevant story `DESIGN.md`, and durable desktop/mobile evidence. Record a verdict; unresolved Critical or High findings block the readiness claim. Passing tests, no-overflow checks, and screenshots are inputs, not substitutes for the review.

## Current Product Focus

M001 and M002 are complete for their accepted local targets. The accepted M003–M005 direction evolves the shared, reviewed, versioned campaign record into durable campaign knowledge, character continuity, and campaign spell policy for invited table members.

Current bounded contexts:

- `Campaign Record`
- `Campaign Knowledge`
- `Membership and Access`
- `Session Processing`

Keep the project language from the context docs. Do not rename domain concepts casually.

## Accepted Technical Baseline

- SvelteKit full-stack TypeScript application.
- Svelte 5, Tailwind v4, and shadcn-svelte as the UI foundation.
- Paraglide JS is the M002 UI-localization foundation for complete French and English app-owned interface copy. Locale resolution is server-safe and cookie-persisted with browser-language detection and French fallback; campaign URLs remain unprefixed, and UI locale never changes campaign-content language (ADR-022).
- Container-first local real-provider release-readiness path is the first proven M001 release-readiness target, bounded by the accepted US-020 evidence.
- Local real-provider target uses Docker/OCI containers for the app, Session Processing worker with `ffmpeg`, Postgres, and private raw-audio storage behind an adapter.
- Local and Hetzner prototype targets may use Postgres as both application database and durable processing queue; Redis is not baseline unless a later architecture decision justifies it.
- Potential cloud targets are Hetzner Docker Compose on a VPS or Cloudflare Workers/Pages plus R2, Queues, external Postgres, and Containers.
- Cloudflare R2 and Cloudflare Queues remain the Cloudflare target adapters, not the immediate first target.
- External managed Postgres, preferably Neon, remains the Cloudflare target and a later higher-availability option; local/Hetzner prototype paths may use containerized Postgres with explicit backups.
- Drizzle-style TypeScript schema/migrations.
- Campaign Knowledge is a fourth hexagonal bounded-context module in the existing modular monolith. It owns Campaign Codex identity/lifecycle, aliases, relationships, Table Participants, Player Characters, proposals, campaign spell policy, homebrew spell identity, and knowledge projections. Membership and Access retains authorization ownership; Campaign Record retains session evidence/publication (ADR-023).
- Session Processing owns one immutable, versioned Processing Context Snapshot per Processing Run. Technical retries reuse it; deliberate regeneration creates a new idempotent run, snapshot, and allowance decision. Provider execution never reads live Campaign Knowledge or Campaign Record persistence (ADR-024).
- Campaign Record owns each Entity Reference Occurrence as a thin historical envelope containing stable campaign-scoped Campaign Knowledge identity, frozen bounded inert authored label, frozen entity type, and opaque non-content-bearing entry-level source knowledge revision. Campaign Knowledge owns revision-aware candidates, server-derived trusted reference bases, and current authorized active/archived/unavailable resolution; references are structured identity rather than stored Markdown/routes, denied/missing/foreign targets remain indistinguishable, and generated identities remain proposals until reviewed (ADR-026).
- Campaign Record owns Entity Reference Proposals, complete independently revisioned official-session/per-generated-slot source streams, stable source-facet identities, opaque integration checkpoints, and minimal outbox intents. Synchronous validation/review uses invocation-bound bases; dispatch is at least once and Campaign Knowledge applies idempotent replacements/receipts. Discovery binds immutable projection/eligibility bases through confidential consumer-bound forward-only server handles and reauthorizes fresh evidence; deletion invalidates handles. Rebuilds pin journal/source history behind the oldest lease and promote fenced undiscoverable shadows. Provider proposal text stays inert, projections never authorize, Session Processing never writes knowledge/outbox state, and retractions do not undo independently verified knowledge (ADR-027).
- M005 presents one authorized Campaign Spell Catalog across immutable licensed SRD and campaign-scoped Homebrew Spell rows. ADR-028 keeps the licensed catalog as a read-only Campaign Knowledge adapter, starts with pinned SRD 5.2.1 English/French snapshots, and separates stable spell lineage, immutable spell versions, Catalog Releases, append-only Homebrew Spell revisions, Campaign Catalog Binding, and independently revisioned exact-version policy. Ingestion is staged, validated, idempotent, atomically published, attributable, rollback-safe, and absent from member request network paths; campaign release migration is deliberate, and policy carries only to manifest-verified unchanged successors.
- Local development uses local Postgres plus fake/local adapters for Better Auth, object storage, queues, Voxtral, Mistral summary generation, clocks, IDs, and observability sinks by default; real providers/connectors are opt-in through explicit environment gates and cost caps.
- Better Auth for authenticated identity, backed by the app's Postgres/Drizzle persistence path.
- Mistral-only AI processing for M001: Voxtral transcription/diarization and Mistral Small 4 (`mistral-small-2603`) structured campaign-log generation through custom structured outputs and the core-owned `campaign_log.v1` contract.
- Session Processing uses provider-limit-aware audio chunking; chunk duration, overlap, safety margin, and concurrency come from provider capability/configuration, and reconstruction uses timestamps mapped to Campaign Record's Canonical Recording Clock plus deterministic non-overlap core windows.
- M003 retains Mistral-only audio AI and treats provider speaker labels as request-local. One base Processing Attempt reserves its complete request plan; segment timestamps and diarization remain mandatory, and provider requests are usage line items. An eligible Repair Processing Attempt reuses exact-compatible immutable successful request results within the same unfinished run, reserves replacement exposure only, fences predecessor work, and deterministically rebuilds every aggregate outcome from a complete selected result set. Session Processing seals the current transcript lineage before outcome emission; summary-only regeneration keeps its new Processing Generation Lineage separate from the older Input Transcript Lineage, and Provider Request Result reuse never crosses runs. Session Processing maps processing timestamps to Campaign Record's Canonical Recording Clock, reconciles voices through deterministic overlap evidence and bounded temporary Voxtral Voice Reconciliation Reels, and emits provisional session-local Voice Groups for attention-led human resolution. Campaign Record owns revision-guarded reviewed mappings, playback derivatives, and authorized drift-validated full-recording seeking; sensitive reconciliation artifacts follow bounded retention/deletion, while persistent voiceprints and cross-session acoustic identity are excluded (ADR-025).
- Postgres operational records are the source of truth for admin cost visibility, provider usage, and audit-relevant operational facts; PostHog may be used as a capped redacted telemetry/product analytics sink.
- Google Speech-to-Text is not part of the M001 baseline.
- Cost-bearing processing uses a per-authenticated-user rolling 30-day processed-audio allowance across campaigns plus an independent deployment monetary ceiling. Session Processing owns reservations and usage reconciliation; Membership and Access owns durable global Operator Grants; accepted-upload count is not an allowance input (ADR-021).

## Hexagonal Architecture

Follow ADR-010 and ADR-011.

- Each context core exposes a service API/use-case interface for drivers. This is not an HTTP API.
- Each context core defines SPI interfaces for driven adapters.
- SvelteKit remote functions, route handlers, queue consumers, cron handlers, and admin surfaces are driver adapters.
- Drizzle/Postgres, Better Auth, object storage, queues, Mistral, `ffmpeg` process execution, clocks, IDs, and observability sinks are driven adapters.
- Core domain/application code must not import SvelteKit, Cloudflare bindings, Drizzle query builders, provider SDKs, `$lib/server/**`, or concrete adapters.
- Core domain/application code must not import shadcn-svelte components, Tailwind UI helpers, Svelte components, or browser UI code.
- Core API/SPI types must be core-owned request/result types or domain types, not SvelteKit events, HTTP request/response objects, database rows, or provider payloads.

Default implementation layout:

```text
src/
  routes/
  lib/
    modules/<module>/
      core/
      adapters/
        drivers/
          remote/
            <feature>.remote.ts
    server/
      modules/<module>/
        infra/
        wiring.ts
```

Remote functions live outside `$lib/server`, under `$lib/modules/<module>/adapters/drivers/remote/*.remote.ts`, and may import server-only wiring from `$lib/server/modules/<module>/wiring.ts`.

## Security and Privacy

- Campaign materials are sensitive.
- Never expose raw audio, transcript content, or private campaign-log content through stable unauthenticated URLs.
- Do not log raw audio content, transcript content, or campaign-log content.
- Log identifiers, states, attempts, durations, provider correlation IDs, estimated cost, and failure classes when needed for diagnostics.

## Validation Expectations

Before claiming implementation work is complete, provide fresh validation evidence.

For behavior implementation, provide TDD evidence when applicable: failing test first, minimal passing implementation, refactor after green, then broader validation. Do not call post-hoc tests TDD.

Expected checks once implementation exists:

- typecheck
- lint
- unit/application tests with fake SPIs for core behavior
- coverage checks for framework-free core/application behavior
- integration tests for adapters, repositories, migrations, remote-function adapters, and local Postgres behavior when relevant
- component tests for app-owned Svelte/shadcn presentation behavior when relevant
- Playwright E2E tests for critical browser journeys and security-sensitive acceptance paths
- terminal primary-flow evidence for critical browser journeys: Playwright or a documented live smoke must perform the user action through the UI/API boundary and assert the terminal UI state plus relevant durable side effects such as stored bytes, queued work, persisted records, publication snapshots, or access denial
- design/product-surface review evidence for meaningful frontend work, including durable mobile and desktop screenshots or equivalent rendered-screen artifacts under the relevant `docs/work/<story>/evidence/` folder plus empty, denied, loading, unavailable, validation, and success states when relevant
- final product-surface review verdict for UI-facing story, milestone, MVP, or release-readiness claims
- import-boundary checks
- migration checks when schema changes
- build/deployment checks when runtime configuration changes
- real-provider tests disabled by default and gated by explicit environment flags plus cost caps

Task breakdown and implementation must preserve validation paths for authorization, multipart upload completion/abort, processing retries, idempotent outcomes, stale-save rejection, publication snapshots, cost guardrails, and redaction rules.

## Git and Editing

- Do not revert user changes unless explicitly asked.
- Keep edits scoped to the requested lifecycle step.
- Preserve accepted docs and ADRs; update them only through the appropriate lifecycle skill.
