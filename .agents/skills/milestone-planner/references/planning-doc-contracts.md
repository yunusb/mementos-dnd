# Planning Doc Contracts

Use this reference before creating or updating Milestone/User Story docs. Keep docs concise and link to discovery/context docs instead of duplicating them.

## `docs/MILESTONES.md`

Purpose: milestone index and current planning state.

```markdown
# Milestones

## Current Milestone

- **Name:** <outcome-oriented name>
- **Status:** proposed | accepted | in-progress | paused | completed | superseded
- **Source discovery:** <links>
- **Milestone doc:** <link>

## Index

| ID | Name | Status | Main contexts | Notes |
|---|---|---|---|---|
| M-001 | ... | proposed | ... | ... |
```

## `docs/product/milestones/<milestone-slug>.md`

Purpose: selected Milestone and its User Stories.

```markdown
# <Milestone Name>

## Status

proposed | accepted | in-progress | paused | completed | superseded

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

## Planning Risks

- <risk>: <consequence or suggested next workflow>

## Recommended Next Skill

`architecture-direction` | `task-breakdown` | `handoff-writer`

Reason: <one or two sentences>
```

## Quality rules

- A Milestone title should describe an outcome, not an implementation activity.
- A User Story should include actor, behavior, and impact.
- Acceptance criteria should be observable and testable.
- Assumptions and open questions must be labeled.
- Do not hide architecture decisions inside User Stories.
- Do not create implementation Tasks in milestone planning docs.
