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
- When the Task or Milestone claims a real external capability, validation includes an explicit real-path evidence plan or result. If only fake/local/seeded validation ran, classify the real path as `Not run`, `Blocked`, or `Not applicable`; do not imply release readiness.
- Compare validation evidence against the Task's own `Real-path Evidence`, `Release-readiness Impact`, and Definition of Done wording. If the wording says a local worker, provider, queue, storage, auth, deployment, or runtime works, require evidence for that exact executable path; otherwise require the docs to say precisely what remains unproven and which later Task/gate owns it.
- Do not let a passing contract, PGlite, fake-provider, or in-process integration test stand in for a promised container/runtime/external-provider path unless the Task explicitly scoped itself to that layer.

## Evidence Status Words

Use only:

- `Passed`
- `Failed`
- `Not run`
- `Manual only`
- `Blocked`
- `Not applicable`
