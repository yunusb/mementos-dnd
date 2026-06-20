# US021-T003 Product-Surface Repair

Date: 2026-06-20

## Scope

This task repaired the critical product-surface blockers found by US021-T002 without changing domain behavior, remote functions, provider paths, storage, auth, or cloud deployment scope.

The repair focused on:

- campaign identity in the campaign workspace;
- session identity, current record state, supporting material state, and primary action in the first session screen;
- privacy-safe but clearer unavailable/denied direct-link state;
- preserving existing access behavior and local browser journeys.

## Changes

- Added a presentation helper for stable campaign display names.
- Updated the campaign workspace to show concrete campaign identity and state counts for visible sessions, official records, and active processing.
- Updated the session workspace header to show campaign identity, member access context, record state, supporting material state, and the primary action before operational panels.
- Updated the session unavailable state to name the campaign and explain that private audio, transcript, and campaign-log material remain concealed.
- Updated existing component tests for the new visible identity/state behavior and scoped duplicate-label assertions to the intended regions.

## Evidence Artifacts

- [Desktop campaign workspace after repair](US021-T003-desktop-campaign-workspace.png)
- [Mobile campaign workspace after repair](US021-T003-mobile-campaign-workspace.png)
- [Desktop session workspace after repair](US021-T003-desktop-session-workspace.png)
- [Mobile session workspace after repair](US021-T003-mobile-session-workspace.png)
- [Desktop non-member denial after repair](US021-T003-desktop-non-member-denial.png)

## Browser Evidence

One-off Playwright screenshot capture reported no document-level horizontal overflow for all five repaired states. No reusable audit script, private fixture, provider helper, or committed test harness was added.

## Validation

- `npx vitest --project component --run src/lib/components/campaign-record/session-list.svelte.spec.ts src/lib/components/campaign-record/session-materials.svelte.spec.ts`: passed.
- `npm run check`: passed.
- `npm run lint`: passed.
- `npm run test:component`: passed.
- `npm run test:e2e:local`: passed with the real-provider E2E skipped by its default gate.
- `npm run check:boundaries`: passed.

## Review

Verdict: pass with follow-ups.

Closed for US021-T003:

- Campaign workspace no longer relies only on a generic `Campaign Record` heading; campaign identity and state counts are visible in the first screen.
- Session workspace now names the campaign, member state, current record state, supporting material state, and primary action before the long editor/control surface.
- Mobile session workspace keeps campaign/session context and primary action at the top with no horizontal overflow.
- Denied direct-link state remains privacy-safe and now explains the access/unavailable boundary more clearly.

Remaining gaps:

- The lower session workspace still contains a long campaign-log editor and operational panels. It is clearer than the T002 baseline, but not a final product-excellence claim.
- Repeatable US-021 browser evidence and screenshot production remain owned by US021-T004.
- Real-provider longer-fixture quality remains owned by US021-T005.

## Redaction Check

Screenshots use seeded/sanitized local materials only. No private audio, transcript text, private campaign-log content, prompts, provider payloads, private URLs, secrets, or reusable screenshot scripts were committed by this task.
