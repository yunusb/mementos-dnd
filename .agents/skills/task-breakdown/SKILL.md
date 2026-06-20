---
name: task-breakdown
description: Use after accepted Milestones/User Stories, product/story design, and architecture constraints are ready to create executable Tasks, sequencing, dependencies, validation, and skill routing. Do not write code, create stories, make decisions, run migrations, deploy, or review.
---

# Task Breakdown

Turn accepted product, story design, and architecture direction into reviewable engineering Tasks.

```text
Milestone + User Stories + Product Direction + Architecture Direction -> Tasks -> Implementation Skills
```

This skill creates the execution plan. It does not execute the plan.

## Non-goals

- Do not write production code.
- Do not create or change Milestones, User Stories, acceptance criteria, or product scope.
- Do not make product direction, story design, or wireframe decisions; use `product-direction`.
- Do not make architecture decisions or write ADRs; use `architecture-direction`.
- Do not invent missing product/domain intent; return to `product-direction` or `milestone-planner`.
- Do not perform implementation review; use `review`.
- Do not create vague backlog items such as "build backend" or "add tests".
- Do not create Tasks that cannot be validated.

## First actions

1. Read repo instructions: `AGENTS.md`, nested `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, or equivalents.
2. Read `docs/STATE.md` first; it is the canonical current lifecycle state and next action.
3. Inspect only relevant memory: `docs/STATE.md`, `docs/PRODUCT_DIRECTION.md`, `docs/DESIGN.md`, `docs/MILESTONES.md`, `docs/product/milestones/**`, `docs/contexts/**/CONTEXT.md`, `docs/ARCHITECTURE_DIRECTION.md`, relevant ADRs, and relevant `docs/work/**/DESIGN.md`.
4. Identify the accepted Milestone, target User Story or Stories, acceptance criteria, affected bounded contexts, design constraints, architecture constraints, and validation expectations.
5. Inspect code topology only when needed to assign Tasks to realistic modules, packages, file areas, or specialist skills.
6. Read `references/release-evidence-contract.md` when the work touches provider, auth, queue, storage, deployment, worker runtime, cost, privacy, fake/seeded/mock substitutions, UI product-surface evidence, or other release-readiness evidence.
7. Check readiness before producing Tasks.

If `docs/STATE.md` says task breakdown is ready but inspected milestone, product direction, story design, architecture, context, or user-story docs still contain current-looking blockers or old `Recommended Next Skill` instructions, surface the drift before creating Tasks. Treat old phase recommendations as historical only when they are labeled that way or clearly superseded by `docs/STATE.md`.

## Readiness gate

Task breakdown is ready only when most are true:

- target Milestone is accepted or explicitly draft-but-usable;
- target User Stories and acceptance criteria are observable enough;
- affected actors and bounded contexts are known;
- relevant domain language and business rules are stable enough;
- relevant product direction and story design are known enough to avoid product-surface guesswork;
- architecture constraints are known enough to avoid unsafe implementation;
- validation expectations are explicit or can be derived from acceptance criteria;
- non-goals and out-of-scope items are stated;
- UI-facing User Stories have a per-story `DESIGN.md`, or design is explicitly marked not applicable.
- lifecycle pointers are consistent enough that `docs/STATE.md`, architecture docs, and the target Milestone do not disagree about the current stage or blocking questions.
- release-critical Milestone capabilities are handled according to `references/release-evidence-contract.md`: mapped to executable Tasks now, explicitly deferred/out of scope, marked as blockers, or tracked with a named later planning gate.
- fake/seeded/mock substitutions have owners and are pulled forward into same-story Tasks or nearby Technical Story / Enabler Tasks when the real path is in scope.
- user-facing or release-relevant work has a named primary user flow with start state, actor actions, promised terminal state, and durable side effects.
- meaningful UI-facing work has planned durable screenshot or equivalent rendered-screen evidence, with sanitization/redaction when private material is involved.

If readiness fails, ask one blocking question and recommend the previous skill that should answer it.

## Task breakdown loop

1. Summarize the target Milestone, User Stories, design constraints, and architecture constraints in 3-5 bullets.
2. Map each acceptance criterion to required behavior and validation.
3. Identify the primary user flow for every user-facing or release-relevant story: actor, start state, user action sequence, promised terminal product state, and durable side effects.
4. Identify required work categories: domain, application, interface, story design, UI, persistence, integration, data, tests, docs, observability, migration, operations.
5. Apply `references/release-evidence-contract.md`: compare the Task set against the Milestone outcome, success signals, accepted architecture, ADRs, and planning risks; add or split Tasks when primary user flow, story evidence, release evidence, validation substitutions, product-surface evidence, or remaining release gaps are unclear.
6. Create the smallest useful Task set that can be executed and reviewed without losing the story intent.
7. Sequence Tasks by dependency, risk reduction, and learning value.
8. Assign each Task one primary installed skill when one clearly applies; use `tdd` for behavior implementation when applicable, otherwise assign a concrete implementation focus and list validation/security/observability as concerns, not fake skill names.
9. Add validation and Definition of Done for each Task.
10. Flag missing product, story design, architecture, security, operational, or release-readiness decisions.
11. Update task/planning docs only after the Task set is accepted or requested.

Read `references/task-types-and-sequencing.md` when Task categories, ordering, or granularity are non-trivial.
Read `references/sequencing-and-validation.md` when acceptance-criteria coverage, validation mapping, risk-driven sequencing, or release-readiness evidence needs more structure.

## Task quality rules

A good Task has:

- stable ID and clear title using project language;
- linked Milestone and User Story;
- one primary outcome;
- bounded scope and explicit non-goals;
- affected bounded context, module, or file area;
- product/story design constraints to respect, including per-story `DESIGN.md` for UI-facing work or a design-not-applicable note;
- architecture constraints to respect;
- primary installed skill or concrete implementation focus;
- dependencies and ordering;
- validation method;
- primary user flow for user-facing or release-relevant work, or `Not applicable` with reason;
- story evidence, release evidence, remaining release gap, and evidence status when release readiness is relevant;
- TDD expectation: required, pragmatic, or not applicable with reason;
- Definition of Done;
- known risks or assumptions.
- an explicit completion workflow: implementation review, handoff/state update, commit, and context cleanup before the next Task starts.

Reject or split Tasks that are broad, multi-owner, untestable, unclear, mix unrelated concerns, or concentrate too many release-risk axes into one Task.

## Sequencing rules

Prefer this order unless the repo or risk profile says otherwise:

1. Confirm contracts and terminology needed for the Task set.
2. Add the first failing test for behavior when TDD applies.
3. Add or adjust domain/application behavior to make that test pass.
4. Add persistence or integration adapters when required, preferably contract-test first.
5. Add interface/API/UI behavior when required, with test-first coverage for important state, access-control, or error behavior.
6. Add validation: tests, checks, fixtures, contracts, observability, coverage, or manual verification.
7. Add implementation review, documentation/handoff updates, commit, and runtime/context cleanup before advancing to the next Task.

When uncertainty blocks safe planning, create a spike Task. A spike must define the decision output and stop condition.

## Validation rules

Every Task needs at least one validation path:

- domain or unit test for pure business rules;
- application/service test for orchestration;
- integration/contract test for persistence, API, external systems, or adapters;
- UI/component/E2E test for user-facing flows when justified;
- migration verification for schema/data changes;
- lint/typecheck/build for broad safety;
- coverage threshold checks for framework-free core/application behavior and other meaningful automated test surfaces;
- red-green-refactor evidence for behavior tasks where TDD is applicable;
- provider/integration/deployment readiness checks when required by `references/release-evidence-contract.md`. These may be opt-in, environment-gated, and cost-capped, but the Task must say what evidence proves the real path works and what remains fake/local only.
- terminal primary-flow evidence for critical browser/user journeys: validation must execute the actor action sequence through the UI/API boundary and assert the promised terminal state plus relevant durable side effects. Reaching a screen, upload handoff, screenshot, or lower-level adapter proof is insufficient unless that is the accepted terminal behavior.
- durable screenshot or rendered-screen evidence for meaningful UI-facing Tasks, mapped to product/design direction and sanitized or redacted when private content is involved.
- manual verification only when automation is impractical, and mark why.

Do not allow manual verification as the only validation for important domain, persistence, payment, security, or infrastructure behavior.

## Specialist routing

Assign one primary skill per Task, plus secondary skills only when useful:

- backend implementation focus for backend domain/application/adapters/API work when no installed backend skill exists.
- frontend implementation skill/focus for UI work when an installed framework/UI skill exists.
- database implementation focus for schema, migration, persistence correctness, constraints, transactions, or concurrency when no installed database skill exists.
- DevOps/IaC implementation focus for CI/CD, infrastructure, environment, deployment, or operations when no installed DevOps skill exists.
- `tdd` for framework-free core/domain/application behavior, regression fixes, authorization/security rules, and adapter contracts that can be test-driven.
- `product-direction` when UI-facing work lacks story design, first-screen contract, state matrix, responsive direction, or product-surface direction.
- `architecture-direction` when the Task exposes unresolved technical decisions.
- `review` after the Task set or implementation needs critique.
- `handoff-writer` when accepted Tasks or execution state must be preserved.

Use the smallest skill set that can safely complete each Task. Do not invent skill names such as `test`, `security-review`, `observability`, `frontend-design`, `accessibility`, or `api-design` unless those skills are actually installed in the current session. If they are important but no skill exists, record them as `Validation / Concerns` or `Additional Concerns`.

## Documentation behavior

Create or update the smallest useful doc set:

- `docs/product/milestones/M###/M###.md` for accepted Task references tied to a Milestone.
- `docs/product/milestones/M###/user-stories/US-###-<slug>.md` when story/task mapping changes.
- `docs/work/<milestone-or-story>/TASKS.md` for execution planning.
- `docs/STATE.md` when lifecycle stage, readiness, active Milestone/User Story/Task, blockers, release-readiness gaps, next action, or recommended next skill changes.

Read `references/task-doc-contracts.md` before writing task-planning docs.

## Route next

- `product-direction` when domain language, actors, business rules, context ownership, product-surface direction, story design, or frontend state design block Task creation.
- `milestone-planner` when Milestone/User Story boundaries or acceptance criteria are unstable.
- `architecture-direction` when technical decisions, dependencies, boundaries, persistence, security, or deployment constraints are unresolved.
- implementation skills when Tasks are accepted and the user asks to execute.
- `review` when the Task set needs critique before execution.
- `handoff-writer` when accepted Tasks or changed execution state must be recorded.

## Output contract

Return either:

```markdown
## Task Breakdown Question

**Current understanding:** <3-5 bullets>
**Blocking ambiguity:** <one ambiguity>
**Question:** <one question>
**Recommended answer:** <recommendation and rationale>
**Consequence if accepted:** <what this enables or excludes>
**Recommended next skill:** product-direction | milestone-planner | architecture-direction | task-breakdown
```

or:

```markdown
## Task Breakdown

**Readiness:** Ready | Not ready
**Source Milestone/User Stories:** <docs/conversation used>
**Design constraints:** <global or story design docs used, or not applicable>
**Architecture constraints:** <constraints used>
**Task set:** <ordered Tasks with IDs, owner skill, scope, dependencies, validation>
**Critical path:** <minimal sequence to reach useful validation>
**Deferred work:** <what is intentionally not planned now>
**Risks / assumptions / open questions:** <summary>
**Docs to update:** <minimal list>
**Recommended next skill:** implementation skills | product-direction | architecture-direction | review | handoff-writer
```
