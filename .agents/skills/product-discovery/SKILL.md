---
name: product-discovery
description: Product/domain discovery before design direction, architecture direction, milestone planning, task breakdown, or coding. Use for vague or complex needs, new capabilities, domain-heavy features, stakeholder outcomes, Impact Mapping, EventStorming-lite, ubiquitous language, bounded contexts, domain events, business rules, or "grill me with docs". Ask one question at a time, challenge assumptions against docs/code, and update DDD docs only as understanding stabilizes. May create a lightweight candidate Milestone shell, but not design direction, User Stories, Tasks, architecture plans, or implementation plans.
---

# Product Discovery

Create shared understanding before planning or engineering. Interview the user, clarify domain language, expose assumptions, and preserve stable product/domain knowledge.

## Non-goals

- Do not write production code.
- Do not create proposed Milestones, User Stories, Tasks, tickets, design direction, architecture plans, or ADRs.
- Only create or update a lightweight `discovering` Milestone shell when needed to anchor discovery.
- Do not ask a large questionnaire.
- Do not document guesses as facts.
- Do not force DDD jargon when plain product language is clearer.

## First actions

1. Read repo instructions: `AGENTS.md`, nested `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, or equivalents.
2. Inspect existing memory when useful: `docs/STATE.md`, `docs/HANDOFF.md`, `docs/WORKFLOW_STATE.md`, `docs/MILESTONES.md`, `docs/product/milestones/**`, `docs/CONTEXT_MAP.md`, `docs/contexts/**`, and product notes.
3. If docs or code can answer a question, inspect them instead of asking the user.
4. Classify the request: new capability, changed behavior, unclear domain problem, technical idea hiding a product need, or bug/incident needing discovery.
5. Maintain a lightweight board: Goal, Actors, Desired Impacts, Candidate Deliverables, Domain Events, Commands, Policies, Concepts, Bounded Contexts, Decisions, Open Questions.

## Discovery loop

Repeat until the model survives consolidation:

1. Summarize current understanding in 3-5 bullets.
2. Identify the highest-risk ambiguity.
3. Ask one high-leverage question.
4. Explain why it matters.
5. Provide a recommended answer/default and consequence.
6. Wait for user feedback before asking the next question.
7. Challenge vague, overloaded, or conflicting terms immediately.
8. Update docs only after a decision crystallizes.
9. Append accepted answers to `questions.jsonl` when the Milestone has a discovery folder.

## Question order

Prefer this order, but follow the highest-risk ambiguity: outcome, actors, scenarios, language, event flow, boundaries, constraints, readiness.

## Techniques

- Impact Mapping: connect `Goal -> Actors -> Impacts -> Candidate Deliverables`.
- EventStorming-lite: capture `Command -> Event -> Policy -> Read model -> Hotspot`.
- DDD: stabilize ubiquitous language, rules, lifecycle, bounded contexts, relationships, and invariants.
- Read `references/discovery-methods.md` only when method choice is unclear or the session is complex.
- Read `references/doc-contracts.md` before creating or restructuring discovery/domain docs.

## Documentation model

Use the smallest useful doc set:

- `docs/STATE.md`: current lifecycle state and next action.
- `docs/MILESTONES.md`: index of stable Milestone IDs and evolving names.
- `docs/product/milestones/M###/M###.md`: lightweight candidate Milestone shell, status `discovering`.
- `docs/product/milestones/M###/discovery/CHECKPOINT.md`: current coherent product model.
- `docs/product/milestones/M###/discovery/DECISIONS.md`: accepted product/domain decisions.
- `docs/product/milestones/M###/discovery/questions.jsonl`: append-only question trace.
- `docs/CONTEXT_MAP.md`: current and candidate bounded contexts plus split triggers.
- `docs/contexts/<context>/CONTEXT.md`: ubiquitous language only.
- `docs/contexts/<context>/RULES.md`: actors, events, commands, lifecycle, invariants, external systems.

Do not let one file become scratchpad, checkpoint, decisions, and domain language at once. Mark unresolved points as `Blocking` or `Non-blocking`.
Use stable folder IDs such as `M001`; keep the evolving Milestone name in `docs/MILESTONES.md` and `M###.md`.

## Bounded-context discipline

- Do not create a bounded context just because a capability exists.
- Keep a candidate inside the current context until language, rules, lifecycle, ownership, or relationships diverge.
- For every candidate context, record split triggers: what evidence would force it to become a real bounded context later?
- If only one current context is justified, say why and list candidates in `CONTEXT_MAP.md`.

## Consolidation gate

Do not route to `design-direction`, `architecture-direction`, or `milestone-planner` until all are true:

- `CHECKPOINT.md` states the product outcome without naming a technical solution.
- Primary actors and desired behavior changes are known.
- Key terms are named in `CONTEXT.md`.
- Core rules, events, commands, lifecycle, and constraints are documented.
- One reference happy path is walked end to end.
- At least three edge/failure scenarios are tested.
- Bounded contexts are challenged and split triggers are recorded.
- Accepted decisions are separate from question history.
- A candidate Milestone shell exists and links to its discovery folder.
- Remaining open questions are explicit and non-blocking for planning.
- `STATE.md` says `discovery_ready: true` and names the next skill.

If product value or domain language is still unclear, continue discovery. If product-surface direction is next, route to `design-direction`. If technical trade-offs or boundaries are next, route to `architecture-direction`. If roadmap shape is next, route to `milestone-planner`.

## Output

During discovery, return `## Discovery Question` with current understanding, highest-risk ambiguity, one question, why it matters, recommended answer, consequence, and docs checked.

At consolidation, return `## Discovery Checkpoint` with goal, actors, language, contexts, events/commands/policies, rules, scenario evidence, open questions, docs updated, recommended next skill, and why.
