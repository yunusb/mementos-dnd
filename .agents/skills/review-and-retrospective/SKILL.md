---
name: review-and-retrospective
description: Review and critique discovery checkpoints, Milestone/User Story plans, architecture direction, Task breakdowns, implementation changes, validation evidence, and completed work. Use after planning, before implementation or merge, after implementation, or when a retrospective is needed. Check traceability, DDD language, architecture constraints, validation, risks, and lessons learned. Do not create Milestones, User Stories, Tasks, architecture decisions, production code, or handoff records; recommend the next workflow.
---

# Review and Retrospective

Provide independent critique and learning after planning or execution.

```text
Plan/work artifact -> Review -> Findings + recommendations -> Next workflow
Completed work -> Retrospective -> Lessons + follow-ups -> Handoff
```

This skill checks whether the work is coherent, validated, and aligned with discovery, product intent, and technical direction. It does not execute fixes.

## Non-goals

- Do not write production code while reviewing.
- Do not silently change scope, Milestones, User Stories, Tasks, ADRs, or architecture direction.
- Do not rubber-stamp work; find the strongest real objections.
- Do not create a large audit when a small review is enough.
- Do not invent missing evidence; mark it as missing.
- Do not update handoff records; route to `handoff-writer` after accepted findings or retrospective outcomes.
- Do not let implementation proceed to commit without an implementation/validation review when a Task was completed or materially changed.

## First actions

1. Read repo instructions: `AGENTS.md`, nested `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, or equivalents.
2. Identify the review target: discovery checkpoint, Milestone plan, User Stories, architecture direction, Task breakdown, implementation diff, validation output, incident, or completed work.
3. Inspect only relevant memory: `docs/HANDOFF.md`, `docs/WORKFLOW_STATE.md`, `docs/MILESTONES.md`, `docs/product/milestones/**`, `docs/contexts/**/CONTEXT.md`, `docs/ARCHITECTURE_DIRECTION.md`, relevant ADRs, and `docs/work/**`.
4. Inspect changed files, tests, logs, or command output only when reviewing implementation or validation.
5. Choose review mode: product review, architecture review, Task review, implementation review, validation review, retrospective, or mixed review.

If the target is unclear, ask one clarifying question before reviewing.

## Review loop

1. State the review scope and source artifacts.
2. Reconstruct the expected intent from discovery, Milestone, User Stories, Tasks, and architecture constraints.
3. Compare the target artifact against that intent.
4. Check traceability from product outcome to validation evidence.
5. Check DDD language, bounded-context ownership, architecture constraints, and non-goals.
6. Identify missing evidence, unsafe assumptions, scope creep, overengineering, and unowned risks.
7. Classify findings by severity.
8. Recommend the next workflow.

## Task completion review

For completed implementation Tasks, perform a focused self-review before handoff or commit:

1. Inspect the task definition, relevant architecture constraints, and changed files.
2. Check scope: confirm the diff only does the Task and does not silently start the next Task.
3. Check boundaries: core stays framework-free, adapters stay at boundaries, and generated or server-only files do not leak into UI/domain code.
4. Check TDD evidence: for behavior implementation, red-green-refactor evidence must exist or TDD must be explicitly marked not applicable with a credible reason.
5. Check validation evidence: fresh commands must match the Task's Definition of Done; coverage thresholds must be run or explicitly marked not applicable when code with automated tests changed; mark browser, provider, migration, or external checks as passed, blocked, or not applicable.
6. Check cleanup: no dev servers, watch processes, local preview servers, or temporary artifacts required for the Task should remain active before commit.
7. Report findings first. If findings require fixes, route back to implementation before `handoff-writer`.

Passing review means "safe to hand off and commit", not "future Tasks are done".

Read `references/review-and-retro-contracts.md` before creating review/retro docs or when the review needs a deeper rubric.

## Severity levels

- `Critical` — unsafe to continue: broken acceptance criteria, security/data risk, irreversible side effect, major architecture violation, or unvalidated high-risk behavior.
- `High` — likely to fail or create costly rework: missing important validation, unclear ownership, important scope mismatch, or unresolved technical decision.
- `Medium` — should be addressed soon: maintainability issue, documentation gap, edge case, terminology drift, weak test coverage, or unclear follow-up.
- `Low` — polish: naming, small docs improvement, minor cleanup, or non-blocking consistency issue.

Every finding must include evidence, impact, recommendation, and suggested owner skill.

## Review lenses

Use only the lenses relevant to the target:

- Product fit: does the artifact serve the desired impact and actors?
- Milestone/User Story fit: are acceptance criteria covered without hidden scope?
- DDD/domain fit: is ubiquitous language stable and are bounded contexts respected?
- Architecture fit: does the work respect accepted direction, ADRs, dependency rules, integration boundaries, and technical constraints?
- Task fit: are Tasks executable, sequenced, bounded, and validated?
- Implementation fit: does code stay inside the Task, avoid leakage between layers, and use existing conventions?
- TDD fit: was test-first used for behavior work, or was not-applicable reasoning explicit and defensible?
- Validation fit: do tests/checks prove important behavior and risks?
- Coverage fit: does numeric coverage evidence cover the relevant core/application or product behavior without replacing scenario assertions?
- Operations fit: are observability, rollback, migration, and failure modes handled when relevant?
- Documentation fit: are decisions, assumptions, and open risks captured in the right place?
- Lifecycle consistency fit: does `docs/STATE.md` agree with current-looking `Recommended Next Skill`, `Next Action`, readiness, and open-question sections elsewhere, or are older phase artifacts clearly labeled as historical?

## Lifecycle drift review

Use this focused mode when the user asks about stale next steps, duplicated workflow state, or inconsistent readiness. Inspect `docs/STATE.md` first, then only the docs that could conflict: milestone overview, discovery checkpoint, architecture direction, context docs, User Stories with open questions, and handoff/workflow pointers.

Classify each drift item as:

- `current-state conflict`: a doc disagrees with `docs/STATE.md` about stage, readiness, next skill, or next action;
- `stale open question`: a question was resolved by a later decision but still appears open;
- `historical recommendation`: a phase-local recommendation is still useful history but must be labeled so it is not mistaken for current state;
- `accepted deferral`: intentionally out of scope and not a blocker.

## Retrospective loop

Use retrospective mode after completed work, a failed attempt, incident, blocked Task, or delivered Milestone.

1. State intended outcome and actual outcome.
2. Compare planned Tasks/acceptance criteria against what happened.
3. Identify what worked, what failed, what surprised the team, and what was learned.
4. Separate root causes from symptoms.
5. Identify process improvements, documentation updates, architecture follow-ups, and product questions.
6. Recommend the next workflow and whether `handoff-writer` must run.

Keep retrospectives blameless and useful. Focus on system, process, assumptions, and feedback loops.

## Documentation behavior

Create or update review/retro docs only when requested, when findings are important, or when the work affects continuity:

- `docs/reviews/<date>-<topic>.md` for plan, architecture, Task, implementation, or validation reviews.
- `docs/retrospectives/<date>-<topic>.md` for completed work, failed attempts, incidents, or Milestone retrospectives.

Do not update `docs/HANDOFF.md` directly unless the user explicitly asks. Normally, route to `handoff-writer` with a concise summary of accepted findings, lessons, and next actions.

## Route next

- `product-discovery` when findings reveal unclear impact, actors, language, rules, or bounded context ownership.
- `milestone-planner` when Milestone/User Story scope or acceptance criteria are weak.
- `architecture-direction` when findings reveal unresolved technical decisions, boundary problems, integration risks, or missing ADRs.
- `task-breakdown` when Tasks are too broad, unsequenced, unvalidated, or misaligned with stories.
- implementation skills when findings are accepted and concrete Tasks already exist.
- `handoff-writer` when review/retro outcomes, decisions, open risks, or next actions must be preserved.

## Output contract

Return either:

```markdown
## Review Question

**Review target:** <artifact/work under review>
**Blocking ambiguity:** <one ambiguity>
**Question:** <one question>
**Recommended answer:** <recommendation and rationale>
**Consequence if accepted:** <what this enables or excludes>
**Recommended next skill:** review-and-retrospective | product-discovery | milestone-planner | architecture-direction | task-breakdown
```

or:

```markdown
## Review Report

**Review target:** <artifact/work reviewed>
**Review mode:** Product | Architecture | Task | Implementation | Validation | Mixed
**Source intent:** <Milestone/User Stories/Tasks/architecture docs used>
**Verdict:** Pass | Pass with follow-ups | Blocked
**Findings:** <severity, evidence, impact, recommendation, owner skill>
**Traceability:** <product outcome -> stories -> tasks -> validation status>
**Missing evidence:** <tests/docs/logs/decisions not found>
**Risks / assumptions:** <summary>
**Recommended next skill:** product-discovery | milestone-planner | architecture-direction | task-breakdown | implementation skills | handoff-writer
```

or:

```markdown
## Retrospective Report

**Work reviewed:** <Milestone/User Story/Task/session/incident>
**Intended outcome:** <what was expected>
**Actual outcome:** <what happened>
**What worked:** <facts>
**What did not work:** <facts>
**Lessons learned:** <actionable insights>
**Follow-up actions:** <action, owner skill, priority>
**Docs to update:** <minimal list>
**Recommended next skill:** product-discovery | milestone-planner | architecture-direction | task-breakdown | handoff-writer
```
