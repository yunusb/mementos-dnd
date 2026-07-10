# US022-T006D Editorial Ledger Session Evidence

**Date:** 2026-07-11  
**Status:** Validated and independently reviewed  
**User Story:** US-022  
**Task:** US022-T006D

## Outcome

The complete session workspace now follows the accepted Editorial Ledger composition while preserving the T006B mode and workflow contracts:

- one compact campaign/session/access/current-state running head and one selected mode;
- a continuous warm Chronicle folio with a stable `01–09` spine, ruled section rhythm, readable summaries, focused editing, and action-adjacent save/conflict state;
- search-led Evidence with a cool timestamp gutter, speaker/excerpt rows, explicit full-transcript disclosure, and subordinate correction/mapping utilities;
- current-first History with flat version rows, member-formatted dates, immutable-version language, and subordinate correction workflow;
- a flat Overview with upload context, retained recording metadata, a three-step processing rail, retry/failure states, and closed-by-default destructive session controls;
- calm privacy-safe unavailable and denied states without private campaign/session material;
- freshness-aware Chronicle routing: a saved draft leads only when its revision is newer than the current official record, while a current official version leads as the stable read-only Chronicle and routes changes through History;
- read-only official and corrected-official records that preserve the same continuous `01–09` folio and section boundaries instead of collapsing the stable body into a generic paragraph;
- publication and corrected-publication success states that replace stale create/source instructions with one durable success message;
- the same semantic hierarchy in light and cool-charcoal dark themes at desktop and `390 x 844` mobile viewports.

Upload, processing, retry, save, publication, correction, deletion, access, persistence, provider, queue, and versioning contracts are unchanged. The displayed raw-audio filename now falls back to generic member-safe copy instead of an internal reference when no filename is available.

## TDD Evidence

Pragmatic red-green coverage was used where behavior or privacy changed:

1. The session-shell tests failed because the old repeated summary band still existed and the raw-audio view could fall back to an internal reference; they passed after the compact running head and member-safe fallback were implemented.
2. The disclosure test failed because destructive deletion context was visible immediately; it passed after native closed `<details>` `Session controls` with preserved two-stage confirmation was implemented.
3. Independent review exposed the opposite state-priority regression: seeded `Official v2` had been published after its source draft, but the running head and Chronicle still announced a new draft and offered duplicate publication. The official-authority test failed first, then passed after freshness-aware routing compared the latest draft-revision creation time with the current publication time and rendered the official record first when no newer draft exists.
4. A corrected publication initially retained stale `Create official version 3` / `Based on official v2` instructions after version 3 had succeeded. The focused test failed first, then passed after standard and corrected publication panels received success-specific header and body states.
5. The official-state review found that the stable body still used the legacy generic material block. The official-folio assertion failed with zero section indexes, then passed after the stable newline contract was rendered as a read-only `01–09` folio with explicit empty-section copy.

The Chronicle `01–09` structural assertion, full-width mobile edit-action stack, and delayed publication-freshness regression were added as post-review regression validation rather than claimed as test-first work. Typography, color roles, ruled layout, density, and flat composition are visual concerns for which strict TDD is not applicable; component regression and rendered browser evidence cover them.

## Validation

| Check                                   | Result                                                       |
| --------------------------------------- | ------------------------------------------------------------ |
| `npm run check`                         | Passed; 0 Svelte errors and 0 warnings                       |
| `npm run lint`                          | Passed; Prettier and ESLint                                  |
| `npm run check:boundaries`              | Passed; 239 modules / 186 dependencies, 0 violations         |
| `npm run test:unit`                     | Passed; 195/195                                              |
| `npm run test:integration`              | Passed; 242 passed, 2 gated skips                            |
| `npm run test:component`                | Passed; 114/114                                              |
| `npm run build`                         | Passed; SSR/client Node-adapter build                        |
| `npm run validate:cdlc`                 | Passed; active/planned and release-relevant Tasks validated  |
| `git diff --check`                      | Passed                                                       |
| Light focused dynamic Playwright matrix | Passed; 8/8, isolated Docker-backed stack cleaned up         |
| Dark focused dynamic Playwright matrix  | Passed; 8/8, isolated Docker-backed stack cleaned up         |
| Core/application coverage threshold     | Not applicable; no core or application behavior changed here |

The focused browser matrix additionally verifies loaded Public Sans/Newsreader roles, no runtime Google Fonts dependency, arrow-key mode navigation, one mounted mode, all nine Chronicle indexes, mobile Chronicle disclosure and section-adjacent actions, official-current routing, native deletion disclosure, retryable and retry-unavailable behavior, upload restore, stale conflict, correction, no page-level horizontal overflow, and a private-runtime leak scan. Final runs removed their containers, networks, and volumes.

Non-blocking build notices remain third-party/tooling concerns: Better Auth's optional OpenTelemetry import was externalized, Zod/Kysely emitted circular-dependency notices, and the build emitted one plugin-timing advisory. They did not affect this Task's production build.

## Product-Surface Evidence

Each theme folder contains the same 29 sanitized artifacts:

| Surface                            | Desktop                          | Mobile                                      |
| ---------------------------------- | -------------------------------- | ------------------------------------------- |
| Campaign archive smoke             | `campaign-archive-desktop.png`   | `campaign-archive-mobile.png`               |
| Draft Chronicle                    | `session-chronicle-desktop.png`  | `session-chronicle-mobile.png`              |
| Official Chronicle                 | `official-chronicle-desktop.png` | `official-chronicle-mobile.png`             |
| Chronicle section disclosure       | -                                | `session-chronicle-key-events-mobile.png`   |
| Chronicle focused editing          | -                                | `session-chronicle-edit-mobile.png`         |
| Chronicle stale conflict           | -                                | `chronicle-stale-conflict-mobile.png`       |
| Evidence                           | `session-evidence-desktop.png`   | `session-evidence-mobile.png`               |
| History                            | `session-history-desktop.png`    | `session-history-mobile.png`                |
| Overview                           | `session-overview-desktop.png`   | `session-overview-warning-mobile.png`       |
| Upload ready                       | -                                | `capture-upload-ready-mobile.png`           |
| Accepted upload restored           | -                                | `capture-upload-accepted-mobile.png`        |
| Accepted upload processing         | -                                | `capture-accepted-processing-mobile.png`    |
| Active processing                  | -                                | `processing-overview-mobile.png`            |
| Retryable failure                  | -                                | `processing-retryable-failure-mobile.png`   |
| Retry unavailable                  | -                                | `processing-retry-unavailable-mobile.png`   |
| Correction draft                   | -                                | `correction-draft-mobile.png`               |
| Corrected official folio           | -                                | `corrected-official-mobile.png`             |
| Corrected publication success      | -                                | `corrected-publication-success-mobile.png`  |
| Destructive controls closed        | -                                | `unpublished-session-controls-mobile.png`   |
| Destructive controls disclosed     | -                                | `unpublished-deletion-disclosed-mobile.png` |
| Deleted session direct-link result | -                                | `deleted-session-unavailable-mobile.png`    |
| Non-member denial                  | -                                | `non-member-denial-mobile.png`              |
| Unauthenticated denial             | -                                | `unauthenticated-denial-mobile.png`         |

- [Light evidence folder](US022-T006D-editorial-ledger-session-light/)
- [Dark evidence folder](US022-T006D-editorial-ledger-session-dark/)

The final evidence was inspected against `docs/DESIGN.md`, the US-022 story design, and the canonical Chronicle/operations SVGs. The primary work begins in the first representative mobile viewport; draft, official, and corrected-official Chronicle artifacts preserve the warm `01–09` folio and section boundaries; an official-current session shows no duplicate draft editor or publication action; Evidence and History remain cooler and sans-led; normal states use text and structure rather than pills; destructive actions stay closed until requested; unauthenticated evidence is captured from a fresh context; and dark warning/failure copy remains readable without turning the canvas muddy brown. In-scope loaders stop their spin animation under reduced-motion preference.

## Review Verdict

Pass with follow-ups. The independent mixed implementation, validation, and product-surface review found no unresolved Critical, High, or Medium finding. The only Low finding was lifecycle-note drift in `M001.md`; the required T006D handoff resolves it by completing T006D and activating T007. The official-body folio parser continues to rely on the accepted newline-delimited publication contract, with a safe nine-section fallback for legacy unstructured bodies.

## Substitution And Privacy Record

The rendered matrix uses fake-local identity/provider behavior plus sanitized/seeded capture, processing, failure, publication, correction, deletion, and denied states. Existing US-021 evidence owns the accepted local Better Auth, Mistral, persistence, queue, and private-storage path. T007 owns actor-driven terminal journeys, reload/revisit, durable side effects, and the final denial/privacy matrix; T008 owns the final story-level skeptical verdict and substitution ledger.

No raw audio, transcript payload, private campaign-log payload, provider payload, secret, internal record/reference identifier, or stable private URL is recorded in this evidence.
