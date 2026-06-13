# Planning Review Rubric

Use for product direction, Milestones, User Stories, architecture direction, and Task breakdowns.

## Checks

- Product fit: actor, job, outcome, and success signal are clear.
- Design fit: look/feel/state direction supports the product outcome and remains implementation-agnostic at direction level.
- Architecture fit: technical choices support product direction without leaking implementation into product-facing docs.
- Story fit: acceptance criteria are observable and independently valuable.
- Task fit: tasks are executable, sequenced, bounded, and validated.
- Traceability: product -> design -> architecture -> story -> task is coherent.
- Open questions: blockers are explicit and routed to the right workflow.
- Release readiness: Milestone success signals and accepted architecture constraints that require real integrations/providers/deployment paths are covered by executable Tasks, explicitly deferred, or tracked with a named later gate. Seeded data, fake adapters, and mocked providers can support independent story validation, but they do not by themselves satisfy a deployable MVP capability.

## Common Findings

- Direction docs contain implementation tasks.
- Architecture is driving product or design instead of supporting it.
- Frontend tasks exist without a story design doc or explicit design-not-applicable note.
- Tasks mix unrelated outcomes or cannot be validated.
- Later User Stories proceed while an earlier release-critical integration path remains only fake/local/seeded and untracked.
