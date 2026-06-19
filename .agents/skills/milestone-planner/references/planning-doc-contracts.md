# Planning Doc Contracts

Use this reference before creating or updating Milestone/User Story docs. Keep docs concise and link to discovery/context docs instead of duplicating them.

## Contents

- `docs/MILESTONES.md`
- `docs/product/milestones/M###/M###.md`
- `docs/product/milestones/M###/user-stories/US-###-<slug>.md`
- Quality rules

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

## `docs/product/milestones/M###/M###.md`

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

Use `references/user-story-template.md` in the `milestone-planner` skill for new stories. Store detailed acceptance criteria in individual files under `user-stories/`.

| ID | Title | Actor / Type | File | Status |
|---|---|---|---|---|
| US-001 | ... | ... | [US-001](user-stories/US-001-<slug>.md) | proposed |

## Validation Substitution Ledger

| Substitution | Real Product Path | Owner | Blocks Milestone Completion? |
|---|---|---|---|
| Seeded draft transcript | Real upload -> real transcription -> persisted transcript | TS-006A | Yes |

## Planning Risks

- <risk>: <consequence or suggested next workflow>

## Workflow Note

Current lifecycle state and next action live in `docs/STATE.md`.

At milestone-planning time, the recommended next workflow was: `product-direction` | `architecture-direction` | `task-breakdown` | `handoff-writer`.

Reason at that time: <one or two sentences>
```

## `docs/product/milestones/M###/user-stories/US-###-<slug>.md`

Purpose: one User Story with acceptance criteria and story-specific constraints.

Use `references/user-story-template.md` in the `milestone-planner` skill as the source template.

```markdown
# US-001 - <Story Title>

## Status

proposed | accepted | in-progress | completed | superseded

## Story

As a <actor>, I want <behavior>, so that <impact>.

## Acceptance Criteria

- Given ..., when ..., then ...

## Rules / Edge Cases

- ...

## Dependencies

- ...

## Non-goals

- ...

## Open Questions

- ...
```

## Quality rules

- A Milestone title should describe an outcome, not an implementation activity.
- A User Story should include actor, behavior, and impact.
- Acceptance criteria should be observable and testable.
- User Stories should pass an INVEST-style sizing check before finalization: one primary user-visible outcome, independently demonstrable where possible, small enough for short-iteration validation, and not split into technical layers.
- When stories depend on a normal production sequence, record how the story can still be validated independently with seeded or fake prerequisites where practical.
- Also record the separate release-readiness path when the Milestone requires the real production sequence to work. Seeded/fake prerequisites can prove a story's behavior, but they do not prove deployable MVP readiness for real integrations, providers, storage, auth, queues, payments, deployment, or product-surface quality.
- Every fake/seeded/mock substitution must have an owner: same story, nearby Technical Story / Enabler, or explicit deferral. Do not rely on a late catch-all integration story when the real path can be pulled forward.
- UI-facing Milestones or stories should name durable screenshot/rendered-screen evidence expectations when product-surface quality is part of acceptance.
- Each in-scope Milestone behavior should be covered by a User Story or explicitly deferred.
- Each success signal should trace to at least one acceptance criterion or be labeled as later validation.
- Each behavior promised by a User Story should be confirmed by that story's acceptance criteria.
- Keep the story index in `M###.md` and detailed stories in individual `user-stories/` files.
- Assumptions and open questions must be labeled.
- Do not hide architecture decisions inside User Stories.
- Do not create implementation Tasks in milestone planning docs.
- Do not rename the stable `M###` folder when the Milestone title changes.
