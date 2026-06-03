---
stage: architecture-direction
depth: D4
recommended_next_skill: architecture-direction
discovery_ready: true
milestone_ready: true
architecture_ready: false
tasks_ready: false
active_contexts:
  - campaign-record
  - membership-and-access
  - session-processing
last_updated: 2026-06-03
---

# State

## Current Focus

Plan the first Mementos DnD milestone: turning long DnD session audio into a shared published campaign record.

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
- Architecture direction has started.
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
- Product/domain architecture decisions for M001 are stable, but concrete technical direction is not complete.
- Technical direction now has an accepted stack/deployment/cost/provider/hexagonal/import-boundary baseline, but still needs chunking policy details, exact Mistral summary model/schema, remaining testing/CI, and observability standards before task breakdown.

## Open Questions

- Non-blocking: Should deletion controls for published session records be part of MVP or later?
- Non-blocking: Should public sharing, private DM notes, and finer permissions be introduced later?
- Non-blocking: Should saved transcript corrections trigger or inform campaign-log regeneration?
- Non-blocking: Should processing use latest vocabulary hints, a snapshot at processing start, or a snapshot at retry start?
- Blocking before task breakdown: What exact local development, fake-provider, migration, and observability baseline is required before implementation starts?
- Blocking before task breakdown: What exact Voxtral chunking/reconstruction policy should Session Processing use once provider limits are confirmed?
- Blocking before task breakdown: Which Mistral text model and structured output contract should generate campaign logs?

## Next Action

Continue architecture direction by exploring the remaining engineering baseline in detail: local development, migrations, fake providers, observability, and cost visibility. After those are stable, resolve chunking and summary model details, then move to task breakdown for M001.
