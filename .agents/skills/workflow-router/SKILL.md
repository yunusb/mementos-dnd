---
name: workflow-router
description: Route Codex work through collaborative discovery first and disciplined engineering second. Use at the start of repository/product work to decide whether to run product-discovery, milestone-planner, architecture-direction, task-breakdown, implementation skills, review-and-retrospective, or handoff-writer. Do not use for pure explanations, isolated syntax questions, or already-scoped mechanical edits.
---

# Workflow Router

Choose the next workflow. Do not create milestones, user stories, tasks, architecture decisions, or implementation plans here. Route the work, enforce readiness gates, and keep the process lightweight.

## Principles

- Shared understanding before planning; planning before implementation.
- Ask only enough to route. Deep questioning belongs to `product-discovery`.
- Use Milestone, User Story, and Task. Do not use “slice” as a workflow term.
- Load the smallest useful workflow, not every skill.
- Continue active work when repo state shows a current milestone/story/task, unless the user changes priority.

## Cheap context check

Inspect only what is needed to route:

1. Repo instructions: `AGENTS.md`, nested `AGENTS.md`, and equivalent local guidance if present.
2. Work state when the request may change the repo: `docs/HANDOFF.md`, `docs/WORKFLOW_STATE.md`, `docs/MILESTONES.md`, `docs/product/milestones/**` if present.
3. Domain/architecture docs only when needed: `docs/CONTEXT_MAP.md`, `docs/contexts/**/CONTEXT.md`, `docs/ARCHITECTURE_DIRECTION.md`, `docs/TECHNICAL_DIRECTION.md`, ADRs.

If no docs exist yet, route toward discovery instead of inventing structure prematurely.

## Routing table

| Next skill | Use when |
|---|---|
| `product-discovery` | Need is vague, strategic, domain-heavy, user-facing, terminology is unclear, actors/impact/boundaries are unclear, or Impact Mapping/Event Storming/DDD language is needed. |
| `milestone-planner` | A candidate Milestone and discovery are stable enough to promote into User Stories and acceptance criteria. |
| `architecture-direction` | Product/domain intent is understood and technical direction, bounded contexts, integration boundaries, persistence, deployment shape, or ADRs are needed. |
| `task-breakdown` | Milestone and User Stories exist, architecture constraints are known enough, and concrete Tasks/sequencing/validation are needed. |
| implementation skills | Tasks are accepted, architecture constraints are known, validation expectations are clear, and the user wants execution. |
| `review-and-retrospective` | Work or a plan needs critique, validation, risk review, or lessons learned. |
| `handoff-writer` | Decisions, docs, plans, tasks, implementation, validation, or open risks changed and continuity is needed. |

## Readiness gates

- No proposed Milestone before enough discovery to state the intended product outcome. A lightweight `discovering` shell is allowed.
- No User Stories before the Milestone outcome and primary actors are clear.
- No Tasks before User Stories and acceptance criteria are clear.
- No implementation before Tasks, architecture constraints, and validation expectations are clear.
- No major technical direction before domain language, boundaries, and business forces are understood.
- No final handoff after state-changing work without recording decisions, open questions, and next action.

## Depth signal

Use depth only to decide how much process is justified:

- `D0` — discussion, explanation, or inspection only.
- `D1` — mechanical local edit with known intent.
- `D2` — one defined Task with low architectural risk.
- `D3` — new User Story, domain behavior, persistence, API, integration, or cross-file change.
- `D4` — new Milestone, architecture direction, security, infrastructure, migration, deployment, or irreversible risk.

When in doubt, route toward `product-discovery` or `architecture-direction` rather than coding.

## Output contract

Return:

```markdown
## Router Decision

**Detected depth:** D0-D4
**Current lifecycle stage:** Discovery | Milestone Planning | Architecture Direction | Task Breakdown | Implementation | Review | Handoff
**Next skill:** <skill-name>
**Why:** <one or two sentences>
**Coding allowed:** Yes | No
**Docs to inspect/update:** <minimal list>
**Immediate next action:** <one concrete action>
```

If the next step is discovery, ask one strong opening question and include your recommended answer. Do not ask a long list of questions.
