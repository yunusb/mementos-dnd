# Flow Taxonomy

Use this reference when adding, moving, or renaming E2E tests.

## Naming

- Name files by product capability or user flow:
  - `campaign-record/session-workspace.spec.ts`
  - `campaign-record/local-mvp-critical-journeys.spec.ts`
  - `campaign-record/real-provider-materials.spec.ts`
- Do not name new E2E specs after User Story IDs such as `us021-*`.
- Test titles should describe actor, action, and observable outcome.
- Story IDs may appear in docs/evidence mapping, but not as the primary suite taxonomy.

## Coverage Levels

- **Critical journey:** a high-value path users must complete in a browser.
- **Access/security journey:** member, non-member, unauthenticated, direct-link, and listing behavior.
- **State journey:** empty, loading, denied, unavailable, validation error, success, stale, retry, abandoned.
- **Provider journey:** real-provider material generation behind explicit gates.
- **Evidence journey:** serial flow that writes screenshots for a readiness task.

## Traceability

Map flows back to product/work docs in evidence or task docs. Avoid forcing lifecycle IDs into spec names to achieve traceability.
