# Discovery Doc Contracts

Use these templates only when creating or updating product/domain discovery docs.

## `docs/CONTEXT_MAP.md`

```markdown
# Context Map

## Purpose

<Why these contexts exist and what product area they support.>

## Contexts

| Context | Purpose | Owns | Collaborates with |
|---|---|---|---|
| <Context> | <Purpose> | <Terms, rules, events, decisions> | <Other contexts/systems> |

## Relationships

- `<Context A>` -> `<Context B>`: <relationship and information crossing the boundary>

## Open Questions

- <Question>
```

## `docs/contexts/<context>/CONTEXT.md`

```markdown
# <Context Name> Context

## Purpose

<What this bounded context is responsible for in business language.>

## Ubiquitous Language

| Term | Meaning | Not this | Notes |
|---|---|---|---|
| <Term> | <Canonical definition> | <Common confusion> | <Example/state/rule> |

## Actors

- `<Actor>`: <role in this context>

## Domain Events

- `<Past Tense Event>`: <what happened and why it matters>

## Commands / Decisions

- `<Command>`: <actor/system requests this; may produce events>

## Business Rules and Invariants

- <Rule that must always hold>

## Lifecycle / States

- `<State>`: <meaning and valid transitions>

## External Systems

- `<System>`: <what it provides or consumes>

## Open Questions

- <Question and why it matters>
```

## `docs/contexts/<context>/DECISIONS.md`

Use for stable product/domain decisions that are not technical ADRs.

```markdown
# Decisions

## <Decision title>

**Status:** proposed | accepted | superseded
**Context:** <bounded context>

### Decision

<What was decided.>

### Reasoning

<Why this fits the product/domain.>

### Consequences

- <Consequence>

### Open Questions

- <Question>
```

## `docs/product/discovery/<topic>.md`

```markdown
# <Topic> Discovery

## Current Understanding

- <Accepted understanding>

## Impact Map

**Goal:** <business/product goal>

| Actor | Desired behavior change / impact | Candidate capability |
|---|---|---|
| <Actor> | <Impact> | <Capability hypothesis> |

## EventStorming Notes

| Event | Caused by | Actor/system | Policy/rule | Hotspot |
|---|---|---|---|---|
| <Past Tense Event> | <Command/decision> | <Actor/system> | <Rule> | <Risk/question> |

## Candidate Bounded Contexts

- `<Context>`: <responsibility>

## Decisions

- <Stable product/domain decision>

## Open Questions

- <Blocking or non-blocking question>
```
