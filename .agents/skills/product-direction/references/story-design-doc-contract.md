# Story Design Doc Contract

Use this for `docs/work/<milestone-story>/DESIGN.md` when a User Story affects user-facing surfaces.

## Purpose

A story design doc translates product direction and visual context into concrete story surfaces before frontend task breakdown. It is not a technical task plan.

## Required When

Create a per-story design doc when a User Story changes:

- routes or page-level layout;
- app shell or navigation;
- forms, uploads, review flows, or editing flows;
- empty, denied, loading, unavailable, validation, or error states;
- mobile behavior;
- content hierarchy or first-screen comprehension.

For backend-only stories, explicitly record "Design not applicable" in task breakdown or state docs.

## Suggested Structure

```markdown
# <US-ID> Design

## Source

## Actor And Job

## Primary User Flow

## Surfaces

## First-Screen Contract

## State Matrix

## Low-Fidelity Wireframes

## Interaction Notes

## Responsive Notes

## Accessibility Notes

## Visual Notes

## Validation Plan

## Open Questions

## Readiness
```

For user-facing or release-relevant work, `Primary User Flow` must name the actor, start state, action sequence, terminal product state, durable side effects, and substitutions/owners. Use `Not applicable` only for backend-only stories with no user flow.

For meaningful UI work, `Validation Plan` must name durable desktop and mobile rendered evidence under `docs/work/<milestone-story>/evidence/`. Use sanitized fixtures or redacted artifacts when private campaign material is involved. Text assertions, no-overflow checks, or temporary screenshots are not enough to claim product-surface readiness.

## Library Boundary

Keep per-story design mostly library-neutral. Use words such as "primary action", "panel", "empty state", "table", "list", "inline validation", and "dialog".

Do not prescribe component imports or implementation file paths. Technical mapping belongs to `task-breakdown` and implementation skills.

## Readiness Rule

Frontend task breakdown is ready only when:

- the actor and job are clear;
- the primary user flow is explicit for user-facing or release-relevant work, or marked not applicable with reason;
- the first-screen contract is explicit;
- relevant states are listed;
- mobile behavior is considered;
- visual notes reference `docs/DESIGN.md` when relevant;
- validation expectations name durable rendered evidence for meaningful UI work;
- open UX questions are either resolved or marked non-blocking.
