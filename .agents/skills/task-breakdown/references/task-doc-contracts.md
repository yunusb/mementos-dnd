# Task Documentation Contracts

Use this reference only when creating or updating task-planning docs.

## `docs/work/<milestone-or-story>/TASKS.md`

Purpose: active execution plan for accepted Tasks.

Recommended structure:

```markdown
# Tasks — <Milestone or User Story>

## Source

- Milestone: <name/link>
- User Stories: <name/link>
- Acceptance Criteria: <summary or links>
- Product Direction: <PRODUCT_DIRECTION.md, DESIGN.md when UI-facing, and story DESIGN.md link or not applicable>
- Architecture Direction: <link>
- ADRs: <links or none>

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| T-001 | <title> | <installed skill or focus> | Planned | - | <test/check> |

## Tasks

### T-001 — <Task title>

**Status:** Planned | In Progress | Blocked | Done | Deferred
**Linked User Story:** <story>
**Acceptance Criteria Covered:** <criteria IDs>
**Primary Skill / Focus:** <installed skill or implementation focus>
**Relevant Installed Skills:** <optional; omit if none apply>
**Additional Concerns:** <optional; validation, security, observability, accessibility, operations, etc.>
**Context / Area:** <bounded context, module, package, file area>

**Goal:**
<one outcome>

**Scope:**
- <in scope>

**Non-goals:**
- <out of scope>

**Dependencies:**
- <previous Tasks, decisions, docs, external inputs>

**Implementation Notes:**
- <constraints or known approach; no code dump>

**Validation:**
- <unit/domain/application/integration/UI/build/manual verification>

**Definition of Done:**
- <observable completion criteria>

**Risks / Assumptions:**
- <risk or assumption>
```

## `docs/product/milestones/M###/M###.md`

Purpose: product milestone source of truth. Add Task references, not implementation detail.

Task section:

```markdown
## Execution Tasks

| Task ID | User Story | Task | Status | Notes |
|---|---|---|---|---|
| T-001 | <story> | <task title> | Planned | <short note> |
```

Keep this high-level. Put detailed execution notes in `docs/work/**/TASKS.md`.

Use `docs/product/milestones/M###/M###.md` as the story index and `docs/product/milestones/M###/user-stories/US-###-<slug>.md` for story and acceptance-criteria references. Do not recreate context-level User Story files.

## `docs/WORKFLOW_STATE.md`

Purpose: current active work state.

Recommended fields:

```markdown
# Workflow State

## Active Work

**Milestone:** <name or none>
**User Story:** <name or none>
**Task:** <task ID/title or none>
**Stage:** Product Direction | Architecture Direction | Milestone Planning | Task Breakdown | Implementation | Review | Retrospective | Handoff
**Status:** Planned | In Progress | Blocked | Done | Deferred

## Current Next Action

<one concrete next action>

## Blockers

- <blocker or none>
```

## Documentation rules

- Do not duplicate full User Stories in Task docs; link or summarize.
- Do not invent frontend design inside Task docs. Link the per-story `DESIGN.md`, or state that design is not applicable.
- Do not duplicate architecture direction; copy only constraints that directly affect Tasks.
- Mark assumptions explicitly.
- Record unresolved decisions as blockers, not hidden implementation notes.
- Keep one Task ID stable once referenced by handoff or review docs.
- Use actual installed skill names only in skill fields. If a needed specialty has no installed skill, put it in `Primary Skill / Focus` as a focus label or in `Additional Concerns`; do not invent a skill name.
