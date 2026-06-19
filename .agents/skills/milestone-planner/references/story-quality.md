# Story Quality Reference

Use this only when Milestones or User Stories need deeper quality review.

## Contents

- Milestone checks
- User Story checks
- Sizing and splitting
- Dependencies
- Acceptance criteria
- Common smells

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

## Sizing and splitting

Evaluate size before routing to task breakdown. `task-breakdown` creates technical Tasks; it should not be used to discover that product stories are actually several stories.

Ask:

- Can the story be demonstrated independently? If it needs the whole product pipeline, split it or add seeded/fake validation dependencies, while separately tracking any real pipeline work needed before release readiness.
- Does it have one main user-visible outcome? If it contains several independently valuable outcomes, split it.
- Does it cross multiple major product behaviors, such as status display, generated output, editing, retry, and deletion? If yes, split along user-visible outcomes.
- Are unresolved architecture decisions blocking implementation? Keep the product story if the outcome is still coherent, but mark the architecture question clearly before implementation.
- Could the story be validated in a short iteration with BDD-style acceptance criteria? If not, split it.
- Would the split create only a horizontal technical task, such as database, endpoint, service, UI, or wiring? If yes, do not split it as a User Story; leave that for `task-breakdown`.
- Can a user or stakeholder understand the value without hearing implementation details? If not, it is probably a Task, not a User Story.

Prefer splits like:

- Search draft transcript.
- Correct draft transcript text.
- Map speaker labels.
- Retry a failed processing step.

Avoid splits like:

- Create transcript table.
- Add transcript API endpoint.
- Build transcript service.
- Wire transcript UI.

When dependencies remain, separate production sequencing from independent validation:

```markdown
## Dependencies

- US-006 provides the normal draft transcript path in production.
- For independent validation, use a seeded transcript draft; processing does not need to run.
- Real transcript production is owned by TS-006A and blocks Milestone completion until proven or explicitly deferred.
```

When using this pattern, do not imply that the real production path is complete. If the Milestone depends on that path, record same-story ownership, a nearby Technical Story / Enabler, or a later planning gate for the real integration/provider/deployment work. Prefer pulling real-path proof forward over a late catch-all integration story.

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
- Story bundles several outcomes: search, edit, map, retry, and publish in one story.
- Story can only be accepted by running the entire happy path when seeded or fake prerequisites would prove its behavior. The reverse is also a smell: seeded or fake prerequisites are treated as proving release readiness for a real integration/provider path.
- Seeded or fake prerequisites are allowed but have no real-path owner.
- Technical plumbing is deferred into one broad end-of-milestone bucket instead of being pulled forward through nearby Technical Stories / Enablers.
- Story is split into technical layers instead of user-visible outcomes.
- Actor is fake: `As the system` when a real human or external system is responsible.
- Benefit is vague: `so that it works`.
- Acceptance criteria describe implementation rather than behavior.
- Story uses a term that conflicts with `CONTEXT.md`.
- Important business rules live only in the story and not in context/domain docs.
- Story promises behavior that its acceptance criteria do not confirm.
- Milestone scope or success signals are only implied by stories, not traceable to them.
- Vague references like "accepted sections" or "existing rules" do not link to, name, or enumerate the source.
