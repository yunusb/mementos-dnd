# Editorial Ledger Reference Review — 2026-07-10

## Review Report

**Review target:** Editorial Ledger visual contract and three rendered SVG reference boards.

**Review mode:** Product surface.

**Source intent:** [Design](../DESIGN.md), [Product Direction](../PRODUCT_DIRECTION.md), and [M001-US-022 Design](../work/M001-US-022/DESIGN.md).

**Verdict:** Pass with follow-ups for user review. This is not implementation or story-readiness approval.

## Evidence Reviewed

- [Campaign archive — desktop and mobile](assets/mementos-editorial-ledger-archive-2026-07-10.svg)
- [Chronicle — desktop and mobile](assets/mementos-editorial-ledger-chronicle-2026-07-10.svg)
- [Evidence, History, dark Chronicle, semantic states, and focus](assets/mementos-editorial-ledger-operations-2026-07-10.svg)

All three SVGs were rendered at their authored viewport and inspected rather than reviewed as source markup only.

## Findings

### Medium — Exact production fonts are not embedded in the reference boards

**Evidence:** The SVGs name `Newsreader` and `Public Sans`, then use local serif/sans fallbacks when those families are unavailable.

**Impact:** The references prove role separation, hierarchy, measure, and editorial tone, but small metric and texture differences remain until the real application loads the chosen font files.

**Recommendation:** The replacement UI Task must load the actual accepted families before its first rendered checkpoint and must not claim conformance using browser-default fallbacks.

**Owner:** `task-breakdown`, then frontend implementation.

### Low — Static references cannot prove interactive accessibility

**Evidence:** The operations board specifies a visible keyboard-focus treatment and all semantic states combine language with color or icon, but the SVGs have no DOM interaction, keyboard order, reduced-motion behavior, or runtime theme switching.

**Impact:** Accessibility intent is credible but not validated.

**Recommendation:** Require keyboard, focus, contrast, reduced-motion, and target-size evidence in the replacement UI Task.

**Owner:** `task-breakdown`, frontend implementation, and `playwright-e2e`.

### Low — Full terminal-state breadth remains intentionally deferred

**Evidence:** The reference package demonstrates archive, Chronicle, Evidence, History, dark treatment, processing, draft, official, conflict, failure, denied, and focus. It does not attempt the complete loading, empty, upload-validation, retry, deletion, unavailable, and authentication screenshot matrix.

**Impact:** The package is sufficient to choose visual direction, but not to establish US-022 readiness.

**Recommendation:** Preserve the complete light/dark desktop/mobile terminal-state matrix for implementation evidence and T007 rather than expanding the direction package into a duplicate test suite.

**Owner:** replacement UI Task, then `US022-T007`.

## Traceability

- `Living Campaign Chronicle` remains the product register.
- `Editorial Ledger` supplies the missing authored composition: compact running head, continuous ledger, numbered Chronicle spine, related evidence rail, and flat operational modes.
- Campaign/session identity, current state, selected mode, and one primary action are visible without a summary-card band.
- Desktop uses width for related context; mobile preserves one mode and begins the primary work in the first viewport.
- The reference package avoids faux parchment, fantasy props, card grids, nested borders, pill saturation, and repeated rounded icon tiles.
- Dark Chronicle treatment is warm charcoal against cool charcoal chrome rather than a large brown slab.

## Missing Evidence

- User approval of the rendered reference package.
- Story-design reconciliation against the accepted references.
- An accepted replacement implementation Task.
- Actual font loading, component semantics, runtime contrast, responsive behavior, and browser-flow evidence.

## Risks / Assumptions

- The reference boards intentionally use sanitized illustrative content and do not add product scope.
- T006B remains the behavior and information-architecture regression baseline, not the current visual target.
- No implementation should begin until the user accepts these references as the intended visual direction.

## Recommended Next Skill

`product-direction` after user approval to reconcile the US-022 story design, followed by `task-breakdown`.
