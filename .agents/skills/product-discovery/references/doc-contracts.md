# Discovery Doc Contracts

Use these contracts when product discovery creates or restructures docs. Keep `SKILL.md` procedural; put templates here.

## `docs/STATE.md`

```markdown
---
stage: product-discovery | design-direction | architecture-direction | milestone-planner | task-breakdown | implementation | review | retrospective | handoff
depth: D0 | D1 | D2 | D3 | D4
recommended_next_skill: product-discovery | design-direction | architecture-direction | milestone-planner | task-breakdown | review | retrospective | handoff-writer
discovery_ready: false
milestone_ready: false
design_ready: false
architecture_ready: false
tasks_ready: false
active_contexts: []
last_updated: YYYY-MM-DD
---

# State

## Current Focus

## Stable Product Direction

## Current Consolidation Status

## Open Questions

- Blocking: ...
- Non-blocking: ...

## Next Action
```

## `docs/MILESTONES.md`

```markdown
# Milestones

## Current Milestone

- **ID:** M###
- **Name:** <tentative outcome name; may evolve>
- **Status:** discovering | proposed | accepted | in-progress | paused | completed | superseded
- **Discovery:** <links>
- **Milestone doc:** <link>

## Index

| ID | Current name | Status | Folder | Main contexts | Notes |
|---|---|---|---|---|---|
| M### | ... | discovering | product/milestones/M### | ... | Name can evolve without changing links. |
```

## `docs/product/milestones/M###/M###.md`

In product discovery, this is only a candidate shell. Milestone planning promotes it and adds planning detail.

```markdown
# <Tentative Milestone Name>

## Status

discovering

## Candidate Outcome

## Source Discovery

- Checkpoint: [CHECKPOINT.md](discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](discovery/DECISIONS.md)
- Questions: [questions.jsonl](discovery/questions.jsonl)

## Current Actors

## Known Unknowns

- Blocking: ...
- Non-blocking: ...

## Notes

- User Stories and acceptance criteria are intentionally deferred to milestone planning.
```

## `docs/product/milestones/M###/discovery/CHECKPOINT.md`

```markdown
# <Topic> Discovery Checkpoint

## Goal / Desired Impact

## Actors

## Product Shape

## Reference Happy Path

## Scenario Evidence

| Scenario | Accepted behavior | Status |
|---|---|---|

## Event Flow

| Step | Command / trigger | Event | Actor / system | Policy / rule | Hotspot |
|---|---|---|---|---|---|

## Accepted Deferrals

## Remaining Open Questions

- Blocking: ...
- Non-blocking: ...

## Recommended Next Skill

## Why
```

## `docs/product/milestones/M###/discovery/DECISIONS.md`

```markdown
# <Topic> Decisions

## <Decision Title>

**Status:** proposed | accepted | superseded

<Decision text.>

### Reasoning

### Consequences
```

## `docs/product/milestones/M###/discovery/questions.jsonl`

Append one JSON object per accepted answer:

```json
{"id":"Q001","topic":"","question":"","recommended_answer":"","user_answer":"","accepted_decision":"","blocking_status":"resolved|blocking|non_blocking","affected_docs":[]}
```

Rules:

- Keep it append-only unless fixing invalid JSON or a typo.
- Do not make it the source of truth; accepted decisions live in `DECISIONS.md`.
- Use stable IDs so later reviews can trace decisions.

## `docs/CONTEXT_MAP.md`

```markdown
# Context Map

## Purpose

## Current Contexts

| Context | Status | Purpose | Owns | Collaborates with |
|---|---|---|---|---|

## Candidate Future Contexts

| Candidate | Why it might split later | Why it stays inside current context for now |
|---|---|---|

## Candidate Split Triggers

| Candidate | Split when this evidence appears |
|---|---|

## Relationships

## Open Questions
```

## `docs/contexts/<context>/CONTEXT.md`

Use for ubiquitous language only. Do not put rules, lifecycle, or decisions here.

```markdown
# <Context> Context

## Purpose

## Ubiquitous Language

| Term | Meaning | Not this | Notes |
|---|---|---|---|

## Open Language Questions
```

## `docs/contexts/<context>/RULES.md`

```markdown
# <Context> Rules

## Actors

## Domain Events

## Commands

## Rules And Invariants

## Lifecycle / States

## External Systems

## Deferred Rules

## Open Rule Questions
```
