---
stage: handoff
depth: D4
recommended_next_skill: workflow-router
discovery_ready: true
design_ready: true
milestone_ready: true
architecture_ready: true
tasks_ready: true
active_milestone: M001
active_user_story: null
active_task: null
active_contexts:
  - campaign-record
  - membership-and-access
  - session-processing
last_updated: 2026-06-20
---

# State

## Current Focus

M001 is implemented from US-001 through US-020. No active implementation Task is selected.

The accepted M001 release-readiness claim is limited to local Docker/OCI bounded-fixture real-provider readiness proven by US-020: app container, Session Processing worker, Postgres-backed queue/storage path, private local storage adapter, `ffmpeg`, Better Auth connector path, Voxtral transcription, Mistral Small 4 campaign-log generation, redacted operational records, default fake/local MVP E2E coverage, and gated real-provider MVP E2E coverage.

Do not claim Hetzner deployment readiness, Cloudflare deployment readiness, production backups/TLS/object storage readiness, final cloud target selection, full-recording quality, or broader beta/production readiness from the current evidence.

## Stable Facts

- Product direction: [PRODUCT_DIRECTION.md](PRODUCT_DIRECTION.md)
- Visual design context: [DESIGN.md](DESIGN.md)
- Architecture direction: [ARCHITECTURE_DIRECTION.md](ARCHITECTURE_DIRECTION.md)
- Milestone plan and story index: [M001.md](product/milestones/M001/M001.md)
- US-020 release-readiness evidence: [US-020 Tasks](work/M001-US-020/TASKS.md)
- ADR-018 sets the first release-readiness target as local Docker/OCI real-provider validation before cloud deployment readiness.
- ADR-019 uses Better Auth backed by the app's Postgres/Drizzle persistence path.
- Runtime build and preview use the SvelteKit Node adapter. Cloudflare remains a future deployment target, not current executable plumbing.

## Validation Status

- Last accepted MVP evidence: `npm run validate:mvp` passed for US-020 on 2026-06-19, including default validation, browser validation, and gated real-provider E2E.
- `npm run validate:cdlc` is a lifecycle-structure check. It must not be described as proving historical task evidence unless it actually checks a current-contract work doc.
- Real-provider evidence is metadata-only. Do not commit or log raw audio, transcript text, campaign-log content, prompts, provider payloads, private URLs, or secrets.

## Release-Readiness Gaps

- Full-recording quality remains unproven. The accepted real-provider E2E used a bounded 30-second excerpt; a longer 120-second excerpt exposed a redacted structured-output failure before adapter hardening.
- Hetzner deployment readiness is deferred to a later deployment-planning gate.
- Cloudflare deployment readiness, R2, Queues, Containers, production backups, TLS, and production operations are deferred.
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

Use `workflow-router` to choose the next lifecycle step, likely an M001 retrospective or post-US-020 release/deployment planning. Do not start new implementation until accepted Tasks exist.
