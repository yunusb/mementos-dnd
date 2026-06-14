# US-015 Design

## Source

- User Story: [US-015 - Publish an Official Session Record Version](../../product/milestones/M001/user-stories/US-015-publish-an-official-session-record-version.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Related story design: [US-013 Design](../M001-US-013/DESIGN.md), [US-014 Design](../M001-US-014/DESIGN.md)
- Related decisions: [ADR-006](../../decisions/ADR-006-use-optimistic-concurrency-for-campaign-log-draft-saves.md), [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Actor And Job

`Invited Table Member` wants to publish the latest saved campaign-log draft as an official session record version so the table has a stable shared record before the next game.

US-015 should feel deliberate and safe, not bureaucratic. The table has already reviewed and saved draft campaign-log revisions through US-013, with stale-save protection through US-014. Publication is the explicit moment where the latest saved draft becomes the official table-visible record, with a visible version number and stable snapshot boundaries.

## Surfaces

- Session workspace: keeps campaign/session context, processing state, draft campaign log, supporting transcript, raw audio, and latest official record.
- Draft campaign-log publication area: appears near the latest saved draft context and makes clear which saved draft revision would be published.
- Publication confirmation: deliberate confirmation that names the official table-visible record, the source latest saved draft revision, the next published version number when available, and the supporting transcript snapshot/reference posture.
- Latest official record surface: shows the newly published version as the stable official session record after publication.
- Published version history orientation: compact version metadata where available, without adding compare/restore or correction-draft workflows in US-015.
- Draft editor coexistence: local unsaved editor text remains local and is not included in publication unless it is saved as a draft revision first.
- Denied/unavailable states: non-members and unauthenticated users must not see campaign-log content, draft payloads, revision metadata, transcript content, official-record content, or publication controls.

## First-Screen Contract

When a member opens a session with a latest saved draft that can be published, the first screen should answer:

- which campaign session is open;
- that the campaign log draft is still draft work until publication;
- which latest saved draft revision would be published;
- whether a latest official version already exists;
- what the next published version number will mean for the table;
- that publication snapshots the campaign-log draft and supporting transcript state, not raw audio;
- that unsaved local editor text is not included unless saved first;
- that any invited table member can publish after explicit confirmation.

The publication action should sit in the document workflow, not in a global admin area. The draft campaign log remains the primary artifact, and the latest official record remains visually separate and stable.

## State Matrix

| State                                      | User Sees                                                                                                                                       | User Can Do                                                                 | Hidden / Not Shown                                                                                 | Validation                                                                 |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Latest saved draft exists, no official yet | Draft campaign log with latest saved revision metadata and a clear publish action framed as creating official version 1.                        | Open confirmation and publish the latest saved draft.                       | Approval workflow, DM-only gate, compare/restore, provider diagnostics.                            | Published version 1 is created from the latest saved draft.                |
| Latest official version already exists     | Latest official record remains stable; draft area explains publishing will create the next official version.                                     | Publish the latest saved draft as the next version after confirmation.      | Any claim that publication mutates or replaces older versions in place.                             | New version becomes latest; older version remains stable.                  |
| Member has local unsaved edits             | Clear local-unsaved state and publication copy that unsaved local text is not included unless saved first.                                       | Save draft first, discard local edits, or publish the current latest saved draft knowingly. | Any implication that local unsaved text is table-visible or published automatically.                | Publication snapshots latest saved draft, not local unsaved editor text.   |
| Confirmation open                          | Confirmation text naming the official table-visible record, source saved draft revision, next version, and supporting transcript snapshot/reference. | Confirm publication or cancel.                                               | Generic "Are you sure?", review checklist, approval sign-off, raw-audio snapshot claim.             | Confirmation identifies what becomes official before mutation.             |
| Publish pending                            | Pending state on the confirmation action and/or publication area.                                                                                | Wait or cancel only if cancellation is still safe before submission.         | Duplicate publish submits or optimistic version-number changes before success.                      | One confirmation creates at most one version.                              |
| Publish succeeds                           | Success message, latest official record with visible version number, publication metadata, and stable official campaign-log content.             | Read official record; continue normal draft work separately.                | Copy suggesting the draft editor was deleted or unsaved local edits were included.                  | Latest official version is visible after publish and reload.               |
| Latest saved draft changed before confirm  | Conflict/refresh state saying the draft to publish changed and confirmation must be reopened from the latest saved draft.                        | Refresh publication context or return to the latest saved draft.            | Silent publication of a different draft than the one described in confirmation.                     | No ambiguous publication snapshot is created.                              |
| Supporting transcript unavailable          | Publication unavailable or blocked with clear copy that a stable supporting transcript snapshot/reference is required.                           | Return to processing/transcript support if available.                       | Publishing with raw audio as a substitute transcript snapshot.                                      | Published versions include stable transcript state and exclude raw audio.   |
| Stale draft-save conflict active           | Existing US-014 stale conflict state remains primary near save controls; publication does not resolve or publish local stale text.               | Resolve the stale conflict or publish only the currently latest saved draft if the publication area remains clear. | Merge, compare, overwrite, or local-stale publication controls.                                    | Stale local text is not published.                                         |
| Non-member / unauthenticated               | Existing unavailable/denied state.                                                                                                               | Navigate away or use a permitted account.                                   | Campaign-log content, draft content, revision metadata, transcript text, official records, publish controls. | Denied paths leak no private material.                                     |
| Mobile viewport                            | Single-column draft, publication, confirmation, and official-record states with primary actions reachable and long version metadata wrapping.    | Publish, cancel, read official record, and continue review without horizontal scrolling. | Dense side-by-side confirmation layouts or sticky controls covering text.                           | Mobile has no overlap, no horizontal overflow, and reachable confirmation. |

## Low-Fidelity Wireframes

Ready to publish:

```text
[Campaign session]                         [Campaign]
Session 1
Raw audio, draft materials, and the current official session record.

[Processing status]
Ready for Review

[Draft campaign log] [Draft, not official] [Latest saved draft]
Editing draft revision r4.
Unsaved local edits are not included in publication until saved.

[Publish latest saved draft]

[Recap]
[ latest saved draft content ]

[Draft transcript] supporting material

[Latest official record]
No official version yet.
```

Publication confirmation:

```text
Publish official session record?

This will create version 1 for Session 1 from draft revision r4.
The table will see this as the latest official session record.
The supporting transcript state is snapshotted or referenced at publication time.
Raw audio is not part of the published version.
Unsaved local edits are not included.

[Cancel] [Publish version 1]
```

After publication:

```text
[Latest official record] [Version 1]
Published by Alice, 14 Jun 2026 18:20 UTC.
Source draft revision r4.

[Recap]
[ stable official campaign-log content ]

[Version history]
v1 published by Alice, 14 Jun 2026 18:20 UTC

[Draft campaign log]
Latest saved draft remains editable as draft work.
```

Mobile confirmation:

```text
Session 1

[Draft campaign log]
Latest saved draft r4

[Publish latest saved draft]

Publish official record?
Version 1
Source draft r4
Transcript snapshot/reference included
Raw audio excluded
Unsaved edits excluded

[Cancel]
[Publish version 1]
```

## Interaction Notes

- Publication is explicit; no autosave or implicit "looks good" action should create an official version.
- The publication source is the latest saved draft revision, not local unsaved editor text.
- If the current member has unsaved local edits, the surface should make "save first or publish the current latest saved draft" understandable without blocking publication unnecessarily.
- If the latest saved draft changes after confirmation context is shown, publication should require refresh/reconfirmation rather than silently publishing a different draft.
- Publishing creates a new immutable official version and updates the latest official record pointer after success.
- Older published versions remain stable and available through version-history orientation when present.
- Publication snapshots or references stable supporting transcript state from publication time; raw audio remains retained session material and is not part of the published version.
- Any invited table member can publish in M001. Do not add DM-only approval, review checklists, signatures, comments, suggestions, or fine-grained permissions.
- Draft editing remains separate from publication. Later correction-draft workflows belong to US-016 and US-017.
- Stale-save conflict behavior remains owned by US-014 and must not become a merge/compare workflow during publication.

## Responsive Notes

- On mobile, keep the publish action near the latest saved draft context and before long transcript/supporting material.
- Confirmation content should be short, stacked, and specific, with version/source metadata wrapping safely.
- The latest official record should read as a document surface below or near the draft campaign log without forcing side-by-side comparison.
- Version history should be compact and non-blocking on small screens.
- No confirmation or success state should cover editor text, obscure local unsaved state, or cause horizontal overflow.

## Accessibility Notes

- The publish action needs a specific label, such as "Publish latest saved draft".
- Confirmation needs a clear heading and must be keyboard reachable and dismissible.
- Pending, success, validation, unavailable, and conflict states need accessible status or alert text.
- Version number, source draft revision, publishing actor, and published time must be conveyed as text, not color alone.
- Focus should move to useful feedback after publication success or validation/conflict failure.
- Denied and unauthenticated states should explain access without exposing private content.

## Visual Notes

- Follow [Design](../../DESIGN.md): quiet document workspace, restrained publication/success accent, compact metadata, and readable long-form official record content.
- Treat publication as a stable record action, not a celebratory marketing moment.
- Use visual separation between draft and latest official record surfaces so members can tell what is editable and what is canonical.
- Keep confirmation sober and specific; avoid dramatic destructive styling because publication is additive version creation, not deletion.
- Avoid nested cards, approval dashboards, provider/debug panels, diff viewers, merge visuals, or decorative fantasy treatment.

## Validation Plan

- Validate that an invited member can publish the latest saved draft after confirmation.
- Validate that the confirmation identifies the official table-visible record, source saved draft revision, next version number, supporting transcript snapshot/reference posture, and raw-audio exclusion.
- Validate that the latest official record updates after publication and shows a visible version number.
- Validate that previous published versions remain stable after a later publication.
- Validate that local unsaved edits from the publishing member or another member remain unpublished unless saved as the latest draft first.
- Validate that any invited table member can publish when a latest saved draft exists.
- Validate that stale or changed publication context requires refresh/reconfirmation rather than silently publishing a different draft.
- Validate that publication is unavailable or clearly blocked when required draft or supporting transcript state is unavailable.
- Validate that non-member and unauthenticated paths do not expose campaign-log content, draft content, revision metadata, transcript text, official-record content, provider payloads, prompts, raw-audio URLs, storage keys, or private URLs.
- Validate that no approval, DM-only gate, compare, restore, branch, merge, comment, suggestion, provider diagnostic, deletion, public sharing, or real-time collaboration controls are introduced.
- Validate mobile no-overflow behavior, reachable confirmation controls, readable version metadata, and no overlapping status text.

## Release-Readiness Note

US-015 can be independently designed and later validated with seeded latest saved draft revisions, seeded supporting transcript state, seeded membership, and fake/local adapters. It does not close the M001 release-readiness gap for real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, or gated real-provider validation.

## Open Questions

- None blocking.
- Non-blocking: task breakdown should decide whether the publication confirmation is modal, inline disclosure, or dedicated confirmation route while preserving the explicit confirmation requirement.
- Non-blocking: task breakdown should decide how much official version history is exposed in US-015 versus deferred to US-016/US-017, while still showing the latest published version number.

## Design Review (2026-06-14)

- Verdict: pass.
- Scope fits `US-015`: publishing the latest saved draft as an official session record version after explicit confirmation, not approvals, comments, suggestions, compare/restore, deletion, public sharing, correction-draft creation, or real-time collaboration.
- Traceability is complete from product direction and M001 success signals through the US-015 acceptance criteria: invited members can publish, confirmation identifies the official table-visible record, the latest official record updates, version number is visible, and unsaved local edits remain unpublished.
- ADR-007 is preserved: publication snapshots the latest saved campaign-log draft revision and stable supporting transcript state, excludes raw audio from the published version, and keeps older published versions immutable.
- ADR-006/US-014 posture is preserved: local unsaved text and stale-save conflicts do not become publication inputs, merge flows, or last-write-wins behavior.
- Product-surface direction preserves campaign-log primacy while keeping latest official record and version history visually separate from editable draft work.
- Release-readiness gap remains visible: US-015 can be designed and validated with seeded/fake draft and transcript state, but real Voxtral/Mistral processing readiness remains open for the later MVP release gate.

## Readiness

Ready for task breakdown.
