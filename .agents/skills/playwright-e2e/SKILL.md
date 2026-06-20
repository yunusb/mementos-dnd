---
name: playwright-e2e
description: Implement or review Playwright E2E browser tests, runtime harnesses, setup/teardown, fixtures, auth state, port isolation, feature-flow coverage, screenshot evidence, privacy checks, and BDD/user-flow naming. Use for Playwright specs, E2E reliability, dynamic test stacks, or readiness evidence.
---

# Playwright E2E

## Core Workflow

1. Read `AGENTS.md`, `docs/STATE.md`, relevant story/work docs, and current Playwright config before changing E2E behavior.
2. Identify the user-visible flow being covered. Name specs and suites by product capability or user flow, not User Story IDs.
3. For critical flows, state the start condition, actor actions, terminal UI/API state, and durable side effects to assert before writing the spec.
4. Use the shared E2E runtime harness unless the task explicitly targets an already-running external URL.
5. Keep tests isolated: create or seed only the state each flow needs, clean up private/runtime artifacts, and avoid relying on test order unless the suite explicitly documents serial evidence capture.
6. Prefer role, label, text, and accessible-name locators. Use CSS selectors only for app-owned structural landmarks or privacy leak checks.
7. Keep real-provider, private fixture, and paid-provider paths opt-in through explicit gates and cost caps.
8. Record durable screenshot/rendered evidence only when required by a product-surface or readiness task, and keep it sanitized.

## Routing

- Read [runtime-harness.md](references/runtime-harness.md) when changing Playwright config, global setup/teardown, stack startup, ports, containers, auth mode, provider mode, or cleanup.
- Read [flow-taxonomy.md](references/flow-taxonomy.md) when adding, moving, or renaming specs/suites/tests.
- Read [selectors-and-assertions.md](references/selectors-and-assertions.md) when changing locator strategy, assertions, waits, retries, or flaky tests.
- Read [evidence-and-privacy.md](references/evidence-and-privacy.md) when generating screenshots, product-surface evidence, provider evidence, or private-leak assertions.

## Repository Defaults

- Local E2E starts through `npm run test:e2e:local`, which allocates ports and starts the app stack.
- Specs live under `e2e/tests/<feature>/<flow>.spec.ts`.
- Current default local E2E uses the fake-local app/auth runtime for compatibility with existing seeded flow tests; real local-provider E2E must be explicit and may require dedicated setup/sign-up helpers.
- `provider=fake` means fake transcription and fake campaign-log generation.
- `provider=mistral` means real Voxtral transcription plus real Mistral Small 4 campaign-log generation.
- Do not introduce MinIO/S3 E2E dependencies unless a task explicitly implements the S3-compatible storage adapter path.
- Do not treat a handoff screen, upload surface, or screenshot as full-flow coverage unless the task explicitly names that state as the terminal product behavior.
- Do not use `--pass-with-no-tests` in readiness scripts. It is acceptable only for ad hoc exploratory commands where missing tests are not being treated as evidence.
