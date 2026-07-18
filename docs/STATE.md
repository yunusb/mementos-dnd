---
stage: Handoff
depth: D4
recommended_next_skill: svelte-5
discovery_ready: true
design_ready: true
milestone_ready: true
architecture_ready: true
tasks_ready: true
active_milestone: M002
active_user_story: null
active_task: null
active_contexts:
  - campaign-record
  - membership-and-access
  - session-processing
last_updated: 2026-07-18
---

# State

## Current Focus

M001 is complete for its accepted local-only target, including the US-022 Atomic Design, Tailwind-token, validation, and product-surface follow-up. No M001 Task is active.

The user accepted replacing the lifetime three-accepted-upload rule with a rolling processing allowance and adding complete French/English interface localization to M002. The architecture is recorded by [ADR-021](decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md) and [ADR-022](decisions/ADR-022-adopt-paraglide-js-for-french-and-english-interface-localization.md). [M002](product/milestones/M002/M002.md) and US-023 through US-028 are accepted.

Story design for UI-facing US-023 through US-025 and [US-028](work/M002-US-028/DESIGN.md), plus the reviewed [M002 Task plan](work/M002/TASKS.md), are ready. `US028-T001` through `US028-T005` are committed. Dirty Chronicle/correction work now requires save, keep, or explicit discard before a reload-based locale change; selected mode, route, theme, saved private content, retained audio, and processing state remain coherent. `US024-T001` through `US024-T005` now provide the reviewed allowance lifecycle, atomic Postgres ledger, retained-private-audio activation/recovery, queued deletion release, exact-once worker/provider-attempt accounting, and localized member-safe Overview/ledger states. `US024-T006` is next for terminal retained-audio browser recovery and final US-024 product-surface evidence. `US028-T006` correctly waits for the outstanding allowance/operator UI Tasks.

## Stable Facts

- Product and visual direction: [PRODUCT_DIRECTION.md](PRODUCT_DIRECTION.md); [DESIGN.md](DESIGN.md).
- Technical direction: [ARCHITECTURE_DIRECTION.md](ARCHITECTURE_DIRECTION.md); [ADR-021](decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md); [ADR-022](decisions/ADR-022-adopt-paraglide-js-for-french-and-english-interface-localization.md).
- Accepted plan and execution sequence: [M002](product/milestones/M002/M002.md); [M002 Tasks](work/M002/TASKS.md).
- Story design: [US-023](work/M002-US-023/DESIGN.md); [US-024](work/M002-US-024/DESIGN.md); [US-025](work/M002-US-025/DESIGN.md); [US-028](work/M002-US-028/DESIGN.md).
- M001 local MVP and product-surface evidence remain complete: [M001](product/milestones/M001/M001.md); [US-021 final readiness](work/M001-US-021/evidence/US021-T006-final-readiness.md); [US-022 final styling review](work/M001-US-022/evidence/US022-T016-ui-styling-foundation.md).
- The M001 claim remains local-only. It does not claim full-recording quality, cloud deployment, production backups/TLS/operations, or broad production readiness.
- M002 product policy is a rolling 30-day processed-audio allowance per authenticated user across campaigns, a separate deployment-wide monetary ceiling, and a separate request throttle. Accepted-upload count is historical only and must not decide processing access.
- Session Processing owns allowance usage, reservations, reconciliation, and the deployment ceiling. Campaign Record owns preflight composition, upload lifecycle, retained private audio, and multipart cleanup. Membership and Access owns durable global Operator Grants.
- A per-attempt operator override may bypass only the user's rolling allowance. It cannot bypass the hard deployment ceiling or grant campaign access.
- M002 uses Paraglide JS for complete app-owned French/English interface copy. French is the base/fallback locale; resolution is explicit cookie, supported browser preference, then base locale. Private URLs stay unprefixed, and interface locale never changes campaign-content language.
- `US028-T001` implemented Paraglide JS 2.22 through the Vite compiler, tracked `fr`/`en` inlang project, request-local SvelteKit middleware outside Better Auth population, and per-response `html[lang]`/`dir`; generated output is excluded from formatting/lint/source control.
- `US028-T002` added a strict compatible-catalog contract, typed presentation error mapping, locale-aware date/time/duration/count/currency formatting, and a source guard with an explicit 737-message existing-copy baseline plus a zero-debt completion mode.
- `US028-T003` added one app-owned language-control molecule over the shadcn-svelte native select primitive, a reusable guarded locale-switch coordinator, and complete French/English shared shell/auth/start/archive/generic-state copy. Safe browser switching preserves stable private URLs, query, theme, identity context, and cookie preference; it is committed as `a94c239`.
- `US028-T004` migrated every existing M001 campaign/session surface to the Paraglide catalogs, retired the 694-message migration baseline, and now enforces zero hardcoded app-owned presentation copy. The catalogs contain 689 compatible messages; campaign names, Chronicle/transcript prose, raw-audio facts, and version facts remain original private/generated values.
- `US028-T005` added one localized alert-dialog molecule over standard shadcn-svelte primitives and a shared in-flight locale-switch guard. Dirty Chronicle and correction editors support save-and-continue, keep-editing, and explicit discard; stale/failed saves keep private text present. Same-tab session mode survives the reload-based switch.
- Correction draft saves now advance the durable active correction-revision pointer in both fake and Drizzle repositories. This makes a successful save truthful after locale reload without changing the latest official publication.
- `US024-T001` added Session Processing-owned branded integer audio/money units, operational policy input, rolling decisions, reservation/reconciliation/release/unknown commands, redacted inspection, and a serialized mutation SPI. Job/step/attempt identity derives the idempotency key; accepted-upload count is absent from the contract.
- `US024-T002` added the additive Postgres policy/lock-scope/reservation/attempt/usage ledger. Transactions lock deployment before user scope and commit one reservation plus durable attempt atomically; database uniqueness and restart tests preserve idempotent reconciliation, release, and unknown outcomes without content fields.
- `US024-T003` composes validated retained private audio with that atomic reservation and the durable processing queue. Denial and post-retention outage preserve a recoverable state; renewal retries reuse the same private object; queued deletion releases unused work idempotently, while leased/provider-dispatched work stays reserved for T004 reconciliation.
- `US024-T004` attaches every worker transcription and campaign-log step to a durable allowance attempt before provider dispatch. Observed provider usage reconciles once, known non-execution releases, paid failures receive distinct retry attempts, and missing correlation/usage remains reserved as an unknown outcome without automatic retry. Durable transcript/campaign-log markers and conditional dispatch/abandonment transitions close the restart and deletion races.
- `US024-T005` projects persisted activation and unknown-outcome state through authorized Campaign Record views without operational identifiers. Overview and session-ledger surfaces now provide compatible French/English waiting, renewed, pending, active, deployment-pause, reconciliation, ready, failed, missing-audio, and deleted vocabulary with a five-step Atomic Design rail and one retained-audio retry action.
- Default local/CI validation remains fake and no-cost. Real-provider validation remains explicitly gated, authorized, cumulatively capped, metadata-only, and isolated.

## Recent Changes

- 2026-07-18: accepted product and architecture direction replaced the lifetime upload quota; context rules and ADR-009/ADR-013 were reconciled, and ADR-021 was accepted.
- 2026-07-18: proposed M002 and US-023 through US-027 were created. Planning review found the original migration/provider catch-all too broad; it was split into US-026 for migration/storage cleanup and US-027 for real-provider accounting. The revised plan has no unresolved Critical, High, or Medium planning finding.
- 2026-07-18: the user accepted M002. Story design formalized preflight, retained-audio recovery, and the operator Processing Safety ledger against the Editorial Ledger direction. Design review passed with no blocking finding.
- 2026-07-18: US-028 and ADR-022 added complete French/English localization to M002 using a request-local Paraglide SvelteKit runtime, cookie/browser/French resolution, stable routes, and a strict boundary between UI locale and private campaign-content language.
- 2026-07-18: the amended 26-Task M002 breakdown passed planning review with no unresolved Critical, High, or Medium finding. Localization establishes runtime/catalog/copy guardrails before new UI, migrates existing surfaces in bounded families, protects unsaved editors, and closes with terminal dual-locale/product-surface evidence before the final paid-provider gate.
- 2026-07-18: `US028-T001` implemented and reviewed the real local Paraglide/SvelteKit SSR runtime. Cookie preference overrides browser language, French is the unsupported/absent fallback, private paths remain unchanged, concurrent request locales are isolated, and Better Auth request population remains inside the locale boundary.
- 2026-07-18: `US028-T002` implemented and reviewed catalog parity/input validation, typed app-error messages, locale formatting including currency-specific minor units, and hardcoded-copy regression/zero-debt gates. Existing copy is baselined for migration rather than treated as translated.
- 2026-07-18: `US028-T003` implemented and reviewed the compact flag-free language control, localized shared app foundation, guarded-switch seam, real SSR/browser cookie persistence, unchanged route/query/theme/privacy behavior, and four desktop/mobile light/dark artifacts. The copy baseline fell from 737 to 694 messages and now locks the migrated files at zero.
- 2026-07-18: `US028-T004` localized the campaign/session ledger plus Overview, Chronicle, Evidence, History, upload, processing, publication, correction, deletion, and unavailable families. The copy baseline reached zero; four task-local browser artifacts and the product-surface review passed without a Critical, High, or Medium finding.
- 2026-07-18: `US028-T005` protected dirty Chronicle/correction editors with localized save/keep/discard decisions, duplicate-action prevention, stale-save preservation, focus restoration, and same-tab mode persistence. A real local save/reload exposed and closed a stale active-correction pointer defect. Two production-stack browser journeys and three responsive artifacts passed review without a Critical, High, or Medium implementation or UI finding.
- 2026-07-18: `US024-T001` established the framework-free rolling allowance lifecycle with explicit red/green/refactor evidence. It proves cross-campaign rolling audio, deployment-wide money, active/unknown reservations, scoped override, concurrent serialization, idempotent reconciliation/release, and redacted views. Review passed without a Critical, High, or Medium finding; T002 subsequently closed its Postgres gap.
- 2026-07-18: `US024-T002` implemented and reviewed the additive allowance ledger and fixed deployment-before-user lock order. Isolated Postgres races over two independent pools commit exactly one reservation/attempt for both a same-user audio boundary and a cross-user deployment ceiling. Restart, duplicate, rollback, release, reconciliation, unknown-outcome, integer-unit, and privacy evidence pass without a Critical, High, or Medium finding.
- 2026-07-18: `US024-T003` implemented and reviewed retained-audio activation/recovery and deletion abandonment. Private-filesystem/Postgres evidence proves retained bytes survive denial and activation outage, renewal retry transfers no new bytes, concurrent/duplicate activation creates one job, and queued deletion releases once. No paid provider ran.
- 2026-07-18: `US024-T004` implemented and reviewed exact-once worker attempt accounting for transcription and campaign-log generation. Isolated Postgres and fake-provider evidence covers success, paid failure/retry, known pre-dispatch release, unknown retention/late recovery, lease expiry, stored-result restart, claimed deletion, and concurrent dispatch/abandonment. No paid provider ran.
- 2026-07-18: `US024-T005` implemented and reviewed the member-facing allowance recovery matrix. Persisted activation and reconciliation attention reach authorized session detail/list views; localized Overview and ledger states hide provider/queue/money detail, suppress replacement upload while accepted audio is retained, and retry once after renewal. Sanitized English-light desktop and French-dark mobile fixtures pass task-level surface review. No paid provider ran.
- 2026-07-17: US022-T011 through US022-T016 completed the Atomic/token styling follow-up with zero style-contract findings and a passing final product-surface review.

## Validation Status

- Passed: planning review, Prettier check, `npm run validate:cdlc`, changed-Markdown local-link validation, and `git diff --check` for the localization direction, ADR, Milestone/User Story, story design, 26-Task sequence, and handoff. Actor/source traceability and final locale-evidence reuse follow-ups were corrected.
- `US028-T001` passed four runtime integration tests, seven Better Auth integration tests, `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run build`, and live production-build French/English/cookie HTML checks. Implementation review passed with no Critical, High, or Medium finding; strict TDD was not applicable to configuration, so pragmatic integration coverage was used. The preview process was stopped. Committed as `1b2ec40`.
- `US028-T002` passed eleven locale formatter/error tests, six catalog/copy guard tests, `npm run check`, `npm run lint`, `npm run build`, catalog compilation/parity, and the original 737-message no-growth baseline. Red/green evidence includes missing modules, incompatible/missing catalogs, prohibited copy, and currency minor-unit scaling. Implementation review passed and the task is committed as `1dd85b5`.
- `US028-T003` passed three locale-guard unit tests, ten focused component tests, two isolated Playwright production-stack flows, `npm run check`, `npm run lint`, `npm run check:boundaries`, and `npm run build`. French/English SSR cookie persistence, stable pathname/query/theme, focus restoration, unauthenticated privacy, enabled controls, and no-overflow behavior pass. Four sanitized task-local renders and the [product-surface review](work/M002-US-028/evidence/US028-T003-product-surface-review.md) have no unresolved Critical, High, or Medium finding; committed as `a94c239`.
- `US028-T004` passed the 689-message compatible-catalog contract, the zero-copy-debt gate, 90 focused component tests, six copy-guard tests, two catalog-contract tests, one isolated Playwright production-stack member flow, `npm run check`, `npm run lint`, `npm run check:boundaries`, and `npm run build`. Four sanitized session-mode renders and the [product-surface review](work/M002-US-028/evidence/US028-T004-product-surface-review.md) have no unresolved Critical, High, or Medium finding.
- `US028-T005` passed 4 locale-coordinator unit tests, 28 focused confirmation/Chronicle component tests, 2 focused workspace interaction tests, 7 correction persistence adapter tests, 227 full unit tests, 246 full integration tests with 2 intentional skips, and 2 isolated Playwright production-stack journeys. The 696-message contract, zero-copy/style gates, check, lint, boundaries, build, three responsive artifacts, and [product-surface review](work/M002-US-028/evidence/US028-T005-product-surface-review.md) pass. The aggregate component command exposed a Low shared-Chromium timeout caveat in unchanged processing-status tests; T005-owned component files pass in isolation.
- `US024-T001` passed 19 focused allowance tests and 246 full core tests. Coverage passes at 86.31% statements, 76.60% branches, 87.13% functions, and 86.24% lines; check, lint, dependency boundaries, and build pass. The [implementation review](work/M002-US-024/evidence/US024-T001-implementation-review.md) records no unresolved Critical, High, or Medium issue and explicitly limits evidence to core/fake behavior.
- `US024-T002` passed seven default PGlite tests plus the explicitly gated eight-test isolated Postgres 16 run, including independent-connection user/deployment races. The full integration suite passes 253 tests across 39 files with three intentional skips; migration check, check, lint, 696-message/copy/style guards, boundaries, and build pass. The [implementation review](work/M002-US-024/evidence/US024-T002-implementation-review.md) records no unresolved Critical, High, or Medium issue and one Low explicit-gate caveat.
- `US024-T003` passed 262 unit tests across 30 files, 260 integration tests across 41 files with four intentional/environment-gated skips, and 14 explicitly gated ledger/activation tests against isolated PostgreSQL 16. Coverage is 85.50% statements, 76.00% branches, 86.80% functions, and 85.42% lines. Check, lint, boundaries, app/worker builds, local Compose configuration, and runtime fail-closed tests pass. The [implementation review](work/M002-US-024/evidence/US024-T003-implementation-review.md) records no Critical or High implementation finding and one pre-existing Medium stale localization-assertion drift owned by `US028-T006`.
- `US024-T004` passes 266 unit tests across 30 files and 274 integration tests across 42 files with five intentional/environment-gated skips. Coverage is 85.41% statements, 75.74% branches, 86.91% functions, and 85.34% lines. All nine focused accounting tests pass against isolated PostgreSQL 16; built-worker fake-provider/private-storage smoke, check, lint, boundaries, app/worker builds, Compose config, and privacy assertions pass. The [implementation review](work/M002-US-024/evidence/US024-T004-implementation-review.md) records no unresolved Critical, High, or Medium finding.
- `US024-T005` passes 269 full unit tests, 275 full integration tests with five intentional/environment-gated skips, 38 task-owned component/render cases, check, lint, zero style/copy debt, the 733-message catalog contract, boundaries, and build. The [implementation and product-surface review](work/M002-US-024/evidence/US024-T005-implementation-and-surface-review.md) records no unresolved Critical, High, or Medium finding across sanitized desktop/mobile light/dark evidence. T006 owns the terminal browser/side-effect proof and final US-024 surface verdict.
- UI/product-surface validation remains not applicable for T001–T004 because no visible copy/control changed.
- Latest accepted M001 evidence remains linked above; do not reinterpret it as M002 evidence.

## Open Questions / Risks

- Exact allowance quantity, monetary ceiling, reservation tolerance, reconciliation timeout, and request-throttle thresholds remain validated operational configuration rather than hardcoded product rules.
- Existing provider history may be incomplete. Backfill must use only reliable source-marked usage and keep ambiguity operator-visible.
- Multipart cleanup and real-provider usage/correlation mapping are the highest-risk remaining implementation areas.
- Postgres lock ordering, reservation plus queue-job atomicity, retained-audio recovery, queued deletion release, worker crash recovery, and leased/provider-dispatched reconciliation are proven through T004 with deterministic providers. Freshly authorized capped real-provider evidence remains assigned to `US027`.
- New M002 UI copy must keep the now-zero hardcoded-copy boundary and both compatible catalogs green.
- The aggregate browser-component command can time out unchanged processing-status cases under its shared Chromium run. Task-owned component files and production-stack Playwright flows remain the reliable scoped evidence until that Low test-infrastructure issue is isolated.
- A diagnosed rejected multipart artifact remains until US-026 cleanup; planning did not delete or mutate stored audio.

## Release-Readiness Gaps

- The running product still enforces the lifetime accepted-upload quota. M002 blocks any claim that rolling allowance is available.
- The Paraglide runtime, localization guardrails, language control, existing M001 campaign/session localization, and dirty-editor safety are implemented. Future M002 allowance/operator UI localization and final dual-locale evidence in `US028-T006` still block any claim that the complete French/English interface is available.
- The allowance core, Postgres ledger, retained-audio/queue composition, and deterministic worker/provider reconciliation exist, but legacy-quota removal/backfill, M002 feature-surface evidence, and final terminal browser-flow evidence remain incomplete.
- Fake provider outcomes remain the substitution at the paid-provider boundary; US-026 owns migration/cleanup behavior, while US-027 owns the freshly authorized gated real-provider path.
- Full-recording quality remains unproven. The accepted provider gate proves bounded local processing only.
- Fast default E2E uses fake-local auth; the gated local real-provider path covers real Better Auth where required.
- Hetzner, Cloudflare, production backups, TLS, and production operations remain deferred until M003 or later.
- Four moderate Drizzle Kit-chain audit findings remain accepted only for local MVP readiness and must be revisited before broader production sign-off.
- Developer-local provider credentials and private fixtures may exist. Do not inspect or use them without explicit approval.

## Next Action

1. Commit the reviewed `US024-T005` member recovery slice, then start `US024-T006`: prove retained-audio renewal/retry without byte transfer through the isolated browser/runtime path and capture final US-024 evidence.
2. Do not run a real provider. The first paid-provider work remains `US027-T001` and requires fresh explicit authorization and cumulative cap accounting.
