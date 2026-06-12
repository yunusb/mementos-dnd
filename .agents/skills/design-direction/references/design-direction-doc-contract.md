# Global Design Direction Doc Contract

Use this when creating or updating `docs/DESIGN_DIRECTION.md`.

## Purpose

`docs/DESIGN_DIRECTION.md` is a living direction document for the product experience. It sits after product discovery and before architecture direction.

It answers:

- what should the product feel like;
- how should users understand where they are and what to do next;
- how should screens handle state, density, tone, and responsiveness;
- what design principles must future story design and implementation respect.

## Boundary

The global design direction must be implementation-agnostic.

Allowed:

- product personality;
- visual tone;
- layout and density principles;
- information hierarchy;
- interaction principles;
- state design principles;
- accessibility expectations;
- content tone;
- responsive behavior;
- high-level styling tokens or Tailwind CSS compatibility constraints when needed.

Forbidden:

- UI component libraries;
- frontend frameworks;
- generated component import paths;
- route file structure;
- database, provider, hosting, queue, or auth choices;
- implementation tasks.

## Suggested Structure

```markdown
# Design Direction

## Purpose
## Product Experience Thesis
## Design Principles
## Visual Direction
## Information Architecture Direction
## Interaction Direction
## State Design
## Responsive Direction
## Accessibility Baseline
## Content Tone
## Anti-Patterns
## Relationship to Other Direction Docs
## Readiness
```

## Quality Bar

- Specific enough to guide design review.
- Stable enough to survive implementation choices.
- Product-aware, not generic UI advice.
- Short enough to read before story design.
- Clear about what it does not decide.

