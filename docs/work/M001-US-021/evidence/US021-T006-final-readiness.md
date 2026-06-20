# US021-T006 Final M001 Local MVP Readiness

Date: 2026-06-20

## Verdict

M001 local MVP readiness is recorded as complete for the accepted local target.

This is a local-MVP claim only. It covers the local SvelteKit app, local Docker/OCI app and worker path, Postgres queue/storage, private local storage, Better Auth-backed identity path where gated, Mistral Voxtral transcription, Mistral Small 4 `campaign_log.v1` generation, critical browser journeys, durable product-surface evidence, and final product-surface review.

This does not claim full-recording quality, cloud deployment, Hetzner readiness, Cloudflare readiness, production backups, TLS, production operations, or broader production sign-off.

## Final Validation

`npm run validate:mvp` passed on 2026-06-20 with isolated app/Postgres ports and the approved ignored 120-second private excerpt. The gate included:

- `npm run check`: passed.
- `npm run lint`: passed.
- `npm run check:boundaries`: passed, 225 modules.
- `npm run validate:skills`: passed, 13 skills and 38 referenced resources.
- `npm run validate:cdlc`: passed.
- `npm run test:coverage`: passed, 24 files and 193 tests, coverage above thresholds.
- `npm run test:integration`: passed, 37 files and 232 tests with 2 skipped.
- `npm run build`: passed.
- `npm run validate:browser`: passed, 35 local browser tests with 1 gated real-provider test skipped.
- `npm run test:e2e:real-provider`: passed, including 1 browser access test against real-provider-generated materials.

Real-provider runtime evidence from the final gate:

- Fixture: approved bounded 120-second local excerpt.
- Target: local Docker/OCI app plus worker, Postgres queue, private local storage.
- Providers: `voxtral-mini-2602` and `mistral-small-2603`.
- Worker result: completed.
- Draft transcript segments stored: 44.
- Draft campaign-log sections stored: 9.
- Audio chunks: 3.
- Completed audio chunk attempts: 3.
- Processed audio minutes: 2.15.
- Transcription estimated cost minor units: 3.
- Campaign-log attempts: 1 completed.
- Summary tokens: 4160 input, 4837 output.
- Summary estimated cost minor units: 1.
- Queue attempts: 1.
- Operational records: 3.
- Provider correlation IDs present for transcription and summary.
- Content logging disabled.
- Isolated app/Postgres/private-storage resources were removed after the run.

## T006 Fixes During Final Gate

The first final validation attempt exposed two readiness-harness issues, both fixed before recording completion:

- Fake/local E2E browser auth was host-fragile. `session-workspace.spec.ts` wrote the fake auth cookie for hard-coded `127.0.0.1`, so `PLAYWRIGHT_BASE_URL=http://localhost:56203` left member flows unauthenticated. The helper now writes the cookie for the configured `appUrl`. Focused regression with `localhost` passed.
- The longer real-provider summary run reached Voxtral and stored all chunks but failed campaign-log generation because Mistral returned unparseable structured content. The Mistral Small adapter now puts the JSON schema guidance directly in the system prompt and the local Mistral summary output cap defaults to 12000 tokens for dev, compose, and the gated runner. The final real-provider gate passed with one completed summary attempt.

TDD/validation evidence:

- Red: `npm run validate:mvp` failed in fake/local browser E2E under `PLAYWRIGHT_BASE_URL=http://localhost:56203` before the cookie host fix.
- Green: `PLAYWRIGHT_BASE_URL=http://localhost:56203 MEMENTOS_POSTGRES_PORT=56232 npm run test:e2e:local -- e2e/tests/campaign-record/session-workspace.spec.ts --grep "authenticated local member can create a campaign and session" --reporter=line` passed.
- Red: `npm run test:integration -- src/lib/server/modules/us020-mistral-small-campaign-log.integration.spec.ts src/lib/server/runtime-env-script.spec.js` failed the new adapter prompt-contract assertion before the adapter change.
- Green: `npm run test:integration -- src/lib/server/modules/us020-mistral-small-campaign-log.integration.spec.ts` passed, 9 tests.
- Green: `npx vitest --project unit --run src/lib/server/runtime-env-script.spec.js` passed, 1 test.

## Acceptance Criteria Map

- `AC1`: Passed. The local browser flow creates/selects a campaign, creates a session, completes upload, and exercises review, retry, publish, correction, deletion, and access states through feature-flow Playwright tests and evidence from US021-T004/US021-T004A.
- `AC2`: Passed for the local MVP claim. Substitutions are named below with owners and remaining boundaries.
- `AC3`: Passed with follow-ups. Durable desktop/mobile evidence exists under `docs/work/M001-US-021/evidence/`; US021-T005A found no Critical or High product-surface blockers.
- `AC4`: Passed for the accepted bounded gate. The 120-second approved excerpt completed real Voxtral transcription, reconstruction, Mistral Small campaign-log generation, usage/cost recording, and browser access validation. Full-recording quality remains unclaimed.
- `AC5`: Passed. Local E2E and real-provider material browser checks cover non-member and unauthenticated denial/concealment without private material leakage.
- `AC6`: Passed. Final evidence includes default validation, Playwright journeys, screenshots, product-surface review, real-provider metadata, substitutions, remaining gaps, and explicit cloud deferral.

## Substitution Ledger

| Substitution                                                       | Real Product Path                                                                         | Owner / Status                                                                                                                                                                                     |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fake-local auth cookies in fast default browser E2E                | Better Auth-backed local identity with Postgres persistence                               | Better Auth connector and real-provider material browser access are proven by US-020 and final `test:e2e:real-provider`; fast fake-local auth remains a non-blocking dev/test acceleration path.   |
| Seeded/sanitized campaign materials for broad state coverage       | Normal member flow creates campaign/session/upload and provider-generated draft materials | Start flow is proven by US021-T004A/US021-T004; real-provider generated material path is proven by US021-T005 and final T006 gate. Seeded state remains acceptable for rare state-matrix coverage. |
| 120-second approved bounded excerpt                                | Full private multi-hour recording                                                         | Accepted for local MVP readiness only. Full-recording quality remains unclaimed and should be planned separately before beta/production quality claims.                                            |
| Private local storage and local Postgres queue                     | Cloud object storage, cloud queues, managed database, backups, TLS, production operations | Accepted local MVP target only. Cloud and production readiness are deferred until M003 or later.                                                                                                   |
| Sanitized/redacted screenshots and metadata-only provider evidence | Private campaign materials viewed by real table members                                   | Required by privacy policy; sufficient for local MVP readiness because content leakage is avoided and private content is not committed.                                                            |

## Remaining Gaps

- Full-recording quality remains unproven and unclaimed.
- Product-surface Medium follow-ups remain: internal-looking revision/reference identifiers, very long mobile session review, and first-class evidence for some rare waiting/abandoned-style states.
- Fast default E2E still uses fake-local auth cookies; real Better Auth is covered by gated/local real-provider paths rather than every fast feature-flow spec.
- Hetzner deployment readiness is deferred.
- Cloudflare deployment readiness, R2, Queues, Containers, production backups, TLS, and production operations are deferred.
- Residual npm audit risk remains in the accepted Drizzle Kit chain and must be revisited before broader production sign-off.

## Privacy

No raw audio, transcript text, private campaign-log content, prompts, provider payloads, private URLs, Drive URLs, cookies, auth tokens, or secrets are committed in this evidence.
