# Architecture Doc Contracts

Use the smallest document set that preserves decisions clearly. Keep architecture docs directional, not task lists.

## `docs/ARCHITECTURE_DIRECTION.md`

Use for system-level architecture direction.

```markdown
# Architecture Direction

## Current Direction

<short summary of the accepted direction>

## Product / Domain Forces

- <force>
- <force>

## Bounded Contexts and Ownership

| Context | Owns | Exposes | Depends on |
|---|---|---|---|
| <Context> | <Rules/data/decisions> | <contracts/events/APIs> | <contexts/systems> |

## Architectural Constraints

- <constraint that Tasks and implementation must obey>

## Integration Direction

<APIs/events/contracts/batch/manual workflows>

## Data and Consistency Direction

<ownership, transactions, concurrency, migration constraints>

## Operational Direction

<observability, deployment, rollback, reliability constraints>

## Related Decisions

- <ADR link/title>

## Open Questions

- <question>
```

## `docs/TECHNICAL_DIRECTION.md`

Use for accepted stack-level and engineering constraints.

```markdown
# Technical Direction

## Stack and Runtime

<frameworks, runtimes, package managers, deployment model>

## Coding Boundaries

<domain/application/infrastructure/UI boundaries>

## Testing Direction

<unit/integration/e2e/contract expectations>

## Security and Operations

<secrets, authorization, logging, monitoring, deployment safety>

## Tooling Standards

<lint, formatting, build, CI/CD constraints>

## Open Technical Questions

- <question and why it matters>
```

## `docs/decisions/ADR-<number>-<slug>.md`

Use for consequential decisions.

```markdown
# ADR-<number>: <Decision Title>

**Status:** proposed | accepted | superseded
**Date:** <YYYY-MM-DD>
**Related Milestone/User Stories:** <links or names>
**Affected Contexts:** <contexts/systems>

## Context

<product/domain/technical forces that make the decision necessary>

## Decision

<the chosen direction>

## Alternatives Considered

- <option>: <trade-off>
- <option>: <trade-off>

## Rationale

<why this option wins now>

## Consequences

### Positive

- <consequence>

### Negative / Risks

- <consequence>

## Reversibility

<what would make this decision change and how hard it is to reverse>

## Validation

<how task-breakdown, implementation, or review should confirm the decision is respected>
```

## Context docs

Only update `docs/contexts/<context>/CONTEXT.md` from this skill when architecture clarifies:

- context ownership;
- public contracts;
- lifecycle states;
- cross-context relationships;
- invariants or policies.

Do not bury technical decisions inside context docs if they belong in ADRs or architecture direction.
