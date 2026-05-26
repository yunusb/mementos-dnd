# Planning Doc Contracts

Use this reference before creating or updating Milestone/User Story docs. Keep docs concise and link to discovery/context docs instead of duplicating them.

## `docs/MILESTONES.md`

Purpose: milestone index and current planning state.

```markdown
# Milestones

## Current Milestone

- **ID:** M###
- **Name:** <outcome-oriented name>
- **Status:** discovering | proposed | accepted | in-progress | paused | completed | superseded
- **Source discovery:** <links under product/milestones/M###/discovery>
- **Milestone doc:** <link>

## Index

| ID | Current name | Status | Folder | Main contexts | Notes |
|---|---|---|---|---|---|
| M001 | ... | proposed | product/milestones/M001 | ... | Stable folder ID; name can evolve. |
```

## `docs/product/milestones/M###/MILESTONE.md`

Purpose: selected Milestone. Product discovery may create it as `discovering`; milestone planning promotes it to `proposed`.

```markdown
# <Milestone Name>

## Status

discovering | proposed | accepted | in-progress | paused | completed | superseded

## Outcome

<The user/business outcome this Milestone creates.>

## Source Understanding

- Discovery: <links>
- Context docs: <links>
- Decisions: <links>

## Actors and Impacts

- <actor>: <desired behavior change or impact>

## Scope

### In scope

- ...

### Out of scope

- ...

## Success Signals

- <observable signal, acceptance boundary, or validation clue>

## Affected Contexts

- <context>: <why affected>

## User Stories

User Stories and acceptance criteria live in [USER_STORIES.md](USER_STORIES.md).

## Planning Risks

- <risk>: <consequence or suggested next workflow>

## Recommended Next Skill

`architecture-direction` | `task-breakdown` | `handoff-writer`

Reason: <one or two sentences>
```

## `docs/product/milestones/M###/USER_STORIES.md`

Purpose: User Stories and acceptance criteria for the selected Milestone.

```markdown
# M### User Stories

## Source Milestone

- Milestone: [MILESTONE.md](MILESTONE.md)
- Discovery: [CHECKPOINT.md](discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](discovery/DECISIONS.md)

## User Stories

### US-001 — <Story Title>

**Story:** As a <actor>, I want <behavior>, so that <impact>.

**Acceptance Criteria:**
- Given ..., when ..., then ...

**Rules / Edge Cases:**
- ...

**Dependencies:**
- ...

**Non-goals:**
- ...

**Open Questions:**
- ...
```

## Quality rules

- A Milestone title should describe an outcome, not an implementation activity.
- A User Story should include actor, behavior, and impact.
- Acceptance criteria should be observable and testable.
- Assumptions and open questions must be labeled.
- Do not hide architecture decisions inside User Stories.
- Do not create implementation Tasks in milestone planning docs.
- Do not rename the stable `M###` folder when the Milestone title changes.
