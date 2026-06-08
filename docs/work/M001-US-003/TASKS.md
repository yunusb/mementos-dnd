# Tasks - US-003 Maintain Campaign Vocabulary Hints

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-003 - Maintain Campaign Vocabulary Hints](../../product/milestones/M001/user-stories/US-003-maintain-campaign-vocabulary-hints.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-008](../../decisions/ADR-008-adopt-cloudflare-first-sveltekit-stack-for-m001.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Invited table member can add a campaign vocabulary hint and it is saved for the campaign.
- `AC2`: Invited table member can edit or remove a saved campaign vocabulary hint and the saved hints reflect the change.
- `AC3`: Empty vocabulary hints do not block campaign use.

## Review Status

- Initial frontend foundation task added on 2026-06-08.
- `US003-T001` completed on 2026-06-08.
- `US003-T002` added on 2026-06-08 to enforce the route composition boundary before vocabulary-hints UI work.
- `US003-T002` completed on 2026-06-08.
- Full US-003 task breakdown completed on 2026-06-08.
- Task breakdown reviewed on 2026-06-08; verdict: pass.
- `US003-T003` completed on 2026-06-08.
- `US003-T004` completed on 2026-06-08.
- `US003-T005` completed on 2026-06-08.
- `US003-T006` completed on 2026-06-08.
- `US003-T007` completed on 2026-06-08.
- Recommended next step: run `task-breakdown` for `US-004`.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US003-T001 | Normalize existing Svelte UI foundations before vocabulary hints | svelte-5 | Completed | US-001, US-002 | UI characterization, browser checks, import-boundary checks |
| US003-T002 | Extract route-level presentation markup into components | sveltekit | Completed | US003-T001 | UI characterization, route markup audit, browser checks |
| US003-T003 | Define vocabulary-hints core contracts and access policy | tdd | Completed | US003-T002 | Core unit/application tests, coverage |
| US003-T004 | Add vocabulary-hints persistence adapters | Persistence adapter implementation | Completed | US003-T003 | Migration and adapter integration tests |
| US003-T005 | Expose vocabulary-hints remote functions and server wiring | sveltekit | Completed | US003-T004 | Remote adapter integration tests, boundary checks |
| US003-T006 | Build member-facing vocabulary-hints UI | sveltekit | Completed | US003-T005 | Component/browser tests, route markup audit |
| US003-T007 | Add US-003 acceptance, security, and validation evidence | Validation and security evidence | Completed | US003-T006 | Playwright acceptance, redaction, full validation |

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

## Tasks

### US003-T001 - Normalize Existing Svelte UI Foundations Before Vocabulary Hints

**Status:** Completed
**Linked User Story:** US-003
**Acceptance Criteria Covered:** Supports AC1, AC2, and AC3 by preparing reusable UI structure before vocabulary-hints controls are added.
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** accessibility, component reuse, behavior-preserving refactor, import boundaries
**Context / Area:** `src/routes/**`, `src/lib/components/campaign-record/**`, `src/lib/components/ui/**`

**Goal:**
Clean up the existing committed campaign/session frontend so new vocabulary-hints UI is built on reusable Svelte 5 product components and shadcn-svelte primitives rather than duplicated Tailwind markup.

**Scope:**
- Inspect existing Svelte pages, product components, and `$lib/components/ui/**` before editing.
- Add only the shadcn-svelte primitives needed to replace repeated standard UI patterns, such as cards, alerts/status messages, badges, labels, inputs, empty states, skeletons, or similar primitives.
- Refactor existing route pages so `+page.svelte` files stay thin and compose product components.
- Refactor repeated campaign/session presentation patterns into app-owned product components or shadcn-backed wrappers.
- Replace button-like hand-styled links, repeated cards, repeated alert/status blocks, repeated badges, and repeated form-control markup where an existing or shadcn-backed component is a better fit.
- Preserve current member/non-member, upload, rejection, guardrail, cancel, and no-leak browser behavior.
- Keep shadcn-svelte and Tailwind UI helpers in presentation code only.

**Non-goals:**
- Implement vocabulary-hints domain behavior, persistence, remote functions, or UI controls.
- Change Campaign Record, Membership and Access, or Session Processing core behavior.
- Change upload, access-control, or raw-audio privacy rules.
- Redesign the product visual identity beyond normalizing current UI primitives.
- Add broad lint rules for Tailwind usage before repeated drift proves automation is needed.

**Dependencies:**
- US-001 and US-002 implementation are complete.
- ADR-017 accepts Svelte 5, SvelteKit, Tailwind v4, and shadcn-svelte as the UI foundation.
- Updated local Svelte/shadcn skills require checking existing components and primitives before adding new `.svelte` markup.

**Implementation Notes:**
- Treat raw `<div>` with Tailwind classes as acceptable for local layout, not repeated semantic UI patterns.
- Prefer shadcn-svelte CLI for new primitives so generated code stays app-owned under `$lib/components/ui/**`.
- Product-specific behavior belongs in product components outside `$lib/components/ui/**`.
- This is a behavior-preserving cleanup. Any behavior change discovered during implementation should be split or explicitly documented.

**Validation:**
- TDD: not applicable for pure behavior-preserving UI refactor; use existing browser tests as characterization. If new component behavior is introduced, add component tests first.
- Run Svelte typecheck and lint.
- Run import-boundary checks to prove UI/shadcn imports do not leak into core or server infrastructure.
- Run focused Playwright coverage for existing campaign/session/upload journeys.
- Run `npm run validate:browser`.
- Run `npm run validate` before completion unless the implementation records a credible reason to narrow validation.

**Definition of Done:**
- Existing campaign/session/upload UI uses shadcn-svelte primitives or app-owned product components for repeated standard UI patterns.
- Route pages remain thin and do not grow repeated feature UI directly.
- Current browser acceptance/security flows still pass.
- No shadcn-svelte, Svelte component, Tailwind UI helper, or browser UI import leaks into core/application/server infrastructure.
- Implementation review records any remaining frontend cleanup debt before the next US-003 feature Task starts.

**Risks / Assumptions:**
- Installing additional shadcn-svelte primitives may require current official docs/CLI verification.
- Some markup may remain raw HTML/Tailwind when it is only local layout and not a reusable semantic pattern.
- This task intentionally delays vocabulary-hints feature UI slightly to reduce repeated UI cleanup during later stories.

**Implementation Result (2026-06-08):**
- Added shadcn-svelte primitives for `alert`, `badge`, `card`, `input`, `label`, and `skeleton`, plus the generated dependency updates required by current shadcn-svelte components.
- Added a small `PageShell` product component and refactored campaign/session route pages to use it for repeated page layout.
- Replaced repeated hand-rolled route loading/error cards, material cards, upload status alerts, official-version badges, file input, label, and button-like link markup with shadcn primitives or app-owned product components.
- Preserved heading semantics on shadcn `CardTitle` usages where browser tests rely on accessible headings.
- Kept raw Tailwind markup only for local layout and tone styling.

**TDD / Characterization Evidence:**
- TDD not applicable for the behavior-preserving UI refactor. Existing Playwright browser tests were used as characterization coverage.
- Red characterization: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` initially failed because `CardTitle` rendered non-heading elements for material/upload headings.
- Green characterization: after restoring explicit heading semantics, `npm run test:e2e -- src/routes/campaign-session.e2e.ts` passed with 8 tests.

**Validation Evidence:**
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts`.
- Passed: `npm run validate:browser` (`test:component` found no component test files, then `test:e2e` passed with 8 tests).
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, and `build`).

**Implementation Review:**
- Scope: changes stayed within frontend presentation files, generated shadcn UI primitives, and package metadata for generated dependencies; no vocabulary-hints feature behavior, core, remote, persistence, upload policy, or access policy was changed.
- Boundaries: no shadcn/Svelte/UI imports were added to core, application, server infrastructure, or adapters; `npm run check:boundaries` passed.
- Cleanup: generated `coverage/` and `test-results/` were removed after validation.

### US003-T002 - Extract Route-Level Presentation Markup Into Components

**Status:** Completed
**Linked User Story:** US-003
**Acceptance Criteria Covered:** Supports AC1, AC2, and AC3 by ensuring upcoming vocabulary-hints pages compose reusable components instead of embedding raw route markup.
**Primary Skill / Focus:** sveltekit
**Relevant Installed Skills:** svelte-5, shadcn-svelte
**Additional Concerns:** accessibility, route composition boundary, component reuse, behavior-preserving refactor
**Context / Area:** `src/routes/**`, `src/lib/components/common/**`, `src/lib/components/campaign-record/**`

**Goal:**
Make SvelteKit route files composition-only by moving remaining raw HTML plus Tailwind presentation markup from `+page.svelte` files into app-owned Svelte components backed by shadcn primitives where useful.

**Scope:**
- Audit route files for raw HTML elements with Tailwind classes.
- Extract home/workspace landing markup from `src/routes/+page.svelte` into a presentation component.
- Extract route-level campaign/session loading, unavailable, denied, and navigation state markup into reusable common or Campaign Record components.
- Keep route files responsible for `<svelte:head>`, remote/query invocation, Svelte control flow, and component composition only.
- Use shadcn primitives for cards, alerts, skeletons, buttons, badges, and similar standard UI where they fit.
- Preserve current member/non-member, upload, rejection, guardrail, cancel, and no-leak browser behavior.

**Non-goals:**
- Implement vocabulary-hints domain behavior, persistence, remote functions, or UI controls.
- Change existing campaign/session/upload behavior or copy beyond what extraction requires.
- Introduce rigid `atoms`, `molecules`, or `organisms` folders.
- Add custom lint automation for route markup in this task.

**Dependencies:**
- `US003-T001` is complete.
- The local SvelteKit/Svelte/shadcn skills now define route files as composition adapters and place raw HTML plus Tailwind in app-owned components.

**Implementation Notes:**
- Use lightweight Atomic Design responsibility layering without adopting formal folder names prematurely:
  - shadcn primitives under `$lib/components/ui/**`;
  - generic app presentation under `$lib/components/common/**` when not domain-specific;
  - Campaign Record presentation under `$lib/components/campaign-record/**`;
  - route files compose components.
- Some Svelte control flow can remain in routes when it only chooses which component to render for query states.
- If component extraction introduces meaningful state or branching, add component tests first; otherwise use existing Playwright as behavior characterization.

**Validation:**
- TDD: not applicable for pure behavior-preserving route presentation extraction; use existing browser tests as characterization. If new component behavior is introduced, add component tests first.
- Run a route markup audit command showing no raw HTML with Tailwind classes remains in `src/routes/**/*.svelte` except `<svelte:head>` and component composition.
- Run Svelte typecheck and lint.
- Run import-boundary checks.
- Run focused Playwright coverage for existing campaign/session/upload journeys.
- Run `npm run validate:browser`.
- Run `npm run validate`.

**Definition of Done:**
- `+page.svelte` route files no longer contain reusable raw HTML plus Tailwind presentation structures.
- Existing route states are rendered through app-owned common or Campaign Record components.
- shadcn/Svelte/UI imports remain presentation-only and do not leak into core/application/server infrastructure.
- Existing browser characterization tests pass.
- Implementation review records any route-markup exceptions before vocabulary-hints UI work starts.

**Risks / Assumptions:**
- Some route-level Svelte control flow is expected and acceptable.
- The extraction should stay small; if it starts designing a full component catalog, split that work.

**Implementation Result (2026-06-08):**
- Added common presentation components for the landing page, route loading state, and route message cards.
- Added a Campaign Record-specific `SessionUnavailableState` component for denied/unavailable direct session links.
- Refactored `src/routes/+page.svelte`, `src/routes/campaigns/[campaignId]/+page.svelte`, and `src/routes/campaigns/[campaignId]/sessions/[sessionId]/+page.svelte` so route files compose components and remote query states instead of owning raw HTML plus Tailwind presentation structures.
- Preserved existing campaign/session/upload copy, access-denial behavior, and browser-visible states.

**TDD / Characterization Evidence:**
- TDD not applicable for behavior-preserving route presentation extraction. No new component behavior or business branching was introduced.
- Characterization coverage used existing Playwright campaign/session/upload browser flows.
- Route markup audit passed: `rg -n "class=|<div|<section|<main|<header|<nav|<article|<aside|<p|<h[1-6]|<a|<button|<form|<label|<input|<span" src/routes -g '*.svelte'` returned no matches.

**Validation Evidence:**
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` with 8 tests.
- Passed: `npm run validate:browser` (`test:component` found no component test files, then `test:e2e` passed with 8 tests).
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, and `build`).
- Coverage in `npm run validate`: 87.78% statements/lines, 78.06% branches, 81.52% functions for the configured framework-free unit coverage target.

**Implementation Review:**
- Scope: changes stayed within route composition and app-owned presentation components; no vocabulary-hints feature behavior, core, remote, persistence, upload policy, or access policy was changed.
- Boundaries: route files now avoid raw HTML plus Tailwind presentation markup; no shadcn/Svelte/UI imports were added to core, application, server infrastructure, or adapters; `npm run check:boundaries` passed.
- TDD: explicitly not applicable because this was behavior-preserving presentation extraction with no new business behavior.
- Cleanup: generated `coverage/` and `test-results/` were removed before commit.

### US003-T003 - Define Vocabulary-Hints Core Contracts and Access Policy

**Status:** Completed
**Linked User Story:** US-003
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Relevant Installed Skills:** workflow-router, review-and-retrospective
**Additional Concerns:** hexagonal boundaries, authorization, campaign-level material access, domain terminology
**Context / Area:** `src/lib/modules/campaign-record/core/**`, `src/lib/modules/membership-and-access/core/**`, Campaign Record access SPI

**Goal:**
Expose framework-free core service API operations for listing, adding, editing, and removing campaign-level vocabulary hints, guarded by campaign membership access.

**Scope:**
- Add core-owned vocabulary-hint value objects, views, commands, queries, and results in Campaign Record.
- Add Campaign Record service API operations for:
  - listing campaign vocabulary hints;
  - adding one lightweight campaign-level vocabulary hint;
  - editing a saved campaign vocabulary hint;
  - removing a saved campaign vocabulary hint.
- Add or extend access contracts so Campaign Record can ask Membership and Access whether an authenticated person may read or maintain campaign-level vocabulary hints.
- Keep vocabulary hints campaign-level and optional; an empty saved-hints list must return a successful empty result.
- Define core SPI contracts for vocabulary-hint persistence, ID generation, clock, and redacted observability only as needed.
- Add default-deny behavior for unauthenticated or non-member access.
- Add typed result/error codes for access denial, not found, invalid/blank hint text, and successful changes.

**Non-goals:**
- Drizzle/Postgres persistence.
- SvelteKit remote functions.
- Member-facing UI.
- Feeding hints into Session Processing provider prompts.
- Full glossary management, aliases, relationships, rules references, or session-specific hints.

**Dependencies:**
- `US003-T002`.
- Existing Membership and Access campaign membership policy from US-001.
- ADR-010 and ADR-011 hexagonal architecture and import-boundary rules.

**Implementation Notes:**
- Treat vocabulary hints as lightweight text terms/names owned by Campaign Record, not as managed glossary entries.
- Prefer a small core-owned view such as hint id, campaign id, text, created/updated metadata, and ordering metadata if needed.
- Reject blank or whitespace-only hint text, while allowing zero saved hints for a campaign.
- Do not add SvelteKit, Drizzle, shadcn, server-only, or provider imports to core.
- Cross-context access must go through the Membership and Access service API or explicit target-context contract, not direct membership persistence queries.

**Validation:**
- TDD required:
  - red test for member adding a hint;
  - red test for member editing and removing a hint;
  - red test for empty campaign hints returning an empty list;
  - red tests for non-member/unauthenticated denial;
  - red tests for blank hint rejection and missing hint update/remove behavior.
- Run focused core tests, then `npm run test:coverage`.
- Run `npm run check:boundaries`.

**Definition of Done:**
- Campaign Record core exposes service API operations for US-003 vocabulary hints.
- Membership access is enforced through core ports/contracts with default-deny behavior.
- Core tests prove AC1, AC2, AC3, denial behavior, and invalid input handling without SvelteKit or persistence adapters.
- No framework, database, server-only, provider, or UI imports leak into core modules.
- Implementation review, handoff/state update, commit, and cleanup happen before the next Task starts.

**Risks / Assumptions:**
- Extending Membership and Access from session-material reads to campaign-level hint maintenance may require a small service API addition; if that reveals a broader permission model decision, route to `architecture-direction` before implementing.
- Hint text length, ordering, and duplicate handling are not yet product-significant; keep the first implementation conservative and avoid glossary-level rules.

**Implementation Result (2026-06-08):**
- Added Campaign Record vocabulary-hints value objects, entity/view types, list/add/edit/remove command and query/result contracts, service API operations, and vocabulary-hint repository and ID SPIs.
- Implemented Campaign Record core behavior for successful empty lists, add/edit/remove mutations, member access checks, default-deny behavior when vocabulary-hints access is not wired, blank-text rejection, and not-found edit/remove outcomes.
- Added Membership and Access campaign-scoped material authorization for `vocabulary_hints` with `read` and `maintain` actions.
- Updated the server-side Campaign Record access adapter so vocabulary-hints authorization goes through the Membership and Access service API instead of direct membership persistence.
- Kept persistence, remote functions, and UI out of scope for this task.

**TDD Evidence:**
- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/vocabulary-hints.service.spec.ts` initially failed with 6 failing tests because `campaignVocabularyHintId` was not implemented.
- Red: `npm run test:unit -- src/lib/modules/membership-and-access/core/service.spec.ts` initially failed during suite collection because `campaignScopedMaterialTypes` was not implemented.
- Green: `npm run test:unit -- src/lib/modules/campaign-record/core/vocabulary-hints.service.spec.ts` passed with 6 tests.
- Green: `npm run test:unit -- src/lib/modules/membership-and-access/core/service.spec.ts` passed with 13 tests.
- Refactor/review: removed an unnecessary single-hint read query from the core query surface and made `nextCampaignVocabularyHintId` a required ID-port method so typecheck catches missing vocabulary-hints wiring.

**Validation Evidence:**
- Passed: `npm run check` with 0 errors and 0 warnings.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with 106 modules and 67 dependencies checked.
- Passed: `npm run test:coverage` with 5 unit files, 50 tests, 87.65% statements/lines, 75.89% branches, and 81.51% functions.
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, and `build`).

**Implementation Review:**
- Scope: changes stayed within Campaign Record core contracts/service behavior, Membership and Access core authorization policy, existing server access-adapter translation, and existing fake/test ID-provider wiring. Persistence, remote functions, and UI remain for later tasks.
- Boundaries: core code still imports no SvelteKit, Drizzle, server-only modules, provider SDKs, shadcn/Svelte UI, or browser code; `npm run check:boundaries` passed.
- Access behavior: vocabulary-hints operations authorize through a Campaign Record access SPI and the server adapter delegates to the Membership and Access service API for campaign-scoped `vocabulary_hints` decisions.
- Cleanup: generated validation artifacts must be removed before commit.

### US003-T004 - Add Vocabulary-Hints Persistence Adapters

**Status:** Completed
**Linked User Story:** US-003
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Persistence adapter implementation
**Additional Concerns:** Drizzle schema, migration validation, fake/local adapters, transactional consistency
**Context / Area:** `src/lib/server/modules/campaign-record/infra/**`, `src/lib/server/modules/**.integration.spec.ts`

**Goal:**
Persist Campaign Record vocabulary hints through explicit Campaign Record-owned Postgres tables and deterministic fake adapters.

**Scope:**
- Add a Campaign Record-owned vocabulary-hints table to the Drizzle schema and migration path.
- Implement a server-only Drizzle repository that satisfies the Campaign Record vocabulary-hints SPI.
- Implement or extend fake/local vocabulary-hints adapters for deterministic local tests and browser flows.
- Persist add, edit, remove, list, created/updated metadata, and stable hint IDs.
- Keep persistence adapter mapping explicit between database rows and core-owned domain/view types.
- Add migration and adapter integration tests for empty list, add, edit, remove, not-found, campaign scoping, and ordering.

**Non-goals:**
- Remote functions or UI.
- Session Processing prompt integration.
- Backfill or production rollout beyond local migration validation.
- Broad database redesign or glossary tables.

**Dependencies:**
- `US003-T003`.
- Existing Campaign Record Drizzle schema and migration conventions.

**Implementation Notes:**
- Table ownership should be explicit, for example a `campaign_record_*` table name.
- Prefer preserving insertion order or deterministic created-time ordering for UI display.
- Do not persist transcript, campaign-log, prompt, or provider content in vocabulary-hint operational records.
- Use PGlite/current integration-test approach already present in the repo unless local Postgres infrastructure has been added.

**Validation:**
- TDD/pragmatic adapter-first validation:
  - red migration/integration test for missing vocabulary-hints table or repository;
  - green tests for create/list/update/delete behavior;
  - campaign scoping and not-found handling;
  - empty campaign returns an empty list;
  - fake adapter contract matches Drizzle behavior for core service compatibility.
- Run focused integration tests, `npm run check:boundaries`, and `npm run validate` before completion.

**Definition of Done:**
- Vocabulary hints are durably persisted and mapped through server-only adapters.
- Fake/local adapters allow deterministic default tests and browser flows without external providers.
- Migration checks prove the table shape can be applied locally.
- Core remains independent of Drizzle, database rows, and `$lib/server/**`.
- Implementation review, handoff/state update, commit, and cleanup happen before the next Task starts.

**Risks / Assumptions:**
- Duplicate hint handling is not specified; do not add uniqueness constraints unless the core task explicitly accepted them.
- Metadata should be useful enough for ordering/audit, but avoid overbuilding admin audit features for this story.

**Implementation Result (2026-06-08):**
- Added migration `0004_us003_vocabulary_hints.sql` with Campaign Record-owned `campaign_record_vocabulary_hints`.
- Added the Drizzle schema table with campaign-scoped composite primary key, campaign foreign key, non-blank text check, and campaign/created-time index.
- Added mapper functions between persistence records and core-owned `CampaignVocabularyHint`.
- Added `DrizzleCampaignVocabularyHintRepository` for list/get/save/delete behavior through the core `CampaignVocabularyHintRepository` SPI.
- Added `FakeCampaignVocabularyHintRepository` with deterministic campaign scoping and created-time ordering.
- Updated fake/local Campaign Record service wiring so default local services can persist vocabulary hints without real infrastructure.
- Added integration tests proving migration shape, empty list behavior, add/edit/remove persistence, campaign scoping, deterministic ordering, not-found behavior, and core-service compatibility for both Drizzle and fake repositories.

**TDD / Adapter-First Evidence:**
- Red: `npm run test:integration -- src/lib/server/modules/us003-vocabulary-hints-persistence.integration.spec.ts` failed because `$lib/server/modules/campaign-record/infra/fake-vocabulary-hint-repository` did not exist.
- Green: after adding migration, repositories, mappers, and fake/local wiring, `npm run test:integration -- src/lib/server/modules/us003-vocabulary-hints-persistence.integration.spec.ts` passed with 5 tests.
- Refactor/review: tightened the migration test to verify table columns, not only table existence.

**Validation Evidence:**
- Passed: focused `npm run test:integration -- src/lib/server/modules/us003-vocabulary-hints-persistence.integration.spec.ts` with 5 tests.
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, and `build`).
- `npm run validate` integration coverage: 6 files, 35 tests.
- `npm run validate` coverage: 50 unit tests; 87.65% statements/lines, 75.89% branches, and 81.51% functions.
- Import boundaries passed with 109 modules and 70 dependencies checked.

**Implementation Review:**
- Scope: changes stayed within Campaign Record persistence schema/migration, server-only repositories/mappers/fakes, local wiring, and integration tests. Remote functions, UI, and Session Processing prompt use remain for later tasks.
- Boundaries: core code was not changed and still has no Drizzle, database-row, `$lib/server/**`, provider, or UI imports; `npm run check:boundaries` passed.
- Persistence: vocabulary hints are campaign-scoped, preserve created/updated metadata, list in deterministic created-time order, and are removed by campaign/hint lookup.
- Cleanup: generated `coverage/` was removed before commit.

### US003-T005 - Expose Vocabulary-Hints Remote Functions and Server Wiring

**Status:** Completed
**Linked User Story:** US-003
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** sveltekit
**Relevant Installed Skills:** svelte-5
**Additional Concerns:** remote adapter validation, fake/local auth, error mapping, privacy, import boundaries
**Context / Area:** `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/campaign-record/wiring.ts`

**Goal:**
Expose internal SvelteKit remote functions for campaign vocabulary-hints reads and mutations as driver adapters over the Campaign Record service API.

**Scope:**
- Add remote `query` for listing campaign vocabulary hints.
- Add remote `command` or `form` functions for adding, editing, and removing vocabulary hints.
- Validate transport input at the adapter boundary and map to core-owned commands/queries.
- Extract the authenticated caller using the existing fake/local auth seam.
- Wire Campaign Record service API with fake/local and Drizzle-backed vocabulary-hints adapters through server-only composition.
- Map core results to UI-safe remote responses for success, access denied, not found, invalid input, and validation failures.
- Keep remote functions as thin driver adapters; no business rules, direct Drizzle calls, or direct membership persistence queries.

**Non-goals:**
- Public HTTP API.
- UI controls.
- WorkOS production auth integration.
- Session Processing prompt consumption.

**Dependencies:**
- `US003-T004`.

**Implementation Notes:**
- Follow the existing `session-materials.adapter.ts` / `.remote.ts` split: testable handler factory plus thin SvelteKit remote exports.
- Remote responses must not expose private transcript, raw audio, campaign-log content, provider prompts, storage keys, or stable unauthenticated URLs.
- Use `query` for reads and `command`/`form` for mutations according to SvelteKit fit.

**Validation:**
- Remote adapter integration tests:
  - invalid transport input rejected before core call;
  - member can list empty hints;
  - member can add, edit, and remove hints;
  - non-member/unauthenticated caller receives UI-safe denial;
  - missing hint edit/remove maps to UI-safe not-found;
  - blank hint maps to UI-safe invalid input;
  - no private campaign materials leak in remote responses.
- Run `npm run check`, `npm run check:boundaries`, focused integration tests, and `npm run validate`.

**Definition of Done:**
- UI has stable internal remote reads/mutations for US-003.
- Core owns vocabulary-hints behavior and access decisions; remote functions only translate.
- Server-only wiring composes concrete adapters without leaking into browser or core modules.
- Implementation review, handoff/state update, commit, and cleanup happen before the next Task starts.

**Risks / Assumptions:**
- If remote `form` ergonomics fit the add/edit/remove UI better than `command`, choose it in implementation while keeping validation and core mapping equivalent.

**Implementation Result (2026-06-08):**
- Added a testable `vocabulary-hints.adapter.ts` remote driver that validates transport input, extracts the authenticated caller, calls Campaign Record core service API operations, and maps typed core results to UI-safe remote responses.
- Added `vocabulary-hints.remote.ts` with SvelteKit remote `query` for listing and remote `command` functions for add, edit, and remove mutations.
- Added a Drizzle-backed Campaign Record server composition factory so vocabulary-hints remote handlers can run through server-only Drizzle repositories when a database is provided.
- Kept business rules in core and persistence in driven adapters; the remote driver only translates input/output and caller context.

**TDD / Adapter-First Evidence:**
- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/vocabulary-hints.integration.spec.ts` failed because `./vocabulary-hints.adapter` did not exist.
- Green: after adding the adapter, remote exports, and Drizzle-backed wiring factory, the focused integration test passed with 7 tests.

**Validation Evidence:**
- Passed: focused `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/vocabulary-hints.integration.spec.ts` with 7 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with 112 modules and 76 dependencies checked.
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, and `build`).
- `npm run validate` integration coverage: 7 files, 42 tests.
- `npm run validate` coverage: 50 unit tests; 87.65% statements/lines, 75.89% branches, and 81.51% functions.

**Implementation Review:**
- Scope: changes stayed within SvelteKit remote driver adapters, server-only Campaign Record wiring, and integration tests. UI controls and Session Processing prompt consumption remain for later tasks.
- Boundaries: core code was not changed and remote functions remain driver adapters outside `$lib/server`; server-only Drizzle composition stays under `$lib/server/**`; `npm run check:boundaries` passed.
- Error mapping: invalid transport input is rejected before caller extraction; access denial, blank hint text, and missing hint edit/remove map to UI-safe codes.
- Privacy: remote responses exclude raw audio storage keys, URLs, transcript content, campaign-log content, provider prompts, and unrelated campaign material payloads.
- Cleanup: generated `coverage/` was removed before commit.

### US003-T006 - Build Member-Facing Vocabulary-Hints UI

**Status:** Completed
**Linked User Story:** US-003
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** sveltekit
**Relevant Installed Skills:** svelte-5, shadcn-svelte
**Additional Concerns:** accessibility, route composition boundary, component reuse, browser characterization
**Context / Area:** `src/routes/campaigns/[campaignId]/**`, `src/lib/components/campaign-record/**`, `src/lib/components/ui/**`

**Goal:**
Provide a minimal invited-table-member UI for viewing, adding, editing, and removing campaign-level vocabulary hints.

**Scope:**
- Add a Campaign Record presentation component for vocabulary hints, backed by shadcn-svelte primitives and existing app-owned component patterns.
- Compose the vocabulary-hints component from the campaign page or another minimal campaign-scoped route that fits the existing navigation.
- Use the US-003 remote functions for list/add/edit/remove flows.
- Show the empty state without blocking campaign/session use.
- Show accessible form labels, validation/error messages, loading states, and save/remove controls.
- Preserve the route composition boundary: route files wire remote state and compose product components; non-trivial HTML plus Tailwind lives under `$lib/components/**`.
- Ensure non-members cannot see or mutate vocabulary hints.

**Non-goals:**
- Rich glossary management.
- Aliases, categories, relationships, DnD rules references, or session-specific hints.
- Drag-and-drop reordering.
- Session Processing prompt consumption or processing-start snapshot behavior.

**Dependencies:**
- `US003-T005`.
- `US003-T001` and `US003-T002` frontend boundary cleanup.

**Implementation Notes:**
- Check existing campaign-record components and shadcn primitives before adding new UI primitives.
- Use button/link semantics correctly: buttons for add/edit/remove actions, links only for navigation.
- Keep client-side validation as UX help only; core/remote functions must enforce blank/invalid input and access.
- If component branching becomes meaningful, add component tests first; otherwise use Playwright acceptance as characterization.

**Validation:**
- Component or browser tests for:
  - empty hints state;
  - add hint flow;
  - edit hint flow;
  - remove hint flow;
  - validation/error state for blank hint;
  - denied/non-member visibility or mutation behavior.
- Route markup audit showing route files do not contain raw HTML plus Tailwind presentation structures.
- Run `npm run check`, `npm run lint`, `npm run check:boundaries`, focused Playwright tests, `npm run validate:browser`, and `npm run validate`.

**Definition of Done:**
- Invited table members can maintain campaign vocabulary hints through the app UI.
- Campaigns with no vocabulary hints still remain usable.
- UI imports stay in presentation layers only and do not leak into core/server infrastructure.
- Existing campaign/session/upload journeys still pass.
- Implementation review, handoff/state update, commit, and cleanup happen before the next Task starts.

**Risks / Assumptions:**
- A compact panel on the campaign page is likely sufficient for M001; a dedicated route can be introduced only if the UI becomes too dense.

**Implementation Result (2026-06-08):**
- Added `CampaignVocabularyHints`, a shadcn-backed Campaign Record product component for listing the empty state, adding hints, editing hints, removing hints, and showing accessible feedback/error states.
- Added `CampaignOverview` so the campaign route remains composition-only while combining the existing session list with the vocabulary-hints panel.
- Used the US-003 remote query/commands from the presentation layer and refreshed the vocabulary-hints query after successful mutations.
- Kept non-member behavior UI-safe: denied callers see `Vocabulary hints unavailable` and receive no add/edit/remove controls.

**TDD / Browser-First Evidence:**
- Red: `npm run test:e2e` passed the existing 8 US-001/US-002 browser tests, then failed the 3 new US-003 browser tests because the vocabulary-hints panel did not exist.
- Green: after adding the product component and campaign route composition, `npm run test:e2e` passed 11 tests, including the US-003 add/edit/remove, blank-validation, and non-member-denial paths.
- Refactor: selector ambiguity from the labelled card container was corrected by targeting the `textbox` role in browser tests; no product behavior changed.

**Validation Evidence:**
- Passed: `npm run check`.
- Passed: `npm run test:e2e` with 11 browser tests.
- Passed: `npm run validate:browser` (`test:component` found no component specs; `test:e2e` passed 11 tests).
- Passed: route markup audit with `rg -n "class=|<div|<section|<form|<ul|<li|<button|<input" src/routes`; only the root favicon `<link>` was reported.
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, and `build`).
- `npm run validate` boundary coverage: 114 modules and 76 dependencies checked.
- `npm run validate` integration coverage: 7 files, 42 tests.
- `npm run validate` coverage: 50 unit tests; 87.65% statements/lines, 75.89% branches, and 81.51% functions.

**Implementation Review:**
- Scope: changes stayed within the member-facing campaign page composition, Campaign Record presentation components, and Playwright coverage. No core, persistence, remote-driver, or processing behavior was changed.
- UI layering: shadcn-svelte primitives remain under `$lib/components/ui/**`; product behavior lives under `$lib/components/campaign-record/**`; route files compose components without raw presentation markup.
- Accessibility: add/edit controls use labelled textboxes, buttons use action semantics, blank submissions report through an alert, and non-member denial exposes no mutation controls.
- Privacy/security: no raw audio, transcript, campaign-log, provider, storage-key, or URL content is introduced in vocabulary-hints responses or UI.
- Cleanup: generated `coverage/` and `test-results/` were removed before commit.

### US003-T007 - Add US-003 Acceptance, Security, and Validation Evidence

**Status:** Completed
**Linked User Story:** US-003
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Relevant Installed Skills:** review-and-retrospective
**Additional Concerns:** Playwright E2E, access denial, redaction, migration checks, import boundaries, route markup audit
**Context / Area:** Tests, docs, validation scripts, Campaign Record vocabulary-hints workflow

**Goal:**
Prove US-003 end to end and preserve completion evidence before moving to the next product story.

**Scope:**
- Add or complete Playwright acceptance coverage for invited-member add/edit/remove flows and empty-state campaign usability.
- Add security coverage proving non-members cannot list, add, edit, or remove campaign vocabulary hints.
- Add remote/adapter checks proving denied responses and observability do not expose raw audio, transcript content, campaign-log content, prompts, provider responses, storage keys, or stable unauthenticated URLs.
- Run migration checks where schema changed.
- Run typecheck, lint, import-boundary checks, unit/application tests, coverage, integration tests, component/UI checks where relevant, Playwright E2E tests, and build.
- Run the route markup audit introduced by `US003-T002`.
- Produce a focused implementation review and lifecycle handoff before the story is considered complete.

**Non-goals:**
- Real WorkOS, Cloudflare, Mistral, PostHog, or provider calls.
- Session Processing prompt usage of vocabulary hints.
- Processing snapshot/retry-start vocabulary-hints policy.
- Product decisions beyond US-003 acceptance criteria.

**Dependencies:**
- `US003-T003`.
- `US003-T004`.
- `US003-T005`.
- `US003-T006`.

**Implementation Notes:**
- Keep default validation local/fake and deterministic.
- If a validation gap reveals missing product or architecture scope, record it and route to the appropriate lifecycle skill rather than expanding the implementation silently.
- Review should confirm no raw route markup drift, no UI/core import leakage, no access-policy bypass, and no uncommitted generated artifacts.

**Validation:**
- Full local validation gates from ADR-014:
  - `npm run check`;
  - `npm run lint`;
  - `npm run check:boundaries`;
  - `npm run test:coverage`;
  - `npm run test:integration`;
  - `npm run validate:browser`;
  - `npm run validate`.
- Focused Playwright acceptance/security tests for US-003.
- Migration checks for vocabulary-hints schema.
- Route markup audit for `src/routes/**/*.svelte`.

**Definition of Done:**
- All US-003 acceptance criteria have fresh automated evidence.
- Access control and no-leakage rules are validated for vocabulary hints.
- Core/application coverage remains above the configured threshold.
- Lifecycle docs record validation evidence, review outcome, and the next product action.
- Implementation review, handoff/state update, commit, and cleanup happen before the next Task starts.

**Risks / Assumptions:**
- This task should not become a catch-all for missing feature work; if acceptance fails because earlier tasks are incomplete, route back to that implementation task.

**Implementation Result (2026-06-08):**
- Added focused remote-adapter security assertions proving non-members cannot list, add, edit, or remove campaign vocabulary hints through direct remote handlers.
- Strengthened denied-response redaction checks so vocabulary-hints denial payloads do not include raw audio, transcript content, campaign-log content, published-record material identifiers, private storage references, URLs, or seeded private material text.
- Confirmed Playwright coverage already proves invited-member empty/add/edit/remove flows, blank-input feedback, and non-member UI denial.
- Confirmed vocabulary-hints access denial does not currently emit a dedicated observability event; observability redaction is therefore not applicable for US-003 beyond existing response/no-leak checks and US-001 access-denial operational-record coverage.

**TDD / Validation Evidence (2026-06-08):**
- TDD not applicable: this task added validation/security evidence and documentation only; no new product behavior or core/application behavior was implemented.
- Passed: focused `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/vocabulary-hints.integration.spec.ts` with 8 tests.
- Passed: `npm run db:migrate:check` with 4 tests.
- Passed: `npm run validate:browser` (`test:component` found no component specs; `test:e2e` passed 11 tests).
- Passed: route markup audit with `rg -n "class=|<div|<section|<form|<ul|<li|<button|<input" src/routes`; only the root favicon `<link>` was reported.
- Passed: UI import leakage audit with `rg -n "\\$lib/components/(ui|campaign-record|common)" src/lib/modules src/lib/server`; no matches.
- Passed: server/core leakage audit with `rg -n "\\$lib/server|Drizzle|Prisma|@sveltejs/kit|\\$app/server|\\$app/environment" src/lib/modules/*/core src/lib/components`; no matches.
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, and `build`).
- `npm run validate` boundary coverage: 114 modules and 76 dependencies checked.
- `npm run validate` integration coverage: 7 files, 43 tests.
- `npm run validate` coverage: 50 unit tests; 87.65% statements/lines, 75.89% branches, and 81.51% functions.

**Implementation / Validation Review:**
- Verdict: Pass.
- Traceability is complete for US-003 AC1 through core, persistence, remote, and browser evidence for adding campaign vocabulary hints.
- Traceability is complete for US-003 AC2 through core, persistence, remote, and browser evidence for editing/removing saved campaign vocabulary hints.
- Traceability is complete for US-003 AC3 through core and browser evidence that empty vocabulary hints leave the campaign usable.
- Security/privacy: non-members are denied in UI and direct remote list/add/edit/remove paths; denied responses conceal resources and do not include private campaign material, provider, storage, URL, or seeded private content.
- Boundaries: route files remain composition-only, shadcn UI stays in presentation components, core remains framework/server/provider free, and import-boundary validation passed.
- Cleanup: generated `coverage/` and `test-results/` were removed before commit.

## Deferred Work

- Feeding vocabulary hints into Session Processing prompts or provider-request snapshots remains deferred until the processing story that consumes hints.
- Snapshot timing for processing use of hints remains a non-blocking open question in `docs/STATE.md`.

## Critical Path

1. US003-T001 and US003-T002 prepared the Svelte route/component structure for vocabulary hints.
2. US003-T003 defined Campaign Record vocabulary-hints core contracts and access policy.
3. US003-T004 persisted vocabulary hints through fake/local and Drizzle adapters.
4. US003-T005 exposed vocabulary-hints remote driver adapters.
5. US003-T006 added member-facing vocabulary-hints UI.
6. US003-T007 proved US-003 with acceptance, security, redaction, route, boundary, migration, browser, coverage, integration, and build evidence.

## Recommended Next Step

US-003 is complete. Run `task-breakdown` for `US-004`, which consumes saved vocabulary hints during Session Processing.
