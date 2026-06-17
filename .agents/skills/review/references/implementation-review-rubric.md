# Implementation Review Rubric

Use for code diffs or completed Tasks.

## Checks

- Scope matches the active Task.
- Core/domain/application remain framework-free.
- Drivers and driven adapters stay at boundaries.
- UI code does not own business rules.
- Route files compose product components when project rules require it.
- Existing patterns are reused before new abstractions.
- TDD evidence exists for behavior work or not-applicable reasoning is credible.
- Any `Real-path Evidence`, `Release-readiness Impact`, or Definition of Done claim is matched by actual executable evidence. Ports, SPIs, fake adapters, PGlite-only checks, mocked providers, seeded data, and idle entrypoints are not enough to close a promised real provider, queue, storage, auth, worker, deployment, or runtime path unless the Task explicitly names that as the scoped proof and records the remaining real-path gate.
- Hexagonal boundaries are not treated as completion by themselves: if the diff adds a port/SPI or adapter seam, verify that a concrete driven/driver path exists for the Task's promised runtime, or that the missing path is recorded as a release-readiness gap with a named later Task/gate.
- Sensitive data is not exposed in logs, URLs, browser storage, screenshots, or unauthenticated responses.
- Generated artifacts and temporary files are cleaned or documented.

## Output Priority

Findings first. Summaries come after findings.
