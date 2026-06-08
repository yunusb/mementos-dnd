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
- Full US-003 task breakdown is still pending.
- Recommended next step: break down the remaining vocabulary-hints Tasks for core behavior, persistence, remote functions, UI controls, and final validation.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US003-T001 | Normalize existing Svelte UI foundations before vocabulary hints | svelte-5 | Completed | US-001, US-002 | UI characterization, browser checks, import-boundary checks |
| US003-T002 | Extract route-level presentation markup into components | sveltekit | Completed | US003-T001 | UI characterization, route markup audit, browser checks |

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

## Deferred Task Breakdown

The remaining US-003 Tasks still need full breakdown. Expected later areas include framework-free Campaign Record vocabulary-hints core behavior, persistence adapters, SvelteKit remote functions/server wiring, member-facing add/edit/remove UI, and final acceptance/security validation.
