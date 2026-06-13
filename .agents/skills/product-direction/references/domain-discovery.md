# Domain Discovery

Use this when product direction needs domain language, lifecycle, business rules, bounded contexts, commands, events, policies, or invariants.

## EventStorming-Lite Prompts

1. What important thing has happened in the product when this flow succeeds? Use past tense.
2. What command, decision, or trigger caused that event?
3. Who or what initiated the command?
4. What policy or business rule decides whether the command is allowed?
5. What can fail, expire, conflict, be cancelled, or need compensation?
6. Which external system participates?
7. Which concept or context owns the rule?
8. Which event tells another context that something changed?

Avoid software design until the product/domain flow is stable.

## Ubiquitous Language Prompts

1. What should we call this concept in product conversations and code?
2. What is this concept explicitly not?
3. Does this term mean something else in another context?
4. What states can this concept be in?
5. What invariant must always hold?
6. Which synonym should be retired or avoided?

## Bounded Context Prompts

1. Which context owns the decision?
2. Which context only observes the result?
3. What information crosses the boundary?
4. Does the same word have different meanings across contexts?
5. Is this core domain, supporting domain, generic capability, or external system?

## Documentation Model

Use the smallest useful doc set:

- `docs/PRODUCT_DIRECTION.md`: stable product and experience direction rollup.
- `docs/CONTEXT_MAP.md`: current and candidate bounded contexts plus split triggers.
- `docs/contexts/<context>/CONTEXT.md`: ubiquitous language only.
- `docs/contexts/<context>/RULES.md`: actors, events, commands, lifecycle, invariants, external systems.
- `docs/product/milestones/M###/discovery/CHECKPOINT.md`: coherent milestone-level discovery checkpoint.
- `docs/product/milestones/M###/discovery/DECISIONS.md`: accepted product/domain decisions.
- `docs/product/milestones/M###/discovery/questions.jsonl`: append-only question trace.

Do not let one file become scratchpad, checkpoint, decisions, and domain language at once.
