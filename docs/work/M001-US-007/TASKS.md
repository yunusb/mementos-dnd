# Tasks - US-007 Receive a Draft Campaign Log

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-007 - Receive a Draft Campaign Log](../../product/milestones/M001/user-stories/US-007-receive-a-draft-campaign-log.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-007 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-009](../../decisions/ADR-009-use-mistral-processing-and-mvp-cost-guardrails.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-016](../../decisions/ADR-016-use-mistral-small-4-for-campaign-log-generation.md)

## Acceptance Criteria Map

- `AC1`: Given a draft transcript exists, when campaign-log generation succeeds, then a draft campaign log is stored for that session.
- `AC2`: Given a draft campaign log is stored, when an invited table member opens it, then it contains the accepted MVP sections: recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- `AC3`: Given campaign-log generation succeeds, when an invited table member opens the session, then the campaign log is visible as draft content and not as an official published record.

## Review Status

- Task breakdown drafted on 2026-06-12.
- Task breakdown reviewed on 2026-06-12.
- Verdict: pass.
- `US007-T001` completed on 2026-06-12.
- `US007-T001` implementation review passed on 2026-06-12.
- `US007-T002` completed on 2026-06-13.
- `US007-T002` implementation review passed on 2026-06-13.
- `US007-T003` completed on 2026-06-13.
- `US007-T003` implementation review passed on 2026-06-13.
- `US007-T004` completed on 2026-06-13.
- `US007-T004` implementation review passed on 2026-06-13.
- `US007-T005` completed on 2026-06-13.
- `US007-T005` implementation and product-surface review passed on 2026-06-13.
- `US007-T006` completed on 2026-06-13.
- `US007-T006` validation, lifecycle, and product-surface review passed on 2026-06-13.
- Recommended next step: start story-level product/design direction for `US-008 - Retry a Failed Processing Step`.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US007-T001 | Define campaign-log outcome and material contracts | tdd | Completed | US-006, DESIGN.md, ADR-016 | Session Processing and Campaign Record core tests |
| US007-T002 | Persist structured draft campaign-log materials | Database implementation focus | Completed | US007-T001 | Migration and repository integration tests |
| US007-T003 | Store campaign-log outcomes from fake/local processing | Backend integration focus | Completed | US007-T001, US007-T002 | Server wiring and fake/local integration tests |
| US007-T004 | Expose draft campaign log through Campaign Record reads | Backend integration focus | Completed | US007-T001, US007-T002, US007-T003 | Core, remote-driver, and access-control integration tests |
| US007-T005 | Build member-facing draft campaign-log UI | svelte-5 | Completed | US007-T004, DESIGN.md | Component and browser validation |
| US007-T006 | Add US-007 acceptance, security, and validation evidence | Validation and security evidence | Completed | US007-T005 | Focused acceptance, boundary, coverage, integration, browser, and build validation |

Unless explicitly marked not applicable, implementation task validation should include `npm run test:coverage` through the default `npm run validate` path when framework-free core/application code changes.

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

## Task Breakdown Review (2026-06-12)

**Verdict:** Pass.

**Scope reviewed:** US-007 story design readiness, acceptance-criteria traceability, bounded-context ownership, ADR-016 contract coverage, task sequencing, validation expectations, and privacy/redaction posture.

**Findings:** No blocking findings.

**Traceability:**
- `AC1` is covered by campaign-log outcome contracts, Campaign Record draft material persistence, fake/local campaign-log storage, and final acceptance validation.
- `AC2` is covered by the `campaign_log.v1` structured section contract, persistence/read mapping, remote DTOs, UI rendering, and final validation for all accepted MVP sections.
- `AC3` is covered by member-gated read exposure, UI draft/non-official labeling, official-record separation, denied-state validation, and final acceptance validation.

**Boundary review:**
- Session Processing remains the owner of provider orchestration, generation attempts, validation against the structured campaign-log contract, and processing status/failure state.
- Campaign Record remains the owner of product-accessible draft campaign-log materials, member-gated reads, UI-safe views, and later draft revision/publication behavior.
- Membership and Access remains the source of campaign material access decisions.
- Real Mistral provider calls, opt-in benchmarks, editing, saving revisions, stale-save conflict handling, publication, retry UI, transcript search, transcript correction, and speaker mapping remain deferred unless explicitly scoped in later tasks or stories.

**Validation review:**
- TDD is required for `US007-T001` because it changes framework-free core/application contracts.
- Migration/repository integration validation is represented in `US007-T002`.
- Fake/local cross-context wiring validation is represented in `US007-T003`.
- Access-controlled read and remote mapping validation is represented in `US007-T004`.
- Product-surface, accessibility, mobile, and denied-state validation is represented in `US007-T005`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US007-T006`.

**Residual risks / assumptions:**
- US-007 can complete with deterministic fake/local campaign-log outcomes and schema validation; real Mistral custom structured-output adapters and opt-in benchmarks remain gated provider work.
- Long generated logs may need later review/edit ergonomics, but US-007 should avoid adding US-012 or US-013 controls.
- Section item source-reference and confidence presentation may change after review/edit stories, but the underlying contract should preserve enough structured data for later use.

## Tasks

### US007-T001 - Define Campaign-Log Outcome And Material Contracts

**Status:** Completed
**Linked User Story:** US-007
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** domain language, structured output validation, draft/non-official framing, redaction
**Context / Area:** `src/lib/modules/session-processing/core/**`, `src/lib/modules/campaign-record/core/**`

**Goal:**
Create framework-free contracts for a successful campaign-log generation outcome and the Campaign Record draft campaign-log material shape.

**Scope:**
- Define a core-owned `campaign_log.v1`-shaped draft campaign-log outcome that includes schema version, language, recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, next-session hooks, and uncertainties.
- Represent section items with human-readable title/name where applicable, concise description, optional involved labels/names, optional source references, and confidence when available.
- Require all accepted MVP sections to be present; empty sections are valid only as explicit empty sections, not omitted sections.
- Define Campaign Record draft campaign-log material/view types that can expose structured sections and draft/non-official state without provider payloads.
- Keep backward-compatible simple campaign-log content only where needed to support existing fixtures during the migration to structured sections.
- Define service/API or SPI contracts needed for Campaign Record to store a draft campaign-log outcome without importing Session Processing infrastructure.

**Non-goals:**
- Drizzle/Postgres schema or migrations.
- Real Mistral provider adapters, prompts, custom structured-output API calls, or benchmark tests.
- Campaign-log editing, draft revisions, stale-save conflict handling, publication, or section review controls.
- UI rendering.

**Dependencies:**
- US-006 draft transcript contracts and material storage.
- US-007 story design and acceptance criteria.
- ADR-016 campaign-log structured output contract.

**Implementation Notes:**
- Core types must not import SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, shadcn-svelte, Tailwind UI helpers, Svelte components, routes, or browser code.
- Campaign-log generated content is draft material, not official session record content.
- Missing or low-confidence facts should be represented through uncertainty/low-confidence fields rather than invented fact-like sections.
- Do not include prompts, raw provider responses, provider model names, token counts, raw transcript content, raw audio content, storage keys, private URLs, or operational records in product-facing material views.

**Validation:**
- TDD core/application tests proving:
  - a valid campaign-log outcome with all MVP sections can be represented;
  - empty required sections remain explicit and valid;
  - omitted required sections are rejected;
  - uncertainty/low-confidence notes can be represented without becoming official facts;
  - Campaign Record draft campaign-log material views preserve section order and draft/non-official state;
  - invalid empty or malformed draft campaign-log materials are rejected or handled according to explicit core policy;
  - core import boundaries remain framework-free.
- Run focused Session Processing and Campaign Record core tests.
- Run `npm run test:coverage` after framework-free core behavior changes.

**Definition of Done:**
- US-007 campaign-log outcome and material contracts are stable enough for persistence, fake/local processing, remote reads, and UI work.
- Tests prove required-section, empty-section, uncertainty, and draft/non-official paths.
- No framework, provider, persistence, UI, or server-only imports leak into core.

**Risks / Assumptions:**
- Exact real Mistral adapter response handling can be adapted later as long as it maps into the core-owned `campaign_log.v1` contract.

**Implementation Result (2026-06-12):**
- Added Session Processing `campaign_log.v1` draft campaign-log outcome contracts with schema version, language, produced timestamp, campaign-log draft reference, source transcript reference, all accepted MVP sections, explicit empty sections, confidence/source-reference metadata, and uncertainties.
- Updated the Session Processing campaign-log generation provider SPI and service result so a successful campaign-log generation step returns a core-owned draft campaign-log outcome.
- Added Campaign Record structured draft campaign-log material contracts with synthesized compatibility content, draft/non-official state, all accepted MVP sections, source transcript reference, and uncertainties.
- Added a Campaign Record `storeDraftCampaignLog` service API and `DraftCampaignLogMaterialWriter` SPI so later processing adapters can store draft campaign-log material through the owning context.
- Kept existing simple draft campaign-log material compatibility by making structured campaign-log fields optional on read materials while the write-side factory produces structured `campaign_log.v1` material.
- Updated fake/local campaign-log generation provider compatibility so it returns a deterministic structured outcome without adding real provider imports or calls.

**TDD Evidence (2026-06-12):**
- Red: `npm run test:unit -- src/lib/modules/session-processing/core/campaign-log-outcome.spec.ts src/lib/modules/campaign-record/core/campaign-log-material.service.spec.ts` failed with 2 files and 7 failing tests because `campaignLogDraftReferenceId`, `draftCampaignLogOutcome`, `draftCampaignLogMaterial`, `storeDraftCampaignLog`, and draft campaign-log writer contracts did not exist.
- Green: the same focused command passed after adding campaign-log outcome contracts, Campaign Record material contracts, provider result propagation, Campaign Record store command, writer SPI, and fake/local provider compatibility.
- Refactor/coverage: adjacent core tests initially passed except older vocabulary-context expectations assumed `runCampaignLogGenerationStep` returned only `{ ok: true }`; updating those fakes and expectations to return a draft campaign-log outcome restored focused core coverage. Full validation initially failed branch coverage at 74.55% versus the 75% threshold; adding meaningful invalid-confidence and malformed-source-reference contract tests raised branch coverage to 78.57%.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:unit -- src/lib/modules/session-processing/core/service.spec.ts src/lib/modules/session-processing/core/transcript-outcome.spec.ts src/lib/modules/session-processing/core/campaign-log-outcome.spec.ts src/lib/modules/campaign-record/core/service.spec.ts src/lib/modules/campaign-record/core/transcript-material.service.spec.ts src/lib/modules/campaign-record/core/campaign-log-material.service.spec.ts` with 6 files and 35 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 11 unit test files, 82 tests passed; all-files coverage 88.34% statements, 78.57% branches, 87.03% functions, 88.28% lines.
- Integration in final validation: 12 integration test files, 62 tests passed.

**Implementation Review (2026-06-12):**
- Verdict: pass.
- Scope stayed inside framework-free core contracts, service/API/SPI/result types, read-view type compatibility, focused core tests, and fake/local provider compatibility required by the provider SPI change.
- Core remained free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**` imports in core, UI imports, and route/browser code.
- Persistence, migrations, fake/local storage wiring, remote read exposure, and UI rendering remain correctly deferred to later US-007 tasks.
- Product-surface/browser review was not applicable because this task changed framework-free contracts only.

### US007-T002 - Persist Structured Draft Campaign-Log Materials

**Status:** Completed
**Linked User Story:** US-007
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Database implementation focus
**Additional Concerns:** persistence correctness, migration validation, redaction, fixture compatibility
**Context / Area:** `src/lib/server/modules/campaign-record/**`, shared Drizzle schema/migrations

**Goal:**
Persist Campaign Record-owned draft campaign-log materials with structured MVP sections and draft metadata.

**Scope:**
- Add or migrate Campaign Record-owned persistence for structured draft campaign logs.
- Preserve the existing session material contract while supporting `campaign_log.v1` structured sections.
- Implement Drizzle mapper/repository behavior for storing and reading draft campaign logs.
- Update fake/local Campaign Record material repositories and seeded fixtures to support all MVP sections, empty sections, uncertainties, and draft/non-official state.
- Keep campaign-log content out of operational logs and denial records.
- Add compatibility handling for existing simple draft campaign-log fixtures where needed.

**Non-goals:**
- Session Processing provider orchestration.
- Real provider output storage outside the Campaign Record material model.
- Draft revision history, save commands, conflict detection, publication snapshots, or section-level edit metadata.
- UI rendering.

**Dependencies:**
- `US007-T001`.
- Existing Campaign Record Drizzle schema and migration conventions.
- ADR-010 and ADR-011 persistence and import-boundary constraints.

**Implementation Notes:**
- Campaign Record remains the owner of product-accessible draft campaign logs.
- Drizzle/PGlite imports stay in server infrastructure and integration tests.
- Persistence must retain the required MVP sections deterministically and keep empty sections explicit.
- Do not log campaign-log content, transcript content, raw provider payloads, prompts, raw-audio storage keys, or private URLs in operational records.

**Validation:**
- Integration tests proving:
  - migration applies and creates or alters the required campaign-log storage shape;
  - structured draft campaign logs with all MVP sections persist and read back in stable order;
  - empty sections persist and read back as explicit empty sections;
  - uncertainties and confidence/source-reference metadata persist when present;
  - legacy/simple seeded campaign-log material still maps safely during the transition;
  - denial/operational records do not contain campaign-log content or transcript content.
- Run migration/integration tests and `npm run check:boundaries`.

**Definition of Done:**
- Campaign Record can durably store and read structured draft campaign-log materials.
- Fake/local and Drizzle repositories satisfy the Campaign Record core material contracts.
- Sensitive campaign-log content is not written to operational logs.

**Risks / Assumptions:**
- Future draft-revision stories may add edit history; this task should avoid over-modeling revision storage before US-013.

**Implementation Result (2026-06-13):**
- Added Campaign Record-owned draft campaign-log persistence tables for draft metadata, required section rows, and section item rows through `0007_us007_draft_campaign_logs.sql`.
- Updated the Drizzle schema, mapper, and `DrizzleCampaignSessionMaterialRepository` so structured `campaign_log.v1` draft campaign logs store and read all MVP sections, explicit empty sections, source references, confidence, uncertainties, source transcript reference, and draft/non-official state.
- Preserved the existing `campaign_record_session_materials` compatibility row and legacy simple campaign-log read path for old seeded fixtures during the transition.
- Added `DraftCampaignLogMaterialWriter` support to the fake/local Campaign Record material repository and upgraded the seeded fake session campaign log to structured `campaign_log.v1` material.
- Updated local PGlite migration helper lists that create current Campaign Record schema databases so existing integration tests include the new US-007 migration.
- Kept UI rendering, remote DTO expansion, Session Processing storage wiring, real provider adapters, draft revisions, and publication behavior deferred to later US-007/US-013/US-015 tasks.

**TDD Evidence (2026-06-13):**
- Red: `npm run test:integration -- src/lib/server/modules/us007-draft-campaign-log-persistence.integration.spec.ts` failed with 1 file and 7 failing tests because `0007_us007_draft_campaign_logs.sql` did not exist and fake/local repositories did not implement `saveDraftCampaignLogMaterial`.
- Green: the same focused command passed with 1 file and 7 tests after adding the migration, Drizzle schema/repository/mapper behavior, fake/local writer support, legacy compatibility mapping, and redaction assertions.
- Refactor/coverage: after green, the seeded fake campaign-log fixture was upgraded to structured `campaign_log.v1`, existing migration helper lists were aligned to include `0007`, formatting/lint issues were corrected, and full `npm run validate` passed.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:integration -- src/lib/server/modules/us007-draft-campaign-log-persistence.integration.spec.ts` with 1 file and 7 tests.
- Passed: `npm run check` with 0 Svelte diagnostics.
- Passed: `npm run check:boundaries` with no dependency violations across 146 modules and 113 dependencies.
- Passed: `npm run test:integration -- src/lib/server/modules/us001-persistence.integration.spec.ts src/lib/server/modules/us006-draft-transcript-persistence.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 3 files and 15 tests.
- Passed: `npm run lint`.
- Passed: `git diff --check`.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 11 unit test files, 82 tests passed; all-files coverage 88.34% statements, 78.57% branches, 87.03% functions, 88.28% lines.
- Integration in final validation: 13 integration test files, 69 tests passed.

**Implementation Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside Campaign Record persistence, Drizzle/PGlite schema and repository behavior, fake/local material repository support, migration helpers, and focused integration coverage for `US007-T002`.
- Core contracts, UI rendering, remote response expansion, Session Processing provider orchestration, real provider calls, draft revision history, save conflicts, and publication behavior remain deferred to the appropriate later tasks.
- Boundaries remained intact: PGlite/Drizzle imports stay in server infrastructure and integration tests; core and UI layers did not gain persistence imports.
- Redaction posture is acceptable for this task: campaign-log/transcript content is persisted as Campaign Record material only and is not written to access-denial or upload operational records by the storage path.
- Product-surface/browser review was not applicable because this task changed persistence and fake/local adapters only.

### US007-T003 - Store Campaign-Log Outcomes From Fake/Local Processing

**Status:** Completed
**Linked User Story:** US-007
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Backend integration focus
**Additional Concerns:** cross-context integration, local-first adapters, idempotency, no real providers, redaction
**Context / Area:** `src/lib/server/modules/session-processing/**`, `src/lib/server/modules/campaign-record/**`

**Goal:**
Wire fake/local Session Processing so a successful campaign-log generation step stores a structured draft campaign-log material in Campaign Record.

**Scope:**
- Make fake/local campaign-log generation produce deterministic `campaign_log.v1`-shaped outcomes with all MVP sections.
- Include deterministic empty-section and uncertainty cases for validation.
- Add a server-only adapter that maps Session Processing campaign-log outcomes into the Campaign Record draft campaign-log storage contract.
- Ensure generation starts from an available draft transcript and stores the draft campaign log before or while processing transitions to `ready_for_review`.
- Make duplicate fake/local generation attempts idempotent or safely overwrite according to the accepted Campaign Record draft material policy.
- Keep default CI and local development on fake/local adapters only.

**Non-goals:**
- Real Cloudflare Queues consumers.
- Real Mistral provider adapter calls, credentials, prompts, or benchmark tests.
- Editing, saving revisions, section review controls, publication, retry UI, or campaign-log quality scoring.

**Dependencies:**
- `US007-T001`.
- `US007-T002`.
- US-004, US-005, and US-006 fake/local Session Processing wiring.

**Implementation Notes:**
- Concrete cross-context adapters and composition roots stay under `$lib/server/modules/**`.
- Session Processing should pass outcome data through an explicit port/API boundary; it should not import Campaign Record server repositories directly from core.
- Fake/local diagnostic records may include identifiers, step, schema version, section count, and status, but must not include generated campaign-log content or transcript content.
- No real provider imports or network calls should be introduced.

**Validation:**
- Integration tests proving:
  - completing generation through fake/local processing stores a structured draft campaign log;
  - all MVP sections are present in stored material;
  - empty sections and uncertainty notes remain explicit;
  - processing status reaches `ready_for_review` only after draft outputs are available;
  - duplicate processing does not create contradictory draft campaign-log state;
  - diagnostics and operational records do not contain campaign-log content or transcript content;
  - no real provider adapters are called by default.
- Run focused fake/local wiring integration tests and `npm run check:boundaries`.

**Definition of Done:**
- Fake/local processing creates durable Campaign Record draft campaign-log materials from successful generation outcomes.
- US-005 processing status behavior remains intact.
- No real provider dependency is required for US-007 acceptance validation.

**Risks / Assumptions:**
- Real provider callback and structured-output repair details remain future implementation work behind the same core-owned outcome contract.

**Implementation Result (2026-06-13):**
- Fake/local Session Processing now accepts an explicit Campaign Record `DraftCampaignLogMaterialWriter` and deterministic fake campaign-log output options for produced timestamp, sections, and uncertainties.
- Successful fake/local campaign-log generation maps the `DraftCampaignLogOutcome` into Campaign Record `draftCampaignLogMaterial` and stores it through the writer.
- Processing now transitions to `generating_campaign_log` before generation and reaches `ready_for_review` only after draft campaign-log storage succeeds. Runtimes without a campaign-log writer remain in `generating_campaign_log` rather than claiming that review material is ready.
- The default fake Campaign Record runtime passes the same material repository as both the draft transcript writer and draft campaign-log writer.
- Fake/local campaign-log diagnostics include identifiers, schema version, and section count without transcript or generated campaign-log content.
- Duplicate fake/local processing safely overwrites the single draft campaign-log material instead of creating contradictory draft campaign-log state.

**TDD Evidence (2026-06-13):**
- Red: `npm run test:integration -- src/lib/server/modules/us007-processing-outcome-wiring.integration.spec.ts` failed with 1 file and 3 failing tests because accepted fake/local processing left status at `transcribing` and stored no draft campaign-log material.
- Green: the same focused command passed with 1 file and 4 tests after adding fake/local campaign-log writer support, output-to-material mapping, ready-status gating, deterministic fake output options, duplicate-overwrite coverage, and content-redaction assertions.
- Refactor: adjacent US-005 expectations were aligned to the new guarded status behavior for runtimes without a campaign-log writer, formatting/lint cleanup was applied, and the full validation path passed.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:integration -- src/lib/server/modules/us007-processing-outcome-wiring.integration.spec.ts` with 1 file and 4 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us005-processing-wiring.integration.spec.ts src/lib/server/modules/us006-processing-outcome-wiring.integration.spec.ts src/lib/server/modules/us007-processing-outcome-wiring.integration.spec.ts` with 3 files and 12 tests.
- Passed: `npm run check` with 0 Svelte diagnostics.
- Passed: `npm run check:boundaries` with no dependency violations across 147 modules and 113 dependencies.
- Passed: no-real-provider scan across Session Processing and Campaign Record module areas for default fake/local paths: `rg -n '(@mistralai|new Mistral|MistralClient|GoogleSpeech|SpeechClient|fetch\(|https://|api\.mistral|api\.openai|process\.env\.(MISTRAL|OPENAI|GOOGLE))' src/lib/server/modules/session-processing src/lib/server/modules/campaign-record src/lib/modules/session-processing src/lib/modules/campaign-record` returned no matches.
- Passed: `npm run lint`.
- Passed: `git diff --check`.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 11 unit test files, 82 tests passed; all-files coverage 88.34% statements, 78.57% branches, 87.03% functions, 88.28% lines.
- Integration in final validation: 14 integration test files, 73 tests passed.

**Implementation Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside fake/local Session Processing runtime and wiring, Campaign Record fake default runtime composition, adjacent status expectations, and focused integration coverage for `US007-T003`.
- Core contracts, real provider adapters, queue consumers, remote response expansion, UI rendering, draft revisions, retry UI, and publication behavior remain deferred to the appropriate later tasks.
- Boundaries remained intact: Campaign Record writer access is injected through explicit SPIs and server-only wiring; Session Processing core did not import Campaign Record server repositories or UI code.
- Redaction posture is acceptable for this task: diagnostics and upload operational records were tested to avoid transcript and generated campaign-log content.
- Product-surface/browser review was not applicable because this task changed fake/local processing and server wiring only.

### US007-T004 - Expose Draft Campaign Log Through Campaign Record Reads

**Status:** Completed
**Linked User Story:** US-007
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Backend integration focus
**Additional Concerns:** access control, remote contract mapping, privacy, compatibility
**Context / Area:** `src/lib/modules/campaign-record/**`, `src/lib/modules/campaign-record/adapters/drivers/remote/**`

**Goal:**
Expose UI-safe structured draft campaign-log materials through existing member-gated Campaign Record reads.

**Scope:**
- Extend Campaign Record session material views to return structured draft campaign-log sections and draft/non-official state.
- Extend remote driver result types and mapping for draft campaign-log materials.
- Preserve member-only access for session detail and material reads.
- Ensure non-member direct links, visible-session lists, and denied remote responses do not expose campaign-log content, transcript content, prompts, provider payloads, or private references.
- Preserve existing raw audio, draft transcript, published record, upload, and processing-status response behavior.

**Non-goals:**
- Creating public campaign-log URLs or unauthenticated access paths.
- Campaign-log editing, section review controls, save commands, publication, or version history.
- UI rendering beyond response shapes consumed by later UI work.

**Dependencies:**
- `US007-T001`.
- `US007-T002`.
- `US007-T003`.

**Implementation Notes:**
- Remote functions remain driver adapters outside `$lib/server`.
- Core views and remote DTOs must not expose storage keys, provider payloads, prompts, raw transcript content, raw audio content, unauthenticated URLs, provider model IDs, token counts, or operational records.
- The existing simple campaign-log text path can be retained only as a compatibility field if needed by tests during the transition; new UI should consume structured sections.

**Validation:**
- Core and remote-driver tests proving:
  - invited table members receive structured draft campaign-log sections with all accepted MVP sections;
  - empty sections remain visible in the material view;
  - draft/non-official state is explicit and separate from latest official published record metadata;
  - non-members cannot receive campaign-log content through direct session reads;
  - session lists do not leak campaign-log content;
  - existing US-001 through US-006 read behavior remains compatible.
- Run focused Campaign Record core/remote integration tests and `npm run check:boundaries`.

**Definition of Done:**
- Member-gated Campaign Record reads expose the structured draft campaign-log material needed by the UI.
- Denied paths leak no campaign-log content, transcript content, provider payloads, prompts, or private references.
- Existing session material behavior remains compatible.

**Risks / Assumptions:**
- Later review/edit stories may add dedicated campaign-log commands and revision reads; US-007 should keep reads simple.

**Implementation Result (2026-06-13):**
- Campaign Record core read tests now exercise a structured `campaign_log.v1` draft campaign-log material with all accepted MVP sections, explicit empty `lootRewards`, source transcript reference, draft/non-official state, and generated content synthesized from sections.
- SvelteKit remote driver DTOs now explicitly expose structured draft campaign-log fields: schema version, language, source transcript reference, draft/non-official state, ordered sections, confidence/source-reference metadata, involved names, and uncertainties.
- The remote driver maps draft campaign logs through an explicit deep mapper instead of relying on a broad object spread, while keeping legacy simple campaign-log fields optional for transition compatibility.
- Member session-detail remote reads expose structured draft campaign-log material needed by the UI.
- Visible-session list responses still expose only session metadata, latest official record metadata, and processing status; they do not include transcript or campaign-log content.
- Non-member direct access remains a typed denial without loading or returning private campaign-log material.

**TDD Evidence (2026-06-13):**
- Red: after adding a typed remote-driver assertion for `campaignLog.schemaVersion`, `campaignLog.sections`, and `campaignLog.isOfficial`, `npm run check` failed with 4 errors because the remote campaign-log DTO only exposed `title`, `content`, and `updatedAt`.
- Green: after adding explicit remote structured campaign-log DTOs and mapper functions, `npm run check` passed with 0 diagnostics; focused core and remote tests passed with 1 unit file / 16 tests and 1 integration file / 7 tests.
- Refactor: the typed test was narrowed around optional legacy `sections`, the remote mapper preserved legacy simple campaign-log compatibility, and full validation passed.

**Validation Evidence (2026-06-13):**
- Passed: `npm run check` with 0 Svelte diagnostics.
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts` with 1 file and 16 tests.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 1 file and 7 tests.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/server/modules/us007-draft-campaign-log-persistence.integration.spec.ts src/lib/server/modules/us007-processing-outcome-wiring.integration.spec.ts src/lib/server/modules/us006-draft-transcript-persistence.integration.spec.ts` with 4 files and 22 tests.
- Passed: `npm run check:boundaries` with no dependency violations across 147 modules and 113 dependencies.
- Passed: `npm run lint`.
- Passed: `git diff --check`.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 11 unit test files, 82 tests passed; all-files coverage 88.34% statements, 79.24% branches, 87.03% functions, 88.28% lines.
- Integration in final validation: 14 integration test files, 73 tests passed.

**Implementation Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside Campaign Record core read tests, remote driver result types/mapping, and remote-driver integration tests for `US007-T004`.
- Boundaries remained intact: remote functions stay as driver adapters outside `$lib/server`; no SvelteKit, server-only, Drizzle, provider, UI, or route code was introduced into core.
- Security posture is acceptable for this task: member session detail exposes structured draft campaign-log material, non-member direct responses remain typed denials, and visible session lists are asserted not to contain transcript or campaign-log content.
- Existing raw audio, draft transcript, published record, upload, and processing-status response behavior remains covered by focused and full validation.
- Product-surface/browser review was not applicable because this task changed backend/core/remote read contracts only; rendering is explicitly deferred to `US007-T005`.

### US007-T005 - Build Member-Facing Draft Campaign-Log UI

**Status:** Completed
**Linked User Story:** US-007
**Acceptance Criteria Covered:** AC2, AC3
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** product-surface quality, accessibility, responsive behavior, denied states
**Context / Area:** `src/lib/components/campaign-record/**`, `src/routes/**`

**Goal:**
Render the structured draft campaign log in the session workspace for invited table members.

**Scope:**
- Render a draft campaign-log section using the US-007 story design.
- Show all accepted MVP sections in a stable order: recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- Show empty sections with explicit empty copy rather than hiding them.
- Make draft/non-official status clear and keep latest official record language separate.
- Show pending/generating and failed campaign-log-generation states without speculative generated content.
- Keep the draft transcript visible as supporting material but secondary once the campaign log exists.
- Preserve non-member unavailable behavior without campaign-log snippets.
- Ensure mobile layout renders sections in one column without horizontal scrolling or overlap.

**Non-goals:**
- Campaign-log editing, section review controls, save/revision controls, publication controls, retry controls, confidence tuning, or provider details.
- Transcript search, transcript correction, or speaker mapping.

**Dependencies:**
- `US007-T004`.
- [US-007 Design](DESIGN.md).
- Existing US-005 processing-status UI and US-006 transcript UI.

**Implementation Notes:**
- Use Svelte 5 runes and existing app-owned component patterns.
- Use shadcn-svelte primitives only through app component boundaries; do not import UI primitives into core or server infrastructure.
- Do not use nested cards for the long-form campaign-log body; keep the log readable as the primary draft material.
- Avoid fixed-width section grids on mobile.
- Keep display copy aligned with design language: `Draft campaign log`, `Draft, not official`, and generated draft material.

**Validation:**
- Component tests covering:
  - all MVP sections rendered in stable order;
  - empty section copy;
  - draft/non-official state;
  - pending/generating state;
  - failed campaign-log-generation state;
  - transcript supporting material coexistence.
- Playwright/browser validation proving:
  - a member can open a session and read a draft campaign log;
  - mobile has no horizontal scrolling or overlap in campaign-log sections;
  - non-member direct links do not expose campaign-log content.
- Run `npm run test:component`, focused E2E tests, and `npm run validate:browser`.

**Definition of Done:**
- The session workspace renders US-007 draft campaign-log states accessibly on desktop and mobile.
- Members can inspect generated sections and understand the draft is not official.
- Denied, loading, generating, failed, ready, empty-section, and draft/non-official states are validated.

**Risks / Assumptions:**
- Long campaign-log edit ergonomics are deferred to US-012 and US-013; if browser validation exposes a concrete layout problem, scope a focused UI fix rather than adding editing controls here.

**Implementation Result (2026-06-13):**
- Added an app-owned `SessionDraftCampaignLog` Svelte component for the structured draft campaign-log reading surface.
- The session workspace now renders the draft campaign log before the draft transcript, making the campaign log the primary draft memory artifact once available while keeping transcript material as support.
- The draft campaign-log UI shows `Draft campaign log`, `Draft, not official`, and `Generated draft material` language, plus generated metadata without implying publication.
- All accepted MVP sections render in stable order: recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- Explicit empty-section copy is shown for sections with no detected items, including `No loot or rewards detected in this draft.`
- Uncertainty notes render as `Needs table review` context without turning the whole surface into an error state.
- Generating and failed campaign-log states render without speculative generated content, provider details, retry controls, edit controls, save controls, or publish controls.
- E2E coverage now asserts member-visible structured campaign-log content, mobile no-horizontal-overflow and campaign-log-before-transcript order, and non-member/list redaction of campaign-log content.
- The stale US-005 browser expectation for accepted uploads was aligned with the completed fake/local flow from `US007-T003`: accepted fake/local upload processing now reaches `Ready for Review` after draft transcript and campaign-log outputs are stored.

**TDD / Pragmatic Test-First Evidence (2026-06-13):**
- Red: after adding `session-draft-campaign-log.svelte.spec.ts`, `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` failed because `session-draft-campaign-log.svelte` did not exist.
- Green: after adding the component and correcting duplicate visible label copy, the same focused command passed with 1 file and 5 tests.
- Refactor / adjacent validation: after wiring the component into the session workspace, focused component coverage for campaign log, transcript, and processing status passed with 3 files and 18 tests. Focused E2E initially failed on a stale `Transcribing` expectation; updating it to `Ready for Review` matched the completed fake/local storage flow and the focused browser suite passed with 13 tests.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` with 1 file and 5 tests after implementation.
- Passed: `npm run check` with 0 Svelte diagnostics.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts src/lib/components/campaign-record/session-processing-status.svelte.spec.ts` with 3 files and 18 tests.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` with 13 tests, covering member-visible structured campaign-log sections, mobile no horizontal overflow, campaign-log-before-transcript mobile order, and non-member/list redaction.
- Passed: `npm run check:boundaries` with no dependency violations across 149 modules and 114 dependencies.
- Passed: `npm run lint` after formatting the new UI files.
- Passed: `git diff --check`.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 11 unit test files, 82 tests passed; all-files coverage 88.34% statements, 79.24% branches, 87.03% functions, 88.28% lines.
- Integration in final validation: 14 integration test files, 73 tests passed.
- Passed: `npm run validate:browser`, including 3 component test files / 18 tests and 13 Playwright E2E tests.

**Implementation And Product-Surface Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside app-owned Campaign Record presentation components, session workspace composition, and browser/component validation for `US007-T005`.
- Svelte 5 usage is straightforward: typed props, `$derived` for computed view state, no `$effect` for ordinary derivation, and no business rules moved into UI.
- shadcn-svelte primitives remain in presentation components only; no UI imports leaked into core, server-only infrastructure, persistence, or provider areas.
- Product hierarchy matches the story design: the draft campaign log appears before the transcript, all MVP sections are visible, empty sections are explicit, uncertainty notes are review context, and the latest official record remains separate.
- Security posture is acceptable for this task: non-member direct and list paths are asserted not to expose campaign-log content or transcript content.
- Browser validation covers desktop member visibility, mobile no-overflow/order, denied state redaction, and adjacent processing-status behavior.

### US007-T006 - Add US-007 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-007
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Additional Concerns:** lifecycle docs, redaction, no-real-provider validation, review, handoff
**Context / Area:** `docs/work/M001-US-007/**`, `docs/product/milestones/M001/**`, validation scripts and evidence

**Goal:**
Complete US-007 with fresh acceptance, security, boundary, product-surface, and lifecycle evidence.

**Scope:**
- Run focused validation for the full US-007 path from draft transcript/fake campaign-log outcome through member-visible draft campaign log.
- Prove all accepted MVP sections are stored and visible.
- Prove empty sections remain explicit and the generated log is draft content, not an official published record.
- Prove non-member and unauthenticated paths do not expose campaign-log content.
- Run no-real-provider scans for default fake/local behavior.
- Run import-boundary, coverage, integration, browser, build, and full validation commands required by changed surfaces.
- Record TDD/pragmatic test-first evidence from prior tasks.
- Run implementation and product-surface review for completed work.
- Update `TASKS.md`, the US-007 User Story status, `M001.md`, and `docs/STATE.md` with final status and next action.
- Use `handoff-writer` after accepted validation and review evidence changes.

**Non-goals:**
- Implementing new production behavior.
- Adding real provider credentials, live provider tests, or production deployment changes.
- Implementing US-008 retry, US-012 section review, US-013 save revisions, US-014 stale-save handling, US-015 publication, transcript search, transcript correction, or speaker mapping behavior.

**Dependencies:**
- `US007-T005`.

**Implementation Notes:**
- This task is evidence and lifecycle completion work; TDD is not applicable unless a defect is found that requires behavior changes.
- If any acceptance path fails, route back to the owning implementation task instead of marking US-007 complete.
- Keep validation evidence concise but concrete enough for a future session to trust the result.

**Validation:**
- Focused unit/application tests for campaign-log contracts and material views.
- Focused migration/repository integration tests.
- Focused fake/local processing integration tests.
- Focused remote-driver/access tests.
- Component tests and Playwright US-007 E2E tests.
- `npm run validate`.
- `npm run validate:browser`.
- No-real-provider scan across Session Processing and Campaign Record server/runtime areas.
- Product-surface browser evidence for desktop and mobile draft campaign-log rendering.

**Definition of Done:**
- All US-007 acceptance criteria are validated with fresh evidence.
- Security/redaction and no-real-provider expectations are validated.
- Implementation and product-surface reviews pass or have accepted follow-up routing.
- Lifecycle docs identify the next story/workflow.

**Risks / Assumptions:**
- US-007 can complete with fake/local deterministic campaign-log outcomes; real Mistral adapter validation remains gated and out of default CI until provider work is explicitly scoped.

**Completion Result (2026-06-13):**
- US-007 is implemented through `US007-T001` through `US007-T006`.
- The completed path stores structured `campaign_log.v1` draft campaign logs from fake/local processing, exposes them through member-gated Campaign Record reads, renders every accepted MVP section in the session workspace, keeps empty sections explicit, labels the output as draft/non-official content, and keeps latest official records separate.
- Non-member direct session reads and non-member session listings are covered so transcript and campaign-log content remain concealed.
- Real provider validation remains out of default flow; default local acceptance uses deterministic fake/local outputs and explicit no-real-provider checks.

**TDD / Pragmatic Test-First Evidence (2026-06-13):**
- TDD is not applicable to `US007-T006` itself because this task records validation, review, and lifecycle evidence without changing production behavior.
- TDD/pragmatic test-first evidence for the behavior work is recorded in `US007-T001` through `US007-T005`.

**Acceptance And Security Evidence (2026-06-13):**
- `AC1` passed: focused unit and integration tests cover `campaign_log.v1` outcome normalization, Campaign Record draft material storage, Drizzle/fake persistence, fake/local processing storage, duplicate overwrite safety, and `ready_for_review` transition after draft transcript plus draft campaign-log storage.
- `AC2` passed: component and Playwright evidence cover the accepted MVP sections in stable order: recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- `AC3` passed: UI evidence covers `Draft campaign log`, `Draft, not official`, `Generated draft material`, explicit empty-section copy, transcript-as-supporting material, and separate latest official record rendering.
- Security/redaction passed: focused remote/access and Playwright evidence cover non-member direct denial and non-member listing exclusion without transcript text, campaign-log content, next-session hook text, processing details, or latest official metadata leakage.
- No-real-provider posture passed: runtime/server scan found no `Mistral`, `Voxtral`, `GOOGLE`, `OPENAI`, direct `fetch(`, `XMLHttpRequest`, or real-provider environment access in the relevant Session Processing, Campaign Record remote-driver, server-module, or route areas.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:unit -- src/lib/modules/session-processing/core/campaign-log-outcome.spec.ts src/lib/modules/campaign-record/core/campaign-log-material.service.spec.ts src/lib/modules/campaign-record/core/service.spec.ts` with 3 files and 25 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us007-draft-campaign-log-persistence.integration.spec.ts src/lib/server/modules/us007-processing-outcome-wiring.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 3 files and 18 tests.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts src/lib/components/campaign-record/session-processing-status.svelte.spec.ts` with 3 files and 18 tests.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` with 13 tests.
- Passed: no-real-provider scan across `src/lib/server/modules`, `src/lib/modules/session-processing`, `src/lib/modules/campaign-record/adapters/drivers/remote`, and `src/routes`.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 11 unit test files, 82 tests passed; all-files coverage 88.34% statements, 79.24% branches, 87.03% functions, 88.28% lines.
- Integration in final validation: 14 integration test files, 73 tests passed.
- Passed: `npm run validate:browser`, including 3 component test files / 18 tests and 13 Playwright E2E tests.

**Review Report (2026-06-13):**
- Review target: completed US-007 implementation, validation evidence, product surface, and lifecycle state.
- Review mode: mixed implementation, validation, product surface, security, and lifecycle drift.
- Verdict: pass.
- Findings: no blocking findings. Lifecycle drift in the milestone story/task index was found and resolved as part of `US007-T006` by marking US-007 and `US007-T002` through `US007-T006` implemented/completed.
- Traceability: `AC1`, `AC2`, and `AC3` are covered by focused core, persistence, fake/local processing, remote access, component, Playwright, no-real-provider, full validation, and browser validation evidence.
- Missing evidence: no missing required evidence for the fake/local US-007 acceptance path. Real Mistral provider execution remains intentionally gated and out of scope.
- Risks / assumptions: later retry, section review, saved revisions, stale-save rejection, and publication behavior remain scoped to later User Stories.
- Recommended next skill: `product-direction` for `US-008 - Retry a Failed Processing Step` story-level design.

**Handoff Update (2026-06-13):**
- Source event: implementation, validation, review, and lifecycle completion for `US-007`.
- Docs updated: `docs/work/M001-US-007/TASKS.md`, `docs/product/milestones/M001/user-stories/US-007-receive-a-draft-campaign-log.md`, `docs/product/milestones/M001/M001.md`, and `docs/STATE.md`.
- Current state: US-007 is implemented; no US-008 work docs exist yet.
- Validation status: Passed.
- Open questions / risks: no blocking US-007 questions; real provider validation remains explicit future/provider work.
- Next action: create story-level design for `US-008 - Retry a Failed Processing Step` before task breakdown.
- Recommended next skill: `product-direction`.
