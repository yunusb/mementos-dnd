---
name: retrospective
description: Run a blameless learning review after a completed task set, milestone, failed workflow, incident, user-reported process failure, or significant drift. Use to extract lessons, process changes, follow-up actions, and docs updates. Do not perform normal pre-commit review, write production code, create Tasks, or update handoff records directly.
---

# Retrospective

Use retrospectives to improve the system after meaningful work, failure, drift, or surprise.

This is not the normal review gate. Use `review` before implementation is accepted. Use `retrospective` when there is something to learn.

## Non-goals

- Do not write production code.
- Do not perform implementation review; use `review`.
- Do not create Milestones, User Stories, Tasks, ADRs, or direction docs.
- Do not update handoff records directly; route accepted outcomes to `handoff-writer`.
- Do not assign blame.

## First Actions

1. Read `AGENTS.md` and `docs/STATE.md`.
2. Identify the retrospective target: completed task set, milestone, incident, failed attempt, UX miss, validation gap, lifecycle drift, or process issue.
3. Inspect only relevant docs, reviews, diffs, validation output, screenshots, and user feedback.
4. Load the relevant reference.

## Reference Map

- `references/retrospective-contract.md` - use for normal retrospectives.
- `references/incident-retrospective.md` - use for failed workflows, security/privacy issues, or broken user journeys.
- `references/milestone-retrospective.md` - use after a milestone or large task set.
- `references/process-improvement-rubric.md` - use when changing workflow, skills, or docs.

## Retrospective Loop

1. State intended outcome and actual outcome.
2. Separate symptoms from root causes.
3. Identify what worked, what failed, what surprised us, and what we learned.
4. Convert lessons into concrete follow-ups.
5. Recommend whether `handoff-writer`, `design-direction`, `architecture-direction`, `task-breakdown`, or implementation should run next.

## Output Contract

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
**Recommended next skill:** product-discovery | design-direction | milestone-planner | architecture-direction | task-breakdown | review | handoff-writer
```

