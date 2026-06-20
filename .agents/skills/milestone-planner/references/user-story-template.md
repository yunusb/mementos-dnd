# User Story Template

Use this template when creating individual User Story files under `docs/product/milestones/M###/user-stories/`.

```markdown
# US-### - <Story Title>

## Status

proposed | accepted | in-progress | completed | superseded

## Story Type

Product User Story | Technical Story / Enabler

## Story

As a `<actor>`, I want <behavior>, so that <impact>.

## Primary User Flow

For user-facing or release-relevant stories: actor, start state, user actions, terminal product state, durable side effects, and substitutions/owners.

For backend-only stories: Not applicable, with reason.

## Acceptance Criteria

- Given <context>, when <action/event>, then <observable result>.

## Rules / Edge Cases

- <rule or edge case>

## Dependencies

- <production dependency, "None", or "None in production">
- <optional independent validation setup, e.g. "For independent validation, use a seeded draft; processing does not need to run.">
- <optional release-readiness note when seeded/fake validation leaves a real integration/provider/deployment path to be proven later>

## Non-goals

- <out-of-scope behavior>

## Open Questions

- Blocking: ...
- Non-blocking: ...

## Source

- Milestone: [M###.md](../M###.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
```
