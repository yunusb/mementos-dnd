---
name: milestone-planner
description: Convert stabilized product direction and architecture direction into outcome-based Milestones and User Stories with acceptance criteria. Use when goals, actors, domain language, product-surface direction, architecture constraints, and major open questions are clear enough to plan product outcomes. Do not create product direction, architecture decisions, technical Tasks, code, schemas, or deployment plans; route those to product-direction, architecture-direction, or task-breakdown.
---

# Milestone Planner

Turn a stable candidate Milestone into product planning:

```text
Candidate Milestone + Discovery -> Proposed Milestone -> User Stories -> Acceptance Criteria
```

Plan **what outcome should be delivered**, not **how to implement it**.

## Non-goals

- Do not write code.
- Do not create technical Tasks; use `task-breakdown` later.
- Do not decide product strategy, look and feel, state design, information hierarchy, visual context, or wireframes; use `product-direction`.
- Do not decide architecture, frameworks, schemas, integrations, deployment, or ADRs; use `architecture-direction`.
- Do not invent missing domain facts; return to `product-direction`.
- Do not create a large backlog when one Milestone or one User Story is enough.

## First actions

1. Read repo instructions: `AGENTS.md`, nested `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, or equivalents.
2. Inspect only relevant memory: `docs/STATE.md`, compatibility pointers `docs/HANDOFF.md` and `docs/WORKFLOW_STATE.md` only when they contain more than a pointer, `docs/PRODUCT_DIRECTION.md`, `docs/DESIGN.md`, `docs/MILESTONES.md`, `docs/product/milestones/**`, `docs/CONTEXT_MAP.md`, `docs/contexts/**/CONTEXT.md`, `docs/contexts/**/DECISIONS.md`, and `docs/ARCHITECTURE_DIRECTION.md`.
3. Find the active candidate Milestone and latest `discovery/CHECKPOINT.md`.
4. Check planning readiness.
5. Produce the smallest useful plan.

## Readiness gate

Planning is ready only when most are true:

- desired product outcome is clear;
- primary actors are known;
- canonical domain terms are stable enough;
- key business rules and constraints are known;
- affected bounded contexts are identified or intentionally unnecessary;
- open questions are explicit and non-blocking.
- product and architecture direction are stable enough for outcome planning, or unresolved direction questions are explicit and non-blocking.

If not ready, ask one missing discovery question and recommend `product-direction`.

## Milestone rules

A Milestone is a meaningful product outcome, not a task bucket.

It should include:

- outcome;
- actors;
- affected contexts;
- success signals;
- in-scope and out-of-scope boundaries;
- assumptions, risks, and open questions.

Name Milestones after product outcomes, not technical artifacts. Prefer `Guests can reserve availability before payment` over `Build booking API`.

## User Story rules

A User Story is a stakeholder-visible behavior that contributes to the Milestone.

Default shape:

```text
As a <actor>, I want <capability>, so that <outcome>.
```

Each story should include actor, behavior, impact, relevant context, acceptance criteria, non-goals, blockers, and architecture questions if any.

Acceptance criteria must be observable and pass/fail. Prefer:

```text
Given <context>, when <action/event>, then <observable result>.
```

Do not encode implementation details unless they are product constraints.

Use INVEST as a sizing and quality gate before finalizing stories. A story should usually have one independently valuable user-visible outcome, be testable with BDD criteria, and be small enough to validate in a short iteration. If a story contains several independently valuable outcomes, depends on the whole pipeline to demonstrate, or mixes status, generation, editing, retry, and deletion concerns, split it into smaller User Stories in milestone planning. Do not defer product-story splitting to `task-breakdown`; that workflow creates technical Tasks, not sub-stories.

Keep split stories independent where possible by noting production dependencies separately from independent validation setup. It is acceptable for validation to use seeded campaigns, sessions, drafts, fake processors, or fake published versions when that proves the story without requiring the full happy path.

Seeded/fake validation is a story-independence technique, not a release claim. Apply `No Unowned Substitutions`: every fake/seeded/mock validation note must name the real product path it stands in for and its owner. Prefer same-story acceptance, a nearby Technical Story / Enabler, or an explicit deferral over a late milestone-wide integration story. Use `../task-breakdown/references/release-evidence-contract.md` when a Milestone success signal requires a real operational path.

Technical Stories / Enablers are acceptable in Milestone plans when they prove architecture, integration, runtime, compliance, or product-surface evidence needed by a product User Story. They are not technical Tasks; keep them outcome/evidence-oriented and leave implementation steps to `task-breakdown`.

Do not split a story into horizontal technical layers such as database, endpoint, service, UI, or wiring. If a split is only understandable as implementation work, keep the product story intact and leave those details for `task-breakdown`.

## Coverage pass

Before marking a Milestone plan ready:

- every in-scope behavior is covered by at least one User Story, or explicitly deferred;
- every success signal is proven by at least one acceptance criterion, or labeled as later validation;
- every behavior promised in a story sentence appears in that story's acceptance criteria;
- broad references such as "accepted sections" or "existing rules" link to, name, or enumerate the concrete source.
- every User Story has passed a sizing check: one primary user outcome, independently demonstrable, observable acceptance criteria, and no hidden bundle of unrelated product behaviors.
- every Milestone success signal has either user-facing acceptance coverage or a named release-readiness path; no deployable MVP capability is covered only by seeded drafts, fake processors, mocked providers, or local-only adapters unless explicitly deferred/out of scope.
- every validation substitution has an owner: same story, nearby Technical Story / Enabler, or explicit deferred gate.
- meaningful UI success signals include durable product-surface evidence expectations, not only functional assertions.

If coverage is implied but not testable, tighten the Milestone or User Stories before routing onward.

## Documentation behavior

Create or update only what is useful:

- `docs/MILESTONES.md`
- `docs/product/milestones/M###/M###.md`
- `docs/product/milestones/M###/user-stories/US-###-<slug>.md`
- `docs/STATE.md` when lifecycle stage, readiness, active work, blockers, release-readiness gaps, next action, or recommended next skill changes.

Do not make Milestone docs a competing source of current lifecycle state. If a Milestone plan records a recommended next skill, phrase it as a phase-local workflow note, and point readers to `docs/STATE.md` for the current stage and next action. Later workflows should be able to advance state without making the Milestone artifact look wrong.

Read `references/planning-doc-contracts.md` before finalizing plans or writing planning docs. Mark assumptions explicitly. Show conflicts before overwriting existing plans.
Read `references/user-story-template.md` before creating individual User Story files.
Read `references/story-quality.md` when evaluating whether User Stories should be split or when a story feels broad, coupled, or hard to test independently.
Promote `M###.md` from `discovering` to `proposed`; do not rename the stable `M###` folder when the Milestone title changes.

## Route next

- `product-direction` when actors, terminology, impact, business rules, context ownership, look and feel, UX direction, information hierarchy, state design, or per-story UI design are unclear.
- `architecture-direction` when product direction is stable but technical trade-offs, boundaries, integrations, persistence, security, deployment, or ADRs are needed.
- `task-breakdown` when Milestone/User Stories are accepted and architecture constraints are known enough to create concrete Tasks.
- `handoff-writer` when accepted planning decisions must be preserved.

## Output contract

Return either:

```markdown
## Milestone Planning Question

**Current understanding:** <3-5 bullets>
**Blocking ambiguity:** <one ambiguity>
**Question:** <one question>
**Recommended answer:** <recommendation and rationale>
**Consequence if accepted:** <what this enables or excludes>
**Recommended next skill:** product-direction | milestone-planner
```

or:

```markdown
## Milestone Plan

**Planning readiness:** Ready | Not ready
**Source discovery:** <docs/conversation/checkpoint used>
**Milestone:** <outcome-oriented name>
**Outcome:** <product outcome>
**Actors:** <primary actors>
**Affected contexts:** <bounded contexts>
**Success signals:** <observable signals>
**User Stories:** <story titles with acceptance criteria>
**Risks / assumptions / open questions:** <summary>
**Docs to update:** <minimal list>
**Recommended next skill:** product-direction | architecture-direction | task-breakdown | handoff-writer
```
