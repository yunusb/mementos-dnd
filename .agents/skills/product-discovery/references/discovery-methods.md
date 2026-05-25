# Discovery Methods

Use these prompts only when the next question is not obvious.

## Grill-with-docs stance

- Ask one question at a time.
- Recommend a default answer.
- Explain the consequence of accepting that default.
- Challenge conflicting terminology immediately.
- Inspect docs/code when they can answer better than the user.
- Capture stable decisions; keep unstable ideas as assumptions or open questions.

## Impact Mapping prompts

Use when the product outcome is unclear.

1. Goal: What business or product outcome should this support?
2. Actor: Whose behavior must change for that outcome to happen?
3. Impact: What should that actor start, stop, or do differently?
4. Capability: What product capability might cause that behavior change?
5. Assumption: What must be true for that capability to create the impact?
6. Evidence: How would we know the behavior changed?

Keep candidate capabilities as hypotheses. Do not convert them into User Stories or Tasks here.

## EventStorming-lite prompts

Use when the domain process or lifecycle is unclear.

1. What important thing has happened in the business when this flow succeeds? Use past tense.
2. What command, decision, or trigger caused that event?
3. Who or what initiated the command?
4. What policy or business rule decides whether the command is allowed?
5. What can fail, expire, conflict, be cancelled, or need compensation?
6. Which external system participates?
7. Which concept or context owns the rule?
8. Which event tells another context that something changed?

Avoid detailed software design until the product/domain flow is stable.

## Ubiquitous language prompts

Use when terms are fuzzy, overloaded, or inconsistent.

1. What should we call this concept in product conversations and code?
2. What is this concept explicitly not?
3. Does this term mean something else in another context?
4. What states can this concept be in?
5. What invariant must always hold?
6. Which synonym should be retired or avoided?

## Bounded-context prompts

Use when ownership or boundaries are unclear.

1. Which context owns the decision?
2. Which context only observes the result?
3. What information crosses the boundary?
4. Does the same word have different meanings across contexts?
5. Is this core domain, supporting domain, generic capability, or external system?

## Readiness prompts

Use when deciding whether to hand off.

1. Can we state the outcome without naming a technical solution?
2. Do we know the primary actors and desired behavior changes?
3. Do we have canonical terms for the key concepts?
4. Do we understand the main lifecycle, events, and states?
5. Are the remaining unknowns non-blocking for Milestone planning?
