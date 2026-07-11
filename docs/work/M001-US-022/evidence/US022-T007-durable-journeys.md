# US022-T007 Durable Journey Evidence

**Date:** 2026-07-11  
**Status:** Validated; independent mixed review passed  
**User Story:** US-022  
**Task:** US022-T007

## Outcome

The Editorial Ledger is now covered by actor-driven terminal browser journeys rather than seeded screenshots alone:

- an invited member creates a campaign/session, uploads a recording, leaves, and revisits the retained accepted upload and generated review state;
- a delayed session read exposes a private-safe mobile loading boundary before any campaign material resolves;
- a saved Chronicle survives direct reload, becomes the current official record, and remains in History after reload;
- a correction draft becomes a corrected official version, survives reload, and preserves the earlier official version in expandable History;
- failed campaign-log generation retries without re-upload and the recovered review-ready state survives reload;
- retry-unavailable remains explicit when retained audio is gone;
- an unpublished session deletion removes the archive entry and keeps the direct URL unavailable;
- non-member and fresh unauthenticated callers cannot list or open a private actor-created session, and known private titles/filenames remain absent;
- the complete default fake-local suite runs with actor-owned mutations and version-tolerant seeded reads; the observed publication/deletion collisions were removed; and
- independently launched E2E commands use project-scoped app, worker, SvelteKit, database, storage, port, and runtime state so one run cannot replace another run's build files.

The superseded `campaign-workspace-ux-baseline.spec.ts` screenshot harness was removed from default discovery because it encoded the rejected all-in-one UI and duplicated the current Editorial Ledger plus durable-flow coverage. No skip, no-op test, or pass shortcut replaced it.

## Primary Flow And Durable Side Effects

| Journey             | Actor action sequence                                                        | Terminal UI and durable assertion                                                                    | Evidence                             |
| ------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Capture and revisit | Create campaign → create session → upload → leave for campaign → reopen      | `Ready for Review`, retained accepted filename, and safe-leave/next-step copy remain visible         | `accepted-upload-revisit.png`        |
| Loading boundary    | Open a session while its remote reads are deliberately held                  | `Loading session` and its skeleton render without session identity or private material               | `session-loading-mobile.png`         |
| Save and reload     | Edit Chronicle recap → save → direct revisit                                 | Saved text remains the reading-first Chronicle                                                       | `saved-chronicle-reload.png`         |
| Publish and reload  | Publish saved Chronicle → reload → open History                              | Official v1 is current and the saved text remains table-visible                                      | `official-history-reload.png`        |
| Correct and reload  | Start correction → edit/save → publish corrected version → reload History    | Corrected v2 is current; v1 remains expandable and unchanged                                         | `corrected-history-reload.png`       |
| Retry and reload    | Reach failed campaign-log generation → retry → reload Overview               | `Ready for Review` persists and retry action is gone                                                 | `recovered-processing-reload.png`    |
| Retry unavailable   | Request retry without retained audio                                         | Failure stays named, requires a new upload, and never recommends retrying without one                | `retry-unavailable.png`              |
| Delete and revisit  | Delete unpublished record → revisit campaign → direct revisit                | Archive entry is absent; direct route shows `Session unavailable`; private filename/title are absent | `deleted-session-direct-revisit.png` |
| Access denial       | Non-member and unauthenticated callers try campaign listing and direct route | Listing exposes no private record; direct route exposes only the access boundary                     | Four `*-denial.png` artifacts        |

## Acceptance-Criterion Traceability

| Criterion                                                                       | Evidence                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1 — identity, material state, primary action, terminal outcome                | Actor-created capture, save, publication/correction, retry, deletion, and denial journeys assert the visible terminal state after reload or revisit. T006D `campaign-archive-*`, `session-*-desktop.png`, and `session-*-mobile.png` supply the complete current mode matrix.                                          |
| AC2 — DnD-leaning product register                                              | The 12 terminal artifacts retain the reviewed Editorial Ledger archive, Chronicle folio, operational ledger, restrained state color, and plain access-boundary language. The exact T006C/T006D light/dark files reused by this verdict are listed below.                                                               |
| AC3 — Chronicle primary, Evidence supporting, deliberate publication/correction | Save/publish/correct flows act through Chronicle and History; official/corrected snapshots remain immutable and reload-visible. The updated workspace suite navigates modes explicitly.                                                                                                                                |
| AC4 — mobile hierarchy and progressive disclosure                               | T006D `campaign-archive-mobile.png`, the four `session-*-mobile.png` mode captures, capture/processing states, and progressive deletion controls remain current; T007 adds mobile listing/direct denial.                                                                                                               |
| AC5 — safe rare states and privacy                                              | Loading, accepted upload, recovery, retry unavailable, deletion/unavailable, non-member, and unauthenticated states run private-runtime/link scans. The loading journey holds remote reads and asserts session identity is absent; retry assertions require re-upload copy and reject contradictory no-re-upload copy. |
| AC6 — durable evidence, feature-flow coverage, substitution ledger              | This ledger, 12 sanitized artifacts, 53-test default fake-local result, focused matrices, and the substitution record below provide the T007 portion. T008 owns the final skeptical story-level verdict.                                                                                                               |

## Red-Green And Reliability Evidence

T007 used pragmatic test-driven regression work:

1. The first full default run exposed publication/deletion collisions because the visual and behavioral specs mutated the same seeded sessions. Mutating visual flows were moved to per-run actor-created records, seeded archive reads were made version-tolerant, and the evidence-only active-processing branch remains isolated. The next full default run passed 52 runnable tests with six workers.
2. A stale-correction E2E adaptation initially expected an automatic rebase. Existing component coverage proved the actual safety contract: the stale request shows `Latest official version changed.`, creates no draft, requires `Refresh correction context`, and only then allows a new correction from the current official version. The E2E now proves that path.
3. Expanded History initially used a strict locator that failed when more than one older official version existed. The regression now asserts the closed/open `<details>` state and visible older rows without assuming one historical version.
4. Two concurrently launched dynamic stacks initially collided when one build replaced the other's shared `build/` assets, producing `ENOENT`. App, worker, and SvelteKit outputs were moved under the per-project runtime root; a concurrent two-stack rerun then passed 3/3 in both projects with distinct ports and complete cleanup.
5. Direct-denial screenshots exposed Chromium black blank-space tiles despite passing assertions. The terminal access-boundary region is now captured directly with its canvas background; all 12 final artifacts were visually inspected and contain no black tiles.
6. Retry-unavailable initially reused generic failed-step copy and contradicted the missing-audio guardrail. Component regressions now distinguish missing material, changed state, failed-step mismatch, and processing rejection; accepted re-upload or a refreshed ready state clears stale recovery UI. Browser assertions require the upload-again action and forbid `No re-upload is needed.` when retained audio is absent.
7. AC5 loading traceability was initially implicit in route code. The durable spec now holds SvelteKit remote reads, asserts the `Loading session` boundary before private session identity resolves, captures the mobile state, then releases the reads and verifies the requested session loads.

## Validation

| Check                                                     | Result                                                                                     |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| New durable feature-flow spec                             | Passed; 7/7                                                                                |
| Focused reason-aware retry component regressions          | Passed; 58/58 across 2 files                                                               |
| T006D light/dark recovery evidence regeneration           | Passed; 2/2 light and 2/2 dark, then focused retry-unavailable 1/1 in each theme           |
| Final privacy-only evidence rerun                         | Passed; 1/1                                                                                |
| Editorial Ledger visual spec, default non-evidence branch | Passed; 8/8                                                                                |
| Updated session workspace behavior spec                   | Passed; 32/32                                                                              |
| Complete `npm run test:e2e:local -- --reporter=line`      | Passed; 53 passed, 1 explicitly gated real-provider test skipped                           |
| Concurrent dynamic-stack proof                            | Passed; Editorial foundation 3/3 and local MVP 3/3 at the same time; both projects cleaned |
| `npm run check`                                           | Passed; 0 errors and 0 warnings                                                            |
| `npm run lint`                                            | Passed; Prettier and ESLint                                                                |
| `npm run check:boundaries`                                | Passed; 239 modules / 186 dependencies, 0 violations                                       |
| `npm run test:unit`                                       | Passed; 195/195                                                                            |
| `npm run test:integration`                                | Passed; 242 passed, 2 gated skips                                                          |
| `npm run test:component`                                  | Passed; 117/117                                                                            |
| `npm run build`                                           | Passed; normal `build` output remains the default                                          |
| `npm run validate:cdlc`                                   | Passed                                                                                     |
| `git diff --check`                                        | Passed                                                                                     |

Project-scoped E2E builds emit a non-blocking SvelteKit advisory because the repository `tsconfig.json` correctly extends the normal `.svelte-kit/tsconfig.json` while an isolated E2E run generates its temporary SvelteKit config under that run's cleanup root. The build and browser suites pass; normal development/production output and type checking are unchanged. Existing third-party build notices for optional Better Auth OpenTelemetry and dependency cycles also remain non-blocking.

## Product-Surface Evidence

The [durable evidence folder](US022-T007-durable-journeys/) contains 12 sanitized artifacts:

- `accepted-upload-revisit.png`
- `session-loading-mobile.png`
- `saved-chronicle-reload.png`
- `official-history-reload.png`
- `corrected-history-reload.png`
- `recovered-processing-reload.png`
- `retry-unavailable.png`
- `deleted-session-direct-revisit.png`
- `non-member-listing-denial.png`
- `non-member-direct-denial.png`
- `unauthenticated-listing-denial.png`
- `unauthenticated-direct-denial.png`

The matrix deliberately does not duplicate every T006D theme/viewport artifact. T006D remains the canonical light/dark desktop/mobile visual-state evidence; T007 adds only terminal states whose reload, revisit, or access outcome differs. Direct-denial evidence uses a locator-level rendered artifact of the complete access-boundary region because full-viewport Chromium screenshots of short fresh-context pages produced invalid black compositor tiles.

## Reused Current T006C/T006D Matrix And Executable Owners

The empty/first-run contract is proved in both `US022-T006C-editorial-ledger-foundation-light/campaign-first-run-{desktop,mobile}.png` and `US022-T006C-editorial-ledger-foundation-dark/campaign-first-run-{desktop,mobile}.png`. Their executable owner is `e2e/tests/campaign-record/editorial-ledger-foundation.spec.ts`, which asserts the first-time archive identity, one authored creation action, progressive disclosure, focus transfer, and mobile/desktop layout.

Both `US022-T006D-editorial-ledger-session-light/` and `US022-T006D-editorial-ledger-session-dark/` contain the same named artifacts below. Their executable owner is `e2e/tests/campaign-record/living-campaign-chronicle.spec.ts`; the spec asserts mode selection, visual hierarchy, state/safe-action copy, privacy scans, overflow, disclosure, keyboard mode navigation, and loaded local editorial fonts. T007 directly reuses these current files rather than duplicating them:

| Surface contract                  | Exact T006D artifact names                                                                                                                                                                                                                                                  |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Archive identity and hierarchy    | `campaign-archive-desktop.png`, `campaign-archive-mobile.png`                                                                                                                                                                                                               |
| Chronicle, Evidence, History      | `session-chronicle-desktop.png`, `session-chronicle-mobile.png`, `session-chronicle-edit-mobile.png`, `session-chronicle-key-events-mobile.png`, `session-evidence-desktop.png`, `session-evidence-mobile.png`, `session-history-desktop.png`, `session-history-mobile.png` |
| Overview and capture progression  | `session-overview-desktop.png`, `session-overview-warning-mobile.png`, `capture-upload-ready-mobile.png`, `capture-accepted-processing-mobile.png`, `capture-upload-accepted-mobile.png`, `processing-overview-mobile.png`                                                  |
| Recovery and concurrency          | `processing-retryable-failure-mobile.png`, `processing-retry-unavailable-mobile.png`, `chronicle-stale-conflict-mobile.png`                                                                                                                                                 |
| Official record and correction    | `official-chronicle-desktop.png`, `official-chronicle-mobile.png`, `correction-draft-mobile.png`, `corrected-official-mobile.png`, `corrected-publication-success-mobile.png`                                                                                               |
| Destructive and access boundaries | `unpublished-session-controls-mobile.png`, `unpublished-deletion-disclosed-mobile.png`, `deleted-session-unavailable-mobile.png`, `non-member-denial-mobile.png`, `unauthenticated-denial-mobile.png`                                                                       |

`e2e/tests/campaign-record/campaign-record-durable-journeys.spec.ts` owns the 12 T007 artifacts and terminal assertions. In particular, `session-loading-mobile.png` is the dedicated rendered loading artifact: the test blocks remote queries, proves private session identity is absent while the route is busy, releases the queries, and verifies the intended session loads. `e2e/tests/campaign-record/session-workspace.spec.ts` remains the broader behavior regression owner for upload, processing/retry, Chronicle save/stale handling, publication/correction, deletion, and access denial.

## Review Verdict

**Pass.** Independent mixed review found no unresolved Critical, High, Medium, or Low findings. During review, retry-unavailable copy and state reset were hardened, realistic sanitized context replaced fixture-like evidence labels, the affected light/dark recovery artifacts were regenerated, exact T006C/T006D artifacts were mapped to executable owners, and a dedicated private-safe loading journey closed the remaining evidence gap.

## Substitution And Privacy Record

The fast browser suite uses fake-local auth/provider behavior and sanitized generated materials. Actor-created campaigns/sessions, Postgres-backed fake-local runtime state, isolated object-storage paths, and browser reload/direct revisit prove the local product boundary and durable UI outcomes without paid providers. Existing US-021 evidence owns the accepted Better Auth/Mistral/private-storage local real-provider path; the single real-provider browser spec remains explicitly gated in the default fake run. T008 owns the final story-level substitution ledger and readiness wording.

Every terminal capture runs horizontal-overflow and private-runtime/link scans. Denial flows also assert the actor-created private campaign title, session title, and filename are absent. No raw audio bytes, transcript payload, private campaign-log payload, provider payload, secret, internal record/reference identifier, or stable private URL is stored in this evidence.
