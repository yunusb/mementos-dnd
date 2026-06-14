# US-014 Design

## Source

- User Story: [US-014 - Prevent Silent Draft Overwrites](../../product/milestones/M001/user-stories/US-014-prevent-silent-draft-overwrites.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Related story design: [US-013 Design](../M001-US-013/DESIGN.md)
- Related decisions: [ADR-006](../../decisions/ADR-006-use-optimistic-concurrency-for-campaign-log-draft-saves.md), [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Actor And Job

`Invited Table Member` wants stale campaign-log saves to be detected so another member's saved draft revision is not silently overwritten.

US-014 should feel like a calm collaboration safety state, not a merge tool. The product already has saved draft revisions from US-013; this story makes the stale-save moment clearer and safer when two members edit sequentially from different base revisions.

## Surfaces

- Session workspace: keeps campaign/session context, processing state, draft campaign log, supporting transcript, raw audio, and latest official record.
- Draft campaign-log editor: existing US-013 editor surface where the stale-save result appears.
- Stale-save conflict state: prominent inline state near save controls that names the newer saved draft, confirms local text was not saved or discarded, and prevents any impression of last-write-wins.
- Latest saved draft context: compact metadata for the protected latest revision, without showing private content in denied or failure paths.
- Supporting transcript and official record surfaces: remain below/separate and unchanged by the stale save.
- Denied/unavailable states: unchanged access posture; non-members and unauthenticated users must not see campaign-log content, editor text, revision metadata, transcript content, or official-record content.

## First-Screen Contract

When a stale save happens, the visible editor state should answer:

- the save did not succeed;
- a newer saved draft revision exists;
- the member's local editor text is still visible and has not been discarded;
- the newer saved draft remains the latest saved draft for the table;
- the member can safely reload the latest draft or keep reviewing their local text;
- this is not publication, approval, compare, restore, merge, or branch workflow.

The conflict state should appear where the member tried to save, not as a generic page error.

## State Matrix

| State                                   | User Sees                                                                                                                        | User Can Do                                                                 | Hidden / Not Shown                                                                                  | Validation                                                                 |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Editing from latest saved draft         | Existing US-013 latest saved draft editor with save disabled until changes exist.                                                | Edit and save normally.                                                     | Conflict warning.                                                                                   | Normal save path still works.                                              |
| Save pending                            | Pending save state that prevents duplicate submits.                                                                              | Wait.                                                                       | Multiple active save attempts or optimistic overwrite language.                                     | One submitted base revision is used.                                       |
| Stale save prevented                    | Clear conflict state: a newer saved draft exists; local text was not saved or discarded; latest saved draft remains protected.   | Keep local text visible, reload latest saved draft, or discard local edits. | "Saved", "overwritten", "merged", "published", compare/restore, approval, provider diagnostics.      | Latest draft remains unchanged and local text remains visible.             |
| Latest draft reloaded after conflict    | Current latest saved draft content and metadata after member chooses to reload or reopens the session normally.                  | Start a new edit from the latest saved base.                                | Older local text as if it were saved.                                                               | Newer saved revision is the latest draft.                                  |
| Member keeps local text visible         | Local unsaved text remains in the editor with conflict warning still available or restorable.                                    | Copy/review local wording, decide whether to discard or reload latest.       | Any claim that local text is visible to other members.                                               | Local text is preserved client-side only.                                  |
| Member discards local edits             | Latest saved draft is shown again; conflict/local unsaved state clears.                                                          | Edit from latest saved draft.                                               | Deleted saved revisions or mutation of the newer draft.                                             | Discard affects local unsaved text only.                                   |
| Another member opens normally           | Latest saved draft revision created by the other member.                                                                         | Edit from that latest saved draft.                                          | The stale member's unsaved local text.                                                              | Protected latest revision remains visible to other members.                |
| Latest official record exists           | Official record remains separate and stable.                                                                                     | Read it as stable context.                                                  | Any implication that stale draft saves mutate official versions.                                    | Official content remains unchanged.                                       |
| Non-member / unauthenticated            | Existing unavailable/denied state.                                                                                               | Navigate away or use a permitted account.                                   | Campaign-log content, editor payload, revision metadata, transcript text, official-record content. | Denied paths leak no private material.                                     |
| Mobile viewport                         | Single-column conflict state near save controls, editor text remains readable, and reload/discard actions are reachable.         | Resolve or review conflict without horizontal scrolling.                    | Sticky alerts covering text or dense side-by-side conflict layouts.                                 | No overlap, no horizontal overflow, actions reachable.                     |

## Low-Fidelity Wireframes

Stale conflict after save attempt:

```text
[Draft campaign log] [Draft, not official] [Latest saved draft]
Editing draft revision r3.

[Unsaved changes]
[Save draft revision] [Discard changes]

! A newer saved draft exists.
  Your local text was not saved or discarded.
  Latest saved draft: r4 saved by Alice, 14 Jun 2026 16:10 UTC.

[Load latest saved draft] [Keep local text visible] [Discard local edits]

[Recap]
[ local unsaved text remains visible ]

[Draft transcript] supporting material
[Official session record] stable published version
```

Normal reopen after another member saved:

```text
[Draft campaign log] [Draft, not official] [Latest saved draft]
Editing draft revision r4.

[Save draft revision disabled until changes]

[Recap]
[ latest saved draft content from r4 ]
```

Mobile conflict:

```text
Session 1

[Draft campaign log]
Draft, not official
Conflict: newer saved draft exists.
Your local text was not saved.

[Load latest saved draft]
[Keep local text visible]
[Discard local edits]

Recap
[local unsaved text]
```

## Interaction Notes

- The stale-save result must never create a new saved revision or advance the latest saved draft.
- The member's local editor text should remain visible after the conflict until they intentionally reload/discard or leave the surface.
- The conflict state should include metadata for the newer saved draft revision when safely available, such as revision ID, saved actor, and saved time.
- The conflict state should avoid content comparison, restore, branching, merging, suggestions, comments, or approval workflows.
- Reloading latest saved draft may replace local unsaved text; if so, copy must make that consequence clear before the action completes.
- Discarding local edits affects local unsaved text only; it must not delete saved draft revisions.
- Publication remains out of scope. Stale draft save prevention should not create or mutate official session records.
- Transcript corrections, speaker-label mappings, and transcript search remain supporting tools and do not resolve campaign-log draft conflicts.

## Responsive Notes

- On mobile, show conflict text and actions before the affected editor sections.
- Use a single-column action stack on narrow screens.
- Keep long revision IDs, actor names, and timestamps wrapping safely.
- Conflict messages should not cover or obscure local editor text.
- Section overview and transcript support remain reachable after the conflict state.

## Accessibility Notes

- Conflict feedback needs an accessible alert or status role.
- Focus should move to the conflict message after a stale save result without clearing editor fields.
- Action labels should be specific: "Load latest saved draft", "Keep local text visible", and "Discard local edits".
- Do not rely on warning color alone; include explicit text that the save did not happen.
- Keyboard users should be able to reach conflict actions, editor fields, section navigation, and transcript support in reading order.

## Visual Notes

- Follow [Design](../../DESIGN.md): quiet document workspace, restrained review/warning accents, readable editor fields, and calm state text.
- Treat stale conflict as a collaboration safety state inside the document editor, not as a modal emergency unless implementation proves inline state is insufficient.
- Keep warning treatment distinct from validation errors and provider/system failures.
- Avoid nested cards, debug panels, revision graphs, diff viewers, merge visuals, or destructive styling that suggests saved work was lost.

## Validation Plan

- Validate that a stale save is rejected and does not create a new draft revision.
- Validate that the latest saved draft remains the newer saved draft after the conflict.
- Validate that local editor text remains visible after the stale save result.
- Validate that the conflict state clearly says a newer saved draft exists and the local text was not saved.
- Validate that normal reopen or reload shows the newer saved draft as latest.
- Validate that saving from a current latest base still succeeds.
- Validate that latest official record content and transcript content remain unchanged.
- Validate that non-member and unauthenticated paths do not expose campaign-log content, submitted local text, revision metadata, transcript content, official-record content, provider payloads, prompts, raw-audio URLs, storage keys, or private URLs.
- Validate that no compare, restore, branch, merge, comment, suggestion, approval, publication, provider diagnostic, or real-time collaboration controls are introduced.
- Validate mobile no-overflow behavior, readable conflict text, preserved editor text, and reachable conflict actions.

## Release-Readiness Note

US-014 can be independently designed and later validated with seeded draft revisions, a stale editor state, and fake/local adapters. It does not close the M001 release-readiness gap for real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, or gated real-provider validation.

## Open Questions

- None blocking.
- Non-blocking: task breakdown should decide whether conflict actions include an explicit confirmation before replacing local unsaved text with the latest saved draft.
- Non-blocking: task breakdown should decide whether "keep local text visible" is a passive state, a dismiss action, or a dedicated local-only conflict mode.

## Design Review (2026-06-14)

- Verdict: pass.
- Scope fits `US-014`: stale campaign-log draft save prevention and conflict clarity, not publication, approval, comments, suggestions, compare/restore, branching, merge workflows, real-time collaboration, or provider debugging.
- Traceability is complete from product direction through the US-014 acceptance criteria: stale saves are prevented, the member sees that a newer saved draft exists, and normal reopening preserves the newer latest saved draft.
- ADR-006 is preserved: saves remain base-revision based, stale saves do not advance latest, and local unsaved text must be preserved.
- ADR-007 is preserved: stale draft save prevention does not mutate official published versions or supporting transcript snapshots.
- Product-surface direction preserves campaign-log primacy while keeping transcript tools as supporting material below the editor.
- Release-readiness gap remains visible: US-014 can be designed and validated with seeded/fake draft revision data, but real Voxtral/Mistral processing readiness remains open for the later MVP release gate.

## Readiness

Ready for task breakdown.
