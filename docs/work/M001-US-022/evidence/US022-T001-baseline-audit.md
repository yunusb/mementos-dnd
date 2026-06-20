# US022-T001 Baseline Audit - Campaign Workspace UX

Date: 2026-06-21

Task: `US022-T001`

Verdict: Pass with owner-mapped findings. This completes the baseline audit only; it does not claim US-022 UI readiness.

## Scope

This audit reviews the current M001 campaign workspace against [docs/DESIGN.md](../../../DESIGN.md), [M001-US-022 Design](../DESIGN.md), and the US-022 journey taxonomy before product-surface changes.

Primary user flow audited: an invited table member enters or creates a campaign, creates a session, uploads a recording, observes processing and retry states, reviews generated materials, inspects publication/correction/history, and sees deletion or denied-state surfaces on desktop and mobile.

## Runtime And Validation

Focused command:

```bash
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56110 US022_WRITE_BASELINE_EVIDENCE=true E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

Result: Passed. `test-results/.last-run.json` recorded `status: passed` with no failed tests.

Runtime note: the normal Docker-backed dynamic E2E harness was attempted first, but the local Docker CLI/daemon path hung while running `docker compose ... up -d postgres`. For this audit only, the evidence was captured against an isolated host-only fake-local Vite server on `127.0.0.1:56110`. This is acceptable for T001 product-surface baseline evidence because US-022 does not claim new provider/runtime readiness, but the Docker-backed harness gap remains owned by `US022-T007` before final US-022 evidence.

Privacy checks in the focused spec assert no member-facing leak of:

- `private/raw-audio`
- `storageKey`
- `downloadUrl`
- `providerCorrelationId`
- `MISTRAL_API_KEY`
- `BETTER_AUTH_SECRET`
- raw-audio links
- upload-token links

Screenshots use fake-local seeded/sanitized campaign data. No raw audio, provider payloads, private URLs, prompts, secrets, or real campaign material are included.

## Evidence Matrix

| Journey family                        | Evidence                                                                                                                                                                                                                           |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Enter the campaign workspace          | `US022-T001-baseline/entry-first-run-desktop.png`, `US022-T001-baseline/entry-first-run-mobile.png`, `US022-T001-baseline/entry-created-campaign-desktop.png`, `US022-T001-baseline/entry-created-campaign-mobile.png`             |
| Capture session inputs                | `US022-T001-baseline/capture-upload-ready-desktop.png`, `US022-T001-baseline/capture-upload-ready-mobile.png`, `US022-T001-baseline/capture-upload-accepted-desktop.png`, `US022-T001-baseline/capture-upload-accepted-mobile.png` |
| Campaign/session ledger               | `US022-T001-baseline/campaign-ledger-desktop.png`, `US022-T001-baseline/campaign-ledger-mobile.png`                                                                                                                                |
| Observe and recover processing        | `US022-T001-baseline/processing-retry-mobile.png`                                                                                                                                                                                  |
| Review transcript and campaign log    | `US022-T001-baseline/session-review-desktop.png`, `US022-T001-baseline/session-review-mobile.png`                                                                                                                                  |
| Publish, correct, and inspect history | `US022-T001-baseline/publication-history-desktop.png`, `US022-T001-baseline/publication-history-mobile.png`                                                                                                                        |
| Remove or deny access safely          | `US022-T001-baseline/unpublished-deletion-mobile.png`, `US022-T001-baseline/non-member-denial-mobile.png`                                                                                                                          |

## Findings

### High - Member Review Surfaces Expose Internal Revision And Snapshot Identifiers

Evidence: `session-review-desktop.png`, `session-review-mobile.png`, `publication-history-desktop.png`, `publication-history-mobile.png`, `processing-retry-mobile.png`.

The normal member review, publish, and correction sections display values such as generated revision IDs and transcript snapshot/reference IDs. They are not private secrets, but they are internal implementation identifiers and violate the US-022 rule that normal member surfaces should not rely on internal IDs, URLs, provider details, or seeded-data artifacts.

Impact: this makes the official-record workflow feel like a debug console and weakens trust in the table-facing record.

Owner: `US022-T005` for draft review surfaces and `US022-T006` for publication, correction, and version-history surfaces.

### High - Mobile Session Review Is Functionally Reachable But Not Ergonomic For Long Review

Evidence: `session-review-mobile.png`, `publication-history-mobile.png`.

The mobile page stacks current record, processing, deletion, draft campaign log, publication, official record, version history, correction, transcript tools, upload, and raw audio into one very long linear page. The campaign log is before the transcript, which is correct, but supporting operations remain interleaved with the review workflow. There is no progressive-disclosure structure that clearly separates `Log`, `Evidence`, `History`, and operational details.

Impact: a real table member can reach the main review workflow, but a long campaign-log review will feel exhausting and brittle on mobile.

Owner: `US022-T005` for review ergonomics, `US022-T006` for publication/history placement, and `US022-T007` for final mobile journey evidence.

Independent second review: a separate skeptical UI/UX review of the same screenshots confirmed the same main risks: member-facing internal IDs, weak DnD signal, overlong mobile review, generic session ledger hierarchy, technical retry/publication language, and incomplete rare-state evidence.

### High - DnD Product Signal Is Still Too Weak

Evidence: `entry-first-run-mobile.png`, `campaign-ledger-desktop.png`, `campaign-ledger-mobile.png`, `capture-upload-accepted-mobile.png`.

The UI uses clear SaaS labels and some domain language, but the visual system still reads as a generic document/operations app. The `Campaign Archivist`, `Tabletop Operations`, and `Arcane Field Notes` register from `docs/DESIGN.md` is not yet visible through hierarchy, section treatment, ledger structure, or subtle field-note/map cues.

Impact: the app is usable but does not yet satisfy the core US-022 promise of feeling like a DnD campaign-memory product rather than a generic SaaS/admin surface.

Owner: `US022-T002` for foundation and shared patterns, then `US022-T003` and `US022-T005` for journey-specific application.

### Medium - Campaign Ledger Works But Feels Like A Card Stack, Not A Session Ledger

Evidence: `campaign-ledger-desktop.png`, `campaign-ledger-mobile.png`.

The campaign overview shows the important counts and session states, but each session is presented as a separate large card with repeated campaign labels and a repeated `Open session` button. On desktop this uses space inefficiently; on mobile it is readable but not especially scannable as a repeated session ledger.

Impact: the workspace can support a handful of sessions, but it will not scale well as the campaign archive grows.

Owner: `US022-T003`.

### Medium - Entry And Capture States Are Clear But Generic

Evidence: `entry-first-run-mobile.png`, `entry-created-campaign-mobile.png`, `capture-upload-ready-mobile.png`, `capture-upload-accepted-mobile.png`.

The first-run and upload states explain the next action, and upload accepted state is clear. However, the flow still feels like form CRUD plus upload plumbing. It does not yet expose a stronger campaign/session brief or tabletop framing before the user starts processing.

Impact: this is not a blocker, but it is the first impression of the authenticated product and should carry more of the accepted visual/product register.

Owner: `US022-T003`.

### Medium - Processing Retry And Deletion States Are Safe But Too Operational

Evidence: `processing-retry-mobile.png`, `unpublished-deletion-mobile.png`.

The failed campaign-log state gives a safe retry action and hides provider detail, which is good. The deletion and retry states still sit inside the same long operational stack as review/publish/transcript controls. They name the state, but they do not yet feel like first-class product states in a campaign workflow. Some captured retry/capture evidence also includes test-shaped fixture filenames, which is acceptable for baseline evidence but should not survive into final product-surface evidence.

Impact: rare states are unlikely to leak private material, but users may not understand how these states relate to the broader campaign record journey.

Owner: `US022-T004` and final rare-state evidence in `US022-T007`.

### Low - Denied State Is Privacy-Safe But Visually Sparse

Evidence: `non-member-denial-mobile.png`.

The denied state avoids campaign/session names and private material, and it gives a safe return action. It is intentionally generic, which is correct for privacy, but it can still better match the product visual register without exposing private facts.

Impact: non-blocking for privacy; useful polish for coherence.

Owner: `US022-T004`.

### Low - T001 Evidence Does Not Cover Every Rare State Named By US-022

Evidence: current screenshot matrix.

The baseline covers empty first-run, upload ready/accepted, failed retryable processing, unpublished deletion, non-member denial, review, publication, correction, and history. It does not yet capture upload validation failure, queued/waiting processing, stale save conflict, deleted/unavailable after delete, or unauthenticated direct-link denial in this T001 matrix.

Impact: acceptable for the baseline audit because gaps are explicit, but final US-022 readiness must include or explicitly defer these states.

Owner: `US022-T004` for state treatment and `US022-T007` for the final evidence matrix.

## Traceability

| Acceptance criterion                                                             | Baseline status                                                                                                                                      |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1: campaign/session identity, material state, primary action, terminal outcome | Partially met. Identity and status are present, but internal IDs remain visible and primary actions compete with operational controls on long pages. |
| AC2: DnD-leaning product register                                                | Not met. Current surfaces remain generic SaaS/document operations.                                                                                   |
| AC3: campaign-log primary, transcript supporting, draft AI framing               | Partially met. Campaign log appears before transcript, but revision/source internals and dense operational controls weaken the review model.         |
| AC4: mobile long-review ergonomics                                               | Not met. Mobile is non-overflowing and reachable but too long and lacks progressive disclosure.                                                      |
| AC5: rare states clear and private                                               | Partially met. Retry, deletion, and denied states are safe in captured evidence, but final rare-state coverage is incomplete.                        |
| AC6: final evidence matrix and review                                            | Not met by design. This is the baseline that feeds T002-T008.                                                                                        |

## Review Report

**Review target:** US022-T001 baseline screenshots, focused Playwright spec, and evidence matrix.

**Review mode:** Product surface + validation.

**Source intent:** `docs/DESIGN.md`, `docs/work/M001-US-022/DESIGN.md`, US-022 acceptance criteria, and `docs/work/M001-US-022/TASKS.md`.

**Verdict:** Pass with follow-ups. T001 is complete because it records baseline evidence and owner-mapped findings; US-022 readiness remains blocked until T002-T008 address the High findings and final evidence.

**Missing evidence:** upload validation failure, upload accepted revisit, waiting/queued processing, stale save conflict, transcript no-results, saved transcript correction, saved campaign-log revision, deleted/unavailable after delete, unauthenticated direct-link denial, post-delete direct-link denial, and Docker-backed dynamic E2E rerun.

**Risks / assumptions:** fake-local seeded data is valid for this visual audit; it does not substitute for US-021 real-provider evidence or final US-022 runtime evidence.

**Recommended next skill:** `svelte-5` and `shadcn-svelte` for `US022-T002`, with `review` after the shared visual foundation is rendered.
