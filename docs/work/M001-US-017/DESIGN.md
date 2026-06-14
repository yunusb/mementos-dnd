# US-017 Design

## Source

- User Story: [US-017 - Publish a Corrected Version and Preserve History](../../product/milestones/M001/user-stories/US-017-publish-a-corrected-version-and-preserve-history.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Related story designs: [US-015 Design](../M001-US-015/DESIGN.md), [US-016 Design](../M001-US-016/DESIGN.md)
- Related decisions: [ADR-006](../../decisions/ADR-006-use-optimistic-concurrency-for-campaign-log-draft-saves.md), [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Actor And Job

`Invited Table Member` wants to publish an active correction draft as the next official session record version so the table can fix a published mistake without rewriting history.

US-017 should feel like the same deliberate publication posture as US-015, but with stronger source-history orientation: the member is not publishing ordinary draft work, they are publishing a correction draft based on an earlier official version. The latest official record changes only by adding a new version; older versions remain available and unchanged.

## Surfaces

- Session workspace: keeps campaign/session context, latest official record, active correction draft, supporting transcript context, and raw audio/supporting material in one document workflow.
- Correction draft publication area: appears near the active correction draft, not inside raw audio, processing, or transcript tools.
- Corrected-version confirmation: names the correction draft revision, the source official version, the next official version number, supporting transcript snapshot/reference posture, raw-audio exclusion, and that previous official versions remain available.
- Latest official record surface: updates after publication to show the corrected version as latest official, with visible version number and stable official body.
- Version-history orientation: shows current/latest and older official versions with enough metadata to prove history was preserved, without adding compare/restore in this story.
- Correction draft post-publication state: shows that the correction draft has been published or is no longer the active unpublished correction draft.
- Denied/unavailable states: non-members and unauthenticated users must not see published content, correction draft content, source-version metadata, transcript content, or corrected-publication controls.

## First-Screen Contract

When a member opens a session with an active correction draft ready for publication, the first screen should answer:

- which campaign session is open;
- what the latest official version currently is;
- what official version the correction draft was based on;
- that the correction draft is still draft work until published;
- what publishing the correction will create as the next official version;
- that older official versions remain available and unchanged;
- that publication snapshots the correction draft campaign-log content and stable supporting transcript context, not raw audio;
- that unsaved local correction edits are not included unless saved first.

The corrected-publication action should sit near the correction draft editor and latest official record context. It must not appear as a generic publish button for ordinary draft work or as an edit-in-place control on the official record.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
| --- | --- | --- | --- | --- |
| Active correction draft exists and is publishable | Correction draft labeled draft/not official, source official version metadata, latest official version, next corrected version number, and publish-correction action. | Open confirmation and publish the correction draft as the next official version. | Inline mutation controls on the official record, compare/restore, branch/merge, approval workflow. | Corrected version is created from saved correction draft content. |
| Unsaved correction edits exist | Local unsaved state and publication copy that only the latest saved correction draft revision will be published. | Save correction draft first, discard local edits, or publish the current latest saved correction revision knowingly. | Any implication that local unsaved text is official or included automatically. | Publication excludes unsaved local edits. |
| Confirmation open | Confirmation naming source official version, correction draft revision, next official version number, supporting transcript snapshot/reference, raw-audio exclusion, and history preservation. | Confirm or cancel. | Generic "Are you sure?", destructive styling, raw-audio snapshot claim, hidden source metadata. | Confirmation identifies what becomes official and what remains historical before mutation. |
| Publish pending | Pending state on the corrected-publication action. | Wait; avoid duplicate submissions. | Duplicate corrected versions from one confirmation or optimistic official-body mutation before success. | One confirmation creates at most one new official version. |
| Corrected publication succeeds | Latest official record updated to the new version, prior version still listed as older, success status, correction draft no longer framed as unpublished official candidate. | Read latest official version and older-version orientation. | Claims that earlier versions were replaced, deleted, or edited in place. | New version is latest; older versions remain unchanged and available. |
| Correction draft changed before confirmation | Conflict/refresh state saying the correction draft changed and confirmation must be reopened from the latest saved correction draft. | Refresh corrected-publication context and reconfirm. | Publishing a different correction draft than the one named in confirmation. | No ambiguous corrected version is created. |
| Latest official changed before confirmation | Conflict/refresh state saying official history changed and corrected publication must be reconfirmed against the current latest official version. | Refresh official context and reconfirm. | Publishing a correction while describing outdated official history as current. | No stale-history corrected version is created without reconfirmation. |
| No active correction draft | Clear unavailable state explaining that a correction draft is required before corrected publication. | Start or resume correction draft if US-016 controls are available. | Corrected-publication controls. | No corrected version is created without a correction draft source. |
| Source snapshot unavailable or incomplete | Safe unavailable state explaining that required saved correction draft or stable transcript context is missing. | Continue reading official record; use later remediation if available. | Raw provider payloads, raw audio as transcript fallback, storage keys. | Missing prerequisites do not create partial official versions. |
| Existing version history | Compact latest/older official version list with version numbers, current/older distinction, publication metadata, and source relationship where available. | Read orientation; select current/older records if existing story surfaces support it. | Compare, restore, branch, merge, deletion, public sharing. | Older versions remain available and unchanged. |
| Non-member / unauthenticated | Existing unavailable/denied state. | Navigate away or use a permitted account. | Official content, correction draft content, transcript content, source-version metadata, corrected-publication controls. | Denied paths leak no private material. |
| Mobile viewport | Single-column latest official, correction draft, confirmation, and version-history orientation with wrapped IDs and reachable actions. | Publish correction, cancel, save correction draft first, read latest/older orientation. | Dense side-by-side compare layouts, sticky controls covering text. | Mobile has no horizontal overflow, overlap, or unreachable confirmation controls. |

## Low-Fidelity Wireframes

Ready to publish a correction:

```text
[Campaign session]                         [Campaign]
Session 1
Raw audio, draft materials, and the current official session record.

[Latest official record] [Official v3]
Stable table-visible record. Older versions remain available.

[Correction draft] [Draft, not official] [Based on official v3]
Editing correction draft revision c2.
Unsaved local edits are not included until saved.

[Publish corrected version]

[Recap]
[ editable correction draft content ]

[Version history]
v3 current official
v2 older stable version
```

Corrected-version confirmation:

```text
Publish corrected version?

This will create official v4 for Session 1 from correction draft revision c2.
The correction draft is based on official v3.
Official v3 and older versions remain available.
The supporting transcript snapshot/reference is retained.
Raw audio is not part of the published version.
Unsaved local edits are not included.

[Cancel] [Publish corrected version v4]
```

After corrected publication:

```text
[Latest official record] [Official v4] [Corrected version]
Published by Alice, 14 Jun 2026 19:10 UTC.
Source correction draft c2. Based on official v3.

[Recap]
[ stable corrected campaign-log content ]

[Version history]
v4 current official
v3 older official, corrected by v4
v2 older official
```

Mobile:

```text
Session 1

[Official v3]
Current official before correction

[Correction draft]
Based on official v3

[Publish corrected version]

Publish corrected version?
v4 from correction draft c2
v3 remains available
Raw audio excluded

[Cancel]
[Publish corrected version v4]
```

## Interaction Notes

- Corrected publication is explicit; saving a correction draft must not publish it automatically.
- The publication source is the latest saved correction draft revision, not local unsaved editor text.
- Corrected publication creates a new official version. It does not mutate, delete, or replace previous published records in place.
- The confirmation must name both the correction draft revision and the official version the correction draft was based on.
- If the latest saved correction draft changes after confirmation opens, require refresh/reconfirmation.
- If another member publishes a newer official version before corrected publication confirmation, require refresh/reconfirmation so the member understands current official history.
- Older versions should be visible as history orientation, but US-017 does not need diff/compare/restore.
- Any invited table member can publish a corrected version in M001. Do not add DM-only approvals, review checklists, signatures, comments, suggestions, or fine-grained permissions.
- Corrected publication follows ADR-007: snapshot the saved campaign-log correction draft and supporting transcript snapshot/reference; raw audio remains retained session material and is not part of the official version.

## Responsive Notes

- On mobile, keep the latest official version, correction draft source metadata, and corrected-publication action near each other.
- Confirmation content should be short, stacked, and specific, with version/source metadata wrapping safely.
- Version history should remain compact and secondary on small screens.
- Avoid side-by-side diff layouts on all viewports for this story.
- No confirmation, pending, success, or conflict state should cover editor text or cause horizontal overflow.

## Accessibility Notes

- The corrected-publication action needs a specific label, such as "Publish corrected version".
- Confirmation needs a clear heading and must be keyboard reachable and dismissible.
- Pending, success, unavailable, and conflict states need accessible status or alert text.
- Version number, source correction draft revision, source official version, current/older distinction, publishing actor, and published time must be conveyed as text, not color alone.
- Focus should move to useful feedback after corrected publication success or conflict failure.
- Denied and unauthenticated states should explain access without exposing private content.

## Visual Notes

- Follow [Design](../../DESIGN.md): quiet document workspace, stable official-record treatment, clear draft/not-official treatment, compact metadata, and readable long-form campaign-log content.
- Treat corrected publication as careful editorial closure, not a destructive replacement or celebratory event.
- Visually separate latest official record, correction draft work, and version-history orientation so members can tell what is canonical, what is editable, and what is historical.
- Use restrained success/current-version treatment for the new official record after publication.
- Avoid diff viewers, side-by-side compare layouts, approval dashboards, provider/debug panels, decorative fantasy treatment, or nested cards.

## Validation Plan

- Validate that an invited member can publish an active correction draft after explicit confirmation.
- Validate that confirmation identifies source correction draft revision, source official version, next official version number, supporting transcript snapshot/reference posture, raw-audio exclusion, and history preservation.
- Validate that the corrected version becomes the latest official version after success.
- Validate that older official versions remain available and unchanged after corrected publication.
- Validate that local unsaved correction edits are not included unless saved first.
- Validate that stale correction draft context requires refresh/reconfirmation.
- Validate that stale latest-official context requires refresh/reconfirmation.
- Validate that no corrected version can be published without an active correction draft or required supporting snapshot/reference context.
- Validate that non-member and unauthenticated paths do not expose published content, correction draft content, source metadata, transcript content, provider payloads, raw-audio URLs, storage keys, private URLs, or corrected-publication controls.
- Validate that no compare, restore, branch, merge, comment, suggestion, approval, deletion, public-sharing, provider diagnostic, or real-time collaboration controls are introduced.
- Validate mobile no-overflow behavior, reachable confirmation controls, readable source/version metadata, and no overlapping status text.

## Release-Readiness Note

US-017 can be independently designed and later validated with seeded correction drafts, seeded published versions, seeded membership, and fake/local adapters. It does not close the M001 release-readiness gap for real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, or gated real-provider validation.

The root `.env` now contains a `MISTRAL_API_KEY`, but story design and default validation must not call real providers. Real-provider tests remain opt-in through explicit environment gates and cost caps before M001 release readiness can be claimed.

## Open Questions

- None blocking.
- Non-blocking: task breakdown should decide whether corrected publication reuses the existing publication panel with correction mode or introduces a dedicated correction-publication panel, while preserving the product distinction from ordinary draft publication.
- Non-blocking: task breakdown should decide whether version-history orientation is a compact list in the session workspace or a progressive disclosure under the latest official record.

## Design Review (2026-06-14)

- Verdict: pass.
- Scope fits `US-017`: publishing an active correction draft as a new official version while preserving older published versions, not starting correction drafts, comparing/restoring versions, deleting published versions, public sharing, provider diagnostics, approvals, comments, suggestions, branch/merge, or real-time collaboration.
- Traceability is complete from product direction and M001 success signals through the US-017 acceptance criteria: invited members can publish a corrected version, the new version becomes latest official, and older versions remain available and unchanged.
- ADR-007 is preserved: corrected publication snapshots the saved correction draft campaign-log content and stable supporting transcript snapshot/reference, and excludes raw audio.
- ADR-006/US-014 posture is preserved: local unsaved correction edits do not become publication inputs, and stale correction draft context requires refresh/reconfirmation.
- Product-surface direction preserves campaign-log primacy while keeping latest official record, correction draft work, corrected-publication confirmation, and version-history orientation visually distinct.
- Release-readiness gap remains visible: US-017 can be designed and later validated with seeded/fake correction drafts and published versions, but real Voxtral/Mistral processing readiness remains open for the later MVP release gate.

## Readiness

Ready for task breakdown.
