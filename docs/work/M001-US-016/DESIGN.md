# US-016 Design

## Source

- User Story: [US-016 - Start a Correction Draft From the Latest Published Record](../../product/milestones/M001/user-stories/US-016-start-a-correction-draft-from-the-latest-published-record.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Related story design: [US-015 Design](../M001-US-015/DESIGN.md)
- Related decision: [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md)

## Actor And Job

`Invited Table Member` wants to start an editable correction draft from the latest official session record so mistakes can be fixed without changing what the table has already published.

US-016 should make correction feel like a new draft lane based on a stable official version, not an edit-in-place mode for published history. The latest official record remains canonical and readable. The correction draft is clearly draft work until a later story publishes a corrected version.

## Surfaces

- Session workspace: keeps campaign/session context, processing state, draft material, latest official record, and correction draft state in one document workflow.
- Latest official record surface: shows the current official version and provides the correction-start action when a member can create a correction draft.
- Correction-start confirmation: identifies the latest official version being copied, says the published version will remain unchanged, and states that the correction draft is not official.
- Correction draft surface: editable campaign-log draft content copied from the latest published campaign-log snapshot, labeled as a correction draft and linked to its source official version.
- Supporting transcript context: shows that the supporting transcript snapshot/reference from the published version remains available as context and is not mutated by starting a correction.
- Version-history orientation: shows compact older-version context where available without compare/restore workflows.
- Denied/unavailable states: non-members and unauthenticated users must not see published content, correction draft content, source-version metadata, transcript content, or correction controls.

## First-Screen Contract

When a member opens a session with a latest official version and no active correction draft, the first screen should answer:

- which campaign session is open;
- what the latest official version is;
- that published versions are stable and not edited in place;
- what starting a correction draft will copy;
- that the correction draft is not official until a later publication step;
- that older published versions remain stable and available;
- that supporting transcript snapshot/reference context is retained but not edited by this action.

The correction-start action should sit near the latest official record, not inside raw audio, processing, or transcript tools. The draft campaign-log editor remains separate from the official record so members can tell what is canonical and what is proposed correction work.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
| --- | --- | --- | --- | --- |
| Latest official exists, no correction draft | Latest official version with stable published metadata and a clear action to start a correction draft from that version. | Open confirmation and start a correction draft. | Inline mutation controls on the official record, compare/restore, publishing corrected version. | Correction draft is created from latest official snapshot; official version remains unchanged. |
| Confirmation open | Confirmation naming the source official version, that the published record remains unchanged, and that the new draft is not official. | Confirm or cancel. | Generic "Are you sure?", destructive styling, approval workflow, raw-audio copy claim. | Confirmation identifies source and non-mutating behavior before creation. |
| Start pending | Pending state on the correction-start action. | Wait; avoid duplicate starts. | Duplicate active correction drafts or optimistic mutation of the official record. | One confirmed start creates at most one correction draft. |
| Start succeeds | Correction draft surface with copied campaign-log sections, source official version metadata, and draft/not-official framing. Latest official record remains visible and unchanged. | Edit and save correction draft work where supported by existing draft behavior. | Any claim that the correction is already official or published. | Draft content starts from latest official snapshot; official version still shows the same content/version. |
| Active correction draft exists | Existing correction draft is visible as draft work based on a source official version. | Continue editing or saving correction draft work. | Start another duplicate correction draft from the same version. | Reopen preserves active correction draft and source-version metadata. |
| Latest official changes before confirm | Refresh/conflict state saying the latest official version changed and the correction draft must be started from the current latest version. | Refresh official context and reconfirm. | Starting a correction from an outdated version while describing it as latest. | No ambiguous correction draft is created. |
| No latest official version | Clear unavailable state explaining that an official version is required before correction. | Return to publication workflow if available. | Correction-start controls, correction draft editor. | No correction draft is created without a published source. |
| Legacy/incomplete published snapshot | Correction unavailable with safe copy that the official version lacks the required stable campaign-log snapshot or transcript context. | Read the official record; use later remediation if available. | Raw provider payloads, storage keys, raw audio as fallback. | Missing source prerequisites do not create partial correction drafts. |
| Older published versions exist | Compact version-history orientation showing older versions remain stable. | Read latest official and start from the latest only. | Compare, restore, branch, or start-from-old-version controls. | Older published versions remain unchanged. |
| Non-member / unauthenticated | Existing unavailable/denied state. | Navigate away or use a permitted account. | Published content, correction draft content, transcript content, source-version metadata, correction controls. | Denied paths leak no private material. |
| Mobile viewport | Single-column official record, correction-start confirmation, and correction draft with source metadata wrapping safely. | Start correction, cancel, read official record, and edit draft without horizontal scrolling. | Dense side-by-side compare layouts or sticky controls covering text. | Mobile has no overlap, no horizontal overflow, and reachable controls. |

## Low-Fidelity Wireframes

Ready to start correction:

```text
[Campaign session]                         [Campaign]
Session 1
Raw audio, draft materials, and the current official session record.

[Latest official record] [Official v3]
Published by Alice, 14 Jun 2026.
Stable table-visible record. Older versions remain unchanged.

[Start correction draft]

[Official campaign log content]

[Version history]
v3 latest
v2 older stable version

[Draft transcript] supporting material
```

Correction-start confirmation:

```text
Start correction draft from official v3?

This creates an editable correction draft from official version 3.
Official v3 remains unchanged.
The correction draft is not official until published later.
The supporting transcript snapshot/reference remains available as context.

[Cancel] [Start correction draft]
```

After correction draft starts:

```text
[Latest official record] [Official v3]
Stable table-visible record.

[Correction draft] [Draft, not official] [Based on official v3]
Edit the copied campaign-log sections.

[Recap]
[ editable copied content ]

[Version history]
v3 latest official
v2 older stable version
```

Mobile:

```text
Session 1

[Official v3]
Stable table record

[Start correction draft]

Start correction from v3?
[Cancel]
[Start correction draft]

[Correction draft]
Based on official v3
[editable sections]
```

## Interaction Notes

- Starting a correction draft is explicit; opening the official record must not automatically create correction work.
- The source is the latest published campaign-log snapshot, not the current mutable draft campaign log.
- The published version remains unchanged after correction draft creation and while the correction draft is edited.
- The correction draft should carry source official version metadata so members understand what it was copied from.
- If another member publishes a newer official version before confirmation, require refresh/reconfirmation rather than silently starting from the older version.
- If an active correction draft already exists, prefer resuming it over creating a duplicate.
- Publishing the corrected version belongs to US-017. US-016 should not add a publish-corrected-version action.
- Compare, restore, branch, merge, comments, suggestions, deletion of published versions, public sharing, provider diagnostics, and real-time collaboration remain out of scope.
- Correction draft local unsaved edits follow existing draft-editor posture: local until saved and not official.

## Responsive Notes

- On mobile, keep the latest official version metadata, source-version context, and correction-start action close together.
- Correction confirmation should be short, stacked, and specific, with version/source metadata wrapping safely.
- Correction draft editing should stay single-column and should not force side-by-side comparison with the official record.
- Version history orientation should remain compact and secondary on small screens.
- No confirmation, pending, or success state should cover editor text or cause horizontal overflow.

## Accessibility Notes

- The correction-start action needs a specific label, such as "Start correction draft".
- Confirmation needs a clear heading and must be keyboard reachable and dismissible.
- Pending, success, unavailable, and source-changed states need accessible status or alert text.
- Source official version number, correction draft state, and non-official status must be conveyed as text, not color alone.
- Focus should move to useful feedback after correction draft creation or source-version conflict.
- Denied and unauthenticated states should explain access without exposing private content.

## Visual Notes

- Follow [Design](../../DESIGN.md): quiet document workspace, stable official-record treatment, clear draft/not-official treatment, compact metadata, and readable long-form campaign-log content.
- Treat correction as careful editorial work, not a destructive or celebratory event.
- Visually separate latest official record from correction draft so members can tell what is canonical and what is editable.
- Avoid diff viewers, side-by-side compare layouts, approval dashboards, provider/debug panels, decorative fantasy treatment, or nested cards.

## Validation Plan

- Validate that an invited member can start a correction draft from the latest official version after explicit confirmation.
- Validate that the correction draft content starts from the latest published campaign-log snapshot.
- Validate that the latest official version remains unchanged after correction draft creation and after correction draft edits.
- Validate that older published versions remain available and unchanged.
- Validate that an existing active correction draft is resumed or represented without creating duplicates.
- Validate that stale/latest-official-changed context requires refresh/reconfirmation.
- Validate that no correction draft can be started when there is no latest official version or when required published snapshot context is unavailable.
- Validate that non-member and unauthenticated paths do not expose published content, correction draft content, source-version metadata, transcript content, provider payloads, raw-audio URLs, storage keys, private URLs, or correction controls.
- Validate that no publish-corrected-version, compare, restore, branch, merge, comment, suggestion, provider diagnostic, deletion, public-sharing, or real-time collaboration controls are introduced.
- Validate mobile no-overflow behavior, reachable confirmation controls, readable source metadata, and no overlapping status text.

## Release-Readiness Note

US-016 can be independently designed and later validated with seeded published versions, seeded membership, and fake/local adapters. It does not close the M001 release-readiness gap for real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, or gated real-provider validation.

## Open Questions

- None blocking.
- Non-blocking: task breakdown should decide whether active correction drafts are represented as a new material type, a draft revision mode, or another Campaign Record-owned shape, while preserving the product behavior that there is no in-place published-version mutation.

## Design Review (2026-06-14)

- Verdict: pass.
- Scope fits `US-016`: starting an editable correction draft from the latest published record, not publishing the corrected version, comparing/restoring older versions, branching, merging, comments, suggestions, deleting published versions, public sharing, provider diagnostics, or real-time collaboration.
- Traceability is complete from product direction and M001 success signals through the US-016 acceptance criteria: invited members can start a correction draft from the latest official version, published versions remain unchanged, and older published versions remain available.
- ADR-007 is preserved: the correction draft starts from the latest published campaign-log snapshot, retains stable supporting transcript snapshot/reference context, and does not mutate raw audio or existing published versions.
- Product-surface direction preserves campaign-log primacy while keeping latest official record, correction draft work, source official version metadata, and version-history orientation visually distinct.
- The only non-blocking planning question is representation of active correction drafts; task breakdown can decide the Campaign Record-owned technical shape while preserving no in-place published-version mutation.
- Release-readiness gap remains visible: US-016 can be designed and later validated with seeded/fake published records, but real Voxtral/Mistral processing readiness remains open for the later MVP release gate.

## Readiness

Ready for task breakdown.
