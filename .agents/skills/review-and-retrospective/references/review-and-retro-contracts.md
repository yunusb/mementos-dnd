# Review and Retrospective Contracts

Use this reference when a review is complex, persistent documentation is needed, or the main skill output is not enough.

## Review rubric

Apply only the relevant section. Do not turn every review into a full audit.

### Product and discovery

Check:

- Desired impact is clear and not replaced by a technical solution.
- Primary actors are named and their behavior change is observable.
- Candidate deliverables are linked to impact.
- Open questions are explicit and non-blocking for the current stage.
- Non-goals are strong enough to prevent scope creep.

Red flags:

- The plan says what to build but not why it matters.
- Actors are generic: `user`, `admin`, or `system`.
- The same term is used for multiple concepts.
- A technical deliverable is treated as the Milestone outcome.

### Milestone and User Stories

Check:

- Milestone is outcome-oriented.
- User Stories are stakeholder-visible capabilities or behaviors.
- Acceptance criteria are pass/fail and observable.
- Stories use canonical domain language.
- In-scope and out-of-scope boundaries are clear.

Red flags:

- Milestone name is a technical artifact: `Create API`, `Add database table`.
- Acceptance criteria describe implementation internals without product reason.
- Stories mix multiple actors, goals, or bounded contexts without explanation.
- Acceptance criteria cannot be verified.

### Architecture direction

Check:

- Technical direction supports the product/domain intent.
- Bounded-context ownership is explicit.
- Dependency direction and layer boundaries are respected.
- Data ownership, consistency, transactions, and migration implications are considered.
- Integration style is justified.
- ADR candidates exist for cross-cutting or expensive-to-reverse decisions.

Red flags:

- Architecture is chosen before domain/product forces are known.
- Infrastructure or framework choices leak into domain language.
- New dependency is introduced without trade-off or reversibility discussion.
- Persistence/concurrency risk is handled only in application code when stronger guarantees are required.

### Task breakdown

Check:

- Every Task maps to at least one User Story or acceptance criterion.
- Every acceptance criterion has a validation path.
- Tasks are ordered by dependency and risk reduction.
- Each Task has one primary owner skill.
- Broad Tasks are split or bounded.
- Spikes have a stop condition and decision output.

Red flags:

- Vague Tasks such as `build backend`, `implement frontend`, or `write tests`.
- Tasks mix unrelated concerns or multiple bounded contexts without reason.
- Validation is manual-only for important domain, data, security, payment, or infrastructure behavior.
- Task sequence hides a missing architecture decision.

### Implementation

Check:

- Code changes match accepted Tasks and do not add hidden scope.
- Domain language matches context docs.
- Business rules live in the correct layer.
- Framework, persistence, UI, or transport details do not leak into the domain model unless accepted by project convention.
- Existing conventions are followed.
- Error handling, edge cases, and failure modes are handled proportionally to risk.
- Tests prove important behavior, not just happy paths.

Red flags:

- Controller, route, or component contains business rules that belong in domain/application logic.
- Database schema defines business meaning absent from domain docs.
- Implementation changes accepted terminology.
- Tests assert implementation details while missing business behavior.
- Implementation fixes unrelated problems without recording scope expansion.

### Validation

Check:

- Validation maps to acceptance criteria and risks.
- Test types match behavior: domain/unit, application, integration, contract, UI, E2E, migration, build/typecheck/lint.
- Failure modes and edge cases are covered where important.
- External systems, migrations, concurrency, security, or payment paths have suitable evidence.
- Manual verification is described with steps and reason when automation is impractical.

Red flags:

- `Tests pass` without naming which tests.
- Only happy-path tests for domain-critical behavior.
- No evidence for concurrency, persistence, payment, security, or deployment risk.
- Broken or skipped tests are not explained.

## Review document contract

Path:

```text
docs/reviews/<YYYY-MM-DD>-<topic>.md
```

Template:

```markdown
# Review: <topic>

## Summary

- **Date:** <YYYY-MM-DD>
- **Review target:** <artifact/work reviewed>
- **Review mode:** Product | Architecture | Task | Implementation | Validation | Mixed
- **Verdict:** Pass | Pass with follow-ups | Blocked

## Source intent

- **Milestone:** <id/name or n/a>
- **User Stories:** <ids/names or n/a>
- **Tasks:** <ids/names or n/a>
- **Architecture direction / ADRs:** <paths or n/a>
- **Context docs:** <paths or n/a>

## Findings

| Severity | Finding | Evidence | Impact | Recommendation | Owner skill |
|---|---|---|---|---|---|
| Critical/High/Medium/Low | ... | ... | ... | ... | ... |

## Traceability

| Product outcome / acceptance criterion | Covered by | Validation evidence | Status |
|---|---|---|---|
| ... | ... | ... | Covered / Partial / Missing |

## Missing evidence

- <tests, docs, logs, decisions, or verification not found>

## Risks and assumptions

- <risk or assumption>

## Recommended next workflow

- **Next skill:** <skill>
- **Reason:** <why>
- **Immediate next action:** <action>
```

## Retrospective document contract

Path:

```text
docs/retrospectives/<YYYY-MM-DD>-<topic>.md
```

Template:

```markdown
# Retrospective: <topic>

## Summary

- **Date:** <YYYY-MM-DD>
- **Work reviewed:** <Milestone/User Story/Task/session/incident>
- **Status:** Completed | Partially completed | Blocked | Reverted | Failed

## Intended outcome

<What we expected to achieve.>

## Actual outcome

<What happened, with validation/status evidence.>

## What worked

- <fact>

## What did not work

- <fact>

## Surprises

- <unexpected behavior, constraint, or discovery>

## Root causes / contributing factors

- <process, assumption, technical, product, documentation, validation, or communication factor>

## Lessons learned

- <actionable lesson>

## Follow-up actions

| Priority | Action | Owner skill | Target doc/work item |
|---|---|---|---|
| High/Medium/Low | ... | ... | ... |

## Documentation updates needed

- <doc path and reason>

## Recommended next workflow

- **Next skill:** <skill>
- **Reason:** <why>
- **Immediate next action:** <action>
```

## Documentation rules

- Include evidence for each finding.
- Mark speculation as assumption.
- Keep retrospectives blameless.
- Separate `we know` from `we assume`.
- Convert repeated issues into process or skill improvements.
- Do not use review/retro docs as handoff docs; route to `handoff-writer` for continuity.
