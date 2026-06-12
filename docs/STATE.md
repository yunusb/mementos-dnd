---
stage: implementation
depth: D3
recommended_next_skill: tdd
discovery_ready: true
design_ready: true
milestone_ready: true
architecture_ready: true
tasks_ready: true
active_milestone: M001
active_user_story: US-006
active_task: US006-T001
active_contexts:
  - campaign-record
  - membership-and-access
  - session-processing
last_updated: 2026-06-12
---

# State

## Current Focus

US-001 through US-005 are implemented. The current lifecycle focus is implementing `US006-T001 - Define draft transcript outcome and material contracts` for `US-006 - Receive a Draft Transcript`.

## Stable Product Direction

- The product is a SaaS for remembering DnD sessions as a shared campaign record for the whole table.
- MVP focuses on long session audio upload, transcription, structured campaign logs, review, collaboration, and publication.
- The primary player-facing artifact is a structured campaign log; the full transcript is supporting material for search and correction.
- Drafts are collaborative through sequential shared editing with version history, not real-time editing.
- Any invited table member can publish an official session record version.
- Campaign membership controls MVP access to raw audio, drafts, and published records.
- Raw audio is retained by default after processing.
- MVP is French-first with English DnD terms supported through campaign-level vocabulary hints.

## Current Consolidation Status

- A cleaner documentation model is now in place:
  - `docs/product/milestones/M001/` as the stable milestone folder.
  - `M001.md` for the outcome plan.
  - `M001.md` as the milestone overview and User Story index.
  - `milestone-planner/references/user-story-template.md` as the User Story template.
  - `user-stories/US-###-*.md` for individual User Stories and acceptance criteria.
  - `discovery/CHECKPOINT.md`, `discovery/DECISIONS.md`, and `discovery/questions.jsonl` for milestone-owned discovery history.
  - context docs for domain language and rules.
- Scenario drilling, bounded-context challenge, and publication confirmation rules are complete.
- Milestone M001 has been drafted with 19 indexed User Stories, individual story files, and acceptance criteria.
- User Stories have been reviewed, split, and renumbered for INVEST-style independence, smaller validation surfaces, observable BDD criteria, and explicit dependency notes.
- Project-level agent instructions now live in `AGENTS.md`; future Codex sessions should read it before changing docs or code.
- Product-level design direction now lives in `docs/DESIGN_DIRECTION.md`. It is the library-neutral look-and-feel and product-surface direction that sits after product discovery and before architecture direction. UI-facing User Stories should get a per-story `docs/work/<milestone-story>/DESIGN.md` before frontend task breakdown, unless design is explicitly not applicable.
- `docs/DESIGN_DIRECTION.md` now defines the experience expression of the accepted product identity: the UI should present Mementos DnD as the table's shared memory keeper while keeping scope decisions in product discovery, milestone, and state docs.
- `docs/DESIGN_DIRECTION.md` has been refined around Mementos' product modes: capture, process, review, and publish. It now makes the campaign log the primary player-facing artifact, transcript supporting material, raw audio retained private material, and vocabulary hints lightweight processing context.
- Architecture and technical direction are consolidated in `docs/ARCHITECTURE_DIRECTION.md`; the former separate technical direction document was removed to avoid competing architecture sources.
- The CDLC now separates `review` and `retrospective`: `review` is the quality gate for plans, implementations, validation, lifecycle drift, and product surfaces; `retrospective` is reserved for learning after completed work, incidents, failed workflows, user-reported process failures, or significant drift.
- Architecture direction is ready for task breakdown.
- US-004 task set is complete in `docs/work/M001-US-004/TASKS.md`, covering Session Processing vocabulary-context contracts, Campaign Record hint supply during processing start, fake/local processing request wiring, and acceptance/boundary/redaction validation.
- `US004-T001` is complete. Session Processing now has a framework-free core service API for transcription, campaign-log generation, and retry-shaped processing steps, with core-owned vocabulary-context contracts and provider SPIs. TDD evidence, coverage, import-boundary checks, and full validation passed.
- `US004-T002` is complete. Campaign Record now supplies saved campaign vocabulary hints as French-first preferred vocabulary context when accepted upload completion starts Session Processing. Accepted uploads with no hints still proceed with an empty context, and denied or invalid paths do not read private hints or start processing. TDD evidence, coverage, integration tests, import-boundary checks, and full validation passed.
- `US004-T003` is complete. Server-only fake/local Session Processing wiring now maps Campaign Record processing-start requests into fake transcription and campaign-log generation provider requests, proving persisted saved hints and empty contexts reach processing without real queues or providers. Fake diagnostics record identifiers, step, primary language, and vocabulary term count without vocabulary hint text. Focused integration, full integration, import-boundary checks, and full validation passed.
- `US004-T004` is complete. US-004 now has final acceptance, boundary, no-real-provider, and redaction validation evidence recorded in `docs/work/M001-US-004/TASKS.md`. Focused US-004 unit tests, focused fake/local wiring integration tests, import-boundary checks, no-real-provider scan, and full `npm run validate` passed. US-004 is implemented.
- US-005 story design is ready in `docs/work/M001-US-005/DESIGN.md`.
- US-005 task breakdown is reviewed and ready for implementation in `docs/work/M001-US-005/TASKS.md` with six planned Tasks covering Session Processing status contracts, durable persistence, fake/local status transitions, Campaign Record read exposure, member-facing UI, and final acceptance/security validation.
- `US005-T001` is complete. Session Processing now exposes framework-free status lifecycle contracts for `transcribing`, `generating_campaign_log`, `ready_for_review`, and `failed`, with failed-step vocabulary, status inspection, status repository and clock SPIs, idempotent duplicate/terminal transition behavior, TDD evidence, implementation review, import-boundary checks, coverage, integration validation, and full `npm run validate` passing.
- `US005-T002` is complete. Session Processing now has owned Drizzle/Postgres tables and migration for processing jobs and redacted operational records, mapper functions, Drizzle and fake/local `ProcessingStatusRepository` adapters, pragmatic test-first persistence evidence, implementation review, import-boundary checks, focused PGlite integration coverage, and full `npm run validate` passing.
- `US005-T003` is complete. Fake/local Session Processing runtime now records `transcribing` on accepted upload processing start, exposes deterministic fake/local controls for `generating_campaign_log`, `ready_for_review`, and failed transcription/campaign-log states, preserves US-004 fake provider request diagnostics, has no real-provider imports or calls, and full `npm run validate` passes.
- `US005-T004` is complete. Campaign Record reads now expose UI-safe processing status through session detail and visible session list responses for invited table members, using a Campaign Record-owned status view, outbound status reader SPI, remote-driver mapping, and a server-only Session Processing service-backed status reader. Non-member direct and list paths do not look up or reveal status. Focused core, remote-driver, server wiring, import-boundary, coverage, integration, and full `npm run validate` evidence passed.
- `US005-T005` is complete. The session workspace now renders an app-owned processing-status panel before upload/material sections, and the campaign session list renders compact status cues. Component tests cover no-processing, transcribing, generating campaign log, ready-for-review, failed transcription, and failed campaign-log generation states. Playwright coverage proves durable transcribing status after accepted upload/reopen and non-member concealment, with full `npm run validate` and `npm run validate:browser` passing.
- `US005-T006` is complete. US-005 final acceptance, security, redaction, no-real-provider, product-surface, boundary, coverage, integration, browser, build, review, and lifecycle evidence is recorded in `docs/work/M001-US-005/TASKS.md`. US-005 is implemented.
- US-006 story design is ready in `docs/work/M001-US-006/DESIGN.md`.
- US-006 task breakdown is reviewed and ready for implementation in `docs/work/M001-US-006/TASKS.md` with six planned Tasks covering transcript contracts, Campaign Record persistence, fake/local processing storage, member-gated read exposure, member-facing UI, and final acceptance/security validation.
- US-001 task breakdown is reviewed and ready for implementation in `docs/work/M001-US-001/TASKS.md` with seven Tasks from workspace bootstrap through acceptance/security/observability validation, using explicit unit/application, integration, component/UI, and Playwright E2E validation layers.
- `US001-T001` is complete. The repository now has the Svelte 5/SvelteKit Cloudflare scaffold, Tailwind v4, shadcn-svelte initialized under `$lib/components/ui/**`, initial context module skeletons for `Campaign Record` and `Membership and Access`, server wiring/infra placeholders, fake/local adapter conventions, validation scripts, and dependency-cruiser/ESLint import-boundary guards.
- `US001-T002` is complete. `Membership and Access` now exposes a framework-free service API for campaign material authorization and visible session filtering, core-owned identity/campaign/material decision types, a campaign membership lookup SPI, default-deny policy behavior, and unit tests with fake membership readers.
- `US001-T003` is complete. `Campaign Record` now exposes framework-free access-gated query contracts for opening a campaign session, listing visible campaign sessions, and reading latest published session record metadata. It defines core-owned value objects, material/session/published-record views, access and material lookup SPIs, default-deny behavior, and application tests with fake SPIs proving member access, non-member concealment, listing exclusion, material-level authorization, and official latest published metadata.
- `US001-T004` is complete. The shared Postgres schema now has explicit context-owned tables for Membership and Access memberships plus Campaign Record campaigns, sessions, session materials, and published session records. Server-only Drizzle adapters satisfy the Membership and Access and Campaign Record SPI contracts, fake adapters cover deterministic local tests, and a cross-context access adapter composes Campaign Record queries through the Membership and Access service API.
- `US001-T005` is complete. Campaign Record now exposes SvelteKit remote query functions for opening a campaign session, listing visible campaign sessions, and reading latest published session record metadata. The remote driver validates transport input, extracts a fake/local authenticated caller from locals/cookie/header, calls the Campaign Record service API through server-only wiring, maps denials and not-found outcomes to UI-safe codes, and verifies member/non-member/list/latest-published behavior with integration tests.
- `US001-T006` is complete. The app now has minimal member-facing campaign and session routes that consume the US-001 remote reads, list visible sessions for the current member, render raw audio/draft transcript/draft campaign log/latest official record views from seeded data, expose safe unavailable states for denied direct links, and smoke-test member and non-member paths with Playwright.
- `US001-T007` is complete. US-001 now has automated acceptance/security evidence for member access, non-member direct-link denial, non-member listing exclusion, latest official record visibility, import boundaries, redacted access-denial observability, and Postgres operational-record persistence for access-denial events.
- `US002-T001` through `US002-T006` are reviewed and ready for implementation in `docs/work/M001-US-002/TASKS.md`. The plan covers upload core policy/contracts, persistence and operational records, multipart object-storage/media-validation adapters, SvelteKit remote functions, minimal upload UI, and final acceptance/security/cleanup validation.
- `US002-T001` is complete. Campaign Record now exposes framework-free upload service API operations for initiating, completing, aborting, and reading session audio upload state. It defines core-owned upload lifecycle/value types, multipart/media/guardrail/processing/observability/clock/ID SPIs, compressed-audio policy, 6-hour and 1 GB limits, accepted-upload guardrail behavior, admin/billing-exempt bypass, and TDD-backed fake-SPI application tests.
- `US002-T002` is complete. Campaign Record now has explicit Drizzle/Postgres upload persistence for upload attempts, retained raw-audio references, durable accepted-upload counts, and redacted upload operational records. The accepted upload transition writes the uploaded attempt state, retained raw-audio reference, accepted-upload count, and accepted operational record transactionally. Pragmatic TDD/integration tests prove migration application, persisted lifecycle mapping, guardrail denial using durable counts, admin/billing-exempt bypass, invalid/rejected non-counting behavior, and operational-record redaction.
- `US002-T003` is complete. Campaign Record now has deterministic fake/local multipart object-storage and fake media-validation adapters, plus an R2-shaped multipart storage seam with an injected state store and no default real-provider calls. Contract tests prove bounded upload instructions, private retained-object references, strict multipart completion, abort prevention, abandoned-upload cleanup signals, accepted media metadata, unsupported/oversized/over-duration media failures, core upload-service compatibility, and the R2-shaped seam through fake bindings.
- `US002-T004` is complete. Campaign Record now exposes US-002 SvelteKit remote functions for initiating, completing, aborting, and reading session audio upload attempts. The remote driver validates transport input, extracts the fake/local authenticated caller through the existing seam, calls the Campaign Record service API through server-only wiring, maps upload failures to UI-safe codes, and keeps storage keys/private raw-audio details out of remote responses. Server wiring now composes fake/local upload persistence, multipart storage, media validation, Membership and Access authorization, processing-start, observability, clock, and ID adapters.
- `US002-T005` is complete. The session page now includes a minimal member-facing upload panel with accessible file input constraints, fake/local multipart start/complete/cancel controls, clear failure states, accepted upload state, and revisit behavior through a stored upload attempt id. The browser flow uses the US-002 remote functions plus a local-only, authorized fake part-upload remote helper that shares the fake object-storage runtime without exposing raw audio content, object URLs, storage keys, or upload tokens in persistent browser state.
- `US002-T006` is complete. US-002 now has final acceptance/security evidence for accepted upload and revisit, unsupported upload rejection, guardrail denial, canceled upload no-usable-session behavior, non-member denial, browser no-leak checks, redacted upload operational records, cleanup signals, import boundaries, coverage, integration tests, browser tests, and build.
- The default validation path now includes `npm run test:coverage`, using Vitest V8 coverage with initial thresholds for framework-free context core modules.
- Implementation workflow now defaults behavior work to TDD when applicable, especially framework-free core/domain/application behavior; task evidence should record red-green-refactor or why TDD was not applicable.
- Accepted ADR-001 splits `Membership and Access` from `Campaign Record` for M001, making campaign membership and access decisions a separate current bounded context.
- Accepted ADR-002 implements the current bounded contexts as separate modules inside one deployable application for M001, not as separate services.
- Accepted ADR-003 constrains M001 uploads to one compressed audio file, multipart/resumable direct upload, `mp3`/`m4a`/`webm`/`ogg`, 6-hour and 1 GB limits, and no `wav` support.
- Accepted ADR-004 splits `Session Processing` from `Campaign Record` for M001. Session Processing owns jobs, provider orchestration, retries, progress, and failure state; Campaign Record owns user-facing session materials and processing outcomes.
- Accepted ADR-005 defines active-processing deletion: Campaign Record removes product-accessible materials immediately, Session Processing abandons the job, local work stops, provider cancellation is best-effort when supported, and late callbacks are ignored.
- Accepted ADR-006 defines stale-save conflict behavior: campaign log draft saves use optimistic concurrency with base draft revisions; stale saves are rejected without changing the latest saved draft.
- Accepted ADR-007 defines publication snapshot boundaries: published versions snapshot the campaign log draft revision and a stable supporting transcript snapshot/reference, but not raw audio.
- Accepted ADR-008 defines the Cloudflare-first SvelteKit technical baseline: SvelteKit full-stack TypeScript on Cloudflare Workers/Pages, R2, Queues, external managed Postgres, WorkOS AuthKit, and Mistral provider adapters.
- Accepted ADR-009 defines Mistral-only AI processing for M001: Voxtral transcription/diarization, Mistral summary generation, chunking when necessary, no Google for now, 6-hour upload limit, admin cost visibility, and a 3 accepted-upload guardrail per non-admin user per campaign.
- Accepted ADR-010 defines hexagonal architecture for context modules and the Drizzle/Postgres persistence baseline: context cores expose a service API/use-case interface and define SPI interfaces; `API` does not mean HTTP API; SvelteKit remote functions are driving adapters outside `$lib/server`; Cloudflare/Drizzle/WorkOS/R2/Queues/Mistral stay in driven adapters under server-only wiring; local development uses local Postgres and preview/production uses managed Postgres, preferably Neon.
- Accepted ADR-011 defines automated import-boundary enforcement: ESLint `no-restricted-imports` for package-level core bans, dependency-cruiser for path/layer rules, SvelteKit server-only conventions for infrastructure, and CI failure on boundary violations.
- Accepted ADR-012 defines the local-first development baseline: local Postgres plus fake/local adapters for WorkOS/AuthKit, R2, Cloudflare Queues, Voxtral, Mistral summary generation, clocks, IDs, and observability sinks by default; real providers are opt-in through explicit environment gates.
- Accepted ADR-013 defines the observability and admin cost visibility baseline: Postgres operational records are the source of truth; PostHog may be used as a capped, redacted telemetry/product analytics sink, preferably in the hosted EU region if PostHog Cloud is used.
- Accepted ADR-014 defines default validation gates: typecheck, lint, unit/application tests with fake SPIs, integration tests for adapters/local Postgres/remote-function adapters, component/UI checks where relevant, Playwright E2E for critical journeys, import-boundary checks, migration checks against Postgres when schema changes, build, and real-provider tests gated by explicit environment flags plus cost caps.
- Accepted ADR-015 defines provider-limit-aware audio chunking: Session Processing resolves chunk duration, overlap, safety margin, and concurrency from provider capability/configuration; reconstruction uses global timestamps, non-overlap core windows, idempotent chunk outcomes, and conservative provisional speaker labels.
- Accepted ADR-016 defines campaign-log generation: Mistral Small 4 (`mistral-small-2603`) is the default configured summary model; Mistral custom structured outputs must produce a validated core-owned `campaign_log.v1` contract; Mistral Large 3 (`mistral-large-2512`) is the benchmark-driven fallback.
- Accepted ADR-017 defines the UI foundation: Svelte 5, SvelteKit, Tailwind v4, and shadcn-svelte; shadcn-svelte primitives stay under `$lib/components/ui/**` and must not leak into domain/application core or infrastructure.
- Product/domain architecture and concrete technical direction are stable. The US-001 through US-005 task sets are complete. `US-006` story design and task breakdown are ready, and `US006-T001` is the next implementation task.
- `US003-T003` is complete. Campaign Record now exposes framework-free service API operations for listing, adding, editing, and removing campaign-level vocabulary hints, with core-owned commands, queries, results, views, SPIs, value objects, default-deny access behavior, blank-text rejection, not-found outcomes, and TDD-backed fake-SPI tests. Membership and Access now exposes campaign-scoped material access for `vocabulary_hints`, and the Campaign Record server access adapter maps vocabulary-hints authorization through that service API.
- `US003-T004` is complete. Campaign Record now has a `campaign_record_vocabulary_hints` Postgres/Drizzle table and migration, a server-only Drizzle repository, mapper functions, a deterministic fake vocabulary-hints repository, fake/local service wiring for vocabulary-hints persistence, and integration tests proving migration shape, empty lists, add/edit/remove, campaign scoping, deterministic ordering, and core-service compatibility for both Drizzle and fake adapters.
- `US003-T005` is complete. Campaign Record now exposes SvelteKit remote driver adapters for listing, adding, editing, and removing campaign vocabulary hints. The adapter validates transport input, extracts the fake/local authenticated caller, maps core access-denied, invalid-input, and not-found outcomes to UI-safe codes, avoids private campaign material leakage, exports remote `query`/`command` functions, and includes Drizzle-backed server composition through the Campaign Record wiring factory.
- `US003-T006` is complete. The campaign page now composes a shadcn-backed Campaign Record vocabulary-hints panel where invited table members can view the empty state, add hints, edit hints, remove hints, and see accessible validation/feedback states. Non-members receive an unavailable state with no mutation controls, route files remain composition-only, and browser coverage proves existing US-001/US-002 journeys still pass.
- `US003-T007` is complete. US-003 now has final acceptance/security evidence for member add/edit/remove flows, empty-state campaign usability, non-member UI denial, direct remote list/add/edit/remove denial, denied-response redaction, route composition audit, migration checks, import boundaries, browser validation, coverage, integration tests, and build.

## Open Questions

- Non-blocking: Should deletion controls for published session records be part of MVP or later?
- Non-blocking: Should public sharing, private DM notes, and finer permissions be introduced later?
- Non-blocking: Should saved transcript corrections trigger or inform campaign-log regeneration?
- Non-blocking: Should processing use latest vocabulary hints, a snapshot at processing start, or a snapshot at retry start?
- None blocking before starting `US006-T001`.

## Next Action

Start `US006-T001 - Define draft transcript outcome and material contracts` with `tdd`, using `docs/work/M001-US-006/TASKS.md`, `docs/work/M001-US-006/DESIGN.md`, accepted architecture direction, and the US-006 acceptance criteria.
