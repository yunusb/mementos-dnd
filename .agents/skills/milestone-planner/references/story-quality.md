# Story Quality Reference

Use this only when Milestones or User Stories need deeper quality review.

## Milestone checks

A good Milestone is outcome-oriented:

- names the behavior or business outcome that should change;
- identifies actors and affected bounded contexts;
- has an achievement boundary;
- separates scope from non-goals;
- exposes assumptions, risks, and unresolved decisions;
- does not encode technical layers as the Milestone itself.

Bad Milestone titles:

- `Build booking backend`
- `Create admin CRUD`
- `Add PostgreSQL tables`

Better Milestone titles:

- `Guests can reserve availability before payment`
- `Hosts can resolve booking conflicts before confirmation`
- `Operators can detect failed payment recovery cases`

## User Story checks

Use story quality heuristics, including INVEST, as a checklist rather than ceremony:

- **Independent** enough to reason about without relying on many unrelated stories.
- **Negotiable** as a product conversation, not a frozen implementation instruction.
- **Valuable** to an actor or the business.
- **Estimable** enough for later Task planning.
- **Small** enough to implement and validate incrementally.
- **Testable** through pass/fail acceptance criteria.

Also use the 3C model:

- **Card**: concise story statement.
- **Conversation**: assumptions, examples, edge cases, decisions.
- **Confirmation**: acceptance criteria and validation signals.

## Acceptance criteria

Acceptance criteria should be observable and pass/fail. Prefer concrete examples.

Useful forms:

```text
Given <context>
When <action/event>
Then <observable result>
```

or:

```text
- The user can ...
- The system rejects ... when ...
- The system records ...
- The state becomes ...
```

Include negative cases when they define the business rule.

## Common smells

- Story is a Task: `Create BookingHold table`.
- Story is too broad: `As an admin, I manage bookings`.
- Actor is fake: `As the system` when a real human or external system is responsible.
- Benefit is vague: `so that it works`.
- Acceptance criteria describe implementation rather than behavior.
- Story uses a term that conflicts with `CONTEXT.md`.
- Important business rules live only in the story and not in context/domain docs.
- Story promises behavior that its acceptance criteria do not confirm.
- Milestone scope or success signals are only implied by stories, not traceable to them.
- Vague references like "accepted sections" or "existing rules" do not link to, name, or enumerate the source.
