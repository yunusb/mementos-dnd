---
stage: Handoff
depth: D4
recommended_next_skill: sveltekit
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

Story design for UI-facing US-023 through US-025 and [US-028](work/M002-US-028/DESIGN.md), plus the reviewed [M002 Task plan](work/M002/TASKS.md), are ready. `US028-T001` is committed; `US028-T002` implemented and reviewed compatible catalog validation, locale formatting, typed presentation-error mapping, and hardcoded-copy guardrails, with its commit pending. After that task boundary, `US028-T003` builds the language control and localizes the shared app foundation. Core-only `US024-T001` and `US025-T001` remain independent future work.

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
- Default local/CI validation remains fake and no-cost. Real-provider validation remains explicitly gated, authorized, cumulatively capped, metadata-only, and isolated.

## Recent Changes

- 2026-07-18: accepted product and architecture direction replaced the lifetime upload quota; context rules and ADR-009/ADR-013 were reconciled, and ADR-021 was accepted.
- 2026-07-18: proposed M002 and US-023 through US-027 were created. Planning review found the original migration/provider catch-all too broad; it was split into US-026 for migration/storage cleanup and US-027 for real-provider accounting. The revised plan has no unresolved Critical, High, or Medium planning finding.
- 2026-07-18: the user accepted M002. Story design formalized preflight, retained-audio recovery, and the operator Processing Safety ledger against the Editorial Ledger direction. Design review passed with no blocking finding.
- 2026-07-18: US-028 and ADR-022 added complete French/English localization to M002 using a request-local Paraglide SvelteKit runtime, cookie/browser/French resolution, stable routes, and a strict boundary between UI locale and private campaign-content language.
- 2026-07-18: the amended 26-Task M002 breakdown passed planning review with no unresolved Critical, High, or Medium finding. Localization establishes runtime/catalog/copy guardrails before new UI, migrates existing surfaces in bounded families, protects unsaved editors, and closes with terminal dual-locale/product-surface evidence before the final paid-provider gate.
- 2026-07-18: `US028-T001` implemented and reviewed the real local Paraglide/SvelteKit SSR runtime. Cookie preference overrides browser language, French is the unsupported/absent fallback, private paths remain unchanged, concurrent request locales are isolated, and Better Auth request population remains inside the locale boundary.
- 2026-07-18: `US028-T002` implemented and reviewed catalog parity/input validation, typed app-error messages, locale formatting including currency-specific minor units, and hardcoded-copy regression/zero-debt gates. Existing copy is baselined for migration rather than treated as translated.
- 2026-07-17: US022-T011 through US022-T016 completed the Atomic/token styling follow-up with zero style-contract findings and a passing final product-surface review.

## Validation Status

- Passed: planning review, Prettier check, `npm run validate:cdlc`, changed-Markdown local-link validation, and `git diff --check` for the localization direction, ADR, Milestone/User Story, story design, 26-Task sequence, and handoff. Actor/source traceability and final locale-evidence reuse follow-ups were corrected.
- `US028-T001` passed four runtime integration tests, seven Better Auth integration tests, `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run build`, and live production-build French/English/cookie HTML checks. Implementation review passed with no Critical, High, or Medium finding; strict TDD was not applicable to configuration, so pragmatic integration coverage was used. The preview process was stopped. Committed as `1b2ec40`.
- `US028-T002` passed eleven locale formatter/error tests, six catalog/copy guard tests, `npm run check`, `npm run lint`, `npm run build`, catalog compilation/parity, and the 737-message no-growth baseline. Red/green evidence includes missing modules, incompatible/missing catalogs, prohibited copy, and currency minor-unit scaling. Implementation review passed; commit pending.
- UI/product-surface validation remains not applicable for T001 because no visible copy/control changed; T003–T006 own component/browser/rendered evidence.
- Latest accepted M001 evidence remains linked above; do not reinterpret it as M002 evidence.

## Open Questions / Risks

- Exact allowance quantity, monetary ceiling, reservation tolerance, reconciliation timeout, and request-throttle thresholds remain validated operational configuration rather than hardcoded product rules.
- Existing provider history may be incomplete. Backfill must use only reliable source-marked usage and keep ambiguity operator-visible.
- Reservation concurrency, crash recovery, paid-attempt idempotency, and multipart cleanup are the highest-risk implementation areas.
- Existing app-owned English copy is broad. The compiler/runtime, complete catalog contract, and executable hardcoded-copy guard must precede M002 UI implementation to prevent a half-localized release.
- Request-local SSR isolation and deliberate locale changes during dirty Chronicle/correction editing require focused integration/browser evidence.
- A diagnosed rejected multipart artifact remains until US-026 cleanup; planning did not delete or mutate stored audio.

## Release-Readiness Gaps

- The running product still enforces the lifetime accepted-upload quota. M002 blocks any claim that rolling allowance is available.
- The Paraglide runtime and localization guardrails are implemented, but only bootstrap/error messages are translated; 737 migration-owned hardcoded messages remain and there is no language control. US028-T003–T006 block any claim that the complete French/English interface is available.
- M002 direction/design/Tasks and the localization runtime are ready, but broad localization, allowance implementation, database migration, M002 product-surface evidence, and terminal browser-flow evidence do not exist yet.
- Fake clocks/providers remain substitutions for allowance behavior; US-024/US-026 own durable Postgres behavior and US-027 owns the gated real-provider path.
- Full-recording quality remains unproven. The accepted provider gate proves bounded local processing only.
- Fast default E2E uses fake-local auth; the gated local real-provider path covers real Better Auth where required.
- Hetzner, Cloudflare, production backups, TLS, and production operations remain deferred until M003 or later.
- Four moderate Drizzle Kit-chain audit findings remain accepted only for local MVP readiness and must be revisited before broader production sign-off.
- Developer-local provider credentials and private fixtures may exist. Do not inspect or use them without explicit approval.

## Next Action

1. Commit the reviewed `US028-T002` localization contract, then start `US028-T003` with `shadcn-svelte`: build the shared language control and localize shell, auth/start, campaign archive, and generic route states.
2. Do not run a real provider. The first paid-provider work remains `US027-T001` and requires fresh explicit authorization and cumulative cap accounting.
