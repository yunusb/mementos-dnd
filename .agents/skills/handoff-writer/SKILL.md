---
name: handoff-writer
description: Use when accepted decisions, docs, plans, tasks, code changes, validation, risks, or next actions must be preserved for future sessions. Update STATE/domain/work docs from accepted facts only. Do not discover, plan, review, create tasks, or write code.
---

# Handoff Writer

Record what future sessions must know. Preserve accepted state, decisions, validation, risks, and the next useful action.

```text
Accepted work/decision -> Handoff -> Future session can continue without rediscovery
```

This skill writes continuity. It does not create new product, architecture, task, or implementation decisions.

## Non-goals

- Do not write production code.
- Do not create new Milestones, User Stories, Tasks, ADRs, product direction, or architecture direction.
- Do not perform review; use `review`.
- Do not perform retrospective; use `retrospective`.
- Do not invent validation evidence, decision rationale, or user approval.
- Do not convert guesses into facts.
- Do not overwrite domain language or decisions without preserving the conflict and source.
- Do not create a huge transcript summary; record only durable continuity.
- Do not move the active Task forward after implementation until review findings and validation evidence have been recorded.

## First actions

1. Read repo instructions: `AGENTS.md`, nested `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, or equivalents.
2. Identify the source event: product-direction checkpoint, accepted Milestone/User Stories, architecture direction, Task breakdown, implementation result, review report, retrospective, incident, or user decision.
3. Inspect only relevant memory: `docs/STATE.md`, `docs/PRODUCT_DIRECTION.md`, `docs/DESIGN.md`, `docs/MILESTONES.md`, `docs/product/**`, `docs/contexts/**`, `docs/ARCHITECTURE_DIRECTION.md`, `docs/decisions/**`, `docs/work/**`, `docs/reviews/**`, and `docs/retrospectives/**`.
4. Inspect changed files, diffs, tests, command output, or validation artifacts only when implementation or validation occurred.
5. Choose the smallest doc update that preserves continuity.

If the source state is unclear, ask one blocking question or route to the previous workflow. Do not fill gaps with assumptions.

## What to record

Always separate:

- accepted facts;
- explicit assumptions;
- open questions;
- validation evidence;
- risks;
- release-readiness gaps as defined by `../task-breakdown/references/release-evidence-contract.md`;
- validation substitutions and their real-path owners when fake/seeded/mock/local-only evidence remains in play;
- durable product-surface evidence status for meaningful UI work, including screenshot/redaction gaps when relevant;
- next action;
- recommended next skill.

Use exact project language. Keep names stable across docs. If terminology conflicts with existing docs, record the conflict and route to `product-direction` instead of silently renaming concepts.

## Canonical lifecycle state

`docs/STATE.md` is the canonical source for current lifecycle stage, readiness flags, recommended next skill, open blockers, and next action. Do not recreate legacy lifecycle pointer files or competing current-state docs.

When writing handoff after a stage transition or accepted decision, run a lifecycle consistency sweep:

- update `docs/STATE.md` first;
- check current-looking headings in milestone, discovery, architecture, context, and work docs: `Recommended Next Skill`, `Next Action`, `Open Questions`, `Open Technical Questions`;
- update stale current pointers, or relabel them as historical/phase-local and point to `docs/STATE.md`;
- reclassify resolved open questions as accepted, deferred, or non-blocking future work;
- if moving to the next independent User Story while a release-readiness gap remains, record the gap, whether it blocks the next story or only MVP/release readiness, and the later gate or workflow that should plan/close it. If the gap's timing or owner is unclear, route to `architecture-direction`, `task-breakdown`, or `review`.
- do not rewrite old history just to make it look current.

## Handoff modes

Choose the mode that matches the source event.

| Mode                      | Record                                                                                                                                                                                                           |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product-direction handoff | goal, actors, desired impacts, canonical terms, product-surface direction, visual context, candidate bounded contexts, events/commands/policies, rules, assumptions, open questions, docs touched, next workflow |
| Milestone handoff         | accepted/draft Milestone, User Stories, acceptance criteria, success signals, affected contexts, scope boundaries, open product questions                                                                        |
| Architecture handoff      | accepted direction, ADRs/candidates, technical constraints, trade-offs, rejected options, risks, implementation implications                                                                                     |
| Task handoff              | accepted Tasks, dependencies, owner skills, validation expectations, sequencing, blocked/unblocked status                                                                                                        |
| Implementation handoff    | Task/User Story worked on, changed files, behavior changed, validation run/not run, failed checks, remaining risks, next Task                                                                                    |
| Review/retro handoff      | findings accepted, findings deferred, lessons learned, follow-up Tasks needed, process changes, next workflow                                                                                                    |
| Recovery handoff          | what failed, current repo state, safe rollback/continue point, commands already run, unresolved blockers                                                                                                         |

Read `references/handoff-doc-contracts.md` when creating or significantly changing continuity docs.

## Default document responsibilities

- `docs/STATE.md` — canonical current lifecycle stage, readiness flags, active Milestone/User Story/Task, blockers, release-readiness gaps, next action, and recommended next skill.
- `docs/MILESTONES.md` — milestone index only.
- `docs/product/milestones/**` — accepted Milestone/User Story state.
- `docs/contexts/<context>/CONTEXT.md` — stable ubiquitous language, rules, events, boundaries, invariants.
- `docs/PRODUCT_DIRECTION.md` — accepted product and product-surface direction.
- `docs/DESIGN.md` — accepted visual design context.
- `docs/ARCHITECTURE_DIRECTION.md` — accepted architecture and technical direction.
- `docs/decisions/ADR-*.md` — durable architecture decisions when accepted.
- `docs/work/**` — Task execution state, validation notes, changed areas, and next step.

Do not update every doc. Update only the docs needed to make future continuation safe.

## Handoff quality rules

A good handoff is:

- factual and source-grounded;
- short enough to read at session start;
- explicit about what is done, what is not done, and what is unknown;
- traceable from Milestone to User Story to Task when applicable;
- clear about validation status;
- clear about the next action and the next skill;
- stable enough that another agent can continue without re-asking solved questions.

A bad handoff:

- says “done” without validation evidence;
- hides failed tests or skipped checks;
- mixes speculation with accepted decisions;
- summarizes every conversation detail;
- changes scope or creates new Tasks silently;
- leaves the next action vague.

## Validation wording

Use one of these statuses:

- `Passed` — command/check/test was run and passed; include command or evidence.
- `Failed` — command/check/test was run and failed; include failure summary.
- `Not run` — validation was expected but not executed.
- `Manual only` — manually inspected; describe what was checked.
- `Blocked` — validation could not run; explain why.
- `Not applicable` — no validation was relevant; explain briefly.

Never imply validation happened if no evidence was provided.

## Update loop

1. Reconstruct the accepted state in 3-7 bullets.
2. Identify which docs must change and which must not.
3. Preserve old unresolved risks if they still apply.
4. Write concise updates using existing document style when present.
5. Add explicit open questions instead of resolving them silently.
6. Add the next action and next skill.
7. If implementation happened, include changed areas and validation status.
8. If planning or decisions changed, update traceability from Milestone -> User Story -> Task where applicable.
9. Run the lifecycle consistency sweep when state, readiness, recommended next skill, blockers, or next action changed.
10. For completed implementation Tasks, record whether review passed, whether TDD was applied or explicitly not applicable, which validation commands passed/failed/not run, whether coverage thresholds passed/failed/not run/not applicable, whether a commit is still pending, and whether runtime/context cleanup is done.
11. Before changing the canonical next action to a later User Story, check Milestone outcome/success signals, accepted architecture, ADRs, and recent validation for release-readiness gaps. It is acceptable to continue an independent story with fakes/mocks, but do not bury a deployable MVP blocker under "non-blocking" unless a planning or architecture artifact records when the real path will be implemented or explicitly defers it.
12. Return a summary of docs updated and remaining risks.

## Task transition handoff

When one Task finishes and the next Task is ready:

- update `docs/STATE.md` with the next `active_task` only after review and validation evidence exist;
- update the relevant work doc task status and validation notes;
- update milestone/story task pointers if they have current-looking next-task text;
- explicitly state that a commit must be created before starting the next Task when the Task changed files;
- confirm local dev servers, preview servers, watch processes, and temporary task artifacts are stopped or intentionally documented.

## Output contract

When writing docs, finish with:

```markdown
## Handoff Update

**Source event:** <product-direction | milestone | architecture | task-breakdown | implementation | review | retrospective | recovery>
**Docs updated:** <paths>
**Current state:** <brief factual summary>
**Validation status:** <Passed | Failed | Not run | Manual only | Blocked | Not applicable>
**Commit status:** <Committed | Pending | Not applicable>
**Runtime cleanup status:** <Done | Documented running | Not applicable>
**Open questions / risks:** <bullets>
**Next action:** <one concrete action>
**Recommended next skill:** <workflow-router | product-direction | milestone-planner | architecture-direction | task-breakdown | implementation skill | review | retrospective>
```

When no doc update is safe, return:

```markdown
## Handoff Blocked

**Reason:** <missing accepted state/evidence/approval>
**Needed input:** <one blocking question or artifact>
**Recommended next skill:** <skill-name>
```
