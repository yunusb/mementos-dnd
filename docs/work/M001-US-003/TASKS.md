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
- Full US-003 task breakdown is still pending.
- Recommended next step: review `US003-T001`, then implement it before adding the vocabulary-hints UI.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US003-T001 | Normalize existing Svelte UI foundations before vocabulary hints | svelte-5 | Planned | US-001, US-002 | UI characterization, browser checks, import-boundary checks |

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

## Tasks

### US003-T001 - Normalize Existing Svelte UI Foundations Before Vocabulary Hints

**Status:** Planned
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

## Deferred Task Breakdown

The remaining US-003 Tasks still need full breakdown after `US003-T001` is reviewed or implemented. Expected later areas include framework-free Campaign Record vocabulary-hints core behavior, persistence adapters, SvelteKit remote functions/server wiring, member-facing add/edit/remove UI, and final acceptance/security validation.
