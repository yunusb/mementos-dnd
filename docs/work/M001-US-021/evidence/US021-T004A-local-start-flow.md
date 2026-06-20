# US021-T004A Local Start Flow Evidence

## Scope

US021-T004A implemented the local campaign/session start flow for an authenticated local table member:

- create a campaign from the workspace without seeded campaign prerequisites;
- grant creator membership through Membership and Access;
- list/select visible campaigns through normal navigation;
- create the first campaign session;
- reach the existing session audio upload surface;
- keep non-member listing paths from exposing session creation or private material.

## Product-Surface Evidence

Captured from the local SvelteKit Node preview using fake-local auth cookies and sanitized labels only.

- `US021-T004A-desktop-first-run-campaign-start.png`
- `US021-T004A-mobile-first-run-campaign-start.png`
- `US021-T004A-desktop-campaign-selection-after-create.png`
- `US021-T004A-mobile-campaign-selection-after-create.png`
- `US021-T004A-desktop-campaign-session-start.png`
- `US021-T004A-mobile-campaign-session-start.png`
- `US021-T004A-desktop-created-session-upload-handoff.png`
- `US021-T004A-mobile-created-session-upload-handoff.png`
- `US021-T004A-desktop-non-member-empty-listing.png`
- `US021-T004A-mobile-non-member-empty-listing.png`

The screenshot capture asserted no horizontal overflow and scanned rendered bodies/links for raw-audio URL/token leak markers.

## Validation

- TDD red: focused unit tests failed before core start-flow APIs and creator-membership SPI existed.
- TDD red: focused remote integration tests failed before create/list campaign and create-session remote handlers existed.
- TDD red: focused component tests failed before the campaign start component and empty-session creation UI existed.
- TDD green: `npx vitest --project unit --run src/lib/modules/membership-and-access/core/service.spec.ts src/lib/modules/campaign-record/core/service.spec.ts` passed, 38 tests.
- TDD green: `npx vitest --project integration --run src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/server/modules/us001-persistence.integration.spec.ts` passed, 51 tests.
- Component: `npm run test:component` passed, 94 tests.
- Browser: `npm run test:e2e:local` passed, 33 tests with 1 real-provider E2E skipped by the default gate.
- Typecheck: `npm run check` passed.
- Lint: `npm run lint` passed.
- Boundaries: `npm run check:boundaries` passed.
- Coverage: `npm run test:coverage` passed, 191 unit tests and configured thresholds.
- Integration: `npm run test:integration` passed, 229 tests with 2 skipped.
- Whitespace: `git diff --check` passed.

## Review

Implementation/product-surface review verdict: pass.

No blocking findings. The start-flow path is safe to hand off and commit. Remaining local MVP readiness work stays owned by US021-T004 through US021-T006.

## Substitutions And Gaps

- No seeded campaign/session prerequisite was used for the start-flow happy path.
- Fake-local auth and fake/local processing providers remain default validation substitutions. Real-provider quality remains owned by US021-T005.
- Local browser evidence proves the SvelteKit Node preview path and focused persistence tests prove the Postgres/Drizzle repository path. Repeatable critical journey evidence remains owned by US021-T004.
- Cloud deployment, cloud storage, cloud queues, production backups, TLS, and production operations remain deferred until M003 or later.
