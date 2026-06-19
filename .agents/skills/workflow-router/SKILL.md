---
name: workflow-router
description: Route Codex work through collaborative product direction first and disciplined engineering second. Use at the start of repository/product work to decide whether to run product-direction, architecture-direction, milestone-planner, task-breakdown, implementation skills, review, retrospective, or handoff-writer. Do not use for pure explanations, isolated syntax questions, or already-scoped mechanical edits.
---

# Workflow Router

Choose the next workflow. Do not create milestones, user stories, tasks, architecture decisions, or implementation plans here. Route the work, enforce readiness gates, and keep the process lightweight.

## Principles

- Shared understanding before planning; planning before implementation.
- `docs/STATE.md` is the canonical source for the current lifecycle stage, readiness flags, recommended next skill, and next action.
- Ask only enough to route. Deep questioning belongs to `product-direction`.
- Use Milestone, User Story, and Task. Do not use “slice” as a workflow term.
- Load the smallest useful workflow, not every skill.
- Continue active work when repo state shows a current milestone/story/task, unless the user changes priority.
- Treat `Recommended Next Skill` sections inside product-direction, architecture, milestone, context, or review artifacts as phase-local unless they explicitly say they are current. If they conflict with `docs/STATE.md`, surface the drift and route to `review` or `handoff-writer` before continuing.
- Treat each Task as a closed unit of work: after implementation, route through `review`, then `handoff-writer`, then commit, then clean runtime/context before starting the next Task.
- Distinguish story validation from release readiness. Seeded data, fake adapters, or mocked providers can make User Stories independently testable, but they do not satisfy an MVP capability that the Milestone outcome, success signals, accepted architecture, or ADRs require to work end to end in a deployable product. Apply `No Unowned Substitutions`: each fake/seeded/mock substitution must name the real path it stands in for and a same-story, nearby Technical Story / Enabler, or explicit deferral owner. Prefer pulling real-path plumbing forward as stories evolve over a late milestone-wide integration bucket.

## Cheap context check

Inspect only what is needed to route:

1. Repo instructions: `AGENTS.md`, nested `AGENTS.md`, and equivalent local guidance if present.
2. Canonical work state: `docs/STATE.md` first. Compatibility pointers such as `docs/HANDOFF.md` and `docs/WORKFLOW_STATE.md` are secondary unless they contain newer concrete state.
3. Work state when the request may change the repo: `docs/MILESTONES.md`, `docs/product/milestones/**` if present.
4. Direction docs only when needed: `docs/PRODUCT_DIRECTION.md`, `docs/DESIGN.md`, `docs/CONTEXT_MAP.md`, `docs/contexts/**/CONTEXT.md`, `docs/ARCHITECTURE_DIRECTION.md`, ADRs.
5. For milestone continuation or "next story" requests, compare the active story against Milestone outcome/success signals, planning risks, architecture task-breakdown constraints, ADRs, and completed work. If a promised MVP capability is still only fake/seeded/mocked, or if the real-path owner is missing, treat that as a `release-readiness gap`.
6. For UI-facing continuation, check whether meaningful surfaces have durable desktop/mobile screenshot or rendered-screen evidence. If not, route to `review`, `product-direction`, or `task-breakdown` before product-surface readiness is claimed.

If no docs exist yet, route toward `product-direction` instead of inventing structure prematurely.

## Lifecycle Drift Check

Before returning a route for repository workflow work, compare the canonical state with any current-looking workflow pointers found in inspected docs:

- `stage`, `recommended_next_skill`, readiness flags, and `Next Action` in `docs/STATE.md`;
- headings such as `Recommended Next Skill`, `Next Action`, `Open Questions`, and `Open Technical Questions` in product-direction, architecture, milestone, context, and work docs.

If the docs disagree, do not silently choose one. Say which docs conflict, use `docs/STATE.md` as the tentative source of truth, and recommend `review` or `handoff-writer` to resolve the drift.

## Routing table

| Next skill | Use when |
|---|---|
| `product-direction` | Need is vague, strategic, domain-heavy, user-facing, terminology is unclear, actors/impact/boundaries are unclear, product-surface direction is missing, visual design context is needed, or story-level UI design is needed. |
| `architecture-direction` | Product direction is stable enough and technical direction, bounded-context technical boundaries, integrations, persistence, deployment shape, or ADRs are needed. |
| `milestone-planner` | Product and architecture direction are stable enough to promote outcomes into User Stories and acceptance criteria. |
| `task-breakdown` | Milestone and User Stories exist, relevant product direction, story design, and architecture constraints are known enough, and concrete Tasks/sequencing/validation are needed. |
| implementation skills | Tasks are accepted, architecture constraints are known, validation expectations are clear, and the user wants execution. Route behavior implementation through `tdd` when it is available and applicable. |
| `review` | Work or a plan needs critique, validation review, product-surface review, lifecycle-drift review, or risk review. |
| `retrospective` | Completed work, a failed workflow, incident, user-reported process failure, milestone, or significant drift needs lessons learned and process follow-ups. |
| `handoff-writer` | Decisions, docs, plans, tasks, implementation, validation, or open risks changed and continuity is needed. |

## Readiness gates

- No proposed Milestone before enough discovery to state the intended product outcome. A lightweight `discovering` shell is allowed.
- No User Stories before the Milestone outcome and primary actors are clear.
- No Tasks before User Stories and acceptance criteria are clear.
- No technical architecture decisions before product direction is clear enough to avoid architecture accidentally defining the product experience.
- No frontend Tasks before the relevant story design exists or is explicitly marked not applicable.
- No implementation before Tasks, product direction, story design, architecture constraints, and validation expectations are clear.
- No major technical direction before domain language, boundaries, and business forces are understood.
- No final handoff after state-changing work without recording decisions, open questions, and next action.
- No behavior implementation should skip TDD silently; use red-green-refactor evidence when applicable, or record why TDD is not applicable.
- Do not advance `active_task` to the next Task until the completed Task has fresh validation evidence, a review pass or recorded follow-ups, updated lifecycle docs, a commit, and no required local servers or long-running commands left open.
- Do not hide a `release-readiness gap` when routing to the next independent User Story. It is acceptable to continue a User Story that can be validated with fakes/mocks, but `docs/STATE.md` or the relevant work doc must name the real-path owner or explicit deferral. Route to `architecture-direction`, `task-breakdown`, or `review` when the gap's owner, timing, or release impact is unclear.
- Do not treat meaningful UI work as product-surface ready without durable rendered-screen evidence mapped to product/design direction, unless screenshots are unsafe and an explicit redacted alternative is recorded.

## Depth signal

Use depth only to decide how much process is justified:

- `D0` — discussion, explanation, or inspection only.
- `D1` — mechanical local edit with known intent.
- `D2` — one defined Task with low architectural risk.
- `D3` — new User Story, domain behavior, persistence, API, integration, or cross-file change.
- `D4` — new Milestone, architecture direction, security, infrastructure, migration, deployment, or irreversible risk.

When in doubt, route toward `product-direction` or `architecture-direction` rather than coding.

## Output contract

Return:

```markdown
## Router Decision

**Detected depth:** D0-D4
**Current lifecycle stage:** Product Direction | Architecture Direction | Milestone Planning | Task Breakdown | Implementation | Review | Retrospective | Handoff
**Next skill:** <skill-name>
**Why:** <one or two sentences>
**Coding allowed:** Yes | No
**Docs to inspect/update:** <minimal list>
**Immediate next action:** <one concrete action>
```

If the next step is discovery, ask one strong opening question and include your recommended answer. Do not ask a long list of questions.
