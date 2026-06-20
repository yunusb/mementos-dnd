# US021-T005A Final Product-Surface Review

## Review Report

**Review target:** M001 US-021 local MVP product-surface evidence packet.

**Review mode:** Product surface / validation / release evidence.

**Source intent:** `docs/PRODUCT_DIRECTION.md`, `docs/DESIGN.md`, `docs/work/M001-US-021/DESIGN.md`, `docs/product/milestones/M001/user-stories/US-021-prove-local-mvp-product-readiness.md`, `docs/work/M001-US-021/TASKS.md`, and the US-021 evidence artifacts listed below.

**Verdict:** Pass with follow-ups.

No Critical or High product-surface findings block `US021-T006`. The reviewed local MVP surface is passable for the M001 local readiness claim when paired with the existing release-evidence gaps: cloud deployment remains deferred, full-recording provider quality remains unclaimed, and the provider evidence is bounded to the accepted 120-second gate.

## Reviewed Evidence

Primary evidence:

- `US021-T004-playwright-evidence.md`
- `US021-T004A-local-start-flow.md`
- `US021-T005-real-provider-quality.md`
- `US021-T004-desktop-first-run-campaign-start.png`
- `US021-T004-mobile-first-run-campaign-start.png`
- `US021-T004-desktop-created-campaign-session-start.png`
- `US021-T004-mobile-created-campaign-session-start.png`
- `US021-T004-desktop-created-session-accepted-upload.png`
- `US021-T004-mobile-created-session-accepted-upload.png`
- `US021-T004-desktop-campaign-workspace.png`
- `US021-T004-mobile-campaign-workspace.png`
- `US021-T004-desktop-session-review-workspace.png`
- `US021-T004-mobile-session-review-workspace.png`
- `US021-T004-desktop-non-member-listing.png`
- `US021-T004-mobile-non-member-listing.png`
- `US021-T004-desktop-non-member-direct-denial.png`
- `US021-T004-mobile-non-member-direct-denial.png`
- `US021-T004-desktop-unauthenticated-direct-denial.png`
- `US021-T004-mobile-unauthenticated-direct-denial.png`

Supporting evidence:

- `US021-T002-desktop-invalid-upload-state.png`
- `US021-T002-desktop-unpublished-deletion-state.png`
- `US021-T002-desktop-active-processing-deletion-state.png`
- `US021-T003-desktop-campaign-workspace.png`
- `US021-T003-mobile-campaign-workspace.png`
- `US021-T003-desktop-session-workspace.png`
- `US021-T003-mobile-session-workspace.png`
- `US021-T003-desktop-non-member-denial.png`
- all `US021-T004A-*` first-run/start-flow screenshots

## Findings

### Medium - Internal-Looking Revision And Reference Identifiers Remain Visible

Evidence: member session review and supporting older session-workspace screenshots show labels such as long draft revision/reference identifiers in the draft, publication, and correction areas.

Impact: this weakens the product register. The surface is still usable and privacy-safe, but these labels make parts of the workspace feel like implementation diagnostics rather than a calm campaign record for table members.

Recommendation: replace internal revision/reference strings with product-facing names such as "Latest saved draft", "Transcript snapshot", or a timestamp/version label. Keep raw references only in an admin/debug detail surface if needed.

Owner workflow: implementation skill (`svelte-5` / `shadcn-svelte`) after US-021 final readiness, unless the team chooses to tighten product polish before broader release.

### Medium - Mobile Session Review Is Usable But Still Very Long

Evidence: `US021-T004-mobile-session-review-workspace.png` keeps context, state, and primary action visible at the top, but the page remains a long single-column review/editor/control surface with all campaign-log sections and supporting panels expanded.

Impact: this satisfies the local MVP bar better than the earlier T002 baseline because it has no horizontal overflow and preserves hierarchy, but repeated mobile review would benefit from stronger progressive disclosure.

Recommendation: later mobile polish should collapse supporting transcript/audio/processing controls by default once the campaign log is ready, and should consider section-level navigation for long campaign logs.

Owner workflow: product-direction if the desired mobile information hierarchy changes; otherwise implementation skill (`svelte-5` / `shadcn-svelte`).

### Medium - Some Rare State Screenshots Remain Supporting Rather Than Final-Matrix Evidence

Evidence: the durable final matrix strongly covers first-run, created session, accepted upload, member review, non-member listing, non-member direct denial, unauthenticated denial, invalid upload, deletion, and active processing. Waiting/abandoned-style states are covered by broader local E2E/state behavior but are not represented as first-class final screenshots in the T004 matrix.

Impact: this does not block M001 local readiness because the critical primary flow and highest-risk access/privacy states are evidenced, but later release reviews would be stronger with a complete state-gallery artifact.

Recommendation: before a public demo or broader production sign-off, add a compact state-gallery evidence run for waiting, failed, retry, abandoned, stale-save conflict, published, corrected publication, and post-delete unavailable states.

Owner workflow: task-breakdown to plan evidence hardening, then playwright-e2e.

## Traceability

- Product thesis: the reviewed surfaces present Mementos DnD as a shared campaign memory workspace, not a fantasy landing page or generic file manager.
- First-run flow: desktop/mobile evidence shows an authenticated table member can create a campaign, create a session, and reach upload without seeded campaign/session prerequisites.
- Campaign/session context: campaign identity, access state, visible session counts, record state, processing state, and primary actions are visible in the reviewed screenshots.
- Primary artifact hierarchy: ready/review states place the draft campaign log before transcript/audio support. Transcript, upload, and processing remain supporting surfaces.
- Privacy/access: non-member and unauthenticated listing/direct-link evidence uses generic private workspace/session unavailable copy and does not expose private material.
- Mobile: mobile evidence is non-overflowing, keeps context and actions reachable, and uses single-column reading surfaces.
- Release evidence: real-provider proof remains metadata-only through `US021-T005`; no private audio, transcript text, campaign-log content, prompts, provider payloads, Drive URLs, private URLs, secrets, cookies, or auth tokens are recorded here.

## Missing Evidence

- No full-recording real-provider product-surface evidence; this is explicitly outside the accepted T005 gate.
- No final screenshot dedicated to every rare state in the story design matrix, especially abandoned/waiting-style states.
- Keyboard/focus behavior was not re-tested during this review; existing component/E2E validation and visible form labels/status text are supporting evidence, not a full accessibility audit.

## Risks / Assumptions

- The review assumes sanitized/fake-local material remains acceptable for product-surface evidence because substitutions and real-path owners are recorded in `US021-T004-playwright-evidence.md`.
- The review assumes the visible internal-looking IDs are tolerable for a local MVP, but they should not be carried into a more public-facing release claim without a product-facing replacement.
- The review does not expand the release claim beyond local M001 readiness. Hetzner, Cloudflare, production backups, TLS, production operations, and full-recording quality remain deferred or unclaimed as documented in `docs/STATE.md`.

## Recommended Next Skill

`handoff-writer`, then `review` for `US021-T006` final readiness evidence.
