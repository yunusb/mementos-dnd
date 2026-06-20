# Selectors And Assertions

Use this reference when editing Playwright locators or flaky tests.

## Locator Priority

1. `getByRole` with accessible name.
2. `getByLabel`, `getByPlaceholder`, `getByText` for visible product text.
3. App-owned landmarks such as `[aria-labelledby="..."]` when a region needs scoping.
4. CSS selectors only for privacy leak checks, structural assertions, or controls without better accessible affordances.

## Assertion Rules

- Assert user-visible outcomes, not implementation mechanics.
- Let Playwright auto-wait through `expect(...).toBeVisible()` and similar assertions.
- Avoid arbitrary sleeps; use polling only for asynchronous saves/jobs with a clear stop condition.
- Keep tests independent by default. Use serial mode only for evidence capture or an explicitly ordered journey.
- Scope assertions to the smallest meaningful region to avoid duplicate-label failures.

## Stability

- Use deterministic test data names when screenshots are evidence artifacts.
- Use unique person/session/campaign IDs when tests mutate shared state.
- Do not make default E2E depend on paid providers or private fixtures.
