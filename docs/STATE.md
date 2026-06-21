---
stage: Implementation
depth: D2
recommended_next_skill: playwright-e2e
discovery_ready: true
design_ready: true
milestone_ready: true
architecture_ready: true
tasks_ready: true
active_milestone: M001
active_user_story: US-022
active_task: US022-T007
active_contexts:
  - campaign-record
  - membership-and-access
  - session-processing
last_updated: 2026-06-21
---

# State

## Current Focus

M001 local technical/readiness evidence is complete for the accepted local target as of 2026-06-20, and M001 is now active for `US-022` UI/UX hardening before broader use.

The accepted M001 claim is local-only: SvelteKit app, local Docker/OCI app and worker path, Postgres queue/storage, private local storage, Better Auth-backed identity where gated, Mistral Voxtral transcription, Mistral Small 4 campaign-log generation, critical browser journeys, durable product-surface evidence, and redacted operational/cost records.

This does not claim full-recording quality, Hetzner readiness, Cloudflare readiness, production backups, TLS, production operations, or broader production sign-off. Do not choose or implement a Hetzner or Cloudflare deployment target before M003 unless a later accepted decision changes this.

The new active product-surface bar is that M001 should feel more DnD-native while staying clean, simple, mobile-adapted, private, and journey-readable. After the 2026-06-21 visual-direction follow-up, this means a stronger `Adventurer's Dossier` direction: parchment record sheets, dice/status tokens, character-sheet grids, wax/seal markers, map/field-note cues, and productized campaign-binder hierarchy. `US-022` preserves US-021's local readiness evidence and focuses next work on journey-level UI/UX hardening, rare state coverage, and durable desktop/mobile evidence.

The current active task is `US022-T007`: add the US-022 feature-flow E2E and durable evidence matrix after T002-T006 completed the journey-specific UI hardening slices.

## Stable Facts

- Product direction: [PRODUCT_DIRECTION.md](PRODUCT_DIRECTION.md)
- Visual design context: [DESIGN.md](DESIGN.md)
- Architecture direction: [ARCHITECTURE_DIRECTION.md](ARCHITECTURE_DIRECTION.md)
- Milestone plan and story index: [M001.md](product/milestones/M001/M001.md)
- US-020 release-readiness evidence: [US-020 Tasks](work/M001-US-020/TASKS.md)
- US-021 local MVP readiness story: [US-021](product/milestones/M001/user-stories/US-021-prove-local-mvp-product-readiness.md)
- US-021 story design: [M001-US-021 Design](work/M001-US-021/DESIGN.md)
- US-021 tasks and final evidence: [M001-US-021 Tasks](work/M001-US-021/TASKS.md); [US021-T006 Final Readiness](work/M001-US-021/evidence/US021-T006-final-readiness.md).
- US-022 UI/UX hardening story: [US-022](product/milestones/M001/user-stories/US-022-harden-m001-campaign-workspace-ux.md)
- US-022 story design: [M001-US-022 Design](work/M001-US-022/DESIGN.md)
- US-022 task breakdown: [M001-US-022 Tasks](work/M001-US-022/TASKS.md)
- M001 retrospective: [M001-retrospective.md](retrospectives/M001-retrospective.md)
- Primary-flow validation gap retrospective: [2026-06-20-primary-flow-validation-gap.md](retrospectives/2026-06-20-primary-flow-validation-gap.md)
- ADR-018 sets the first release-readiness target as local Docker/OCI real-provider validation before cloud deployment readiness.
- ADR-019 uses Better Auth backed by the app's Postgres/Drizzle persistence path.
- ADR-020 defers cloud deployment planning until M003 or later and keeps M001 open until local MVP product readiness is proven.
- Runtime build and preview use the SvelteKit Node adapter. Hetzner and Cloudflare remain future deployment targets, not current executable plumbing.

## Validation Status

- Last accepted MVP evidence: `npm run validate:mvp` passed for US-020 on 2026-06-19, including default validation, browser validation, and gated real-provider E2E.
- US021-T004A evidence on 2026-06-20: local start-flow implementation review passed; `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, `npm run test:component`, `npm run test:e2e:local`, and `git diff --check` passed. `npm run test:e2e:local` passed with the real-provider E2E skipped by its default gate.
- US021-T004A product-surface evidence: desktop/mobile screenshots for first-run campaign start, campaign selection after creation, campaign session start, created-session upload-ready state, and non-member empty listing are stored under `docs/work/M001-US-021/evidence/`.
- US021-T004 evidence on 2026-06-20: repeatable local Playwright evidence passed; original focused command `npm run test:e2e:us021` was later superseded by feature-flow command `npm run test:e2e:local-mvp`; `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:component`, `npm run test:e2e:local`, no-content text scan, and `git diff --check` passed. `npm run test:e2e:local` passed with the real-provider E2E skipped by its default gate.
- US021-T004 product-surface evidence: a screenshot matrix and evidence ledger are stored in [US021-T004 Playwright Evidence](work/M001-US-021/evidence/US021-T004-playwright-evidence.md). This includes first-run create campaign/session, accepted upload, member campaign/session review, non-member listing, non-member direct-link denial, and unauthenticated direct-link denial.
- US021-T004B evidence on 2026-06-20: local stack modes were simplified to `dev` and `compose` lanes with fake/Mistral provider options; Playwright specs moved under feature-flow paths in `e2e/tests/`; `npm run test:e2e:local -- --reporter=line` passed with 36 tests and 1 gated real-provider test skipped; stale real-provider env did not unskip fake-mode E2E; `npm run validate`, `npm run test:component`, system skill quick validation for `.agents/skills/playwright-e2e`, masked `container:local:config`, and `git diff --check` passed. `npm run compose:fake` rebuilt the app/worker images and is running at `http://localhost:56003` with app, worker, and healthy Postgres services.
- US021-T004B follow-up on 2026-06-20: `npm run dev:mistral` exposed a real Better Auth campaign creation failure (`membership_write_unavailable`). The Drizzle campaign-record wiring now provides Membership and Access writes for creator membership grants; focused integration regression, `npm run check`, and a live Better Auth browser creation check passed.
- US021-T004B network-host follow-up on 2026-06-20: manual Better Auth sign-up from `http://100.96.7.111:56000` failed until `BETTER_AUTH_TRUSTED_ORIGINS` support and a home-route Better Auth identity panel were added. The restarted `npm run dev:mistral` stack now accepts the network host; live sign-up plus campaign creation from `http://100.96.7.111:56000` passed.
- US021-T004B upload-flow follow-up on 2026-06-20: live Better Auth dev-stack testing exposed that selecting a browser file and clicking Start upload did not send bytes or complete the upload. The upload action now sends selected bytes through the local route, completes server-side, refreshes the session state, and is covered by focused integration, `npm run check`, and live smoke evidence.
- CDLC primary-flow hardening follow-up on 2026-06-20: product/story/task skill contracts and validators now require `Primary User Flow`; readiness E2E scripts no longer use `--pass-with-no-tests`; the local MVP Playwright evidence flow now asserts accepted upload instead of the removed two-step upload handoff. `npm run validate:skills`, `npm run validate:cdlc`, `npm run test:e2e:local-mvp -- --reporter=line`, Prettier checks on touched docs/scripts/specs, and `git diff --check` passed.
- US021-T005 real-provider quality gate on 2026-06-20: after explicit approval, the approved Drive recording was downloaded to ignored local private storage, a 120-second bounded excerpt was created, and the gated real-provider command ran on isolated ports. The first run exposed a failed low-volume/chunk upload path; the runtime now supports explicit chunk policy, sends provider chunks with artifact filenames/MIME types, and can apply a provider-facing ffmpeg audio filter. The normal `dev:mistral` and `compose:mistral` startup helpers now inherit the same provider-safe 60-second chunking and loudness-normalization defaults unless explicitly overridden. The fixed run passed: three Voxtral chunk attempts completed, 44 draft transcript segments were stored, all 9 `campaign_log.v1` sections were generated, the Mistral Small campaign-log attempt completed, and the browser access E2E passed. Final focused checks, lint, import-boundary checks, CDLC validation, fake-mode local E2E, privacy scan, and implementation review passed. Evidence is recorded in [US021-T005 Real-Provider Quality](work/M001-US-021/evidence/US021-T005-real-provider-quality.md). This proves only the bounded 120-second local real-provider gate, not full-recording quality.
- US021-T005A final product-surface review on 2026-06-20: reviewed `docs/DESIGN.md`, the US-021 story design, and durable desktop/mobile evidence. Verdict: pass with follow-ups; no Critical or High product-surface findings block `US021-T006`. Medium follow-ups are internal-looking revision/reference identifiers in member review surfaces, very long mobile session review, and incomplete first-class screenshot coverage for rare waiting/abandoned-style states. Evidence is recorded in [US021-T005A Final Product-Surface Review](work/M001-US-021/evidence/US021-T005A-final-product-surface-review.md).
- US021-T006 final readiness on 2026-06-20: `npm run validate:mvp` passed after final harness/provider hardening. Final gate included typecheck, lint, import-boundary checks, skill/CDLC validation, unit coverage, integration tests, build, fake/local browser E2E, and gated real-provider E2E. Real-provider metadata: approved 120-second excerpt, 44 draft transcript segments, 9 campaign-log sections, 3 completed audio chunk attempts, 2.15 processed audio minutes, 1 completed campaign-log attempt, browser access E2E passed, and isolated Compose resources removed. Evidence is recorded in [US021-T006 Final Readiness](work/M001-US-021/evidence/US021-T006-final-readiness.md).
- Real-provider retry recovery follow-up on 2026-06-20: live long-recording retry exposed that the Postgres queue runtime had no queue-backed retry port, so the UI returned `session_processing_rejected`. A queue retry port now requeues failed transcription jobs from retained raw audio, the actual SvelteKit remote retry command returned success for the long recording, and the worker moved the job back to active transcription. The long recording also exposed local disk pressure from WAV chunk artifacts; local real-provider chunk output now defaults to `m4a`, and ffmpeg chunking cleans already-created artifacts when a later chunk fails. A later campaign-log retry exposed provider `429` pressure and invalid final JSON for the full transcript. Session Processing now stages long campaign-log generation through compact evidence batches, delays Mistral summary requests by default, caps final evidence/final section sizes, validates staged evidence and final source references before accepting provider output, and estimates staged request-envelope spend before submission. Live metadata-only evidence for job `processing-job-b7dd0ca2-0f92-41bf-8e24-cbcca70fbe2e`: 131 transcription chunks completed, 15 staged campaign-log evidence attempts plus 1 final campaign-log attempt completed on the successful retry, queue state is `completed`, processing status is `ready_for_review`, and a `draft_campaign_log` material was stored. Validation passed: TDD red/green focused campaign-log adapter regression, focused queue retry checks, `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:integration`, Prettier checks on touched files, and `git diff --check`.
- `npm run validate:cdlc` is a lifecycle-structure check. It must not be described as proving historical task evidence unless it actually checks a current-contract work doc.
- US022 task breakdown on 2026-06-21: Tasks US022-T001 through US022-T008 were planned.
- US022-T001 baseline audit on 2026-06-21 passed as product-surface baseline evidence: focused fake-local Playwright screenshots, no-overflow checks, private-runtime leak checks, and a skeptical review report are recorded in [US022-T001 Baseline Audit](work/M001-US-022/evidence/US022-T001-baseline-audit.md). This completed the audit only; US-022 readiness remained blocked by High findings for member-facing internal identifiers, weak DnD product signal, and mobile long-review ergonomics.
- US022-T002 visual foundation on 2026-06-21 passed with follow-ups: DnD-native light/dark CSS-variable theme roles, atomic campaign-record atoms/molecules/organism shell, and rendered light/dark desktop/mobile evidence are recorded in [US022-T002 Visual Foundation](work/M001-US-022/evidence/US022-T002-visual-foundation.md). Validation passed: `npm run check`, `npm run lint`, `npm run test:component`, `git diff --check`, and focused Playwright rendered evidence for both themes. This completes only the shared foundation; entry/capture, state, review, publication, final feature-flow evidence, and final product-surface review remain open.
- US022-T003 entry/capture UX on 2026-06-21 passed with follow-ups: campaign entry, session ledger, upload-ready, unsupported-format validation, accepted-upload, Better Auth orientation, and vocabulary support surfaces were hardened with light/dark desktop/mobile evidence recorded in [US022-T003 Entry, Capture, And Vocabulary UX](work/M001-US-022/evidence/US022-T003-entry-capture-ux.md). Validation passed: `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:component`, `npm run validate:cdlc`, `git diff --check`, and focused light/dark Playwright evidence runs. This completes only the entry/capture/vocabulary slice; state-heavy rare states, review, publication, final feature-flow evidence, and final product-surface review remain open.
- US022-T004 state/recovery UX on 2026-06-21 passed with follow-ups: active processing, failed retryable, retry-unavailable, ready-review, unpublished deletion, deleted/unavailable, non-member, and unauthenticated surfaces were hardened with light/dark rendered evidence recorded in [US022-T004 State Recovery UX](work/M001-US-022/evidence/US022-T004-state-recovery-ux.md). Validation passed: `npm run check`, `npm run lint`, `npm run test:component`, `npm run check:boundaries`, `npm run validate:cdlc`, `git diff --check`, focused state component tests, and focused light/dark Playwright evidence runs. This completes only the processing/retry/deletion/denial slice; review, publication, final feature-flow evidence, and final product-surface review remain open.
- US022-T005 review UX on 2026-06-21 passed with follow-ups: campaign-log-first review, supporting transcript disclosure, member-safe draft/source labels, unsaved/saved/stale draft states, and review-workspace raw identifier cleanup were hardened with light/dark rendered evidence recorded in [US022-T005 Review UX](work/M001-US-022/evidence/US022-T005-review-ux.md). Validation passed: `npm run check`, `npm run lint`, `npm run test:component`, `npm run check:boundaries`, `npm run validate:cdlc`, `git diff --check`, focused component red/green validation, and focused light/dark Playwright evidence runs. This completes only the transcript/campaign-log review slice; publication/correction/history, final feature-flow evidence, and final product-surface review remain open.
- US022-T006 publication/correction/history UX on 2026-06-21 passed with follow-ups: official record actions were grouped before transcript evidence, corrected-publication confirmation no longer exposes raw draft revision IDs, success states hide duplicate publish actions, current history is compact, older official versions are collapsed, and repeated history records no longer break keyed rendering. Evidence is recorded in [US022-T006 Publication, Correction, And Version-History UX](work/M001-US-022/evidence/US022-T006-publication-ux.md). Validation passed: focused component red/green validation, `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:cdlc`, `npm run test:component`, `git diff --check`, focused corrected-publication Playwright, and focused light/dark publication/correction/history evidence runs. This completes only the publication/correction/history slice; final feature-flow evidence and final product-surface review remain open.
- US022 visual-direction follow-up on 2026-06-21: user feedback requested a stronger DnD feel using dice, parchment, DnD paper sheet/character-journal cues, chancery/sourcebook-style typography inspiration, and PHB/Homebrewery-like sourcebook rhythm without copying external assets or official trade dress. [Design](DESIGN.md) and [M001-US-022 Design](work/M001-US-022/DESIGN.md) now make `Productized DnD Sheet` the primary implementation-facing reference and `Adventurer's Dossier` the atmosphere reference, with persisted imagegen concepts under `docs/design/assets/`. Validation passed: `git diff --check`, local Markdown image link check, and `npm run validate:cdlc`.
- US022 mockup follow-up on 2026-06-21: the user selected the `Adventurer's Dossier` concept as the preferred direction. Journey and component discovery mapped M001 surfaces to a coherent mockup set in [US-022 Adventurer's Dossier Mockups](work/M001-US-022/MOCKUPS.md), with generated page-level and component-vocabulary PNGs under `docs/work/M001-US-022/mockups/`. These mockups guide visual and component-depth work only; current product scope still excludes public sharing, invitation management, maps pages, NPC/location/item management, exports, handouts, live recording, and public links.
- Real-provider evidence is metadata-only. Do not commit or log raw audio, transcript text, campaign-log content, prompts, provider payloads, private URLs, or secrets.
- M001 interim retrospective is a documentation/process artifact; it does not change runtime behavior.

## Release-Readiness Gaps

- Full-recording quality remains unproven. US021-T005/T006 passed the accepted 120-second local real-provider gate, and one 2026-06-20 long-recording retry completed through transcription, campaign-log generation, and `ready_for_review`; no full five-hour/six-hour content-quality claim is made until the resulting transcript and campaign log are reviewed safely.
- M001 product-surface review under US-021 had no Critical or High blockers, but user feedback raised the UI/UX bar for broader use. US-022 now owns DnD-leaning visual identity, clean mobile review ergonomics, journey-level coverage, internal-looking identifiers in member surfaces, very long mobile session review, and rare waiting/abandoned/stale/retry state evidence. T002 improved the shared DnD visual foundation with light/dark campaign archive theming, T003 improved entry/capture/vocabulary hierarchy with upload validation evidence, T004 improved processing/retry/deletion/denial rare states, T005 improved campaign-log/transcript review hierarchy, long transcript disclosure, and member-facing draft/source labels, and T006 improved publication/correction/history clarity. Final dynamic E2E, final evidence, and final US-022 product-surface review remain blockers for final US-022 readiness until T007-T008 address and review them.
- Docker-backed dynamic E2E was blocked during US022-T001 by a local Docker CLI/daemon hang while bringing up Postgres. Host-only fake-local evidence was acceptable for the baseline audit, but T007 must revisit the dynamic harness before final US-022 evidence.
- Fast default E2E still uses fake-local auth cookies; real Better Auth is covered by gated/local real-provider paths rather than every fast feature-flow spec.
- Hetzner deployment readiness is deferred until M003 or later.
- Cloudflare deployment readiness, R2, Queues, Containers, production backups, TLS, and production operations are deferred until M003 or later.
- Residual dependency risk remains: 4 moderate Drizzle Kit-chain audit findings through `@esbuild-kit`/nested `esbuild`. This is accepted for local MVP release-readiness only and must be revisited before broader production sign-off or build/migration exposure changes.
- Developer-local provider credentials and private fixtures may exist. Do not inspect, use, process, log, or record them without explicit approval.

## CDLC Hardening

Accepted on 2026-06-20 after the M001 validation discussion:

- `No Unowned Substitutions`: fake, seeded, mocked, local-only, sanitized, or manually provisioned validation can preserve story independence, but it must name the real product path and the owner that proves or explicitly defers it.
- Prefer same-story real-path work or nearby Technical Stories / Enablers over a late milestone-wide integration bucket. Update architecture direction as plumbing evolves.
- Meaningful UI-facing work requires durable desktop/mobile screenshot or equivalent rendered-screen evidence mapped to `docs/DESIGN.md`, using sanitized or redacted artifacts for sensitive material.
- `Primary User Flow`: user-facing and release-relevant Tasks must name actor actions, terminal product state, and durable side effects. Surface reachability, screenshots, handoff screens, component tests, and lower-level adapter tests are supporting evidence, not a replacement for terminal flow evidence.

## Open Questions / Risks

- Non-blocking: Should deletion controls for published session records be part of MVP or later?
- Non-blocking: Should public sharing, private DM notes, and finer permissions be introduced later?
- Non-blocking: Should saved transcript corrections trigger or inform campaign-log regeneration?
- Non-blocking: Should processing use latest vocabulary hints, a snapshot at processing start, or a snapshot at retry start?

## Next Action

Run `US022-T007`: add the US-022 feature-flow E2E and durable evidence matrix using the completed T002-T006 surfaces, revisit dynamic-port/Docker-backed harness behavior, keep seeded/fake substitutions explicit, run privacy/no-leak checks, and preserve desktop/mobile evidence mapped to AC1-AC6 before final review.
