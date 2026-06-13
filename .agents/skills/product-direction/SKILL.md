---
name: product-direction
description: Define or update product, domain, UX, and visual direction before architecture, milestone planning, task breakdown, or frontend implementation. Use for strategic product context, product discovery, actors, outcomes, domain language, bounded-context discovery, product-surface direction, information architecture, state design, responsive behavior, visual design context, moodboards, color and typography direction, imagegen-backed examples, PRODUCT_DIRECTION.md, DESIGN.md, and per-story DESIGN.md docs. Do not create architecture decisions, Milestones, User Stories, technical Tasks, production code, schemas, migrations, or deployment changes.
---

# Product Direction

Create shared product understanding and concrete experience direction before planning or engineering. This skill owns the product-facing context: what the product is for, who uses it, how the experience should behave, and how the visual language should be understood.

Use progressive disclosure. Load only the reference needed for the selected mode.

## Non-goals

- Do not write production code.
- Do not create Milestones, User Stories, technical Tasks, schemas, routes, components, migrations, deployment plans, or ADRs.
- Do not choose frontend frameworks, component libraries, hosting, persistence, providers, or auth mechanisms.
- Do not document guesses as accepted facts.
- Do not let `docs/STATE.md` become a product-direction document; it is the current lifecycle pointer.

## First Actions

1. Read `AGENTS.md` and `docs/STATE.md`.
2. Inspect only relevant context: `docs/STATE.md`, `docs/PRODUCT_DIRECTION.md`, `docs/DESIGN.md`, compatibility pointers `docs/HANDOFF.md` and `docs/WORKFLOW_STATE.md` only when they contain more than a pointer, `docs/MILESTONES.md`, `docs/product/**`, `docs/CONTEXT_MAP.md`, `docs/contexts/**`, and current direction docs.
3. Decide the mode:
   - strategic product context: create or update `docs/PRODUCT_DIRECTION.md`;
   - domain discovery: update discovery/context docs and product direction from stabilized facts;
   - experience direction: update product-surface behavior, IA, state, responsive, accessibility, and content direction in `docs/PRODUCT_DIRECTION.md`;
   - visual design context: create or update `docs/DESIGN.md` and optional `docs/design/assets/**` examples;
   - story design: create or update `docs/work/<milestone-story>/DESIGN.md`;
   - review/update: check product/visual/story direction against accepted facts.
4. Load only the matching reference file.

## Reference Map

- `references/strategic-product-context.md` - use for product outcomes, actors, impacts, scope, and `docs/PRODUCT_DIRECTION.md`.
- `references/domain-discovery.md` - use for DDD language, rules, event flow, bounded contexts, and milestone discovery folders.
- `references/product-direction-doc-contract.md` - use before creating or restructuring `docs/PRODUCT_DIRECTION.md`.
- `references/experience-direction.md` - use for UX posture, IA, state design, responsive behavior, accessibility, and content tone.
- `references/visual-design-doc-contract.md` - use before creating or updating `docs/DESIGN.md`.
- `references/visual-exploration-imagegen.md` - use for moodboard, palette, typography, brand/product register, and generated image examples.
- `references/story-design-doc-contract.md` - use for per-story `docs/work/**/DESIGN.md`.
- `references/state-matrix.md` - use when permissions, async work, loading, errors, empty states, or privacy matter.
- `references/wireframe-guidelines.md` - use when low-fidelity structure is needed.
- `references/design-antipatterns.md` - use when avoiding generic, incoherent, or AI-looking UI.
- `references/visual-direction-rubric.md` - use when choosing or reviewing visual direction.

## Workflow

1. Reconstruct accepted product intent in 3-5 bullets.
2. Pick one mode and one artifact; do not update every product-facing doc by default.
3. Before doing story design for the next User Story, compare `docs/STATE.md` with the active Milestone outcome/success signals and accepted architecture. If the product promise depends on a still-unplanned real integration/provider/deployment path, surface it as a release-readiness gap. Continue story design when the story is independently valid with fakes/mocks and the gap is tracked; route to `architecture-direction` or `task-breakdown` when the gap blocks the story or lacks owner/timing.
4. Ask one blocking question only when the docs cannot answer it.
5. Produce or update the smallest useful artifact from accepted facts.
6. Keep boundaries explicit:
   - `PRODUCT_DIRECTION.md` owns product, domain, UX, state, and experience direction.
   - `DESIGN.md` owns concrete visual system context.
   - story `DESIGN.md` files own story-specific surfaces and states.
   - architecture, milestone planning, task planning, implementation, review, and handoff remain separate skills.
7. Route next:
   - `architecture-direction` when product direction is stable enough for technical choices;
   - `milestone-planner` when product direction is stable enough for outcome planning;
   - `task-breakdown` when accepted stories, architecture, and relevant story design are ready;
   - `review` when direction needs critique or lifecycle drift check;
   - `handoff-writer` when accepted direction changes must be preserved.

## Output Contract

```markdown
## Product Direction

**Mode:** Strategic product context | Domain discovery | Experience direction | Visual design context | Story design | Review/update
**Source intent:** <docs and accepted facts used>
**Artifact:** <path or proposed path>
**Key direction:** <3-7 bullets>
**Open questions:** <blocking or non-blocking>
**Readiness:** Ready for architecture-direction | Ready for milestone-planner | Ready for task-breakdown | Needs more product direction | Needs review
**Docs to update:** <minimal list>
**Recommended next skill:** architecture-direction | milestone-planner | task-breakdown | review | handoff-writer
```
