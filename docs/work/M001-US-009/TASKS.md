# Tasks - US-009 Search the Draft Transcript

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-009 - Search the Draft Transcript](../../product/milestones/M001/user-stories/US-009-search-the-draft-transcript.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-009 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Given a draft transcript exists, when an invited table member opens it, then the transcript is visible as draft supporting material.
- `AC2`: Given transcript text contains a searched term, when an invited table member searches the transcript, then matching transcript segments are shown or navigable.
- `AC3`: Given transcript text does not contain a searched term, when an invited table member searches the transcript, then the absence of matching content is visible.

## Review Status

- Task breakdown drafted on 2026-06-13.
- Task breakdown reviewed on 2026-06-13.
- Verdict: pass.
- `US009-T001` completed on 2026-06-13.
- `US009-T001` implementation review passed on 2026-06-13.
- `US009-T002` completed on 2026-06-13.
- `US009-T002` implementation review passed on 2026-06-13 after a segmentless-transcript regression was added and fixed.
- `US009-T003` completed on 2026-06-13.
- `US009-T003` implementation review passed on 2026-06-13.
- `US009-T004` completed on 2026-06-13.
- `US009-T004` implementation and product-surface review passed on 2026-06-13.
- `US009-T005` completed on 2026-06-13.
- `US009-T005` validation, security/privacy, implementation, product-surface, and lifecycle review passed on 2026-06-13.
- Recommended next step: start `US010` product direction and story-level design.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US009-T001 | Define Campaign Record transcript search contracts | tdd | Completed | US-006, DESIGN.md | Campaign Record core tests |
| US009-T002 | Add transcript search persistence adapters | Database implementation focus | Completed | US009-T001 | Drizzle/fake repository integration tests |
| US009-T003 | Expose transcript search through SvelteKit remote query | sveltekit | Completed | US009-T001, US009-T002 | Remote-driver and access-control integration tests |
| US009-T004 | Build member-facing transcript search UI | svelte-5 | Completed | US009-T003, DESIGN.md | Component and browser validation |
| US009-T005 | Add US-009 acceptance, security, and validation evidence | Validation and security evidence | Completed | US009-T004 | Focused acceptance, boundary, coverage, integration, browser, and build validation |

Unless explicitly marked not applicable, implementation task validation should include `npm run test:coverage` through the default `npm run validate` path when framework-free core/application code changes.

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

## Task Breakdown Review (2026-06-13)

**Verdict:** Pass.

**Scope reviewed:** US-009 story design readiness, acceptance-criteria traceability, bounded-context ownership, task sequencing, validation expectations, search scope, and privacy/redaction posture.

**Findings:** No blocking findings.

**Traceability:**
- `AC1` is covered by the existing US-006 transcript read path and the US-009 UI/final validation tasks proving the transcript remains visible as draft supporting material.
- `AC2` is covered by Campaign Record transcript search contracts, database-backed/fake search adapters, remote query exposure, member-facing search UI, and final browser/acceptance validation.
- `AC3` is covered by core no-match results, persistence/remote no-match mapping, member-facing no-match state, and final acceptance validation.

**Boundary review:**
- Campaign Record owns transcript search because it owns product-accessible draft transcript materials.
- Membership and Access remains the source of campaign material authorization decisions.
- Session Processing is not changed by US-009 because search operates over already-produced Campaign Record transcript materials.
- Real providers, processing orchestration, transcript editing, speaker mapping, campaign-log editing, saved revisions, stale-save handling, publication, deletion, admin/cost controls, and campaign-wide search remain deferred.

**Validation review:**
- TDD is required for `US009-T001` because it changes framework-free Campaign Record application behavior and authorization/input rules.
- Persistence and fake/local parity validation is represented in `US009-T002`.
- Access-controlled remote query validation is represented in `US009-T003`.
- Product-surface, accessibility, mobile, blank-query, multiple-match, no-match, and denied-state validation is represented in `US009-T004`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US009-T005`.

**Residual risks / assumptions:**
- M001 starts with case-insensitive substring search over existing draft transcript segments. Accent-insensitive matching, ranking, full-text indexes, and search performance tuning remain deferred unless realistic validation exposes a concrete need.
- The implementation is expected to add deterministic seeded transcript fixtures for match and no-match browser validation if existing fixtures are insufficient.

## Tasks

### US009-T001 - Define Campaign Record Transcript Search Contracts

**Status:** Completed
**Linked User Story:** US-009
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** authorization, input validation, search result shape, privacy, redaction
**Context / Area:** `src/lib/modules/campaign-record/core/**`

**Goal:**
Add framework-free Campaign Record query contracts for searching the draft transcript of one campaign session.

**Scope:**
- Add core-owned query/result/view types for transcript search.
- Authorize search through existing campaign/session membership rules before looking up transcript content.
- Validate a nonblank search term and return a UI-safe invalid-input result for blank or whitespace-only terms.
- Return ordered matching transcript segment results with enough segment context for navigation or display.
- Return an explicit zero-match result when the term is not found.
- Preserve speaker-label state in result context without requiring speaker mapping.
- Keep search scoped to the current session's draft transcript.
- Keep transcript content and searched terms out of operational records and diagnostic result data unless returned to an authorized member as search results.

**Non-goals:**
- Persistence implementation.
- Remote-function transport.
- UI controls.
- Campaign-wide search, official-record search, raw-audio search, fuzzy search, advanced filters, transcript editing, speaker mapping, saved revisions, publication, deletion, provider diagnostics, or admin controls.

**Dependencies:**
- Completed US-006 structured draft transcript material contracts.
- US-009 story design.
- Existing Campaign Record access-gated session reads and Membership and Access policy.

**Implementation Notes:**
- Use a simple, predictable M001 search contract: case-insensitive substring search over draft transcript segment text. Accent/diacritic normalization, punctuation-aware tokenization, ranking, snippets, and full-text search tuning remain deferred unless implementation discovers they are required for correctness.
- Core should depend on a Campaign Record-owned transcript search reader SPI rather than Drizzle, server wiring, or browser APIs.
- Denied and not-found outcomes must not reveal whether a transcript exists, how many segments it has, or whether a term would match.

**Validation:**
- TDD core/application tests for:
  - member search returning matching ordered segments;
  - member search returning an explicit no-match result;
  - blank or whitespace-only query returning invalid input without calling private transcript lookup;
  - non-member access denial without transcript lookup or match detail;
  - missing session or missing transcript producing UI-safe not-found/unavailable outcomes;
  - placeholder and unavailable speaker-label states remaining valid result context;
  - search staying scoped to one session.
- Run focused Campaign Record core tests and `npm run test:coverage` after framework-free core changes.

**Definition of Done:**
- Campaign Record exposes a framework-free transcript search query through its service API.
- Core result types are UI-safe and protect denied/not-found paths.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser code.

**Risks / Assumptions:**
- Case-insensitive substring search is sufficient for M001 acceptance. If accent-insensitive search or ranked full-text behavior becomes a product requirement, route back to product-direction or architecture-direction before expanding scope.

**Implementation Result (2026-06-13):**
- Added a framework-free `searchDraftTranscript` Campaign Record service query with core-owned query, result, view, and SPI contracts.
- Search validates and trims the submitted term, returning a typed `invalid_search_term` result for blank or whitespace-only input before looking up transcript content.
- Search authorizes `draft_transcript` material read access through Membership and Access before calling the transcript search reader.
- Authorized search returns UI-safe match results with normalized term, match count, language, speaker-label state, ordered segment indexes, segment text, offsets, and optional speaker labels.
- Authorized no-match search returns a successful result with `matchCount: 0` and an empty match list.
- Missing session and missing draft transcript map to UI-safe `not_found` and `draft_transcript_unavailable` outcomes.
- Denied search returns the existing concealed access-denied result without calling the private transcript search reader or echoing searched terms, match counts, transcript text, or speaker labels.
- Added a null-object empty transcript search reader so unwired Campaign Record service APIs fail safely.
- Updated one remote integration test double to satisfy the expanded `CampaignRecordServiceApi` shape; no remote search behavior was implemented in this task.

**TDD Evidence (2026-06-13):**
- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/transcript-search.service.spec.ts` failed with 6 failing tests because `service.searchDraftTranscript` did not exist.
- Green: the same focused command passed with 1 file and 6 tests after adding the Campaign Record search query contracts, result/view types, search reader SPI, service orchestration, and default empty search reader.
- Refactor/cleanup: `npm run check` initially failed because an existing remote integration fake `CampaignRecordServiceApi` lacked the new method. Adding a throwing test-double stub restored typecheck. Prettier then formatted `service.ts` and the new focused spec.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/transcript-search.service.spec.ts` with 1 file and 6 tests.
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts src/lib/modules/campaign-record/core/transcript-material.service.spec.ts src/lib/modules/campaign-record/core/retry-processing.service.spec.ts src/lib/modules/campaign-record/core/transcript-search.service.spec.ts` with 4 files and 34 tests.
- Passed: `npm run check`.
- Passed: `npm run lint` after formatting touched files.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:coverage` with 13 unit test files and 101 tests; all-files coverage 88.62% statements, 79.18% branches, 86.83% functions, 88.57% lines.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Integration in final validation: 16 integration test files and 86 tests passed.
- Build in final validation passed with the Cloudflare adapter.

**Implementation Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside Campaign Record framework-free query/result/view/SPI/service contracts plus focused core tests for `US009-T001`.
- The only non-core code change is a throwing `searchDraftTranscript` stub in an existing remote integration test double, required by the expanded `CampaignRecordServiceApi` shape.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser code.
- Denied and unavailable outcomes avoid transcript text, speaker labels, match counts, raw-audio details, provider payloads, prompts, private URLs, and searched-term echoes.
- Persistence adapter implementation, SvelteKit remote search exposure, and member-facing UI remain correctly deferred to `US009-T002`, `US009-T003`, and `US009-T004`.

### US009-T002 - Add Transcript Search Persistence Adapters

**Status:** Completed
**Linked User Story:** US-009
**Acceptance Criteria Covered:** AC2, AC3
**Primary Skill / Focus:** Database implementation focus
**Additional Concerns:** persistence correctness, query scoping, fake/local parity, no migration unless needed
**Context / Area:** `src/lib/server/modules/campaign-record/**`, relevant integration tests

**Goal:**
Implement Campaign Record transcript search readers for Drizzle/Postgres-backed and fake/local transcript storage.

**Scope:**
- Implement the Campaign Record transcript search reader SPI using existing structured draft transcript segment storage.
- Search only segments for the requested campaign and session.
- Preserve deterministic ordering by segment index.
- Return match metadata needed by the core/UI contract without returning private storage keys or provider payloads.
- Add fake/local repository support with parity for matching, no-match, placeholder-label, and missing-label fixtures.
- Keep the first implementation database-backed through existing transcript segment rows; add no new migration unless implementation proves one is required.

**Non-goals:**
- New transcript storage model.
- Full-text index, trigram extension, search ranking, campaign-wide indexing, or materialized search documents.
- Remote transport or UI.
- Logging searched terms or transcript text to operational records.

**Dependencies:**
- `US009-T001`.
- Existing US-006 draft transcript tables, fake repository, and mapper behavior.

**Implementation Notes:**
- Prefer a straightforward Postgres-compatible search over existing segment text, such as case-insensitive substring matching.
- If search needs a helper for escaping wildcard characters, implement it inside the persistence adapter or a server-only utility, not in product core.
- Keep Drizzle/PGlite imports in server infrastructure and integration tests only.

**Validation:**
- Integration tests proving:
  - Drizzle search returns ordered matching segments for a member-authorized query path;
  - Drizzle search returns an explicit zero-match result;
  - search is scoped to the requested campaign/session and cannot return adjacent campaign/session segments;
  - placeholder and missing speaker labels map correctly in search results;
  - fake/local search behavior matches Drizzle behavior for the planned cases;
  - no migration is required, or any required migration applies cleanly if implementation discovers one is needed.
- Run `npm run test:integration` focused on Campaign Record transcript search persistence and `npm run check:boundaries`.

**Definition of Done:**
- Server-only Campaign Record infrastructure can satisfy the core transcript search reader contract.
- Fake/local and Drizzle-backed behavior are deterministic and aligned for member-facing validation.
- Transcript text remains campaign material only, not operational log data.

**Risks / Assumptions:**
- Sequential scan over session transcript segments is acceptable for M001. If performance becomes a demonstrated issue with realistic long-session fixtures, create a follow-up architecture/task decision for indexing rather than silently expanding this task.

**Implementation Result (2026-06-13):**
- Implemented `DraftTranscriptSearchReader` on the server-only Drizzle Campaign Record session-material repository.
- Implemented matching fake/local repository behavior for deterministic local and remote-driver tests.
- Drizzle search uses existing `campaign_record_draft_transcripts` and `campaign_record_draft_transcript_segments` storage; no migration was needed.
- Search is scoped by campaign id and session id, performs case-insensitive substring matching over segment text, escapes SQL `LIKE` wildcard characters, and orders matches by `segment_index`.
- Search returns transcript language, updated timestamp, speaker-label state, segment indexes, text, offsets, and optional speaker labels without private storage keys, provider payloads, prompts, raw-audio content, or operational logging.
- Missing sessions return `session_not_found`; sessions without a structured draft transcript or without segment rows return `draft_transcript_unavailable`; structured transcripts with no matching segments return `found` with an empty match list.

**Pragmatic Test-First Evidence (2026-06-13):**
- Red: `npm run test:integration -- src/lib/server/modules/us009-transcript-search-persistence.integration.spec.ts` failed with 8 failing tests because Drizzle and fake repositories did not yet expose `searchDraftTranscript`.
- Green: the same focused command passed with 1 integration file and 8 tests after adding Drizzle and fake reader implementations.
- Review-driven regression: implementation review identified that a Drizzle draft transcript row with zero segment rows would incorrectly return `found`; added segmentless-transcript coverage for both adapters and fixed Drizzle to return `draft_transcript_unavailable`.
- Final focused green: `npm run test:integration -- src/lib/server/modules/us009-transcript-search-persistence.integration.spec.ts` passed with 1 integration file and 10 tests.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:integration -- src/lib/server/modules/us009-transcript-search-persistence.integration.spec.ts` with 1 integration file and 10 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 13 unit test files and 101 tests passed; all-files coverage 88.62% statements, 79.18% branches, 86.83% functions, 88.57% lines.
- Integration in final validation: 17 integration test files and 96 tests passed.
- Build in final validation passed with the Cloudflare adapter.

**Implementation Review (2026-06-13):**
- Verdict: pass after the segmentless-transcript regression fix.
- Scope stayed inside Campaign Record persistence adapters and focused integration tests for `US009-T002`.
- Server-only infrastructure owns Drizzle/PGlite behavior; Campaign Record core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser code.
- Fake/local behavior matches Drizzle for ordered matches, no matches, campaign/session scoping, placeholder labels, unavailable speaker-label state, missing sessions, missing draft transcripts, and segmentless structured transcript rows.
- No product-surface review was needed because this task changed backend persistence behavior only.

### US009-T003 - Expose Transcript Search Through SvelteKit Remote Query

**Status:** Completed
**Linked User Story:** US-009
**Acceptance Criteria Covered:** AC2, AC3
**Primary Skill / Focus:** sveltekit
**Additional Concerns:** transport validation, access control, UI-safe mapping, server-only wiring, redaction
**Context / Area:** `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/campaign-record/wiring.ts`

**Goal:**
Expose transcript search to the session page through a SvelteKit remote query driver that delegates authorization and search policy to Campaign Record core.

**Scope:**
- Add a remote query or extend the existing session-materials remote driver for searching a session draft transcript.
- Validate transport input before caller extraction and core invocation.
- Extract the fake/local authenticated caller through the existing seam.
- Call Campaign Record service API through server-only wiring.
- Map core success, no-match, invalid-input, access-denied, not-found, and unavailable outcomes to UI-safe remote results.
- Ensure denied responses do not expose transcript text, speaker labels, match counts, query results, private raw-audio details, provider details, prompts, or private URLs.

**Non-goals:**
- UI rendering.
- Persistence query implementation beyond wiring the adapter from `US009-T002`.
- New auth provider behavior.
- Logging raw search terms, transcript text, or result snippets.

**Dependencies:**
- `US009-T001`.
- `US009-T002`.
- Existing fake/local auth and Campaign Record remote-driver conventions.

**Implementation Notes:**
- Keep remote functions under `$lib/modules/campaign-record/adapters/drivers/remote/*.remote.ts`.
- Remote adapter code may import server-only wiring from `$lib/server/modules/campaign-record/wiring.ts`; core must not.
- Reuse existing remote mapping patterns from session material, upload, vocabulary, and retry drivers.

**Validation:**
- Remote-driver integration tests proving:
  - member search with matches returns UI-safe match results;
  - member search with no matches returns explicit no-match result;
  - invalid blank query is rejected before private lookup;
  - non-member direct search is denied without match detail;
  - not-found/unavailable paths are UI-safe;
  - remote responses do not contain raw-audio storage keys, provider payloads, prompts, private URLs, or unrelated campaign material.
- Run focused remote integration tests and `npm run check:boundaries`.

**Definition of Done:**
- Session UI can call a remote transcript search query.
- Transport validation, caller extraction, access control, and UI-safe result mapping are covered by tests.
- Remote driver respects the hexagonal import boundary.

**Risks / Assumptions:**
- Existing fake/local auth and session page data-loading patterns are sufficient. If search requires a different client/server interaction model, route to architecture-direction before implementing it.

**Implementation Result (2026-06-13):**
- Extended the Campaign Record session-materials remote driver with a `searchDraftTranscript` SvelteKit `query`.
- Added remote result types for transcript search success, ordered match results, explicit no-match responses, invalid input, access denial, missing session, and unavailable draft transcript.
- The adapter validates campaign id, session id, and nonblank search term before extracting the caller.
- The adapter extracts the fake/local caller through the existing auth seam, delegates authorization and search behavior to Campaign Record core, and maps core results to UI-safe transport codes.
- Server-only fake/local and Drizzle Campaign Record service factories now wire `draftTranscriptSearch` to the existing session-material repository adapters.
- Remote responses avoid raw-audio storage keys, provider payloads, prompts, private URLs, and unrelated campaign material; denied responses also avoid searched-term echoes, transcript text, speaker labels, and match counts.

**Pragmatic Test-First Evidence (2026-06-13):**
- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` failed with 6 failing tests because `searchDraftTranscript` was not yet exported from the remote wrapper and the remote handlers did not expose the method.
- Green: the same focused command passed with 1 integration file and 12 tests after adding the remote query, handler mapping, redaction assertions, and server-only search SPI wiring.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 1 integration file and 12 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 13 unit test files and 101 tests passed; all-files coverage 88.62% statements, 79.18% branches, 86.83% functions, 88.57% lines.
- Integration in final validation: 17 integration test files and 101 tests passed.
- Build in final validation passed with the Cloudflare adapter.

**Implementation Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside the Campaign Record remote driver, SvelteKit remote wrapper, focused remote integration tests, and server-only wiring needed to satisfy the Campaign Record core search SPI.
- Remote functions remain driver adapters: they validate transport input, extract caller context, call Campaign Record service APIs, and map typed core results.
- The adapter does not import Drizzle, Cloudflare bindings, provider SDKs, or concrete persistence adapters.
- Core remains free of SvelteKit, `$app/*`, request events, server-only wiring, database clients, provider SDKs, route code, UI imports, and browser code.
- Product-surface review remains deferred to `US009-T004` because this task exposes transport behavior only.

### US009-T004 - Build Member-Facing Transcript Search UI

**Status:** Completed
**Linked User Story:** US-009
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** shadcn-svelte
**Additional Concerns:** accessibility, mobile behavior, product hierarchy, privacy, no-horizontal-overflow
**Context / Area:** session workspace route and app-owned Campaign Record presentation components

**Goal:**
Add transcript-local search controls and result states to the draft transcript supporting-material surface.

**Scope:**
- Keep the existing draft transcript visible as supporting material.
- Add a transcript-scoped search input, submit behavior, clear behavior, result status, and no-match state.
- Show or navigate to matching transcript segments using the remote search result.
- Support multiple matches with clear count/position or compact result navigation.
- Handle blank or whitespace-only query with accessible validation feedback.
- Preserve named, placeholder, and unavailable speaker-label transcript states.
- Preserve the draft campaign log as the primary memory artifact when present.
- Keep search usable when campaign-log generation is still active and a transcript exists.
- Keep non-member/unavailable states free of search controls, transcript text, speaker labels, match counts, and query results.

**Non-goals:**
- Transcript editing, speaker mapping, campaign-log editing, saved revisions, stale-save handling, publication, deletion, campaign-wide search, official-record search, raw-audio search, advanced filters, provider diagnostics, admin controls, or sticky global search.

**Dependencies:**
- `US009-T003`.
- US-009 story design.
- Existing US-006 transcript UI and US-007/US-008A hierarchy.

**Implementation Notes:**
- Use Svelte 5 patterns and existing app-owned presentation components.
- Use shadcn-svelte primitives only inside UI/presentation layers when they fit existing conventions.
- Result feedback should be announced through text/status and not rely on color alone.
- Avoid fixed-width result tables or side panels that create mobile horizontal overflow.

**Validation:**
- Component tests for:
  - initial transcript search affordance;
  - query with matches and multiple-match navigation/status;
  - query with no matches;
  - blank query validation;
  - clear search returning to normal transcript reading;
  - placeholder/unavailable speaker-label result rendering where practical.
- Browser validation for:
  - member can search a seeded draft transcript and reach matching segments;
  - no-match state is visible;
  - campaign-log primacy is preserved when both materials exist;
  - mobile no-horizontal-overflow and reachable search controls;
  - non-member direct link does not expose search or transcript content.

**Definition of Done:**
- Invited table members can search the draft transcript from the session workspace.
- Matching transcript segments are shown or navigable.
- No-match, blank-query, loading/pending, and denied states are explicit and accessible.
- Campaign-log-first hierarchy and supporting transcript treatment are preserved.

**Risks / Assumptions:**
- Long transcript rendering remains acceptable with existing transcript segmentation. If UI performance degrades with realistic fixtures, add a focused follow-up task instead of introducing virtualization or pagination silently.

**Implementation Result (2026-06-13):**
- Extended the app-owned draft transcript presentation component with transcript-local search controls, pending feedback, blank-query validation, clear behavior, result status, no-match status, active match highlighting, and compact previous/next navigation for multiple matches.
- Wired the session workspace to pass campaign id, session id, and the `searchDraftTranscript` remote query into the transcript component while keeping the route/session component focused on composition.
- Preserved the existing draft transcript as supporting material and kept the draft campaign log above it as the primary memory artifact.
- Search controls render only when an authorized session view includes a structured draft transcript with segments and the remote search function is available.
- Matching search results preserve named, placeholder, and unavailable speaker-label states, and the UI does not rely on color alone for result, no-match, blank-query, or pending feedback.
- Added a pending-state guard so keyboard re-submit cannot start a second transcript search while the first search is still in flight.

**Pragmatic Test-First Evidence (2026-06-13):**
- Red: `npm run test:component -- src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts` failed with missing search-control, match, no-match, blank-query, loading, and speaker-label search-state expectations before the UI existed.
- Green: the focused component tests passed after adding the search UI, result navigation, blank-query handling, clear behavior, loading state, and unavailable speaker-label rendering.
- Refactor/cleanup: a pending-state guard was added after review of keyboard behavior; the component test now verifies Enter during an in-flight search does not start a duplicate remote query.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts src/lib/components/campaign-record/session-materials.svelte.spec.ts` with 2 component files and 15 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` with 16 Playwright tests covering the member match/no-match transcript search path, mobile search reachability/no-horizontal-overflow, campaign-log primacy, and non-member concealment.

**Implementation and Product-Surface Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside app-owned Campaign Record presentation components and the focused route browser test for `US009-T004`.
- Svelte 5 local state uses runes for search term, pending state, feedback, result, and active match; core authorization/search policy remains in Campaign Record core and remote adapters.
- shadcn-svelte primitives are used only in UI/presentation layers for form, alert, button, badge, card, input, and label affordances.
- Route/session composition passes UI-safe remote search behavior into the product component without importing server-only modules, persistence adapters, provider SDKs, raw-audio storage details, or domain infrastructure.
- Product-surface states are covered for initial affordance, match navigation, no-match, blank-query error, clear, loading/pending, unavailable speaker-label context, mobile reachability, and non-member denial.
- No raw audio content, transcript content, speaker labels, match counts, or query results are exposed on denied direct-session paths.

### US009-T005 - Add US-009 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-009
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Additional Concerns:** acceptance traceability, privacy, no-real-provider validation, boundaries, coverage, browser validation, handoff
**Context / Area:** `docs/work/M001-US-009/TASKS.md`, validation scripts, focused test suites, lifecycle docs

**Goal:**
Record final US-009 acceptance, security/privacy, validation, review, and lifecycle evidence before moving to the next User Story or implementation task.

**Scope:**
- Prove `AC1`: member sees the draft transcript as supporting material.
- Prove `AC2`: member search with matching text shows or navigates to matching transcript segments.
- Prove `AC3`: member search with no matching text shows explicit absence.
- Prove blank-query behavior, multiple-match behavior, mobile behavior, and campaign-log primacy.
- Prove non-member direct paths and discovery/listing paths do not expose transcript text, speaker labels, search controls, match counts, query results, private URLs, provider details, prompts, or raw-audio details.
- Prove no real provider calls are introduced by US-009 default validation.
- Record import-boundary, coverage, integration, browser, build, review, handoff, and lifecycle evidence.

**Non-goals:**
- New feature implementation beyond fixes required to complete validation.
- Real-provider search or processing validation.
- Performance benchmarking beyond any focused checks needed for the implemented surface.

**Dependencies:**
- `US009-T004`.
- All preceding US-009 tasks.

**Implementation Notes:**
- Treat this as the story-level completion gate, not a catch-all feature task.
- If validation exposes missing behavior, route the fix to the owning prior task area and record the evidence here after it passes.
- Complete implementation review, handoff/state update, commit, and context cleanup before advancing to US-010.

**Validation:**
- Focused unit/application tests for Campaign Record transcript search behavior.
- Focused integration tests for persistence and remote-driver behavior.
- Component tests for transcript search UI states.
- Playwright E2E/browser checks for member match/no-match flows, mobile no-horizontal-overflow, and non-member concealment.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, `npm run build`, and full `npm run validate`.
- `npm run validate:browser` when browser validation is relevant to the changed UI.

**Definition of Done:**
- All US-009 acceptance criteria have fresh automated evidence.
- Security/privacy and no-real-provider expectations are recorded.
- Task implementation and product-surface review pass or follow-ups are recorded.
- `docs/STATE.md` and this task doc reflect completion status and next action.
- No required dev servers, watch processes, or temporary task artifacts remain undocumented.

**Risks / Assumptions:**
- Full browser validation may need deterministic seeded transcript fixtures with match and no-match terms. If existing fixtures are insufficient, implementation should add focused fake/local fixtures without expanding product scope.

**Implementation Result (2026-06-13):**
- Completed US-009 evidence and lifecycle closure without new production behavior changes in this task.
- Verified acceptance coverage across Campaign Record transcript search core contracts, Drizzle/fake persistence readers, SvelteKit remote query mapping, member-facing transcript search UI, and non-member denial paths.
- Marked `US-009` implemented in the User Story and milestone index.
- Updated canonical lifecycle state so the next work is `US-010 - Correct Draft Transcript Text`.

**TDD / Test-First Evidence (2026-06-13):**
- Not applicable for `US009-T005`; this task recorded validation, review, and lifecycle evidence only.
- TDD/pragmatic test-first evidence for behavior and UI implementation lives in `US009-T001` through `US009-T004`.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/transcript-search.service.spec.ts` with 1 file and 6 tests, covering member search, no-match, blank-query validation, non-member denial, unavailable transcript, speaker-label states, and session scoping.
- Passed: `npm run test:integration -- src/lib/server/modules/us009-transcript-search-persistence.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 2 files and 22 tests, covering Drizzle/fake search parity and remote query/access mapping.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts src/lib/components/campaign-record/session-materials.svelte.spec.ts` with 2 files and 15 tests, covering search affordance, match navigation, no-match, blank-query, clear, pending, duplicate-submit guard, and unavailable speaker-label rendering.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` with 16 Playwright tests, including member transcript search match/no-match, mobile search reachability/no-horizontal-overflow, campaign-log primacy, and non-member concealment.
- Passed: no-real-provider/privacy added-line scan, `git diff 1ae4959..HEAD -- src | rg -n "^\\+.*(Mistral|Voxtral|Google|Speech-to-Text|WorkOS|PostHog|R2|Queues|fetch\\(|apiKey|Authorization|storageKey|privateUrl|prompt)"`; returned only permitted redaction assertions for `storageKey`/`prompt` and authorization test type names, with no provider SDKs, direct provider calls, credentials, prompts, private URLs, or raw-audio URLs introduced.
- Passed: `npm run validate`, including typecheck, lint, import boundaries, unit coverage, all integration tests, and production build. Coverage summary: 88.62% statements, 79.18% branches, 86.83% functions, 88.57% lines. Integration summary: 17 files and 101 tests passed. Build completed with the Cloudflare adapter.
- Passed: `npm run validate:browser`, including all component-browser tests with 5 files and 36 tests plus all Playwright tests with 16 tests.

**Acceptance Evidence (2026-06-13):**
- `AC1`: Covered by the existing structured draft transcript read path plus component and Playwright evidence that a member sees the draft transcript as supporting material in the session workspace.
- `AC2`: Covered by Campaign Record core search tests, Drizzle/fake persistence tests, remote query tests, component match/navigation tests, and Playwright member search for a seeded transcript term with a visible match.
- `AC3`: Covered by Campaign Record core no-match tests, Drizzle/fake no-match tests, remote query no-match mapping, component no-match state, and Playwright member search for a term absent from the seeded transcript.

**Security / Privacy Evidence (2026-06-13):**
- Non-member remote search paths are denied without searched-term echoes, transcript text, speaker labels, match counts, query results, raw-audio storage keys, provider payloads, prompts, private URLs, or unrelated campaign material.
- Non-member direct session and listing Playwright paths do not expose transcript text, speaker labels, search controls, query results, match counts, processing details, retry controls, upload controls, raw-audio private details, or latest official metadata for private sessions.
- Search controls are rendered only for authorized session views with available structured draft transcript segments.
- Transcript text and searched terms remain campaign material returned only to authorized members; no US-009 code writes them to operational logs.
- Default validation remains fake/local and introduces no real provider calls.

**Final Review (2026-06-13):**
- Verdict: pass.
- Review mode: mixed implementation, validation, product surface, security/redaction, and lifecycle drift.
- Findings: no blocking findings.
- Traceability is complete from `US-009` acceptance criteria through core, persistence, remote, UI, component, Playwright, coverage, integration, build, and browser validation evidence.
- Boundary posture passed: Campaign Record owns transcript search over product-accessible draft transcript materials, Membership and Access remains the source of campaign material authorization, Session Processing is unchanged, core remains framework-free, remote functions stay at driver boundaries, and shadcn/Svelte UI primitives stay in presentation components.
- Product-surface posture passed: the draft campaign log remains primary when present, transcript search stays a compact supporting-material tool, match/no-match/blank/pending/clear/multiple-match states are explicit, mobile has no horizontal overflow in the tested route, and denied states conceal transcript/search detail.
- Missing evidence: none blocking for M001. Real-provider validation, accent-insensitive matching, ranking, full-text indexing, campaign-wide search, transcript correction, speaker mapping, and search performance benchmarking remain out of US-009 scope.
- Runtime cleanup passed: a process scan after validation found no leftover `vite dev`, `wrangler dev`, Playwright, Vitest, `npm run test`, or `npm run validate` processes beyond the scan command itself.

**Handoff Update (2026-06-13):**
- Source event: `US009-T005` validation and lifecycle closure.
- Docs updated: `docs/work/M001-US-009/TASKS.md`, `docs/product/milestones/M001/user-stories/US-009-search-the-draft-transcript.md`, `docs/product/milestones/M001/M001.md`, and `docs/STATE.md`.
- Current state: US-009 is implemented; US-010 is the next active User Story and needs product-direction/story-design work before task breakdown.
- Validation status: Passed.
- Open questions / risks: exact matching remains case-insensitive substring matching for M001; accent-insensitive matching, ranking, full-text indexes, campaign-wide search, and transcript correction behavior are later scoped work.
- Next action: create `docs/work/M001-US-010/DESIGN.md` with `product-direction`, then review and break down implementation/validation tasks.
- Recommended next skill: `product-direction`.
