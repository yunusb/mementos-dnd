# US021-T004 Playwright Evidence

## Scope

US021-T004 hardened repeatable browser evidence for the local M001 MVP without paid providers or private fixtures.

The focused evidence path is:

```sh
npm run test:e2e:local-mvp
```

That command runs `e2e/tests/campaign-record/local-mvp-critical-journeys.spec.ts` with fake/local providers, local auth cookies, normal browser navigation, direct-link access checks, no-horizontal-overflow assertions, privacy leak assertions, and screenshot writing enabled.

The full default local browser regression path remains:

```sh
npm run test:e2e:local
```

`test:e2e:local` runs all local Playwright specs without screenshot writing and with the real-provider E2E skipped by default.

## Product-Surface Evidence Matrix

All screenshots are sanitized local app evidence from the SvelteKit Node preview. They use the US-021 local test personas and seeded/fake-local materials only.

| Artifact                                                 | Journey / state                                                                             | Design requirement evidenced                                                                                                                |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `US021-T004-desktop-first-run-campaign-start.png`        | Desktop first-run workspace before any visible campaign for that authenticated local member | Empty campaign state, product language, primary create-campaign action, no seeded campaign prerequisite                                     |
| `US021-T004-mobile-first-run-campaign-start.png`         | Mobile first-run workspace before any visible campaign for that authenticated local member  | Mobile empty state, stable context, reachable primary action, no horizontal overflow                                                        |
| `US021-T004-desktop-created-campaign-session-start.png`  | Desktop created campaign with no sessions                                                   | Campaign identity, automatic creator access, empty session state, primary create-session action                                             |
| `US021-T004-mobile-created-campaign-session-start.png`   | Mobile created campaign with no sessions                                                    | Mobile campaign/session context, empty state clarity, reachable create-session action                                                       |
| `US021-T004-desktop-created-session-accepted-upload.png` | Desktop created session and accepted upload after normal navigation                         | Session identity, selected browser file, accepted upload, current material state, no private URL/token leakage                              |
| `US021-T004-mobile-created-session-accepted-upload.png`  | Mobile created session and accepted upload after normal navigation                          | Mobile session context, accepted upload readability, no horizontal overflow                                                                 |
| `US021-T004-desktop-campaign-workspace.png`              | Desktop seeded member campaign workspace                                                    | Campaign context, access context, visible sessions, official record cue, review/publication cue                                             |
| `US021-T004-mobile-campaign-workspace.png`               | Mobile seeded member campaign workspace                                                     | Mobile campaign context, visible sessions, status cues, no horizontal overflow                                                              |
| `US021-T004-desktop-session-review-workspace.png`        | Desktop seeded member session review workspace                                              | Campaign/session identity, campaign log before transcript, publication/version/correction state, supporting upload/audio/processing details |
| `US021-T004-mobile-session-review-workspace.png`         | Mobile seeded member session review workspace                                               | Single-column readability, campaign log before transcript, supporting surfaces remain reachable without horizontal overflow                 |
| `US021-T004-desktop-non-member-listing.png`              | Desktop non-member campaign listing                                                         | Access state, no visible private sessions, no campaign label leakage from route-derived fallback, no material leakage                       |
| `US021-T004-mobile-non-member-listing.png`               | Mobile non-member campaign listing                                                          | Mobile denied/listing state, no private sessions or campaign label leakage, no horizontal overflow                                          |
| `US021-T004-desktop-non-member-direct-denial.png`        | Desktop non-member direct session link                                                      | Session unavailable state, generic campaign access copy, no private transcript/log/audio/session label leakage                              |
| `US021-T004-mobile-non-member-direct-denial.png`         | Mobile non-member direct session link                                                       | Mobile session unavailable state, generic campaign access copy, no private transcript/log/audio/session label leakage                       |
| `US021-T004-desktop-unauthenticated-direct-denial.png`   | Desktop unauthenticated direct session link                                                 | Session unavailable state without member identity, no private transcript/log/audio/session label leakage                                    |
| `US021-T004-mobile-unauthenticated-direct-denial.png`    | Mobile unauthenticated direct session link                                                  | Mobile session unavailable state without member identity, no private transcript/log/audio/session label leakage                             |

Earlier US-021 artifacts remain part of the final surface-review packet:

- `US021-T002-desktop-invalid-upload-state.png`
- `US021-T002-desktop-unpublished-deletion-state.png`
- `US021-T002-desktop-active-processing-deletion-state.png`
- `US021-T003-desktop-campaign-workspace.png`
- `US021-T003-mobile-campaign-workspace.png`
- `US021-T003-desktop-session-workspace.png`
- `US021-T003-mobile-session-workspace.png`
- `US021-T003-desktop-non-member-denial.png`
- all `US021-T004A-*` first-run/start-flow artifacts

## Automated Journey Coverage

`e2e/tests/campaign-record/local-mvp-critical-journeys.spec.ts` adds repeatable coverage for:

- unseeded first-run campaign creation on desktop and mobile;
- unseeded first-session creation on desktop and mobile;
- accepted upload after session creation;
- seeded member campaign workspace hierarchy;
- seeded member session review hierarchy with campaign log before transcript;
- non-member listing denial on desktop and mobile;
- non-member direct-link denial on desktop and mobile;
- unauthenticated direct-link denial on desktop and mobile;
- no-horizontal-overflow checks before every durable screenshot;
- private runtime leak checks before every durable screenshot.

Existing `e2e/tests/campaign-record/session-workspace.spec.ts` remains the broader local MVP journey regression suite for upload accepted/rejected/canceled/guardrail behavior, processing visibility, retry/failure recovery, transcript search/correction/speaker-label support, campaign-log save/stale conflict, publication, correction, version history, unpublished deletion, and active-processing deletion.

## Privacy And Redaction

Committed screenshots and evidence use only:

- fake-local auth personas;
- sanitized local campaign/session labels;
- seeded local fixture transcript and campaign-log prose;
- fake/local processing providers.

The Playwright evidence spec checks rendered bodies and raw-audio/token links for:

- `private/raw-audio`;
- `storageKey`;
- `downloadUrl`;
- `providerCorrelationId`;
- `MISTRAL_API_KEY`;
- `BETTER_AUTH_SECRET`;
- raw-audio links;
- upload-token links.

The non-member and unauthenticated paths additionally assert that private session names, transcript text, speaker labels, campaign-log prose, official-record prose, and the route-derived `Campaign M001` fallback are not rendered.

## Substitutions And Real-Path Owners

| Substitution                     | Used for                                                                            | Real product path                                                                                     | Owner                                                                   |
| -------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Fake-local auth cookies          | Browser personas and access-state evidence                                          | Better Auth-backed local identity path                                                                | US021-T006 final ledger; US-020 accepted Better Auth connector evidence |
| Seeded `campaign-m001` materials | Stable review, publication, correction, deletion, and access-state surface evidence | Materials created through upload, processing, review, publication, correction, and deletion workflows | Existing US-001 through US-020 story evidence; US021-T006 final ledger  |
| Fake/local providers             | Default browser validation without paid calls                                       | Gated local real-provider path with Voxtral and Mistral Small 4                                       | US021-T005                                                              |
| SvelteKit Node preview           | Local browser rendering and screenshot evidence                                     | Local Docker/OCI readiness target                                                                     | US-020 for container path, US021-T006 for final scope                   |

No seeded campaign/session prerequisite is used for the first-run happy path in this Task.

## Findings

- The first evidence run exposed route-derived campaign label leakage in non-member listing and direct-link unavailable states. The UI was repaired to render generic `Private campaign workspace` / `Private campaign access` copy instead of `Campaign M001`.
- Mobile session review remains long. It has no horizontal overflow and keeps campaign log before transcript, but the final product-surface review should still judge whether the long single-column editor/control surface is acceptable for local MVP.
- Waiting/abandoned processing states are not newly screenshot in this Task. Existing local E2E coverage and earlier US-021 artifacts cover active processing, failed/retry, deletion, invalid upload, and unavailable states; final review should decide if additional screenshots are required before US021-T005A.

## Validation

- `npx playwright test e2e/tests/campaign-record/local-mvp-critical-journeys.spec.ts`: supersedes the original focused path after the US021-T004B feature-flow move.
- `npx vitest --project component --run src/lib/components/campaign-record/session-list.svelte.spec.ts`: passed, 5 tests.
- `npm run test:e2e:local-mvp`: supersedes the original focused evidence command after the US021-T004B runtime/E2E simplification.
- `npm run test:e2e:local-mvp -- --reporter=line`: passed on 2026-06-20, 3 tests. The run generated the accepted-upload desktop/mobile screenshots through an isolated E2E Compose/Postgres runtime and cleaned it up.
- No-content text scan passed:

```sh
pattern="(MISTRAL_""API_KEY=|BETTER_""AUTH_SECRET=|(^|[^a-z])sk-[A-Za-z0-9]{12,}|private/raw-audio/[A-Za-z0-9_-]|downloadUrl\\s*[:=]|storageKey\\s*[:=]|providerCorrelationId\\s*[:=]|upload-token-[A-Za-z0-9]|https://drive\\.google\\.com)"
rg -n "$pattern" docs/STATE.md docs/work/M001-US-021/TASKS.md docs/work/M001-US-021/evidence/US021-T004-playwright-evidence.md e2e/tests/campaign-record/local-mvp-critical-journeys.spec.ts src/lib/components/campaign-record/session-list.svelte src/lib/components/campaign-record/session-unavailable-state.svelte
```
