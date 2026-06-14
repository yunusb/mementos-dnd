# US-018 Design

## Source

- User Story: [US-018 - Delete an Unpublished Session Draft and Artifacts](../../product/milestones/M001/user-stories/US-018-delete-an-unpublished-session-draft-and-artifacts.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Related story designs: [US-005 Design](../M001-US-005/DESIGN.md), [US-015 Design](../M001-US-015/DESIGN.md)
- Related decisions: [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Actor And Job

`Invited Table Member` wants to delete an unpublished mistaken or private session draft so wrong audio, transcript, and generated campaign-log material stop being available in the campaign workspace.

US-018 should feel like a deliberate cleanup action for unpublished work, not a way to rewrite official history. The product should be clear that published records are stable and that published-record deletion is deferred outside this flow. Deletion is product-facing removal from campaign materials; audit retention, legal hold, provider-side cleanup policy, and active-processing deletion are not decided by this story.

## Surfaces

- Campaign session list: shows unpublished sessions that can be cleaned up and removes a deleted unpublished session from member-visible lists after success.
- Session workspace: shows the unpublished session state, raw-audio/draft material availability, processing status, draft transcript, draft campaign log, and deletion action when deletion is allowed.
- Delete confirmation: names the session, explains that the unpublished draft and product-accessible raw audio, transcript, and generated campaign log will be removed, and requires a deliberate confirm/cancel choice.
- Deleted state: direct links to a deleted unpublished draft show a safe unavailable state without draft artifacts or raw-audio details.
- Published-record deferral state: sessions with a published official record do not show the unpublished-draft deletion action; they explain that published-record deletion is deferred for M001.
- Active-processing state: actively processing sessions do not use this US-018 flow; deletion during active processing belongs to US-019.
- Denied/unavailable states: non-members and unauthenticated users must not see the deleted session's private material, deletion controls, raw-audio references, transcript text, generated campaign-log content, or deletion source details.

## First-Screen Contract

When a member opens an unpublished, non-active session that can be deleted, the first screen should answer:

- which campaign session is open;
- that the session has no published official record;
- what product-accessible materials currently exist, such as accepted raw audio, draft transcript, and draft campaign log;
- that deleting removes the unpublished session draft and those generated materials from the campaign workspace;
- that the action does not delete published records because published deletion is deferred;
- whether processing is inactive enough for this flow, or whether active-processing deletion belongs to a later flow.

The delete action should be visibly secondary to review/publication work but still discoverable near the unpublished session state. It must not be placed inside raw-audio upload controls, transcript editing fields, or campaign-log content where it could be mistaken for deleting one section only.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
| --- | --- | --- | --- | --- |
| Unpublished session, no active processing, raw audio accepted | Session is unpublished, raw audio is retained private material, no official record exists, and delete unpublished draft is available. | Open deletion confirmation. | Published-record deletion controls, provider/storage details, public URLs. | Allowed deletion removes the session from product-accessible workspace. |
| Unpublished session with generated draft transcript and campaign log | Draft transcript and draft campaign log are visible as draft material, with delete action explaining generated artifacts will be removed too. | Confirm deletion or keep reviewing. | Any implication that generated drafts survive deletion. | Deleted direct links and lists no longer expose transcript or campaign-log content. |
| Delete confirmation open | Specific confirmation naming the session and removal scope: unpublished draft, product-accessible raw audio, draft transcript, generated campaign log, and generated draft revisions where present. | Cancel or confirm deletion. | Generic destructive copy, published-record deletion claim, audit/legal/provider guarantees. | Member understands scope before mutation. |
| Delete pending | Pending state on the delete action. | Wait; avoid duplicate deletion attempts. | Duplicate deletion submissions, optimistic success before command returns. | Repeated clicks do not create inconsistent state. |
| Delete succeeds from session workspace | Success state and navigation/orientation that the unpublished draft is gone from the campaign workspace. | Return to campaign session list or visible campaign context. | Deleted raw-audio refs, transcript text, campaign-log content, generated artifact details. | Product-accessible materials are no longer reachable. |
| Deleted session direct link | Safe unavailable state explaining the session draft is no longer available or is not visible to the actor. | Return to campaign. | Private session title/details beyond safe context, raw-audio refs, transcript, campaign log, deletion actor/details unless explicitly safe. | Deleted artifacts remain hidden on direct access. |
| Campaign session list after deletion | The deleted unpublished session is absent or shown only as a non-material unavailable/deleted placeholder if needed for navigation. | Continue to remaining sessions. | Deleted draft artifacts and deletion controls for deleted item. | Deleted artifacts no longer appear in campaign browsing. |
| Published official version exists | Latest official record remains stable and readable; unpublished-draft deletion action is unavailable with copy saying published-record deletion is deferred in M001. | Read the official record and version history. | Destructive delete of published record, mutation controls on official versions. | Published records are not deleted by this flow. |
| Active processing | Processing state remains visible; this story does not expose the non-active deletion action. | Wait, retry where existing stories allow, or use later active-processing deletion flow when implemented. | US-018 delete confirmation, provider cancellation promises. | Active-processing deletion is not accidentally handled by this flow. |
| Delete unavailable due to incomplete/unknown state | Safe unavailable copy says deletion is not available for the current session state. | Continue reading allowed materials or return to campaign. | Raw provider payloads, storage keys, internal failure details. | Unknown prerequisites do not expose private implementation data. |
| Non-member / unauthenticated | Existing denied/unavailable surface. | Navigate away or use a permitted account. | Session materials, deletion eligibility, raw-audio references, transcript/campaign-log content, deletion controls. | Denied paths leak no private material. |
| Mobile viewport | Single-column session state, deletion explanation, confirmation, and success/unavailable states with wrapped material names and reachable actions. | Delete, cancel, or return to campaign without horizontal scrolling. | Dense tables, sticky destructive controls covering content. | Mobile has no overflow, overlap, or unreachable confirmation controls. |

## Low-Fidelity Wireframes

Unpublished session eligible for deletion:

```text
[Campaign session]                         [Campaign]
Session 4
Unpublished draft. No official record has been published.

[Processing status]
Ready for review

[Draft campaign log] [Draft, not official]
Generated campaign-log sections...

[Supporting transcript]
Transcript segments...

[Unpublished draft cleanup]
Remove this mistaken or private draft from the campaign workspace.
This removes product-accessible raw audio, draft transcript, and generated campaign log.
Published records are not deleted here.

[Delete unpublished draft]
```

Confirmation:

```text
Delete unpublished draft?

This removes Session 4 from the campaign workspace.
Product-accessible raw audio, draft transcript, and generated campaign log are removed.
Published records are not affected.
Audit retention, legal hold, and provider-side cleanup are not controlled here.

[Cancel] [Delete unpublished draft]
```

After deletion:

```text
[Campaign]
Session draft deleted.

The unpublished draft and generated materials are no longer available in this campaign workspace.

[Back to campaign sessions]
```

Published session:

```text
[Latest official record] [Official v2]
Published records are stable.

Unpublished-draft deletion is not available because this session has an official record.
Published-record deletion is deferred for M001.
```

Mobile:

```text
Session 4
Unpublished draft

[Draft campaign log]

[Delete unpublished draft]

Delete unpublished draft?
Raw audio, transcript, campaign log removed from workspace.
Published records not affected.

[Cancel]
[Delete unpublished draft]
```

## Interaction Notes

- Deletion is explicit and confirm-first. Viewing an unpublished draft must not delete or hide it automatically.
- The confirmation should name the session and the product-accessible materials being removed.
- The action deletes the unpublished session draft and product-accessible artifacts together; it is not a transcript-only or campaign-log-only delete.
- Published official versions are stable and out of scope for this flow. If an official record exists, do not show a destructive published-record delete path.
- Active-processing deletion belongs to US-019. If processing is active, US-018 should show delete unavailable or no US-018 delete action.
- After success, members should not be left on a page that still renders removed private artifacts.
- If deletion is attempted from stale UI and the session became published or active-processing before confirmation, require refresh or show a safe unavailable result instead of deleting.
- If deletion is repeated after success, the result should be harmless and should not reveal deleted artifact details.
- Do not claim physical storage erasure, provider cancellation, audit retention removal, legal hold handling, or provider-side cleanup unless later architecture/tasks explicitly implement those guarantees.

## Responsive Notes

- On mobile, deletion copy should be short enough to read before the destructive action without hiding the cancel action below an awkward scroll trap.
- Material names and session titles must wrap safely.
- Confirmation actions should be stacked or otherwise reachable on narrow viewports.
- Deleted/unavailable states should not leave large blank areas where private material used to be.
- Avoid placing a sticky destructive action over draft text or transcript content.

## Accessibility Notes

- The delete action needs a specific label, such as "Delete unpublished draft".
- Confirmation needs a clear heading, keyboard focus management, and an accessible cancel path.
- Pending, success, denied, unavailable, and stale-state feedback should be announced as status or alert text.
- The destructive nature and removal scope must be conveyed as text, not color alone.
- Published-record deferral must be readable text, not only a disabled icon.
- Direct-link deleted/denied states should explain access without exposing private campaign material.

## Visual Notes

- Follow [Design](../../DESIGN.md): quiet document workspace, clear draft/not-official treatment, explicit privacy/access state, and restrained destructive styling.
- Treat deletion as careful cleanup, not as a dramatic destructive event.
- The destructive action should be visually distinct from save, retry, correction, and publication actions, but not dominate the primary review surface.
- Use concise warning/failure roles with text labels; do not rely on red alone.
- Avoid nested cards, provider/debug panels, storage-browser metaphors, public-sharing cues, or fantasy-styled destruction visuals.

## Validation Plan

- Validate that an invited member can delete an unpublished, non-active session draft after explicit confirmation.
- Validate that deletion removes product-accessible raw audio, draft transcript, generated campaign log, generated draft revisions where present, and the unpublished session from member-visible campaign workspace surfaces.
- Validate that a deleted unpublished draft's direct link no longer exposes session materials, raw-audio references, transcript text, campaign-log content, or deletion controls.
- Validate that campaign session lists no longer expose deleted unpublished draft artifacts.
- Validate that published sessions do not show the unpublished-draft deletion action and communicate that published-record deletion is deferred for M001.
- Validate that active-processing sessions do not use this US-018 deletion flow.
- Validate stale UI outcomes where the session becomes published, active-processing, already deleted, or inaccessible before confirmation.
- Validate non-member and unauthenticated paths do not expose deletion eligibility, session artifacts, raw-audio references, transcript content, campaign-log content, storage keys, private URLs, provider payloads, or controls.
- Validate that no provider cancellation, audit-retention, legal-hold, public-sharing, published-record deletion, or active-processing deletion claims are introduced.
- Validate mobile no-overflow behavior, reachable confirmation/cancel actions, readable destructive scope copy, and no overlapping status text.

## Release-Readiness Note

US-018 can be independently designed and later validated with seeded unpublished sessions in non-active states, seeded generated artifacts, seeded membership, and fake/local adapters. It does not close the M001 release-readiness gap for real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, or gated real-provider validation.

The root `.env` now contains a `MISTRAL_API_KEY`, but story design and default validation must not call real providers. Real-provider tests remain opt-in through explicit environment gates and cost caps before M001 release readiness can be claimed.

## Open Questions

- None blocking.
- Non-blocking: task breakdown should decide whether the deleted session disappears entirely from member-visible lists or leaves a minimal deleted placeholder for navigation, while preserving that deleted artifacts are not visible.
- Non-blocking: architecture/task breakdown should decide how product-accessible removal coordinates with physical raw-audio cleanup retries without making physical erasure a US-018 acceptance claim.

## Readiness

Ready for task breakdown.

## Design Review (2026-06-14)

- Verdict: pass after removing a stale link to a non-existent US-002 design artifact.
- Scope fits `US-018`: deleting unpublished, non-active session drafts and product-accessible artifacts, not published-record deletion, active-processing deletion, audit retention, legal hold, provider cancellation, public sharing, or physical erasure guarantees.
- Traceability is complete from product direction and M001 success signals through the US-018 acceptance criteria: invited members can delete unpublished non-active drafts, generated artifacts disappear from campaign workspace surfaces, and published records remain stable with deletion deferred.
- Product-surface direction is specific enough for task breakdown: first-screen contract, confirmation, pending, success, deleted direct-link, campaign-list, published-deferral, active-processing-unavailable, denied, and mobile states are covered.
- Architecture/product boundary is preserved: deletion is framed as product-accessible removal from Campaign Record materials; active-processing abandonment and provider cancellation remain US-019/ADR-005 concerns, and physical cleanup retry details are left for task breakdown without becoming a product promise.
- Privacy posture is explicit: denied/deleted/unavailable states must not expose raw-audio references, transcript text, campaign-log content, storage keys, private URLs, provider payloads, or deletion internals.
- Release-readiness gap remains visible: US-018 can be designed and later validated with seeded non-active unpublished sessions and fake/local adapters, but real Voxtral/Mistral processing readiness remains open for the later MVP release gate.
