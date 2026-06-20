# Task Documentation Contracts

Use this reference only when creating or updating task-planning docs.

## Contents

- `docs/work/<milestone-or-story>/TASKS.md`
- `docs/product/milestones/M###/M###.md`
- `docs/STATE.md`
- Release evidence fields
- Documentation rules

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

| ID    | Task    | Primary Skill / Focus      | Status  | Depends On | Validation   |
| ----- | ------- | -------------------------- | ------- | ---------- | ------------ |
| T-001 | <title> | <installed skill or focus> | Planned | -          | <test/check> |

## Release Evidence Ledger

| Capability   | Story Evidence          | Release Evidence                     | Status            | Remaining Gap       | Owner Task |
| ------------ | ----------------------- | ------------------------------------ | ----------------- | ------------------- | ---------- |
| <capability> | <story behavior proven> | <real path proven/advanced/deferred> | <evidence status> | <none or named gap> | <Task ID>  |

## Validation Substitution Ledger

| Substitution                                     | Real Product Path | Owner Task / Gate                              | Blocks Completion? |
| ------------------------------------------------ | ----------------- | ---------------------------------------------- | ------------------ |
| <seeded/fake/mock/local-only/sanitized stand-in> | <real path>       | <Task, Technical Story / Enabler, or deferral> | Yes/No             |

## Tasks

### T-001 — <Task title>

**Implementation Status:** Planned | Active | Blocked | Done | Complete | Deferred
**Linked User Story:** <story>
**Acceptance Criteria Covered:** <criteria IDs>
**Primary Skill / Focus:** <installed skill or implementation focus>
**Relevant Installed Skills:** <optional; omit if none apply>
**Additional Concerns:** <optional; validation, security, observability, accessibility, operations, etc.>
**Context / Area:** <bounded context, module, package, file area>
**Release-readiness Impact:** None | Proves real path | Uses fake/local only | Tracks gap for later gate | Explicitly deferred | Summarizes evidence
**Evidence Status:** Story-proven | Release-advanced | Release-proven | Release-deferred | Not applicable
**Primary User Flow:** <actor/start/actions/terminal state/durable side effects/substitutions, or not applicable with reason>
**Story Evidence:** <behavior evidence this Task proves, or not applicable>
**Release Evidence:** <real path this Task proves/advances/defers, or not applicable>
**Remaining Release Gap:** <none, or named gap and later Task/gate>
**Release-risk Review:** <required only when the Task touches more than three major release axes>
**Real-path Evidence:** <not applicable, or environment-gated/cost-capped provider/integration/deployment evidence required>
**Fake/local-only Remainder:** <none, or what remains unproven by this Task>
**Substitution Used:** <none, or the seeded/fake/mock/local-only/sanitized stand-in>
**Real-path Owner:** <same Task, nearby Task/Technical Story, or explicit deferred gate>
**Product Surface Evidence:** <not applicable, or docs/work/<story>/evidence/ screenshot/rendered-screen evidence required with sanitization/redaction notes>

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
- <real provider/integration/deployment validation when the Task claims release-readiness, or a clear "not applicable/deferred" note>

**Definition of Done:**

- <observable completion criteria>
- <release-readiness gap closed, explicitly deferred, or still tracked with a named later gate>

**Risks / Assumptions:**

- <risk or assumption>
```

## `docs/product/milestones/M###/M###.md`

Purpose: product milestone source of truth. Add Task references, not implementation detail.

Task section:

```markdown
## Execution Tasks

| Task ID | User Story | Task         | Status  | Notes        |
| ------- | ---------- | ------------ | ------- | ------------ |
| T-001   | <story>    | <task title> | Planned | <short note> |
```

Keep this high-level. Put detailed execution notes in `docs/work/**/TASKS.md`.

Use `docs/product/milestones/M###/M###.md` as the story index and `docs/product/milestones/M###/user-stories/US-###-<slug>.md` for story and acceptance-criteria references. Do not recreate context-level User Story files.

## `docs/STATE.md`

Purpose: canonical current lifecycle state and active work pointer.

Recommended fields:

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

Recommended body sections:

```markdown
# State

## Current Focus

<current lifecycle focus and active work>

## Release-Readiness Gaps

- <gap, owner/timing or later gate, and whether it blocks next story or only release readiness>

## Next Action

<one concrete next action>

## Blockers

- <blocker or none>
```

## Documentation rules

- Do not duplicate full User Stories in Task docs; link or summarize.
- Use `references/release-evidence-contract.md` for release evidence definitions, evidence status values, release-risk axes, and final-evidence task rules.
- Use the Validation Substitution Ledger when any story or Task relies on seeded/fake/mock/local-only/sanitized evidence. Every substitution needs an owner.
- Do not invent frontend design inside Task docs. Link the per-story `DESIGN.md`, or state that design is not applicable.
- For meaningful UI work, require durable desktop/mobile screenshot or rendered-screen evidence under `docs/work/<story>/evidence/`, mapped to product/design direction; use sanitized or redacted artifacts for private material.
- Do not duplicate architecture direction; copy only constraints that directly affect Tasks.
- Mark assumptions explicitly.
- Record unresolved decisions as blockers, not hidden implementation notes.
- Keep one Task ID stable once referenced by handoff or review docs.
- Use actual installed skill names only in skill fields. If a needed specialty has no installed skill, put it in `Primary Skill / Focus` as a focus label or in `Additional Concerns`; do not invent a skill name.
