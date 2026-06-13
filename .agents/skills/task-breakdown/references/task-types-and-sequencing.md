# Task Types and Sequencing

Use this reference when a Task plan spans multiple concerns or the ordering is unclear.

## Contents

- Task type guide
- Sequencing heuristics
- Parallelization rules
- Red flags

## Task type guide

### domain-modeling
Use when domain language, invariants, state transitions, or value objects must be represented before application behavior can be implemented.

Typical routing: backend hexagonal implementation focus, or a future installed DDD/domain skill.

### application-behavior
Use when a use case, command handler, application service, policy, or workflow must coordinate domain behavior.

Typical routing: backend hexagonal implementation focus.

### api-contract
Use when external callers need a route, endpoint, event contract, command contract, request/response shape, or compatibility decision.

Typical owner skill: backend/framework-specific skill plus `architecture-direction` if contracts are not already decided.

### frontend-ui
Use when user-facing behavior, state, forms, accessibility, loading states, or error states must be implemented.

Typical owner skill: framework-specific frontend skill.

### persistence
Use when data must be stored, queried, migrated, indexed, constrained, or protected from concurrency errors.

Typical owner skill: database-specific skill.

### integration
Use when the system communicates with another bounded context, external service, webhook, queue, batch job, or third-party API.

Typical owner skill: backend/integration skill; route back to `architecture-direction` if ownership or contract style is unsettled.

### test-validation
Use when acceptance criteria, domain rules, contracts, migrations, or UI behavior need explicit verification.

Typical routing: validation concern plus the specialist implementation skill or focus that owns the behavior.

### documentation
Use when domain docs, Milestone docs, User Story mapping, ADRs, or technical direction must be updated.

Typical owner skill: handoff-writer or the relevant planning skill.

### observability
Use when logs, metrics, traces, alerts, audit events, dashboards, or operational diagnostics are needed for the behavior.

Typical routing: observability concern plus backend or operations implementation focus, unless a dedicated installed observability skill exists.

### security
Use when authentication, authorization, privacy, audit, tenancy, abuse prevention, or compliance constraints are material.

Typical routing: security concern plus `architecture-direction` before implementation if decisions are unsettled.

### devops-iac
Use when CI/CD, environments, infrastructure, secrets, permissions, runtime configuration, or deployment safety is affected.

Typical routing: operations/DevOps focus, unless a dedicated installed DevOps/IaC skill exists. Never mutate remote infrastructure without explicit approval.

### migration-planning
Use when data changes require rollout, backfill, compatibility, rollback, or operational sequencing.

Typical owner skill: database/devops plus `architecture-direction` when risk is high.

### cleanup-refactor
Use only when cleanup is necessary to complete or safely support an accepted User Story. Avoid speculative refactors.

Typical owner skill: implementation specialist plus reviewer.

### handoff
Use when accepted Tasks, execution state, decisions, risks, or next actions must be preserved.

Typical owner skill: handoff-writer.

## Sequencing heuristics

Prefer this order when applicable:

1. Confirm accepted Milestone, User Stories, acceptance criteria, and constraints.
2. Add or refine validation scaffolding when it helps clarify expected behavior.
3. Model domain language and invariants.
4. Implement application behavior.
5. Add persistence or integration adapters.
6. Add API, UI, or external-facing contracts.
7. Complete acceptance validation and regression checks.
8. Add observability/security/operational Tasks required by the story.
9. Update docs and handoff.

Do not force this order when repository conventions require another sequence.

## Parallelization rules

Parallelize only when Tasks have independent files, independent decisions, and clear contracts.

Usually safe to parallelize:

- UI copy refinements and backend domain tests after contracts are stable;
- documentation updates and implementation review;
- independent User Stories in unrelated bounded contexts.

Usually not safe to parallelize:

- persistence and application behavior when domain invariants are unsettled;
- frontend and backend work before API contracts are accepted;
- infrastructure and application runtime changes before environment constraints are clear;
- multiple Tasks editing the same module or migration sequence.

## Red flags

Return to an earlier workflow when a Task requires:

- defining a new product outcome;
- changing User Story acceptance criteria;
- deciding context ownership;
- choosing architecture or integration style;
- changing security posture;
- introducing irreversible data or infrastructure changes;
- approving production deployment.
