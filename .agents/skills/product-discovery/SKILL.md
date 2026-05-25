---
name: product-discovery
description: Product/domain discovery before milestone planning, architecture direction, task breakdown, or coding. Use for vague or complex needs, new capabilities, domain-heavy features, stakeholder outcomes, Impact Mapping, EventStorming-lite, ubiquitous language, bounded contexts, domain events, business rules, or "grill me with docs". Ask one question at a time, challenge assumptions against docs/code, and update DDD docs only as understanding stabilizes. Do not create Milestones, User Stories, Tasks, architecture plans, or implementation plans.
---

# Product Discovery

Create shared understanding before product planning or engineering. Interview the user, clarify domain language, expose assumptions, and preserve stable product/domain knowledge.

## Non-goals

- Do not write production code.
- Do not create Milestones, User Stories, Tasks, tickets, architecture plans, or implementation plans.
- Do not ask a large questionnaire.
- Do not document guesses as facts.
- Do not force DDD jargon when plain product language is clearer.
- Do not create ADRs; only flag ADR candidates for `architecture-direction`.

## First actions

1. Read repo instructions first: `AGENTS.md`, nested `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, or equivalents.
2. Inspect existing memory only when useful: `docs/HANDOFF.md`, `docs/WORKFLOW_STATE.md`, `docs/CONTEXT_MAP.md`, root `CONTEXT.md`, `docs/contexts/**/CONTEXT.md`, `docs/decisions/**`, and product notes.
3. If docs or code can answer a question, inspect them instead of asking the user.
4. Classify the request: new capability, changed behavior, unclear domain problem, technical idea hiding a product need, or bug/incident requiring discovery.
5. Start a lightweight discovery board: Goal, Actors, Desired Impacts, Candidate Deliverables, Domain Events, Commands, Policies, Concepts, Bounded Contexts, Decisions, Open Questions.

## Discovery loop

Repeat until understanding is stable enough for `milestone-planner` or `architecture-direction`:

1. Summarize current understanding in 3-5 bullets.
2. Identify the highest-risk ambiguity.
3. Ask one high-leverage question.
4. Explain why the question matters.
5. Provide a recommended answer/default and its consequence.
6. Wait for user feedback before asking the next question.
7. Challenge vague, overloaded, or conflicting terms immediately.
8. Update the working discovery board.
9. Create or update docs only when a decision has crystallized.

## Question order

Prefer this order, but follow the highest-risk ambiguity:

1. Outcome: why are we doing this and what behavior should change?
2. Actors: who decides, benefits, operates, pays, supports, or is constrained?
3. Scenarios: happy path, edge cases, exceptions, and failure modes.
4. Language: canonical terms, lifecycle states, and forbidden synonyms.
5. Event flow: what happened, what triggered it, what reacted, and which external systems participated?
6. Boundaries: which bounded context owns which rules, data, decisions, and language?
7. Constraints: compliance, security, performance, UX, operations, data, and business limits.
8. Readiness: what must be true before planning can start?

## Techniques

Use methods lightly. Do not turn discovery into ceremony.

- Use Impact Mapping to connect `Goal -> Actors -> Impacts -> Candidate Deliverables`.
- Use EventStorming-lite to discover events, commands, actors, policies, read models, external systems, domain concepts, and hotspots.
- Use DDD to stabilize ubiquitous language, bounded contexts, context relationships, invariants, and ownership.
- Read `references/discovery-methods.md` when the method choice is ambiguous or the session is complex.
- Read `references/doc-contracts.md` before creating or updating discovery/domain docs.

## Documentation behavior

Create or update the smallest useful doc set:

- `docs/CONTEXT_MAP.md` for bounded context relationships.
- `docs/contexts/<context>/CONTEXT.md` for context-specific language, rules, events, and boundaries.
- `docs/contexts/<context>/DECISIONS.md` for stable product/domain decisions.
- `docs/product/discovery/<topic>.md` for long-running discovery notes.

Mark unresolved points as `Open Question`. Mark assumptions explicitly. Do not overwrite existing language without calling out the conflict.

## Readiness for handoff

Discovery can hand off when most of these are true:

- the product outcome is stated without naming a technical solution;
- primary actors and desired behavior changes are known;
- key terms are named in ubiquitous language;
- obvious terminology conflicts are resolved;
- main lifecycle states or domain events are known;
- critical business rules, invariants, and constraints are documented;
- candidate bounded contexts are identified, or a single-context model is justified;
- remaining open questions are explicit and non-blocking for planning.

If the next uncertainty is product value or domain language, continue discovery. If the next uncertainty is roadmap shape, hand off to `milestone-planner`. If the next uncertainty is technical trade-off or system design, hand off to `architecture-direction`.

## Output during active discovery

```markdown
## Discovery Question

**Current understanding:** <3-5 bullets>
**Highest-risk ambiguity:** <one ambiguity>
**Question:** <one question>
**Why it matters:** <short reason>
**Recommended answer:** <recommendation and rationale>
**Consequence if accepted:** <what this implies>
**Docs/code checked:** <paths or "not checked yet">
```

## Output at a checkpoint

```markdown
## Discovery Checkpoint

**Goal / desired impact:** ...
**Actors:** ...
**Canonical language:** ...
**Candidate bounded contexts:** ...
**Key events / commands / policies:** ...
**Rules and invariants:** ...
**Constraints / non-goals:** ...
**Open questions:** ...
**Docs to create/update:** ...
**Recommended next skill:** product-discovery | milestone-planner | architecture-direction
**Why:** <one or two sentences>
```
