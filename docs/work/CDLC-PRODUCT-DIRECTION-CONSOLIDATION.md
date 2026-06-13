# CDLC Product Direction Consolidation

## Status

First wave completed on 2026-06-13.

## Goal

Reduce lifecycle duplication by consolidating `product-discovery` and `design-direction` into one progressive `product-direction` skill.

The product-facing workflow now uses:

- `docs/PRODUCT_DIRECTION.md` for stable product, domain, UX, state, responsive, accessibility, and content direction.
- `docs/DESIGN.md` for concrete visual design context, including moodboard, color, typography, and generated image examples.
- `docs/work/<story>/DESIGN.md` for story-specific surfaces, state matrices, wireframes, and validation plans.

## First-Wave Changes

- Created `.agents/skills/product-direction/`.
- Moved useful discovery and design guidance into mode-specific product-direction references.
- Removed obsolete `.agents/skills/product-discovery/`.
- Removed obsolete `.agents/skills/design-direction/`.
- Replaced `docs/DESIGN_DIRECTION.md` with `docs/PRODUCT_DIRECTION.md` and `docs/DESIGN.md`.
- Generated and saved one visual reference image at `docs/design/assets/mementos-product-ui-concept-2026-06-13.png`.
- Retargeted router, architecture, milestone planning, task breakdown, review, retrospective, handoff, AGENTS, and active work docs to `product-direction`.

## Verification Checklist

- [x] `product-discovery` skill directory removed.
- [x] `design-direction` skill directory removed.
- [x] `product-direction` skill exists with progressive references.
- [x] `docs/DESIGN_DIRECTION.md` removed.
- [x] `docs/PRODUCT_DIRECTION.md` exists.
- [x] `docs/DESIGN.md` exists.
- [x] Generated visual reference image exists in `docs/design/assets/`.
- [x] Stale-name sweep found no active references to `product-discovery`, `design-direction`, or `DESIGN_DIRECTION` outside this historical consolidation note.
- [x] Existing UI-facing story docs link to `PRODUCT_DIRECTION.md` and `DESIGN.md`.

## Second-Wave Plan

Run a follow-up realignment after the current implementation task boundary is safe:

1. Review all milestone and user-story docs for repeated product-direction summaries and replace long repeats with links to `PRODUCT_DIRECTION.md`.
2. Review story `DESIGN.md` files for repeated global UX/visual guidance and keep only story-specific state, surface, and validation decisions.
3. Update `docs/MILESTONES.md`, milestone overview docs, and compatibility pointers only if they contain stale current workflow wording.
4. Add a lightweight lifecycle review checklist for future skill/doc refactors.
5. Run `review` in lifecycle-drift mode against the consolidated workflow before the next large planning phase.
6. Commit the first wave before continuing `US007-T002`.

## Next Action

Run final consistency checks for this first wave, then return to `US007-T002 - Persist structured draft campaign-log materials`.
