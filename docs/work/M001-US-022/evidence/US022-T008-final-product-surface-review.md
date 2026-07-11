# US022-T008 Final Product-Surface Review

**Date:** 2026-07-11  
**Status:** Passed; US-022 complete for the accepted local-only M001 target  
**User Story:** US-022  
**Task:** US022-T008

## Verdict

**Pass.** Independent mixed implementation, validation, product-surface, privacy, and lifecycle review found no unresolved Critical, High, Medium, or Low finding.

US-022 product-surface hardening is complete for the accepted local-only M001 target. The Editorial Ledger desktop/mobile evidence and actor-driven terminal journeys satisfy AC1-AC6. This verdict is suitable for local table evaluation; it does not expand the completed US-021 technical claim into full-recording, beta, cloud, or production readiness.

## Reviewed Sources

- `docs/DESIGN.md` and `docs/work/M001-US-022/DESIGN.md`
- the canonical Editorial Ledger archive, Chronicle, and operations references
- T006C light/dark foundation and campaign-ledger evidence
- T006D light/dark session-workspace evidence, 29 sanitized artifacts per theme
- T007's 12 durable terminal artifacts and executable journey ledger
- the implementation diff, component/browser regressions, privacy scans, substitution ownership, and lifecycle state

## Acceptance-Criterion Traceability

| Criterion                                    | Final evidence                                                                                                                                                                                                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1 — identity, state, action, outcome       | Original campaign/session identities, compact running heads, explicit state language, and actor-driven upload, reload, retry, publication, correction, deletion, and denial outcomes expose no member-facing IDs or provider/storage internals.               |
| AC2 — DnD-leaning product register           | The archive ledger, original fantasy language, unboxed monograms, numbered folio gutters, editorial serif/sans roles, and restrained semantic color create a table-chronicle identity without parchment, ornament, copied trade dress, or official D&D names. |
| AC3 — Chronicle primary, Evidence supporting | Chronicle is the continuous `01–09` primary record; Evidence is separate supporting material; publication is deliberate; official history remains stable; corrections create later versions.                                                                  |
| AC4 — mobile hierarchy                       | At `390 x 844`, campaign/session identity and current state remain visible, only one mode mounts, Chronicle sections disclose one at a time, actions stay adjacent to edited work, and no horizontal overflow was found.                                      |
| AC5 — rare states and privacy                | Loading, accepted upload, active/failed processing, retry unavailable, stale conflict, deletion/unavailable, non-member, and unauthenticated states name the product step and safe action without exposing private campaign material.                         |
| AC6 — durable evidence and review            | T006C/T006D supply the light/dark desktop/mobile matrix; T007 supplies terminal reload/revisit evidence; all artifacts have executable owners; this report records the final skeptical verdict and substitutions.                                             |

## Findings Resolved During The Gate

- Accepted upload now collapses to a retained-recording summary; choosing a replacement is an explicit secondary action that reveals and focuses the file input.
- Multipart, job, snapshot, attempt, and MVP implementation language was replaced with direct member-facing copy and safe next actions.
- Campaign/session fixtures, vocabulary examples, and generated NPC content use original sanitized fantasy language rather than evidence labels, internal IDs, or official D&D names.
- The affected T006C, complete T006D light/dark, and complete T007 evidence sets were regenerated and visually reinspected.
- The repeated-upload browser helper now follows the same explicit replacement action as a member before selecting another file.

## Fresh Validation

| Check                                                  | Result                                                       |
| ------------------------------------------------------ | ------------------------------------------------------------ |
| `npm run check`                                        | Passed; 0 errors and 0 warnings                              |
| `npm run lint`                                         | Passed; Prettier and ESLint                                  |
| `npm run check:boundaries`                             | Passed; 240 modules / 187 dependencies, 0 violations         |
| `npm run test:unit`                                    | Passed; 195/195                                              |
| `npm run test:integration`                             | Passed; 242 passed, 2 explicitly gated skips                 |
| `npm run test:component`                               | Passed; 118/118                                              |
| Focused accepted-upload component/material regressions | Passed; 42/42                                                |
| Focused repeated-upload guardrail                      | Passed; 1/1 after the helper followed the replacement action |
| T006C light and dark matrices                          | Passed; 3/3 in each theme                                    |
| T006D light and dark matrices                          | Passed; 8/8 in each theme                                    |
| T007 durable journeys                                  | Passed; 7/7                                                  |
| Complete default fake-local browser suite              | Passed; 53 passed, 1 explicitly gated real-provider skip     |
| `npm run build`                                        | Passed; Node-adapter client and SSR build                    |
| `npm run validate:cdlc`                                | Passed after lifecycle closeout                              |
| `git diff --check`                                     | Passed                                                       |

The initial broad browser rerun exposed that its repeated-upload helper bypassed the newly deliberate replacement action. The focused test failed before the helper was corrected, then passed, and the complete suite passed. An integration expectation also exposed the intentional realistic seed-title change and passed after its fixture contract was updated.

## Evidence Matrix

- [T006C Editorial Ledger Foundation](US022-T006C-editorial-ledger-foundation.md) and its light/dark desktop/mobile archive folders
- [T006D Editorial Ledger Session](US022-T006D-editorial-ledger-session.md) and its complete light/dark session folders
- [T007 Durable Journey Evidence](US022-T007-durable-journeys.md) and its 12 reload/revisit/loading/denial artifacts

Representative final inspection covered first run, campaign/session ledgers, Chronicle, Evidence, History, accepted upload, retryable failure, missing-recording recovery, stale conflict, corrected history, loading, deletion, non-member, and unauthenticated states across light/dark and desktop/mobile combinations.

## Accepted Substitutions

| Substitution                                 | Real path and owner                                                                                                                                                         | Completion effect                                                                      |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Seeded rare campaign/session/material states | Normal persisted Better Auth/create/upload/process path; US021-T004A/T004/T005/T006 own local real-path proof, while T006D/T007 own the current UI and terminal evidence.   | Does not block US-022 or local M001.                                                   |
| Seeded publication/correction/version states | Normal review → save → publish → correct → republish behavior; US-015/016/017 own behavior, T006D/T007 own the current surface and terminal proof.                          | Does not block US-022 or local M001.                                                   |
| Sanitized/redacted screenshots               | Private member-facing material; T006C/T006D/T007 own capture and T008 owns the final privacy audit.                                                                         | Required evidence; does not block completion.                                          |
| Fake-local auth in fast Playwright           | Better Auth with Postgres persistence; US-020 and US021-T004B/T005/T006 own the accepted local real path.                                                                   | Does not block the UI gate; fast E2E alone does not prove real auth.                   |
| Fake-provider local UI runtime               | Local app/worker/Postgres/private storage/`ffmpeg`/Voxtral/Mistral path; US-020 and US021-T005/T006 own bounded real-provider proof.                                        | Does not block the UI gate; no new provider-quality claim is made.                     |
| Bounded 120-second real-provider excerpt     | Full private multi-hour recording; US021-T005/T006 own the accepted bounded proof and explicit deferral.                                                                    | Does not block local M001; blocks full-recording, beta, or production-quality wording. |
| Private local storage and Postgres queue     | Cloud object storage, managed database, queues, backups, TLS, and production operations; local proof belongs to US-020/US-021 and cloud proof is deferred to M003 or later. | Does not block local M001; blocks cloud/production readiness.                          |

## Remaining Boundaries

- Full multi-hour content quality is unproven despite the accepted bounded provider gate and successful metadata-only long-recording retry.
- Hetzner and Cloudflare deployment, cloud storage/queues, backups, TLS, and production operations remain deferred.
- Fast browser validation continues to use owned fake-auth/provider and seeded/sanitized rare-state substitutions.
- Legacy unstructured official bodies continue to use the documented safe nine-section fallback.

No remaining boundary blocks US-022 or the accepted local-only M001 completion claim.

## Runtime And Handoff

All temporary Playwright containers, networks, volumes, app processes, and worker processes cleaned up after their runs. The T008 implementation and lifecycle closure are committed. The user-requested `compose:fake` stack was then rebuilt from that committed state and left running at `http://localhost:56003`: the app and worker are up, Postgres is healthy, and `/` returns HTTP 200 with the `Mementos DnD` document title.

The local Docker credential helper stalled while resolving the public Node base image. The build completed with an empty temporary public-only Docker client config; no repository Docker configuration or credentials were changed.
