---
stage: Handoff
depth: D3
recommended_next_skill: tdd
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

The user accepted replacing the lifetime three-accepted-upload rule with a rolling processing allowance and the architecture recorded by [ADR-021](decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md). [M002](product/milestones/M002/M002.md) and US-023 through US-027 are accepted.

Story design for UI-facing US-023 through US-025 and the reviewed [M002 Task plan](work/M002/TASKS.md) are ready. No implementation Task has started. The first safe implementation Task is `US024-T001`; `US025-T001` is the only parallel-safe alternative.

## Stable Facts

- Product and visual direction: [PRODUCT_DIRECTION.md](PRODUCT_DIRECTION.md); [DESIGN.md](DESIGN.md).
- Technical direction: [ARCHITECTURE_DIRECTION.md](ARCHITECTURE_DIRECTION.md); [ADR-021](decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md).
- Accepted plan and execution sequence: [M002](product/milestones/M002/M002.md); [M002 Tasks](work/M002/TASKS.md).
- Story design: [US-023](work/M002-US-023/DESIGN.md); [US-024](work/M002-US-024/DESIGN.md); [US-025](work/M002-US-025/DESIGN.md).
- M001 local MVP and product-surface evidence remain complete: [M001](product/milestones/M001/M001.md); [US-021 final readiness](work/M001-US-021/evidence/US021-T006-final-readiness.md); [US-022 final styling review](work/M001-US-022/evidence/US022-T016-ui-styling-foundation.md).
- The M001 claim remains local-only. It does not claim full-recording quality, cloud deployment, production backups/TLS/operations, or broad production readiness.
- M002 product policy is a rolling 30-day processed-audio allowance per authenticated user across campaigns, a separate deployment-wide monetary ceiling, and a separate request throttle. Accepted-upload count is historical only and must not decide processing access.
- Session Processing owns allowance usage, reservations, reconciliation, and the deployment ceiling. Campaign Record owns preflight composition, upload lifecycle, retained private audio, and multipart cleanup. Membership and Access owns durable global Operator Grants.
- A per-attempt operator override may bypass only the user's rolling allowance. It cannot bypass the hard deployment ceiling or grant campaign access.
- Default local/CI validation remains fake and no-cost. Real-provider validation remains explicitly gated, authorized, cumulatively capped, metadata-only, and isolated.

## Recent Changes

- 2026-07-18: accepted product and architecture direction replaced the lifetime upload quota; context rules and ADR-009/ADR-013 were reconciled, and ADR-021 was accepted.
- 2026-07-18: proposed M002 and US-023 through US-027 were created. Planning review found the original migration/provider catch-all too broad; it was split into US-026 for migration/storage cleanup and US-027 for real-provider accounting. The revised plan has no unresolved Critical, High, or Medium planning finding.
- 2026-07-18: the user accepted M002. Story design formalized preflight, retained-audio recovery, and the operator Processing Safety ledger against the Editorial Ledger direction. Design review passed with no blocking finding.
- 2026-07-18: the 20-Task M002 breakdown passed planning review after legacy-quota removal was ordered behind replacement capture and authoritative reservation behavior. Every validation substitution has a real-path owner; the final paid-provider gate aggregates earlier proof instead of introducing untested release axes.
- 2026-07-17: US022-T011 through US022-T016 completed the Atomic/token styling follow-up with zero style-contract findings and a passing final product-surface review.

## Validation Status

- Passed: `npm run validate:cdlc` and `git diff --check` for the 2026-07-18 accepted direction, Milestone, story design, and Task documents.
- Design/Task planning review: Pass. No unresolved Critical, High, or Medium finding; implementation evidence is intentionally absent.
- Implementation validation: Not applicable. No allowance implementation, migration, provider execution, or storage cleanup occurred during planning.
- Latest accepted M001 evidence remains linked above; do not reinterpret it as M002 evidence.

## Open Questions / Risks

- Exact allowance quantity, monetary ceiling, reservation tolerance, reconciliation timeout, and request-throttle thresholds remain validated operational configuration rather than hardcoded product rules.
- Existing provider history may be incomplete. Backfill must use only reliable source-marked usage and keep ambiguity operator-visible.
- Reservation concurrency, crash recovery, paid-attempt idempotency, and multipart cleanup are the highest-risk implementation areas.
- A diagnosed rejected multipart artifact remains until US-026 cleanup; planning did not delete or mutate stored audio.

## Release-Readiness Gaps

- The running product still enforces the lifetime accepted-upload quota. M002 blocks any claim that rolling allowance is available.
- M002 design and Tasks are ready, but no implementation, database migration, product-surface evidence, or terminal browser-flow evidence exists yet.
- Fake clocks/providers remain substitutions for allowance behavior; US-024/US-026 own durable Postgres behavior and US-027 owns the gated real-provider path.
- Full-recording quality remains unproven. The accepted provider gate proves bounded local processing only.
- Fast default E2E uses fake-local auth; the gated local real-provider path covers real Better Auth where required.
- Hetzner, Cloudflare, production backups, TLS, and production operations remain deferred until M003 or later.
- Four moderate Drizzle Kit-chain audit findings remain accepted only for local MVP readiness and must be revisited before broader production sign-off.
- Developer-local provider credentials and private fixtures may exist. Do not inspect or use them without explicit approval.

## Next Action

1. Start `US024-T001` with `tdd`: model rolling allowance, reservation, reconciliation, release, unknown outcomes, and scoped override boundaries in Session Processing core.
2. Do not run a real provider during this Task; the first paid-provider work is `US027-T001` and still requires fresh explicit authorization and cumulative cap accounting.
