# US-021 - Prove Local MVP Product Readiness

## Status

implemented

## Story Type

Technical Story / Enabler

## Story

As the product team, I want the local M001 MVP to be validated through the real local stack, an empty-local-stack start flow, critical browser journeys, durable product-surface evidence, and a realistic provider-quality gate, so that we can honestly say the original M001 MVP is ready before thinking about cloud deployment.

## Acceptance Criteria

- Given the local M001 stack is running in the accepted local target, including a fresh stack without a pre-seeded campaign or session, when a local authenticated table member follows the critical campaign-record journey in the browser, then the product supports creating or selecting a campaign, creating a campaign session, capture, processing visibility, draft transcript review, draft campaign-log review, saving, publication, version history, correction path, retry/failure recovery, and unpublished deletion without relying on static/demo UI claims or URL editing.
- Given materials are displayed in the app, when final M001 readiness evidence is recorded, then every fake, seeded, mocked, sanitized, or local-only substitution is named with the real product path it stands in for and the owner that proves or explicitly defers it.
- Given the accepted M001 product and visual direction, when desktop and mobile product surfaces are reviewed, then durable rendered evidence shows hierarchy, access state, material state, primary action, empty/loading/failed/denied/stale states, and long-text readability without text overlap or private-content leakage.
- Given an approved longer real-provider fixture or accepted representative substitute is available, when local real-provider validation runs within the accepted cost and redaction envelope, then transcript structure, diarization usefulness, chunk reconstruction, and `campaign_log.v1` usefulness are sufficient for local MVP claims beyond the 30-second US-020 smoke path.
- Given a non-member or unauthenticated user attempts normal navigation, listing, or direct-link access, when the app is exercised in browser validation, then raw audio, transcript content, draft campaign-log content, published private content, processing details, and private URLs remain hidden or denied without leaking private campaign material.
- Given M001 completion is claimed, when final evidence is inspected, then it includes passing default validation, critical Playwright journeys, durable screenshot or rendered-screen artifacts, redacted real-provider/local-stack evidence, remaining gaps, and an explicit statement that Hetzner, Cloudflare, production backups, TLS, and production operations remain deferred.

## Rules / Edge Cases

- US-021 is not a cloud deployment story. It must not add Hetzner, Cloudflare, TLS, production backups, cloud object storage, cloud queues, or production operations unless a later accepted architecture decision changes the sequence.
- Durable product-surface evidence belongs under `docs/work/M001-US-021/evidence/` and must be sanitized or redacted when private campaign material is involved.
- A no-overflow assertion, temporary screenshot, or text-only claim is not enough to prove product-surface readiness.
- Seeded data remains allowed for state coverage, but it cannot satisfy the empty-local-stack start-flow claim or hide the real local product path without a named owner.
- The local start flow may grant campaign membership to the authenticated creator automatically; full invitation management remains out of scope for US-021.
- Private recordings, transcripts, campaign-log content, prompts, provider payloads, private URLs, and secrets must not be committed or logged.

## Dependencies

- US-001 through US-020 provide the implemented M001 behavior and local real-provider foundation.
- US021-T004A owns the empty-local-stack path for creating or selecting a campaign, creating a session, and reaching upload through normal navigation.
- Story design: [M001-US-021 Design](../../../../work/M001-US-021/DESIGN.md).
- Architecture direction: [Architecture Direction](../../../../ARCHITECTURE_DIRECTION.md) and [ADR-020](../../../../decisions/ADR-020-defer-cloud-deployment-until-after-local-mvp-readiness.md).
- For independent state validation, use seeded or sanitized campaign/session materials only when the substitution and real-path owner are recorded.

## Non-goals

- Cloud deployment.
- Public sharing.
- Private DM notes.
- Full invitation management.
- Fine-grained permissions.
- Published-record deletion controls.
- Real-time collaborative editing.
- A new product visual identity beyond applying the accepted M001 product and visual direction.

## Open Questions

- Non-blocking: Should transcript corrections trigger or inform campaign-log regeneration in a later milestone?

## Resolved Decisions

- US021-T001 defined the longer-fixture gate, privacy rules, cost cap, redaction policy, and no-dead-artifacts rule for US-021 execution.
- US021-T006 recorded M001 local MVP readiness as complete for the accepted local target on 2026-06-20.
- Full-recording quality, cloud deployment, production backups, TLS, and production operations remain outside the US-021 local MVP claim.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
- Product direction: [PRODUCT_DIRECTION.md](../../../../PRODUCT_DIRECTION.md)
- Visual design context: [DESIGN.md](../../../../DESIGN.md)
