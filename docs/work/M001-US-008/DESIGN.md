# US-008 Design

## Source

- User Story: [US-008 - Retry a Failed Processing Step](../../product/milestones/M001/user-stories/US-008-retry-a-failed-processing-step.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- Related decisions: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-005](../../decisions/ADR-005-delete-unpublished-sessions-during-active-processing.md), [ADR-009](../../decisions/ADR-009-use-mistral-processing-and-mvp-cost-guardrails.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-015](../../decisions/ADR-015-use-provider-limit-aware-audio-chunking.md), [ADR-016](../../decisions/ADR-016-use-mistral-small-4-for-campaign-log-generation.md)

## Actor And Job

`Invited Table Member` wants to retry failed transcription or campaign-log generation from the failed step so recovery does not require starting over.

The retry experience should make recovery feel durable and specific: the user should see which product step failed, what retained material will be reused, what will not be rerun, and whether the retry is now running, succeeded, failed again, or unavailable.

Retry should not expose provider internals. It should preserve the table-memory hierarchy from US-005 through US-007: processing state first, draft campaign log as the primary memory artifact when available, transcript as supporting material, and raw audio as retained private material.

## Surfaces

- Session workspace: failed processing state, retry action, retry-running state, and post-retry material state for the current session.
- Processing status surface: failure summary, failed step, retryability, and retry progress in product language.
- Draft transcript surface: supporting material when campaign-log generation failed after transcription succeeded.
- Draft campaign-log surface: unavailable/failed state before retry, normal draft surface after campaign-log retry succeeds.
- Raw audio surface: retained private material that supports transcription retry without re-upload, but should not become the primary focus.
- Campaign session list: compact cue that a session has a retryable processing failure or has returned to active processing after retry.
- Denied/unavailable state: unchanged access posture; retry state and private materials must not leak to non-members or unauthenticated users.

## First-Screen Contract

When a member opens a failed session, the first screen should answer:

- which campaign session is open;
- which processing step failed: transcription or campaign-log generation;
- whether the failure can be retried now;
- what retained material will be reused: raw audio for transcription retry, existing transcript for campaign-log retry;
- what will not happen: no re-upload for transcription retry, no rerun of successful transcription for campaign-log retry;
- what the primary action is: retry the failed step, wait for active retry, review generated drafts after success, or understand why retry is unavailable;
- that provider names, prompts, raw responses, stack traces, and private generated content are not part of the retry surface.

If campaign-log generation failed after transcript creation, the transcript should remain visible as supporting material while the campaign log is unavailable and retryable. If transcription failed, no transcript or campaign log should be shown as produced.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
|---|---|---|---|---|
| Failed: transcription, retryable | Failed processing status naming transcription; copy explains retained raw audio will be reused and no re-upload is needed. | Retry transcription. Inspect retained raw audio metadata if already visible. | Transcript snippets, campaign-log draft, provider error details, upload controls as the recovery path. | Failed transcription state has one clear retry action and no generated content. |
| Failed: campaign-log generation, retryable | Failed processing status naming campaign-log generation; copy explains the existing draft transcript will be reused and successful transcription will not rerun. | Retry campaign-log generation. Read the draft transcript as supporting material. | Provider prompts/responses, partial campaign-log sections, any claim that transcription needs retry. | Failed campaign-log state has one clear retry action and keeps transcript visible. |
| Retry submitted | The failed action is replaced by a disabled or pending state such as retry starting. | Wait; avoid duplicate submission. | Multiple retry buttons, optimistic success claims, provider queue details. | Double-submit cannot create duplicate visible retries. |
| Retrying transcription | Processing status returns to an active transcription state with retry context. | Leave and return later. | Campaign-log generation claims, transcript/campaign-log output before success, provider progress. | Reopened session shows active retry without requiring re-upload. |
| Retrying campaign-log generation | Processing status returns to an active campaign-log generation state with retry context; transcript remains available as support. | Leave and return later; read transcript. | Rerun transcription affordance, partial campaign-log content, provider progress. | Reopened session shows active campaign-log retry and transcript support. |
| Retry succeeds after transcription failure | Processing continues from the successful transcription result toward campaign-log generation, then ready for review when both draft outputs exist. | Wait during campaign-log generation or review drafts when ready. | Any implication that the user uploaded again. | Successful retry advances from transcription without re-upload. |
| Retry succeeds after campaign-log failure | Ready-for-review state appears with draft transcript and draft campaign log available. | Review draft campaign log and transcript. | Official publication language, edit/save/publish controls before later stories. | Successful retry produces the normal US-007 draft campaign-log surface. |
| Retry fails again and remains retryable | Failed state still names the same failed step and makes retry available again, with copy that the last retry did not complete. | Retry again if appropriate. | Blame language, provider stack traces, confusing step changes. | Repeated failure preserves failed step and retry affordance. |
| Retry unavailable | Failed state explains why retry cannot be started, such as missing retained material or an abandoned/deleted session. | Understand next step or navigate away. | Retry controls that cannot work, private raw material details. | Unavailable state is specific and not broken. |
| Session deleted or abandoned | Existing unavailable/deleted product state if the session is no longer product-accessible. | Navigate away. | Retry controls, late provider results, deleted transcript/campaign-log content. | Deleted/abandoned sessions do not recreate retryable material. |
| Non-member / unauthenticated | Existing unavailable state. | Navigate away or use a permitted account. | Failed step, retryability, raw audio, transcript, campaign-log content, processing details. | Denied paths leak no retry or processing detail. |
| Loading | Existing route loading pattern with session context where possible. | Wait. | Speculative retry state. | Loading state remains accessible. |
| Mobile viewport | Failed step, retry action, and supporting material appear in one column without horizontal scrolling. | Retry or read supporting transcript using reachable controls. | Dense side-by-side operational panels. | Mobile browser check for no overlap and reachable primary action. |

## Low-Fidelity Wireframes

Failed transcription:

```text
[Campaign session]                         [Campaign]
Session 1
Raw audio, processing, draft materials, and official record.

[Processing status]
Failed
Transcription failed.
Retry will use the retained raw audio. No re-upload is needed.

[Retry transcription]

[Draft campaign log]
Campaign log is not available yet.
A draft transcript is needed before the campaign log can be generated.

[Draft transcript]
No draft transcript is available.

[Raw audio]
Retained after upload.
```

Failed campaign-log generation:

```text
[Processing status]
Failed
Campaign-log generation failed.
Retry will use the existing draft transcript. Transcription will not rerun.

[Retry campaign-log generation]

[Draft campaign log]
Campaign-log generation failed. No draft campaign log is available.

[Draft transcript]
Draft supporting material
Speaker labels are best-effort.
...
```

Retry running:

```text
[Processing status]
Generating Campaign Log
Retry started from campaign-log generation. The draft transcript is being reused.

[Draft campaign log]
Campaign log is not available yet.

[Draft transcript]
Draft supporting material
...
```

Retry failed again:

```text
[Processing status]
Failed
Campaign-log generation failed again.
Retry is still available.

[Retry campaign-log generation]
```

Mobile failed campaign-log generation:

```text
Session 1

[Processing status]
Failed
Campaign-log generation failed.

[Retry campaign-log generation]

[Draft campaign log]
No draft campaign log is available.

[Draft transcript]
Speaker 1
We reached the old bridge before dawn.
```

## Interaction Notes

- Use one primary retry action for the failed product step.
- Action labels should be step-specific: `Retry transcription` and `Retry campaign-log generation`.
- Retrying transcription uses retained raw audio and should not send the user back to upload unless retained audio is unavailable.
- Retrying campaign-log generation uses the existing draft transcript and should not imply transcription will rerun.
- Disable or replace the retry action while retry submission is pending or the retry is active.
- Repeated failure should keep the failed step visible and retryable when retry remains allowed.
- Avoid provider names, stack traces, prompt text, raw provider payloads, chunk details, and cost/debug metadata in member-facing retry copy.
- Do not add cancellation controls, provider selection, queue management, cost controls, transcript correction, campaign-log editing, saving revisions, stale-save behavior, publication, or reprocessing published records.
- Keep retry language calm and operational: the product is recovering a durable session process, not asking the table to diagnose infrastructure.

## Responsive Notes

- On mobile, show the failed step and retry action before raw audio and long transcript/campaign-log content.
- The primary retry action should remain reachable near the failed status summary.
- Step-specific helper copy must wrap cleanly without truncating the failed step.
- If a transcript exists after campaign-log failure, keep it readable as a single-column supporting material.
- Campaign session list retry/failure cues should wrap under the session title on narrow screens.

## Accessibility Notes

- Use semantic status regions and headings for processing status and retry action context.
- Do not rely on color alone to communicate failure, retryability, or active retry.
- The retry action should have a specific accessible name matching the failed step.
- Pending retry submission should be announced through text and prevent duplicate activation.
- Preserve keyboard access and visible focus for retry controls.
- Denied/unavailable states must not include failed-step details, transcript snippets, campaign-log snippets, or raw-audio identifiers.

## Visual Notes

- Follow [Design](../../DESIGN.md): product register, quiet workspace, document-first hierarchy, and restrained failure/review accents.
- Failure and retry states should be clear but not alarming; use text labels and compact status treatment rather than decorative error illustrations.
- Keep the draft campaign log as the primary memory artifact after retry succeeds.
- When campaign-log generation failed but the transcript exists, visually treat transcript as useful supporting material rather than an error.
- Avoid nested cards, decorative gradients, provider/debug panels, and oversized empty-state art.

## Component Strategy

- Extend the session workspace hierarchy established by US-005, US-006, and US-007.
- Treat retry as part of processing recovery, not upload.
- Keep retry controls near the processing status summary.
- Keep processing status, draft transcript, draft campaign log, raw audio, and official record surfaces conceptually separate.
- Keep implementation-specific component choices and file paths out of this design doc; task breakdown can map this direction onto the current UI foundation.

## Validation Plan

- Component or browser validation for retryable failed transcription with retained raw audio and no transcript/campaign-log content.
- Component or browser validation for retryable failed campaign-log generation with existing transcript visible and no campaign-log content.
- Validation that retry submission prevents duplicate visible retry actions.
- Validation that active retry states are visible after navigation/reopen.
- Validation that retry success resumes the normal processing/material path without re-upload or rerunning successful transcription.
- Validation that repeated retry failure keeps the failed step visible and retry available when retryable.
- Security validation that non-member direct links and listings do not expose failed step, retryability, transcript text, campaign-log content, or raw-audio details.
- Boundary/redaction validation that provider details, prompts, raw responses, transcript content, and campaign-log content are not logged through retry diagnostics.
- Mobile browser validation for no horizontal overflow, reachable retry action, readable failed-step copy, and transcript support after campaign-log failure.

## Open Questions

- None blocking.
- Non-blocking: exact retry-attempt history display may evolve when admin cost/diagnostic surfaces are designed.
- Non-blocking: exact wording for non-retryable failures may change after real-provider failure classes are implemented.
- Non-blocking: whether retry uses the latest vocabulary hints, the original processing-start snapshot, or a retry-start snapshot remains deferred as a broader processing-context question.

## Design Review (2026-06-13)

- Verdict: pass.
- Scope fits `US-008`: retrying failed transcription or failed campaign-log generation from the failed step, not cancellation, provider choice, queue management, cost controls, editing, publication, or reprocessing published records.
- Traceability is complete from product direction through the US-008 acceptance criteria: failed transcription reuses retained raw audio without re-upload; failed campaign-log generation reuses the existing transcript without rerunning transcription; successful retry returns to normal draft material flow; repeated retry failure keeps the failed step visible and retryable when allowed.
- The design preserves privacy and product hierarchy: provider internals remain hidden, denied states leak no processing detail, transcript remains supporting material after campaign-log failure, and the campaign log remains primary after retry success.
- The design remains implementation-agnostic and ready for task breakdown.

## Readiness

Ready for task breakdown.
