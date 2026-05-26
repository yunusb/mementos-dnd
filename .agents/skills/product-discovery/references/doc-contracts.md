# Discovery Doc Contracts

Use these contracts when product discovery creates or restructures docs. Keep `SKILL.md` procedural; put templates here.

## `docs/STATE.md`

```markdown
---
stage: product-discovery
depth: D3 | D4
recommended_next_skill: product-discovery | milestone-planner | architecture-direction
discovery_ready: false
milestone_ready: false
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

## `docs/product/discovery/<topic>/CHECKPOINT.md`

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

## `docs/product/discovery/<topic>/DECISIONS.md`

```markdown
# <Topic> Decisions

## <Decision Title>

**Status:** proposed | accepted | superseded

<Decision text.>

### Reasoning

### Consequences
```

## `docs/product/discovery/<topic>/questions.jsonl`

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
