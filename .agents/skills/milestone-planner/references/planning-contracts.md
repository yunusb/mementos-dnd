# Milestone Planner Contracts

Use these contracts when finalizing a plan or writing planning docs.

## Milestone contract

A Milestone should include:

- ID and short name;
- primary product outcome;
- reason this Milestone matters now;
- actors and beneficiaries;
- affected bounded contexts;
- success signals or observable impact;
- in-scope behavior;
- out-of-scope behavior;
- User Stories;
- assumptions;
- planning risks;
- open questions;
- recommended next workflow.

## User Story contract

Each User Story should include:

- title;
- actor;
- capability or behavior;
- desired impact;
- affected context;
- acceptance criteria;
- relevant business rules or invariants;
- production dependencies and independent validation setup when useful;
- constraints and non-goals;
- open questions.

Default form:

```text
As a <actor>, I want <capability or behavior>, so that <desired impact>.
```

Avoid these weak story forms:

```text
As a developer, I want to create tables...
As the system, I want to call an API...
As a backend, I want to expose an endpoint...
```

Rewrite them around the real actor and product outcome.

## Output when blocked

```markdown
## Milestone Planning Question

**Current understanding:** <3-5 bullets>
**Blocking ambiguity:** <one ambiguity>
**Question:** <one question>
**Recommended answer:** <recommendation and rationale>
**Consequence if accepted:** <what this enables or excludes>
**Recommended next skill:** product-discovery | design-direction | milestone-planner
```

## Output when ready

```markdown
## Milestone Plan

**Milestone:** <name>
**Outcome:** <product outcome>
**Why now:** <reason>
**Actors:** <actors>
**Affected contexts:** <contexts>
**Success signals:** <observable signals>
**In scope:** <scope>
**Out of scope:** <non-goals>

### User Stories

1. **<story title>**
   - Story: As a <actor>, I want <capability>, so that <impact>.
   - Acceptance criteria: <criteria>
   - Rules/invariants: <rules>
   - Open questions: <questions or none>

**Planning risks:** <risks>
**Assumptions:** <assumptions>
**Docs to create/update:** <paths>
**Recommended next skill:** product-discovery | design-direction | architecture-direction | task-breakdown | handoff-writer
**Why:** <one or two sentences>
```

## Suggested document layout

`docs/MILESTONES.md`:

```markdown
# Milestones

## Current Milestone

- **ID:** M###
- **Name:** <outcome-oriented name>
- **Status:** proposed
- **Source discovery:** <links under product/milestones/M###/discovery>
- **Milestone doc:** <link>

## Index

| ID | Current name | Status | Folder | Main contexts | Notes |
|---|---|---|---|---|---|
| M### | <name> | proposed | product/milestones/M### | <contexts> | Stable folder ID; name can evolve. |
```

`docs/product/milestones/M###/M###.md`:

```markdown
# <Milestone Name>

## Outcome

## Why now

## Actors

## Affected contexts

## Success signals

## Scope

### In scope

### Out of scope

## User Stories

Use the `milestone-planner` skill's `references/user-story-template.md` for new stories. Keep the story index here and store detailed stories under [user-stories/](user-stories/).

| ID | Title | Actor | File | Status |
|---|---|---|---|---|
| US-001 | ... | ... | [US-001](user-stories/US-001-<slug>.md) | proposed |

## Assumptions

## Planning risks

## Open questions

## Recommended next workflow
```

`docs/product/milestones/M###/M###.md` contains the milestone brief and story index.
`.agents/skills/milestone-planner/references/user-story-template.md` is the story template.
`docs/product/milestones/M###/user-stories/US-###-<slug>.md` contains story details and acceptance criteria.
