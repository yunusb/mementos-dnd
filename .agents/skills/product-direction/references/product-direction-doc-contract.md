# Product Direction Doc Contract

Use this when creating or restructuring `docs/PRODUCT_DIRECTION.md`.

## Purpose

`docs/PRODUCT_DIRECTION.md` is the stable product-facing direction document. It consolidates accepted product strategy, domain posture, experience posture, UX principles, state direction, and planning implications.

It answers:

- who the product is for;
- what product outcome matters;
- what is in and out of scope;
- what language and artifacts are primary;
- how the product experience should behave;
- what must stay stable for architecture, milestone planning, story design, and task breakdown.

## Boundary

Allowed:

- product thesis and outcome;
- actors and jobs;
- product scope and non-goals;
- product modes and primary artifacts;
- domain language summary and context links;
- experience principles;
- information architecture direction;
- state, privacy, accessibility, responsive, and content direction;
- links to visual context in `docs/DESIGN.md`;
- links to detailed milestone discovery and context docs.

Forbidden:

- production code or tasks;
- route/file structure;
- component library imports;
- provider, hosting, database, auth, queue, or deployment choices;
- detailed visual token values that belong in `docs/DESIGN.md`;
- long question history that belongs in milestone discovery.

## Suggested Structure

```markdown
# Product Direction

## Purpose
## Product Thesis
## Actors And Jobs
## Product Scope
## Primary Product Artifacts
## Product Modes
## Experience Principles
## Information Architecture Direction
## State And Privacy Direction
## Responsive And Accessibility Direction
## Content Tone
## Domain And Context Links
## Visual Design Context
## Non-Goals
## Readiness
```

## Quality Bar

- Stable enough to guide architecture and planning.
- Short enough to read before product-facing work.
- Product-aware, not generic SaaS advice.
- Links to detailed history instead of duplicating it.
- Clear about what it does not decide.
