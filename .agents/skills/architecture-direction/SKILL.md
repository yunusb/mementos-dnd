---
name: architecture-direction
description: Define technical direction after product direction is stable enough. Use for architecture options, trade-offs, option matrices, bounded-context technical boundaries, integrations, persistence, security, deployment, cost, cloud/runtime shape, ADRs, and constraints for later milestone planning or task-breakdown. Ask one technical decision question at a time when needed. Do not create product direction, Milestones, User Stories, Tasks, production code, schemas, migrations, or deployment changes.
---

# Architecture Direction

Translate stable product/domain, experience, and visual constraints into technical direction that later work can execute safely.

```text
Product Direction -> Architecture Direction -> Milestone/User Story Planning -> Task Breakdown
```

This skill decides **how the system should evolve**, not the implementation checklist.

## Non-goals

- Do not write production code.
- Do not create Tasks, tickets, implementation steps, schemas, migrations, or deployment plans.
- Do not create Milestones or User Stories; use `milestone-planner`.
- Do not define product strategy, look and feel, product-surface direction, state design, visual context, or wireframes; use `product-direction`.
- Do not perform code review; use `review`.
- Do not invent product/domain intent; return to `product-direction` or `milestone-planner`.
- Do not force a new architecture when the existing one is sufficient.
- Do not create ADRs for trivial or easily reversible choices.

## First actions

1. Read repo instructions: `AGENTS.md`, nested `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, or equivalents.
2. Inspect relevant memory only: `docs/STATE.md`, compatibility pointers `docs/HANDOFF.md` and `docs/WORKFLOW_STATE.md` only when they contain more than a pointer, `docs/PRODUCT_DIRECTION.md`, `docs/DESIGN.md`, `docs/CONTEXT_MAP.md`, `docs/MILESTONES.md`, `docs/product/milestones/**`, `docs/contexts/**/CONTEXT.md`, `docs/ARCHITECTURE_DIRECTION.md`, and `docs/decisions/**`.
3. Find the accepted discovery checkpoint, Milestone, and User Stories that this architecture direction must support.
4. Inspect code/repo topology only when needed to understand existing architecture.
5. Check architecture readiness before proposing direction.

## Readiness gate

Architecture direction is ready only when most are true:

- desired product outcome is clear enough;
- relevant product-surface and visual constraints are clear enough, or the technical question is intentionally independent of product-surface direction;
- primary actors and affected bounded contexts are known;
- relevant domain language is stable enough;
- main business rules, constraints, and non-goals are explicit;
- User Stories exist, or the architecture question is intentionally earlier than planning;
- existing architecture conventions are known or intentionally absent.

If readiness fails, ask one missing discovery/planning question and recommend the right previous skill.

## Architecture loop

Repeat until the direction is stable enough for `task-breakdown`:

1. Summarize the current product/domain and relevant experience intent in 3-5 bullets.
2. State the highest-risk technical force or ambiguity.
3. Construct 2-3 viable solution options from the accepted answers, constraints, and open questions.
4. Compare those options in a matrix when the choice is non-trivial.
5. Recommend one option and explain why.
6. Explain consequences, risks, reversibility, and what evidence would change the decision.
7. Classify the result as guidance, constraint, ADR candidate, or accepted ADR.
8. Ask one decision question when user input is needed.
9. Update architecture docs only after a decision stabilizes.

Read `references/decision-lenses.md` when trade-offs are non-trivial.
Read `references/solution-comparison-matrix.md` when comparing stack, deployment, provider, database, auth, storage, queue, cost, or operational options.
Read `references/technical-direction-question-bank.md` before declaring architecture ready for task breakdown when technical direction is broad or incomplete.
Read `references/hexagonal-architecture-planning.md` when the architecture uses ports/adapters, clean architecture, hexagonal architecture, service APIs, SPIs, or strict domain/application/infrastructure boundaries.

## Decision order

Prefer this order, but follow the highest-risk ambiguity:

1. Bounded context ownership and dependency direction.
2. Domain/application/infrastructure boundaries.
3. Integration style: synchronous API, asynchronous event, batch, webhook, or manual operation.
4. Data ownership, consistency, transactions, migrations, and concurrency.
5. API/contracts, events, commands, read models, and compatibility.
6. Security, privacy, authorization, audit, and compliance constraints.
7. Reliability, performance, observability, and operational failure modes.
8. Deployment, infrastructure, environments, rollback, and release safety.
9. Framework, library, or tooling choices when they materially affect the architecture.

## Technical readiness sweep

Before declaring architecture ready for `task-breakdown`, check the relevant sections of `references/technical-direction-question-bank.md`.
Mark each material technical area as accepted, intentionally deferred, blocking, or not applicable.
Do not treat stack selection alone as complete architecture direction when deployment, auth, persistence, storage, background jobs, provider integrations, cost, local development, CI/CD, observability, security, migration, backup, or rollback still carry material risk.
For each Milestone promise that depends on an external system, provider, queue/worker, storage service, deployment environment, auth system, payment/billing path, or other operational integration, classify the path as: `implemented`, `task-ready`, `needs decision`, `explicitly deferred`, or `not applicable`.
Use `../task-breakdown/references/release-evidence-contract.md` for story evidence versus release evidence definitions. Architecture can still be ready for independent downstream User Stories when a release gap is tracked, but the direction must say what same-story work, nearby Technical Story / Enabler, or explicit deferral should turn the real path into executable Tasks. When real-path plumbing is pulled forward, update `docs/ARCHITECTURE_DIRECTION.md` or ADRs as the technical direction changes instead of leaving architecture assumptions stale until milestone completion.

## Lifecycle consistency sweep

Before declaring architecture ready for `task-breakdown`, update or flag every current-looking lifecycle pointer touched by the architecture work:

- `docs/STATE.md` must carry the canonical `stage`, readiness flags, `recommended_next_skill`, open blockers, and next action.
- `docs/PRODUCT_DIRECTION.md` must carry the canonical product and product-surface direction when a technical choice depends on actors, outcomes, UX direction, state design, or responsive behavior.
- `docs/DESIGN.md` must carry the canonical visual-system context when a technical choice depends on visual-system implementation.
- `docs/ARCHITECTURE_DIRECTION.md` must carry the canonical architecture and technical direction, including whether architecture is ready.
- Release-critical architecture constraints must be visible as task-breakdown inputs, not only as planning risks. If a real provider or integration is required for the Milestone, record whether it blocks the next User Story, blocks only MVP/release readiness, or should be planned at a named later gate.
- Validation substitutions must have owners. If fake/seeded/mock validation stands in for a real technical path, record whether the owner is same-story work, a nearby Technical Story / Enabler, or an explicit deferral.
- Milestone or discovery docs should not carry stale current instructions. If they keep a workflow recommendation from their own phase, label it as historical/phase-local and point readers to `docs/STATE.md` for current state.
- Context and User Story open questions that architecture has resolved must be updated or reclassified as future/non-blocking work.

Use a lightweight text sweep for suspicious headings and stale phrases before the final checkpoint, for example `Recommended Next Skill`, `Next Action`, `Open Questions`, `Open Technical Questions`, `not complete`, `blocking`, and old stage names.

## Option comparison

When a decision has more than one credible path, compare options explicitly instead of recommending the first coherent solution.
Use the matrix dimensions that matter for the decision, commonly: product fit, cost, delivery effort, operational burden, reliability, security/privacy risk, performance/scalability, reversibility, migration path, vendor lock-in, team familiarity, validation needs, and future extensibility.

## DDD and architecture rules

- Preserve ubiquitous language from context docs.
- Keep bounded contexts explicit; do not merge concepts because implementation is convenient.
- Define which context owns rules, data, lifecycle states, and public contracts.
- Protect domain decisions from framework, transport, persistence, and UI details.
- Prefer dependency direction that keeps core policy independent from adapters.
- Use existing architecture when it is coherent; propose change only when the current shape blocks the Milestone.
- Favor reversible decisions unless the product/domain forces an irreversible one.

## ADR rules

Create or update an ADR when a decision is cross-cutting, expensive to reverse, affects public contracts, changes boundaries, introduces a new dependency, changes deployment/runtime shape, or resolves a major trade-off.

Do not create an ADR for minor implementation details, local naming, routine refactors, or choices already covered by accepted direction.

## Documentation behavior

Create or update the smallest useful doc set:

- `docs/ARCHITECTURE_DIRECTION.md` for system-level direction, accepted technical standards, stack-level constraints, and task-breakdown implications.
- `docs/decisions/ADR-<number>-<slug>.md` for important decisions.
- `docs/STATE.md` for the canonical current lifecycle stage, readiness flags, blockers, and next action.
- `docs/CONTEXT_MAP.md` when bounded-context relationships change.
- `docs/contexts/<context>/CONTEXT.md` only when architecture clarifies domain ownership or public contracts.
- Keep compatibility pointers `docs/HANDOFF.md` and `docs/WORKFLOW_STATE.md` pointing at `docs/STATE.md`; do not expand them back into competing current-state documents.

Read `references/architecture-doc-contracts.md` before writing architecture docs or ADRs.

## Route next

- `product-direction` when product outcome, actors, terms, domain rules, context ownership, product-surface direction, state design, or visual context are unclear.
- `milestone-planner` when architecture work reveals missing or unstable Milestone/User Story boundaries.
- `architecture-direction` when a technical trade-off still needs user alignment.
- `task-breakdown` when technical direction is stable enough to create concrete Tasks.
- implementation skills when Tasks already exist and only specialist implementation guidance is needed.
- `review` when a plan or implementation needs critique.
- `handoff-writer` when accepted decisions or changed direction must be preserved.

## Output contract

Return either:

```markdown
## Architecture Direction Question

**Current understanding:** <3-5 bullets>
**Technical force at stake:** <main force/trade-off>
**Decision needed:** <one decision>
**Options:** <2-3 options with trade-offs>
**Comparison matrix:** <cost/effort/risk/reversibility/etc. when useful>
**Recommended answer:** <recommendation and rationale>
**Consequence if accepted:** <what this enables/excludes>
**Recommended next skill:** product-direction | milestone-planner | architecture-direction
```

or:

```markdown
## Architecture Direction Checkpoint

**Readiness:** Ready | Not ready
**Source product plan:** <product/milestone/story docs used>
**Affected contexts:** <bounded contexts>
**Technical forces:** <summary>
**Accepted direction:** <key decisions and constraints>
**ADR candidates / ADRs:** <none or list>
**Constraints for task-breakdown:** <what task-breakdown must respect>
**Non-goals:** <technical boundaries>
**Risks / assumptions / open questions:** <summary>
**Docs to update:** <minimal list>
**Recommended next skill:** product-direction | milestone-planner | task-breakdown | review | handoff-writer
```
