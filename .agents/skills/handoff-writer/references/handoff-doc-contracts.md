# Handoff document contracts

Use these contracts when creating or substantially updating continuity docs. Prefer existing repository conventions when they are clearer.

## Contents

- `docs/STATE.md`
- Compatibility pointers: `docs/HANDOFF.md` and `docs/WORKFLOW_STATE.md`
- `docs/product/milestones/<milestone>.md`
- `docs/contexts/<context>/CONTEXT.md`
- `docs/PRODUCT_DIRECTION.md`
- `docs/DESIGN.md`
- `docs/ARCHITECTURE_DIRECTION.md`
- `docs/work/<topic>.md`
- Conflict handling
- Status vocabulary

## `docs/STATE.md`

Purpose: canonical lifecycle state, active work, readiness flags, blockers, release-readiness gaps, next action, and recommended next skill.

Recommended structure:

```yaml
---
stage: Product Direction | Architecture Direction | Milestone Planning | Task Breakdown | Implementation | Review | Retrospective | Handoff
depth: D0 | D1 | D2 | D3 | D4
recommended_next_skill: <skill-name>
discovery_ready: true | false
design_ready: true | false
milestone_ready: true | false
architecture_ready: true | false
tasks_ready: true | false
active_milestone: M### | null
active_user_story: US-### | null
active_task: <task id> | null
active_contexts:
  - <context-slug>
last_updated: YYYY-MM-DD
---
```

Recommended body:

```markdown
# State

## Current Focus

<current lifecycle focus and active work>

## What Is Stable

- Accepted product/domain facts:
- Accepted technical decisions:
- Accepted task/implementation facts:

## Recent Changes

- <date or session marker>: <what changed and why>

## Validation Status

- Status: Passed | Failed | Not run | Manual only | Blocked | Not applicable
- Evidence:
- Known failures:

## Open Questions / Risks

- <question/risk> — owner/next workflow

## Release-Readiness Gaps

- <gap> — blocks next story | blocks only MVP/release readiness | deferred to <named gate>

## Next Action

1. <one concrete next action>
```

Rules:

- Keep it short enough to read before work begins.
- Put durable details in context, milestone, architecture, decision, or work docs; link or reference them here.
- Never bury blockers below long history.
- Keep release-readiness gaps visible until closed or explicitly deferred.

## Compatibility Pointers: `docs/HANDOFF.md` And `docs/WORKFLOW_STATE.md`

Purpose: compatibility for older lifecycle hooks. They must point to `docs/STATE.md`, not duplicate current state.

Recommended `docs/HANDOFF.md`:

```markdown
# Handoff

This file is retained as a compatibility pointer for existing lifecycle hooks.

Canonical current state lives in [STATE.md](STATE.md).
```

Recommended `docs/WORKFLOW_STATE.md`:

```markdown
# Workflow State

This file is retained as a compatibility pointer for existing lifecycle hooks.

Canonical lifecycle state lives in [STATE.md](STATE.md).
```

Rules:

- Do not add lifecycle fields, blockers, next actions, validation evidence, or release-readiness gaps here.
- If either pointer contains real current state, move it to `docs/STATE.md` or the relevant durable doc and restore the pointer.

## `docs/product/milestones/<milestone>.md`

Purpose: durable product plan.

Recommended structure:

```markdown
# Milestone: <name>

## Outcome

## Actors

## Success Signals

## User Stories

### US-001 — <title>

As a <actor>, I want <capability>, so that <outcome>.

Acceptance criteria:

- Given ..., when ..., then ...

Status: Draft | Accepted | In progress | Done | Deferred

## Scope Boundaries

## Open Product Questions

## Related Contexts

## Related Tasks
```

Rules:

- Do not mark a story Done from handoff unless validation evidence supports it.
- Do not introduce new acceptance criteria unless the source event accepted them.

## `docs/contexts/<context>/CONTEXT.md`

Purpose: DDD context knowledge.

Recommended structure:

```markdown
# <Context> Context

## Purpose

## Ubiquitous Language

| Term | Meaning | Notes |
|---|---|---|

## Core Concepts

## Domain Events

## Commands

## Policies / Rules

## Invariants

## Boundaries

## Relationships

## Open Questions
```

Rules:

- Preserve terminology conflicts explicitly.
- Do not move concepts between contexts without accepted discovery or architecture direction.
- Mark unstable language as candidate language.

## `docs/PRODUCT_DIRECTION.md`

Purpose: current product and product-surface direction.

Recommended structure:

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

## Visual Design Context

## Non-Goals

## Readiness
```

Rules:

- Keep this document implementation-agnostic.
- Do not name UI component libraries, frontend frameworks, providers, route structure, or file paths.
- Keep detailed visual-system direction in `docs/DESIGN.md`.
- Route technical choices to `architecture-direction`.

## `docs/DESIGN.md`

Purpose: concrete visual design context.

Recommended structure:

```markdown
# Design

## Purpose

## Register

## Moodboard Direction

## Color Direction

## Typography Direction

## Layout And Density

## Elevation, Texture, And Motion

## Component Vocabulary

## Generated Examples

## Do's And Don'ts

## Relationship To Product Direction

## Readiness
```

Rules:

- Do not create product scope or architecture decisions here.
- Do not specify component import paths, route structure, providers, persistence, or auth.
- Record generated image prompts and interpretation notes when image examples are used.
- Route technical choices to `architecture-direction`.

## `docs/ARCHITECTURE_DIRECTION.md`

Purpose: current architecture and technical direction before or beside ADRs.

Recommended structure:

```markdown
# Architecture Direction

## Current Direction

## Forces

## Constraints

## Accepted Decisions

## ADR Candidates

## Rejected Options

## Implications for Tasks

## Risks / Open Technical Questions
```

Rules:

- Do not turn candidate decisions into accepted direction without explicit acceptance.
- If the decision is durable and consequential, route to `architecture-direction` for an ADR.

## `docs/work/<topic>.md`

Purpose: task execution continuity.

Recommended structure:

```markdown
# Work: <topic>

## Links

- Milestone:
- User Story:
- Task:
- Contexts:

## Status

Draft | Ready | In progress | Blocked | Implemented | Reviewed | Done | Deferred

## Scope

## Changed Areas

## Validation

- Status:
- Evidence:
- Failures:

## Notes

## Remaining Work

## Next Action
```

Rules:

- Use this for implementation state and validation details.
- Do not duplicate complete Milestone/User Story docs here.

## Conflict handling

When existing docs conflict with the new source event:

```markdown
## Conflict Detected

- Existing doc says:
- New source says:
- Impact:
- Recommended next skill:
```

Route conflicts to:

- `product-direction` for terminology, actor, outcome, domain ownership, business-rule, product-surface, visual-context, or story-design conflicts;
- `milestone-planner` for Milestone/User Story/scope conflicts;
- `architecture-direction` for technical decision or boundary conflicts;
- `review` when evidence is disputed or work quality is uncertain;
- `retrospective` when a completed effort, incident, or process failure needs lessons learned.

## Status vocabulary

Prefer these statuses across docs:

- `Draft` — useful but not accepted.
- `Accepted` — approved as the current working truth.
- `Ready` — can proceed to the next workflow.
- `In progress` — currently being worked on.
- `Blocked` — cannot proceed without decision/evidence/input.
- `Implemented` — code or artifact exists, but review/validation may still be pending.
- `Validated` — required validation passed.
- `Reviewed` — review completed; findings may remain.
- `Done` — accepted, implemented, validated, and no blocking follow-up remains.
- `Deferred` — intentionally postponed.

Do not use `Done` loosely.
