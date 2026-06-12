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

## Evidence Status Words

Use only:

- `Passed`
- `Failed`
- `Not run`
- `Manual only`
- `Blocked`
- `Not applicable`

