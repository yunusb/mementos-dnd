# Sequencing and Validation Reference

Use this reference when Task ordering is not obvious or validation needs more structure.

## Dependency ordering

Sequence Tasks by dependency, risk, and learning value:

1. Clarify decisions that would cause rework if wrong.
2. Define or update domain language before encoding behavior.
3. Protect invariants before building UI or public interfaces.
4. Establish contracts before integrating separate systems.
5. Add persistence or migration Tasks before behavior Tasks only when storage shape is a prerequisite.
6. Add validation Tasks before or alongside risky implementation.
7. Add operational Tasks before release when failure modes matter.

## Validation matrix

Map every User Story acceptance criterion to at least one Task validation item.

| Acceptance criterion | Covered by Task | Validation |
|---|---|---|
| <criterion> | T-001 | <test/check/review> |

If an acceptance criterion has no validation path, add or adjust a Task.

## Task granularity checks

A Task is probably too large when it:

- touches unrelated bounded contexts;
- mixes product behavior with infrastructure setup and UI polish;
- cannot be validated independently;
- requires several architecture decisions during implementation;
- has vague deliverables like `build booking flow`;
- hides risky migration, concurrency, or security behavior inside a generic implementation Task.

A Task is probably too small when it:

- only says `create file`, `rename variable`, or `add function` without a behavior or validation reason;
- cannot be reviewed meaningfully;
- exists only because of implementation mechanics rather than delivery clarity.

## Risk-driven Task additions

Add explicit Tasks when the work involves:

- concurrency, idempotency, or double-submit behavior;
- data migration or compatibility concerns;
- public API, event, or webhook contract changes;
- authorization, tenant isolation, audit, or privacy;
- external system failures or retries;
- irreversible infrastructure or deployment changes;
- observability requirements for business-critical flows.

## Recommended routing mapping

Use installed skill names when one exists. Otherwise, record the value as a focus or concern instead of inventing a skill name.

| Task concern | Recommended routing |
|---|---|
| Domain concepts, invariants, context language | `product-direction` or DDD/domain skill |
| Product-surface direction, story design, wireframe, state matrix | `product-direction` |
| Architecture trade-off or ADR | `architecture-direction` |
| Backend use case, ports, adapters, domain/application code | backend implementation focus |
| Frontend behavior, forms, UX states, accessibility | installed frontend/UI skill, or frontend implementation focus |
| Database schema, migration, indexing, consistency, concurrency | database implementation focus |
| CI/CD, infrastructure, environments, secrets, rollback | operations/DevOps focus |
| Test strategy, coverage, validation design | validation concern |
| Plan/code critique | `review` |
| Lessons from completed work, incident, or process drift | `retrospective` |
| Continuity after accepted changes | `handoff-writer` |
