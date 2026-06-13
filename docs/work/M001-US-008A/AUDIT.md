# US-008A Product-Surface Audit

## Source

- User Story: [US-008A - Align Visual Experience With Product Direction](../../product/milestones/M001/user-stories/US-008A-align-visual-experience-with-product-direction.md)
- Story Design: [US-008A Design](DESIGN.md)
- Task: [US008A-T001](TASKS.md#us008a-t001---audit-implemented-m001-product-surfaces-against-design-direction)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)

## Method

Ran a local Playwright audit against the Cloudflare preview server at `http://127.0.0.1:56001` on 2026-06-13. The Browser plugin was preferred, but its required `node_repl` control tool was not exposed in this session, so Playwright shell automation was used as the fallback browser evidence path.

Temporary screenshots were captured under `/tmp/mementos-us008a-audit/` for inspection and were not committed.

Representative surfaces:

- `campaign-member-desktop`: `person-member`, `/campaigns/campaign-m001`, 1440x1000.
- `campaign-member-mobile`: `person-member`, `/campaigns/campaign-m001`, 390x844.
- `session-member-desktop`: `person-member`, `/campaigns/campaign-m001/sessions/session-001`, 1440x1000.
- `session-member-mobile`: `person-member`, `/campaigns/campaign-m001/sessions/session-001`, 390x844.
- `campaign-non-member-desktop`: `person-non-member`, `/campaigns/campaign-m001`, 1440x1000.
- `session-non-member-desktop`: `person-non-member`, `/campaigns/campaign-m001/sessions/session-001`, 1440x1000.
- `retry-failed-campaign-log-mobile`: `person-retry-campaign-log`, failed campaign-log generation after fake upload, 390x844.

Objective checks:

- No sampled page had horizontal overflow.
- No sampled page exposed `private/raw-audio`, `storageKey`, `downloadUrl`, `upload-token`, or `private/campaign-m001` in visible body text.
- Member session pages rendered the draft campaign log before the draft transcript.
- Non-member campaign/session pages did not render private draft campaign-log or transcript text.

## Findings

### F1 - Seeded Session Material State Conflicts With Processing Status

**Severity:** Medium

**Evidence:**

- `session-member-desktop` and `session-member-mobile` render `Processing status` as `No processing yet` and say `Upload is the next step`.
- The same session first screen also renders a full `Draft campaign log`, a `Draft transcript`, an `Official session record`, and retained raw audio.
- `campaign-member-desktop` and `campaign-member-mobile` show the session list cue `No processing yet` beside `Official v2`.

**Impact:**

The first-screen contract is internally inconsistent. A member cannot tell whether the session needs upload/processing or already has completed draft/official material. This weakens AC1 and AC3 because state hierarchy and success/ready states do not match the visible material state.

**Recommended owner task:**

- `US008A-T002` for the campaign session-list cue.
- `US008A-T003` and `US008A-T004` for the session workspace status/material-state treatment.

**Expected direction:**

Align seeded/member-visible status with available materials, or make the status copy distinguish "no active processing" from "no material exists". Do not expose provider internals or add new domain behavior unless the current UI cannot be made coherent with existing safe data.

### F2 - Failed Campaign-Log Retry State Shows Stale Draft Campaign Log And Mismatched Upload Context

**Severity:** High

**Evidence:**

- `retry-failed-campaign-log-mobile` renders `Processing status` as `Failed` with `Campaign Log Generation failed`.
- Below that failed state, the same page renders a full `Draft campaign log` with generated sections and an `Official session record`.
- The upload panel reports `Upload accepted` for `audit-fail-campaign-log.webm`, while the raw-audio support panel still shows `session-001.webm`.

**Impact:**

The failed campaign-log surface conflicts with US-008 and US-008A direction: a failed campaign-log generation state should not imply that the failed step also produced a current draft campaign log, and material provenance should not be visually contradictory. This directly affects AC3 and AC5 and risks confusing retry recovery.

**Recommended owner task:**

- `US008A-T003` for session material hierarchy/provenance in failed processing states.
- `US008A-T004` for failed/retryable state treatment and privacy-safe state consistency.

**Expected direction:**

For a failed campaign-log generation state created by the current upload/processing attempt, preserve the transcript as supporting material but avoid showing stale or unrelated campaign-log success material as if it belongs to the failed attempt. Keep any accepted-upload/raw-audio metadata visually consistent or clearly historical.

## Non-Findings

- Campaign and session mobile samples had no horizontal overflow at 390px width.
- The draft campaign log is visually stronger than transcript/raw-audio support in the normal member session workspace.
- Denied and non-member samples were privacy-safe in the audited body text and did not expose private campaign material.
- The current visual register is calm and product-like; no marketing hero, fantasy ornament, purple-gradient AI styling, or provider/debug surface was observed.

## Validation Evidence

- Passed: local Playwright audit script against `http://127.0.0.1:56001`.
- Passed: desktop and mobile overflow checks for audited member campaign/session and retry-failed states.
- Passed: body-text private-token scan for audited member and non-member states.
- Manual only: screenshot review of temporary files in `/tmp/mementos-us008a-audit/`.

## Next Action

Start `US008A-T002 - Align campaign workspace hierarchy and supporting context`, carrying forward `F1` for the campaign session-list cue. `F2` should remain open for `US008A-T003` and `US008A-T004`.
