# US-019 Design

## Source

- User Story: [US-019 - Delete an Unpublished Draft During Active Processing](../../product/milestones/M001/user-stories/US-019-delete-an-unpublished-draft-during-active-processing.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Related story designs: [US-005 Design](../M001-US-005/DESIGN.md), [US-018 Design](../M001-US-018/DESIGN.md)
- Related decisions: [ADR-005](../../decisions/ADR-005-delete-unpublished-sessions-during-active-processing.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Actor And Job

`Invited Table Member` wants to delete an unpublished mistaken or private session draft while transcription or campaign-log generation is already running, so later processing results cannot recreate or expose private/wrong material in the campaign workspace.

US-019 should feel like urgent cleanup for an in-progress mistake, not a general processing cancellation feature. The product promise is immediate product-accessible removal plus protection against late results reappearing. It should not promise that external providers stop work, that physical storage is erased immediately, or that audit/legal retention is removed.

## Surfaces

- Campaign session list: shows active-processing sessions with clear status and removes a deleted active-processing draft from member-visible lists after success.
- Session workspace: shows the current processing state, any product-accessible material already produced, and the active-processing deletion action when deletion is allowed.
- Delete confirmation: names the session, says processing is active, explains product-accessible raw audio/draft materials will be removed, and explains future processing results will be ignored for the deleted draft.
- Delete pending / processing cleanup: confirms the delete request is being handled without exposing provider internals.
- Deleted state: direct links to a deleted active-processing draft show a safe unavailable/deleted state without raw audio, transcript, campaign-log, processing payload, provider status, or job details.
- Late-result safe state: if a worker/provider result arrives after deletion, normal campaign views still show the deleted/unavailable state and no regenerated materials.
- Published-record deferral state: if the session becomes published before deletion confirmation, this flow does not delete the official record.
- Denied/unavailable states: non-members and unauthenticated users must not see processing state, deletion eligibility, raw-audio references, transcript/campaign-log content, provider identifiers, or deletion controls.

## First-Screen Contract

When a member opens an unpublished session that is actively processing, the first screen should answer:

- which campaign session is open;
- whether the active step is `Transcribing` or `Generating Campaign Log`;
- that the session has no published official record;
- what product-accessible material currently exists, such as retained raw audio or a draft transcript produced before campaign-log generation;
- that deleting removes the draft from the campaign workspace now;
- that late processing results will not recreate the deleted draft;
- that background processing cleanup is handled separately and is not the user-facing guarantee.

The delete action should sit near the processing status and unpublished draft context. It must not be buried inside transcript or campaign-log content, and it must not look like a retry, upload abort, or ordinary processing cancellation control.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
| --- | --- | --- | --- | --- |
| Unpublished session is transcribing | Session is actively transcribing, no official record exists, and active-processing deletion is available. | Open deletion confirmation or wait. | Transcript content before available, provider name, chunk details, provider cancellation controls. | Member can request deletion while `Transcribing`. |
| Unpublished session is generating campaign log | Campaign-log generation is active; draft transcript may already be available as supporting material. | Delete the in-progress draft or wait for generation. | Prompt text, provider payloads, job IDs, generated campaign-log speculation. | Member can request deletion while `Generating Campaign Log`. |
| Active-processing delete confirmation | Confirmation names the session, active processing state, removal scope, and late-result behavior. | Cancel or confirm deletion. | Generic cancellation language, provider-stop guarantee, physical-erasure promise. | Member understands product removal and late-result protection before mutation. |
| Delete pending | Pending state says the draft is being removed and future processing results will not update the workspace. | Wait; avoid duplicate submission. | Duplicate submit controls, provider progress, cancellation diagnostics. | Duplicate clicks do not create inconsistent state. |
| Delete succeeds while processing is active | Success state says the unpublished draft is no longer available in the campaign workspace. | Return to campaign/session list or continue in campaign context. | Raw-audio refs, transcript/campaign-log content, processing details, provider cancellation result. | Deleted active-processing draft is absent from product surfaces. |
| Late transcription result arrives after deletion | Campaign views still show deleted/unavailable state. | Continue using other sessions. | Recreated transcript, raw audio, processing success state. | Late transcript callback is an idempotent no-op in product surfaces. |
| Late campaign-log result arrives after deletion | Campaign views still show deleted/unavailable state. | Continue using other sessions. | Recreated campaign log, ready-for-review status, retry controls. | Late campaign-log callback is an idempotent no-op in product surfaces. |
| Provider cancellation unsupported or too late | User-facing deletion still succeeds at product level. | No action required. | Provider capability details, provider correlation IDs, false cancellation guarantee. | Product deletion does not depend on provider cancellation. |
| Session became published before confirmation | Published official record remains stable; active-processing deletion is unavailable. | Read official record or refresh. | Destructive published-record deletion. | Published records are not deleted by this flow. |
| Session already deleted / not found | Safe deleted or unavailable state. | Return to campaign. | Deleted material details, deletion actor/details unless explicitly safe. | Repeated delete and direct links remain redacted. |
| Delete unavailable due to unknown state | Safe unavailable copy says active-processing deletion cannot be completed right now. | Refresh or return to campaign. | Raw provider payloads, storage keys, internal failure details. | Unknown prerequisites do not expose private implementation data. |
| Non-member / unauthenticated | Existing denied/unavailable surface. | Navigate away or use a permitted account. | Session materials, processing state, deletion eligibility, raw-audio references, transcript/campaign-log content, provider/job details, deletion controls. | Denied paths leak no private material or processing facts. |
| Mobile viewport | Single-column processing state, deletion explanation, confirmation, and success/unavailable states with reachable actions. | Delete, cancel, refresh, or return to campaign without horizontal scrolling. | Dense operational metadata, sticky destructive controls over content. | Mobile has no overflow, overlap, or unreachable confirmation controls. |

## Low-Fidelity Wireframes

Active transcribing session:

```text
[Campaign session]                         [Campaign]
Session 5
Unpublished draft. No official record has been published.

[Processing status]
Transcribing
Audio is being processed. Draft materials are not official.

[In-progress draft cleanup]
Delete this in-progress draft from the campaign workspace.
Processing for this draft will no longer update the workspace.
Late results will not recreate the draft.

[Delete in-progress draft]
```

Generating campaign log:

```text
[Processing status]
Generating campaign log
The transcript exists as draft support; the campaign log is still being generated.

[Draft transcript]
Supporting transcript material...

[In-progress draft cleanup]
Delete this in-progress draft and ignore future generated results.

[Delete in-progress draft]
```

Confirmation:

```text
Delete in-progress draft?

Session 5 is still processing.
This removes the unpublished draft from the campaign workspace now.
Raw audio references and any draft transcript or campaign log stop appearing.
Late processing results will be ignored for this deleted draft.
Background processing cleanup is handled separately.

[Cancel] [Delete in-progress draft]
```

After deletion:

```text
[Campaign]
In-progress draft deleted.

The in-progress draft and generated materials are no longer available in this campaign workspace.
Later processing results will not recreate this deleted draft.

[Back to campaign sessions]
```

Mobile:

```text
Session 5
Transcribing

[Delete in-progress draft]

Delete in-progress draft?
Remove workspace materials now.
Ignore late processing results.

[Cancel]
[Delete in-progress draft]
```

## Interaction Notes

- Deletion is explicit and confirm-first. Processing state alone must not delete or hide material.
- Confirmation should name the session and active step when available.
- The action removes the unpublished session draft and product-accessible materials together; it is not a transcript-only delete, campaign-log-only delete, upload abort, or general cancellation tool.
- The user-facing success condition is workspace deletion and late-result protection, not proof that external work stopped.
- Provider cancellation and provider capability details should stay out of the regular member surface unless a later admin/diagnostic surface explicitly needs them.
- After success, members should not be left on a page that still renders processing status or removed private artifacts.
- If deletion is attempted from stale UI and the session became published, already deleted, inaccessible, or no longer active in a way this flow cannot handle, return a safe unavailable/stale result instead of exposing internals.
- Repeated deletion should be harmless and should not reveal deleted material details.
- Retry controls should not appear for deleted active-processing drafts.
- Processing abandonment is backend deletion behavior, not a standalone "cancel processing" product feature.

## Responsive Notes

- On mobile, the active-processing state and delete action must be reachable before long material sections.
- Confirmation actions should stack safely on narrow screens.
- Material names, session titles, and active-step labels must wrap without layout shift.
- Deleted/unavailable states should not leave large blank areas where processing status or draft material used to be.
- Avoid sticky destructive controls that cover transcript or campaign-log content.

## Accessibility Notes

- The active-processing delete action needs a specific label, such as "Delete in-progress draft".
- Confirmation needs a clear heading, keyboard focus management, and an accessible cancel path.
- Pending, success, denied, unavailable, and stale-state feedback should be announced as status or alert text.
- The processing state, deletion scope, and late-result behavior must be conveyed as text, not color alone.
- Background cleanup language must be readable text if mentioned.
- Direct-link deleted/denied states should explain access without exposing private campaign material or processing facts.

## Visual Notes

- Follow [Design](../../DESIGN.md): quiet document workspace, clear processing/draft state, explicit privacy/access state, and restrained destructive styling.
- Treat active-processing deletion as careful urgent cleanup, not as a dramatic system shutdown.
- The destructive action should be visually distinct from retry, upload, save, correction, and publication actions.
- Use concise warning/failure roles with text labels; do not rely on red alone.
- Avoid provider/debug panels, storage-browser metaphors, cancellation dashboards, public-sharing cues, or fantasy-styled destruction visuals.

## Validation Plan

- Validate that an invited member can delete an unpublished draft while `Transcribing`.
- Validate that an invited member can delete an unpublished draft while `Generating Campaign Log`, including when a draft transcript already exists.
- Validate that deletion removes product-accessible raw audio, any draft transcript, any generated campaign log, any generated draft revisions, and the unpublished session from member-visible campaign workspace surfaces.
- Validate that Session Processing records the active job as abandoned and stops local work that has not already completed.
- Validate that late transcription outcomes after deletion do not recreate transcript material or visible processing success.
- Validate that late campaign-log outcomes after deletion do not recreate campaign-log material or ready-for-review state.
- Validate that campaign session lists and direct session links no longer expose deleted active-processing draft artifacts.
- Validate that published sessions are not deleted by this flow and published-record deletion remains deferred.
- Validate stale UI outcomes where the session becomes published, already deleted, inaccessible, or otherwise unavailable before confirmation.
- Validate non-member and unauthenticated paths do not expose processing state, deletion eligibility, session artifacts, raw-audio references, transcript content, campaign-log content, storage keys, private URLs, provider payloads, job IDs, or controls.
- Validate that no physical erasure, guaranteed provider cancellation, audit-retention removal, legal-hold, public-sharing, published-record deletion, provider diagnostic, or general processing-cancellation claim is introduced.
- Validate mobile no-overflow behavior, reachable confirmation/cancel actions, readable destructive scope copy, and no overlapping status text.

## Release-Readiness Note

US-019 can be independently designed and later validated with seeded active-processing sessions, fake/local processing jobs, fake provider outcomes, and fake late-callback delivery. That supports INVEST-style story independence, but it does not close M001 release readiness for real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, or gated real-provider validation.

The root `.env` contains a `MISTRAL_API_KEY`, but story design and default validation must not call real providers. Real-provider tests remain opt-in through explicit environment gates and cost caps before M001 release readiness can be claimed.

## Open Questions

- None blocking.
- Non-blocking: task breakdown should decide whether active-processing deletion reuses the US-018 deletion surface with processing-aware copy or introduces a dedicated active-processing deletion surface.
- Non-blocking: task breakdown should decide how much abandoned-job metadata, if any, is visible to invited members; default product direction is no provider/job IDs or diagnostics.
- Non-blocking: task breakdown should decide the exact validation seams for late transcription and campaign-log outcomes after deletion.

## Readiness

Ready for task breakdown.

## Design Review (2026-06-14)

- Verdict: pass.
- Scope fits `US-019`: deleting unpublished drafts during active processing, including `Transcribing` and `Generating Campaign Log`, without adding a general processing cancellation feature or published-record deletion.
- Traceability is complete from product direction, M001 success signals, ADR-005, and the US-019 acceptance criteria: invited members can delete active-processing drafts, late results cannot recreate deleted artifacts, and later campaign/direct-link views do not expose deleted material.
- Product-surface direction is specific enough for task breakdown: first-screen contract, active-step context, confirmation, pending, success, late-result safe state, direct-link deleted state, published/stale guard, denied/unavailable states, and mobile behavior are covered.
- Architecture/product boundary is preserved: Campaign Record owns product-accessible removal, Session Processing owns abandoned-job state and late-result no-op behavior, provider cancellation remains best-effort and outside the regular member surface, and physical erasure is not promised.
- Privacy posture is explicit: denied/deleted/unavailable states must not expose raw-audio references, transcript text, campaign-log content, storage keys, private URLs, provider payloads, job IDs, provider identifiers, or deletion internals.
- Release-readiness gap remains visible: US-019 can be designed and later validated with seeded active-processing sessions, fake/local processing jobs, fake provider outcomes, and fake late-callback delivery, but real Voxtral/Mistral processing readiness remains open for the later MVP release gate.
- Recommended next skill: `task-breakdown`.
