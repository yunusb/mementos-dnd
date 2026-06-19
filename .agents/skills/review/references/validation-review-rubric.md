# Validation Review Rubric

Use for test, coverage, build, migration, browser, and evidence reviews.

## Checks

- Commands are fresh and match the Task Definition of Done.
- Unit/application tests cover core behavior when relevant.
- Integration tests cover adapters, migrations, remote functions, and local persistence when relevant.
- Coverage thresholds ran when code with automated tests changed.
- Playwright or component tests cover critical browser journeys and security-sensitive acceptance paths.
- Browser screenshots or rendered checks exist for meaningful product-surface changes.
- Import-boundary checks ran when boundaries could be affected.
- Real-provider tests are gated and not accidentally run without explicit opt-in.
- When the Task or Milestone claims a real external capability, validation includes the story/release evidence required by `task-breakdown/references/release-evidence-contract.md`.
- Compare validation evidence against the Task's own evidence status, `Real-path Evidence`, `Release-readiness Impact`, and Definition of Done wording.
- Do not let a passing contract, PGlite, fake-provider, or in-process integration test stand in for a promised container/runtime/external-provider path unless the Task explicitly scoped itself to that layer.

## Evidence Status Words

Use only:

- `Passed`
- `Failed`
- `Not run`
- `Manual only`
- `Blocked`
- `Not applicable`
