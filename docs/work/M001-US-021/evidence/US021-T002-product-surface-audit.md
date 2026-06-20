# US021-T002 Product-Surface Audit

Date: 2026-06-20

## Scope

This audit inspected the current local M001 product surfaces for US-021 AC1, AC3, and AC5 before repair work. It did not run paid providers, download private audio, process the private fixture, or add committed tests/scripts.

## Method

- Ran the local SvelteKit app in development mode against the current local data path.
- Used one-off Playwright automation from the shell to navigate the local app, assert no horizontal overflow on captured states, trigger an invalid upload validation path, and save screenshots.
- Used seeded/sanitized campaign and session materials plus local test personas. These prove product-surface and access-state behavior only.
- The Browser plugin control surface was unavailable in this session, so Playwright was invoked directly without committing reusable audit scripts.

## Evidence Artifacts

- [Desktop campaign workspace](US021-T002-desktop-campaign-workspace.png)
- [Mobile campaign workspace](US021-T002-mobile-campaign-workspace.png)
- [Desktop session workspace](US021-T002-desktop-session-workspace.png)
- [Mobile session workspace](US021-T002-mobile-session-workspace.png)
- [Desktop non-member direct-link denial](US021-T002-desktop-non-member-denial.png)
- [Desktop unauthenticated direct-link denial](US021-T002-desktop-unauthenticated-denial.png)
- [Desktop non-member campaign listing](US021-T002-desktop-non-member-campaign-listing.png)
- [Desktop invalid upload state](US021-T002-desktop-invalid-upload-state.png)
- [Desktop unpublished deletion state](US021-T002-desktop-unpublished-deletion-state.png)
- [Desktop active-processing deletion state](US021-T002-desktop-active-processing-deletion-state.png)

## Validation Observed

- Captured desktop and mobile states had no horizontal overflow in the Playwright checks.
- Non-member and unauthenticated direct-link states did not reveal private transcript or campaign-log content in the captured evidence.
- Non-member campaign listing hid private session materials and showed an empty/limited state.
- Invalid upload validation produced a specific user-facing error for unsupported audio format.
- Unpublished and active-processing deletion controls were visible in the inspected states.

## Findings

### High - Session Workspace Is Too Operational To Be Product-Ready

Evidence: desktop and mobile session screenshots show the campaign log as a long editable form with many always-expanded sections, raw identifiers, processing controls, upload controls, publication controls, correction controls, transcript actions, and raw-audio state competing in the same flow.

Impact: AC1 and AC3 remain blocked. The current surface is usable for developer validation, but it does not yet present the table's reviewed campaign record as the primary product object.

Recommendation: US021-T003 should restructure the session workspace so the official/draft campaign record is the primary reading/review surface, with transcript, raw audio, processing, correction, publication, and deletion exposed as supporting state/actions.

Owner: `svelte-5`, `shadcn-svelte`.

### High - Mobile Is Non-Overflowing But Not Yet Usable Enough

Evidence: the mobile session screenshot is a long single-column page with every campaign-log section and operational panel expanded. Critical state and primary actions require substantial scrolling.

Impact: AC3 remains blocked. No horizontal overflow is not enough for mobile product readiness.

Recommendation: US021-T003 should add mobile hierarchy and progressive disclosure for supporting sections while keeping the current state and primary action visible near the top.

Owner: `svelte-5`, `shadcn-svelte`.

### Medium - Campaign Identity Is Too Generic

Evidence: campaign workspace screenshots use a generic `Campaign Record` heading and do not make the concrete campaign identity prominent in the first screen.

Impact: AC3 remains weak. A table member should immediately understand which campaign workspace they are entering before opening a session.

Recommendation: US021-T003 should make campaign identity and membership context explicit in the first screen without exposing private material to denied users.

Owner: `svelte-5`, `shadcn-svelte`.

### Medium - Access And Denied States Are Privacy-Safe But Sparse

Evidence: direct-link denial and non-member listing states hide private content, but the pages are sparse and do not clearly separate unauthenticated, non-member, and unavailable meanings for the user.

Impact: AC5 is partially satisfied by privacy behavior, but AC3 remains weak for state clarity.

Recommendation: US021-T003 should keep the privacy boundary intact while making the access state and next action clearer.

Owner: `sveltekit`, `svelte-5`.

## Substitution Ledger

| Substitution | Real product path | Owner | Current claim |
|---|---|---|---|
| Seeded/sanitized campaign and session materials | Materials produced by upload, processing, review, publication, correction, and deletion workflows | US021-T004, US021-T006 | Product-surface and access-state behavior only |
| Fake/local providers during local UI audit | Gated local real-provider path using Voxtral and Mistral Small 4 | US021-T005 | No provider-quality claim |
| Local test personas | Better Auth-backed local identity and membership state | US021-T004, US021-T006 | Browser access-state behavior only |

## Review Verdict

Verdict: pass with follow-ups.

The audit produced durable desktop/mobile product-surface evidence and did not find more than three independent implementation tracks. M001 remains open because the current UI is not product-ready. Continue to US021-T003 for focused product-surface repair before hardening repeatable Playwright evidence in US021-T004.

## Redaction Check

Committed evidence for this task uses sanitized materials only. No private audio, transcript text, private campaign-log content, prompts, provider payloads, private URLs, secrets, or reusable audit scripts were committed by this task.
