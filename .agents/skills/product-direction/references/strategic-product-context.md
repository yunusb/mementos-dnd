# Strategic Product Context

Use this when product outcome, actors, impacts, scope, or strategic product posture are unclear or need consolidation.

## Discovery Stance

- Ask one question at a time.
- Recommend a default answer and explain the consequence.
- Challenge conflicting terminology immediately.
- Inspect docs/code when they can answer better than the user.
- Capture stable decisions; keep unstable ideas as assumptions or open questions.

## Product Questions

Prefer the highest-risk question first:

1. What product outcome should this support?
2. Whose behavior must change for that outcome to happen?
3. What should that actor start, stop, or do differently?
4. What product capability might cause that behavior change?
5. What must be true for that capability to create the impact?
6. How would we know the behavior changed?

Keep candidate capabilities as hypotheses until accepted. Do not convert them into User Stories or Tasks here.

## Product Direction Output

Stable answers belong in `docs/PRODUCT_DIRECTION.md`.

Detailed discovery history belongs in the relevant milestone discovery folder:

- `docs/product/milestones/M###/discovery/CHECKPOINT.md`
- `docs/product/milestones/M###/discovery/DECISIONS.md`
- `docs/product/milestones/M###/discovery/questions.jsonl`

Do not duplicate long discovery traces into the root product direction doc.
