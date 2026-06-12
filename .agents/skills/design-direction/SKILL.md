---
name: design-direction
description: Define or update product-level design direction after product discovery and before architecture direction, milestone planning, story design, or frontend task breakdown. Use for look and feel, UX principles, information architecture direction, state design, responsive behavior, accessibility expectations, product-surface vision, DESIGN_DIRECTION.md, and per-story DESIGN.md docs. Keep high-level design direction implementation-agnostic; do not specify UI libraries except Tailwind CSS token compatibility when needed.
---

# Design Direction

Define the product experience before technical architecture and task planning. Design direction is the living product-surface vision: how the app should feel, behave, communicate state, and support users.

Use this skill after product discovery has enough product intent, and before architecture direction or task breakdown depends on user-facing surfaces.

## Non-goals

- Do not write production code.
- Do not create Milestones, User Stories, technical Tasks, schemas, routes, components, or ADRs.
- Do not choose UI component libraries, frontend frameworks, persistence, providers, hosting, or file structure. Route those to `architecture-direction` or implementation skills.
- Do not put implementation-specific libraries in high-level design direction. `Tailwind CSS` may be referenced only for styling-token compatibility.
- Do not replace `product-discovery`; unclear actors, outcomes, domain language, or product value must go back there.

## First Actions

1. Read `AGENTS.md` and `docs/STATE.md`.
2. Inspect only relevant product context: `docs/HANDOFF.md`, `docs/WORKFLOW_STATE.md`, `docs/CONTEXT_MAP.md`, `docs/MILESTONES.md`, `docs/product/**`, `docs/contexts/**`, and current direction docs.
3. Decide the mode:
   - global direction: create or update `docs/DESIGN_DIRECTION.md`;
   - story design: create or update `docs/work/<milestone-story>/DESIGN.md`;
   - review/update: check a design doc against current product direction.
4. Load only the reference file needed for that mode.

## Reference Map

- `references/design-direction-doc-contract.md` - use for `docs/DESIGN_DIRECTION.md`.
- `references/story-design-doc-contract.md` - use for per-story `docs/work/**/DESIGN.md`.
- `references/state-matrix.md` - use when states, permissions, loading, errors, or empty surfaces matter.
- `references/wireframe-guidelines.md` - use when a story needs low-fidelity wireframes.
- `references/visual-direction-rubric.md` - use when choosing or reviewing look and feel.
- `references/design-antipatterns.md` - use when avoiding generic, incoherent, or AI-looking UI.

## Workflow

1. Reconstruct product intent in 3-5 bullets.
2. Identify the design decision level: global product direction or story-level surface design.
3. Ask one blocking question when the product experience cannot be responsibly shaped.
4. Produce or update the smallest useful design artifact.
5. Keep high-level direction stable and implementation-agnostic.
6. For UI-facing User Stories, ensure a per-story `DESIGN.md` exists before frontend task breakdown, or explicitly mark design not applicable.
7. Route next:
   - `product-discovery` if user value, actors, or domain language are unclear;
   - `architecture-direction` when product and design direction are stable enough for technical decisions;
   - `milestone-planner` when direction is stable enough to plan outcomes;
   - `task-breakdown` when story design and architecture are both ready;
   - `review` when the design artifact needs critique;
   - `handoff-writer` when accepted direction changes must be preserved.

## Output Contract

```markdown
## Design Direction

**Mode:** Global direction | Story design | Review/update
**Source intent:** <docs and accepted facts used>
**Design artifact:** <path or proposed path>
**Key direction:** <3-7 bullets>
**Open questions:** <blocking or non-blocking>
**Readiness:** Ready for architecture-direction | Ready for milestone-planner | Ready for task-breakdown | Needs discovery | Needs review
**Docs to update:** <minimal list>
**Recommended next skill:** product-discovery | architecture-direction | milestone-planner | task-breakdown | review | handoff-writer
```

