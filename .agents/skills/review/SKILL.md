---
name: review
description: Review and critique discovery checkpoints, design direction, architecture direction, Milestone/User Story plans, Task breakdowns, implementation diffs, validation evidence, rendered product surfaces, and lifecycle consistency. Use before implementation when a plan needs critique and after implementation before handoff or commit. Do not create plans, tasks, architecture decisions, retrospectives, production code, or handoff records.
---

# Review

Provide independent critique before work proceeds or is treated as complete.

Use this as a quality gate. A review produces findings and recommends the next workflow; it does not fix the work itself.

## Non-goals

- Do not write production code.
- Do not create or change Milestones, User Stories, Tasks, ADRs, architecture direction, or design direction.
- Do not perform retrospectives or lessons-learned analysis; use `retrospective`.
- Do not update handoff records; route accepted findings to `handoff-writer`.
- Do not rubber-stamp work because tests pass.

## First Actions

1. Read `AGENTS.md` and `docs/STATE.md`.
2. Identify the review target: discovery, design direction, architecture direction, Milestone/User Story plan, Task breakdown, implementation diff, validation output, rendered product surface, or lifecycle state.
3. Inspect only relevant docs, diffs, tests, logs, screenshots, browser state, and validation output.
4. Choose the review mode and load only the relevant reference.

## Reference Map

- `references/review-contract.md` - use for output structure and severity.
- `references/planning-review-rubric.md` - use for discovery, design, milestone, architecture, and task plans.
- `references/implementation-review-rubric.md` - use for changed code or completed Tasks.
- `references/validation-review-rubric.md` - use for test/coverage/build/evidence checks.
- `references/product-surface-review-rubric.md` - use for rendered UI, screenshots, app surfaces, mobile/desktop, accessibility, and state clarity.
- `references/lifecycle-drift-review.md` - use for stale next steps, conflicting docs, or workflow-state drift.

## Review Loop

1. State the scope and source artifacts.
2. Reconstruct expected intent from product, design, architecture, story, and task docs.
3. Compare the target against that intent.
4. Check traceability, boundaries, validation, risks, and missing evidence.
5. Classify findings by severity.
6. Recommend the next workflow.

## Task Completion Gate

For completed implementation Tasks, review before handoff or commit:

- scope: diff only does the Task;
- boundaries: core, adapters, UI, server-only code, and generated files stay in their layers;
- TDD evidence: present or explicitly not applicable;
- validation: fresh commands match the Task Definition of Done;
- product surface: rendered-screen evidence exists for meaningful frontend work;
- cleanup: no required dev servers, watch processes, or temporary artifacts remain undocumented.

Passing review means "safe to hand off and commit", not "future Tasks are done".

## Output Contract

```markdown
## Review Report

**Review target:** <artifact/work reviewed>
**Review mode:** Product | Design | Architecture | Task | Implementation | Validation | Product surface | Lifecycle drift | Mixed
**Source intent:** <docs and accepted facts used>
**Verdict:** Pass | Pass with follow-ups | Blocked
**Findings:** <severity, evidence, impact, recommendation, owner skill>
**Traceability:** <product/design/architecture/story/task -> validation status>
**Missing evidence:** <tests/docs/logs/screenshots not found>
**Risks / assumptions:** <summary>
**Recommended next skill:** product-discovery | design-direction | milestone-planner | architecture-direction | task-breakdown | implementation skills | retrospective | handoff-writer
```

