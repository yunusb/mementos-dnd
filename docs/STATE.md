---
stage: implementation
depth: D4
recommended_next_skill: workflow-router
discovery_ready: true
design_ready: true
milestone_ready: true
architecture_ready: true
tasks_ready: true
active_milestone: M001
active_user_story: US-021
active_task: US021-T005
active_contexts:
  - campaign-record
  - membership-and-access
  - session-processing
last_updated: 2026-06-20
---

# State

## Current Focus

M001 remains open. US-001 through US-020 are implemented, but the original MVP promise is not complete until the local product experience and local stack are credible enough for the table's core campaign-record workflow.

The accepted M001 release-readiness claim is limited to local Docker/OCI bounded-fixture real-provider readiness proven by US-020: app container, Session Processing worker, Postgres-backed queue/storage path, private local storage adapter, `ffmpeg`, Better Auth connector path, Voxtral transcription, Mistral Small 4 campaign-log generation, redacted operational records, default fake/local MVP E2E coverage, and gated real-provider MVP E2E coverage.

Accepted correction on 2026-06-20: the local product-excellence/readiness work belongs inside M001 as US-021, not in M002. Do not choose or implement a Hetzner or Cloudflare deployment target before M003 unless a later accepted decision changes this.

## Stable Facts

- Product direction: [PRODUCT_DIRECTION.md](PRODUCT_DIRECTION.md)
- Visual design context: [DESIGN.md](DESIGN.md)
- Architecture direction: [ARCHITECTURE_DIRECTION.md](ARCHITECTURE_DIRECTION.md)
- Milestone plan and story index: [M001.md](product/milestones/M001/M001.md)
- US-020 release-readiness evidence: [US-020 Tasks](work/M001-US-020/TASKS.md)
- US-021 local MVP readiness story: [US-021](product/milestones/M001/user-stories/US-021-prove-local-mvp-product-readiness.md)
- US-021 story design: [M001-US-021 Design](work/M001-US-021/DESIGN.md)
- US-021 accepted task breakdown: [M001-US-021 Tasks](work/M001-US-021/TASKS.md). Updated on 2026-06-20 to add `US021-T005A`, a final product-surface review gate against `docs/DESIGN.md` and the US-021 story design before final M001 readiness can be recorded.
- M001 retrospective: [M001-retrospective.md](retrospectives/M001-retrospective.md)
- ADR-018 sets the first release-readiness target as local Docker/OCI real-provider validation before cloud deployment readiness.
- ADR-019 uses Better Auth backed by the app's Postgres/Drizzle persistence path.
- ADR-020 defers cloud deployment planning until M003 or later and keeps M001 open until local MVP product readiness is proven.
- Runtime build and preview use the SvelteKit Node adapter. Hetzner and Cloudflare remain future deployment targets, not current executable plumbing.

## Validation Status

- Last accepted MVP evidence: `npm run validate:mvp` passed for US-020 on 2026-06-19, including default validation, browser validation, and gated real-provider E2E.
- US021-T004A evidence on 2026-06-20: local start-flow implementation review passed; `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, `npm run test:component`, `npm run test:e2e:local`, and `git diff --check` passed. `npm run test:e2e:local` passed with the real-provider E2E skipped by its default gate.
- US021-T004A product-surface evidence: desktop/mobile screenshots for first-run campaign start, campaign selection after creation, campaign session start, created-session upload handoff, and non-member empty listing are stored under `docs/work/M001-US-021/evidence/`.
- US021-T004 evidence on 2026-06-20: repeatable local Playwright evidence passed; `npm run test:e2e:us021`, `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:component`, `npm run test:e2e:local`, no-content text scan, and `git diff --check` passed. `npm run test:e2e:local` passed with the real-provider E2E skipped by its default gate.
- US021-T004 product-surface evidence: a screenshot matrix and evidence ledger are stored in [US021-T004 Playwright Evidence](work/M001-US-021/evidence/US021-T004-playwright-evidence.md). This includes first-run create campaign/session, upload handoff, member campaign/session review, non-member listing, non-member direct-link denial, and unauthenticated direct-link denial.
- `npm run validate:cdlc` is a lifecycle-structure check. It must not be described as proving historical task evidence unless it actually checks a current-contract work doc.
- Real-provider evidence is metadata-only. Do not commit or log raw audio, transcript text, campaign-log content, prompts, provider payloads, private URLs, or secrets.
- M001 interim retrospective is a documentation/process artifact; it does not change runtime behavior.

## Release-Readiness Gaps

- Full-recording quality remains unproven. The accepted real-provider E2E used a bounded 30-second excerpt; a longer 120-second excerpt exposed a redacted structured-output failure before adapter hardening.
- M001 product-surface readiness remains unproven. US021-T002 produced baseline desktop/mobile evidence, US021-T003 repaired the critical first-screen hierarchy/access-state blockers, US021-T004A implemented the empty-local-stack campaign/session start flow, US021-T004 produced repeatable browser evidence using that path, and US021-T005A owns the final product-surface review against `docs/DESIGN.md` and US-021 design.
- Final product-surface review is now an explicit M001 readiness gate. US021-T006 must not mark M001 complete while US021-T005A has unresolved Critical or High findings about visual design direction, product register, hierarchy, mobile usability, accessibility basics, state clarity, or privacy-safe rendered evidence.
- Empty-local-stack local MVP start flow is implemented and locally evidenced by US021-T004A and US021-T004. Repeatable browser evidence is no longer the active gap; final product-surface review remains owned by US021-T005A.
- Full-recording or longer-fixture readiness is owned by US-021. The first gated real-provider quality check is defined in the US-021 local MVP readiness contract and remains unexecuted until US021-T005.
- Hetzner deployment readiness is deferred until M003 or later.
- Cloudflare deployment readiness, R2, Queues, Containers, production backups, TLS, and production operations are deferred until M003 or later.
- Residual dependency risk remains: 4 moderate Drizzle Kit-chain audit findings through `@esbuild-kit`/nested `esbuild`. This is accepted for local MVP release-readiness only and must be revisited before broader production sign-off or build/migration exposure changes.
- Developer-local provider credentials and private fixtures may exist. Do not inspect, use, process, log, or record them without explicit approval.

## CDLC Hardening

Accepted on 2026-06-20 after the M001 validation discussion:

- `No Unowned Substitutions`: fake, seeded, mocked, local-only, sanitized, or manually provisioned validation can preserve story independence, but it must name the real product path and the owner that proves or explicitly defers it.
- Prefer same-story real-path work or nearby Technical Stories / Enablers over a late milestone-wide integration bucket. Update architecture direction as plumbing evolves.
- Meaningful UI-facing work requires durable desktop/mobile screenshot or equivalent rendered-screen evidence mapped to `docs/DESIGN.md`, using sanitized or redacted artifacts for sensitive material.

## Open Questions / Risks

- Non-blocking: Should deletion controls for published session records be part of MVP or later?
- Non-blocking: Should public sharing, private DM notes, and finer permissions be introduced later?
- Non-blocking: Should saved transcript corrections trigger or inform campaign-log regeneration?
- Non-blocking: Should processing use latest vocabulary hints, a snapshot at processing start, or a snapshot at retry start?

## Next Action

Start `US021-T005`: execute the longer-fixture local real-provider quality gate only after explicit user approval to use the private fixture/provider credentials under the accepted US-021 cost, duration, retry, and redaction envelope. If approval or safe fixture access is not available, record the blocker rather than processing private material.
