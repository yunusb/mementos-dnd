# US-013 Design

## Source

- User Story: [US-013 - Save Campaign Log Draft Revisions](../../product/milestones/M001/user-stories/US-013-save-campaign-log-draft-revisions.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Related story design: [US-007 Design](../M001-US-007/DESIGN.md), [US-012 Design](../M001-US-012/DESIGN.md)
- Related decisions: [ADR-006](../../decisions/ADR-006-use-optimistic-concurrency-for-campaign-log-draft-saves.md), [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Actor And Job

`Invited Table Member` wants to edit the draft campaign log and save a new draft revision so the table has a corrected latest saved draft before publication.

US-013 should feel like careful shared document editing. The member is not publishing yet, approving output, creating suggestions, or resolving complex merge history. The key product promise is that a save creates a durable latest saved draft revision that other invited members can later open.

## Surfaces

- Session workspace: keeps campaign/session context, processing state, draft campaign log, supporting transcript, raw audio, and latest official record.
- Draft campaign-log editor: editable section-by-section campaign log surface with draft/non-official framing, current saved revision metadata, unsaved-change state, save/discard actions, and explicit save feedback.
- Saved revision context: compact metadata for the latest saved draft and optional lightweight revision history orientation without compare, restore, branching, or merge controls.
- Supporting transcript surface: remains below the campaign log for fact checking while editing.
- Latest official record surface: remains visually separate and stable; saving a draft revision does not mutate published versions.
- Denied/unavailable states: unchanged access posture; non-members and unauthenticated users must not see campaign-log content, editor text, revision metadata, transcript content, or official-record content.

## First-Screen Contract

When a member opens a session with an editable draft campaign log, the first screen should answer:

- which campaign session is open;
- that the campaign log is draft work and not the official record;
- which saved draft revision the editor is based on;
- whether the member has unsaved local edits;
- how to save a new draft revision;
- that saved revisions become the latest saved draft for other invited members;
- that publication is a later, separate step.

The draft campaign log remains the primary artifact. The editor should reuse the US-012 section-review hierarchy rather than replacing the session workspace with a generic form.

## State Matrix

| State                                         | User Sees                                                                                                                                                         | User Can Do                                                                               | Hidden / Not Shown                                                                                  | Validation                                                                     |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Draft campaign log exists, no unsaved edits   | Draft campaign log with editable sections, draft/non-official status, latest saved revision metadata, and save action disabled or inactive until a change exists. | Start editing section content.                                                            | Publish controls, approval controls, compare/restore, provider diagnostics.                         | Draft remains non-canonical and all MVP sections are editable in stable order. |
| Unsaved local edits                           | Clear unsaved state near the editor controls and affected section content.                                                                                        | Save a new draft revision or discard local edits.                                         | Any claim that unsaved edits are visible to other members.                                          | Unsaved edits stay local until save.                                           |
| Save pending                                  | Save action shows pending state and prevents duplicate saves.                                                                                                     | Wait; continue reading existing content if safe.                                          | Double-submit affordances and optimistic official-record changes.                                   | One save attempt creates at most one revision.                                 |
| Save succeeds                                 | Success message, updated latest saved revision metadata, saved content displayed as the latest draft, and unsaved state cleared.                                  | Continue editing from the new saved base revision.                                        | Publication completion language.                                                                    | Another invited member later opens the saved draft as latest.                  |
| Save fails due validation                     | Specific validation message for the affected section or whole draft.                                                                                              | Correct input and retry without losing unsaved text.                                      | Generic failure copy or discarded edits.                                                            | Invalid content is rejected and local edits remain visible.                    |
| Save conflict / stale base                    | Conflict state that says a newer saved draft exists and local edits were not saved.                                                                               | Keep local text, reload/rebase through later stale-save behavior, or discard.             | Last-write-wins language, auto-merge, overwrite controls.                                           | Latest saved draft remains unchanged; local editor text is preserved.          |
| Latest saved draft exists from another member | Latest saved draft content and metadata when the member opens or reloads.                                                                                         | Edit from that latest saved draft.                                                        | The older generated draft as if it were current.                                                    | Members see the latest saved draft, not stale generated content.               |
| Latest official record exists                 | Official record remains separate from the editable draft.                                                                                                         | Read it as stable context.                                                                | Any implication that saving the draft mutates official versions.                                    | Published content remains unchanged after draft saves.                         |
| Draft transcript exists                       | Supporting transcript remains below the campaign-log editor.                                                                                                      | Search/correct/map speaker labels through existing transcript tools when needed.          | Transcript interleaved as the primary editor.                                                       | Campaign-log editing remains primary; transcript support remains reachable.    |
| Draft campaign log unavailable                | Existing unavailable or pending campaign-log state.                                                                                                               | Wait, retry through existing processing controls if available, or use transcript support. | Empty editor for missing draft content.                                                             | No speculative saved revision is created.                                      |
| Non-member / unauthenticated                  | Existing unavailable state.                                                                                                                                       | Navigate away or use a permitted account.                                                 | Campaign-log content, editor controls, revision metadata, transcript text, official-record content. | Denied paths leak no private material.                                         |
| Mobile viewport                               | Single-column editor with section controls and save/discard actions reachable without horizontal scrolling.                                                       | Edit, save, discard, and reach transcript support.                                        | Dense side-by-side editing layouts or sticky controls covering text.                                | Mobile has readable editor fields, no overlap, and no horizontal overflow.     |

## Low-Fidelity Wireframes

Default editable draft:

```text
[Campaign session]                         [Campaign]
Session 1
Raw audio, draft materials, and the current official session record.

[Processing status]
Ready for Review

[Draft campaign log] [Draft, not official] [Latest saved draft]
Editing draft revision r3. Saving creates a new draft revision for the table.

Sections
[Recap] [Key events] [NPCs] [Locations] [Quests] [Loot] [Characters] [Questions] [Hooks]

[Save draft revision] [Discard changes]

[Recap]
[ editable text area ]

[Key events]
[ item title ] [ editable description ]

[Loot / rewards]
[ empty section editor ]

[Revision history]
r3 saved by Alice, 14 Jun 2026 01:40
r2 generated draft, 12 Jun 2026 16:00

[Draft transcript] supporting material
[Search transcript] [Correct transcript] [Map speaker labels]

[Official session record]
Stable published version, unchanged by draft saves.
```

Unsaved edits:

```text
[Draft campaign log]
Unsaved changes are only visible to you until saved.

[Save draft revision] [Discard changes]

[Quest updates]
[ edited content ]
```

Save success:

```text
[Draft campaign log]
Draft revision saved. This is now the latest saved draft for the table.
Latest saved revision r4.
```

Stale/conflict posture:

```text
[Draft campaign log]
Another table member saved a newer draft before your save.
Your local text has not been saved or discarded.

[Reload latest draft] [Keep editing locally] [Discard local edits]
```

Mobile editing flow:

```text
Session 1
[Processing status]

[Draft campaign log]
Draft, not official
Editing draft revision r3
Unsaved changes

[Save draft revision]
[Discard changes]

Sections
Recap
Key events
...

Recap
[editable text]
```

## Interaction Notes

- Saving creates a new draft revision and advances the latest saved draft only after the save succeeds.
- Unsaved edits are local to the editor until saved; do not imply that other members can see them.
- The save action should be explicit and should not auto-save silently in M001.
- The discard action should affect local unsaved edits only; it must not delete saved draft revisions.
- Revision history may show lightweight metadata such as revision label, saved actor, saved time, and generated/saved status. It must not add compare, restore, branching, merge, or suggestion workflows in US-013.
- Source references, confidence, and uncertainty notes remain supporting review context. Editing section text should not expose provider internals or raw prompts.
- Transcript corrections and speaker-label mapping do not automatically regenerate or update the campaign log.
- Publication remains a later step. US-013 may indicate that the latest saved draft is ready for later publication, but must not add publish confirmation or official-version creation.
- Stale-save conflict UX is fully validated in US-014, but US-013 design must not create a last-write-wins mental model. Any conflict state must preserve local text and avoid overwriting the latest saved draft.

## Responsive Notes

- On mobile, use a single-column section editor with save/discard controls near the top and reachable after long edits.
- Section overview should wrap or collapse without horizontal scrolling.
- Editable fields must have stable width and readable text; long names, section titles, and DnD terms must wrap.
- Save pending, validation, success, and conflict messages should not cover editor text or hide controls.
- Transcript support remains below the campaign-log editor and should not interrupt section editing.

## Accessibility Notes

- Each editable section needs a clear label that matches the campaign-log section heading.
- Save pending, success, validation error, and conflict states need accessible status or alert text.
- Keyboard users should be able to move through section overview, fields, save/discard actions, revision context, and transcript support in reading order.
- Focus should move to useful feedback after save success, validation failure, or conflict without losing local text.
- Draft, unsaved, saved, denied, and conflict states must use text labels and not rely on color alone.

## Visual Notes

- Follow [Design](../../DESIGN.md): quiet document workspace, useful density, long-form reading comfort, calm editing controls, and restrained review accents.
- Treat the campaign-log editor as a document surface, not a dashboard or form-heavy admin page.
- Use compact save-state metadata and section boundaries so the editor stays scannable.
- Keep the latest official record visually separate and stable.
- Avoid nested cards, decorative fantasy styling, provider/debug panels, oversized editor chrome, or revision-history visuals that imply compare/restore.

## Component Strategy

- Build from the US-012 draft campaign-log review surface.
- Keep route/page surfaces as session composition; the campaign-log editor behavior should remain local to the campaign-log material area.
- Keep draft-save behavior separate from US-014 stale-save conflict acceptance, US-015 publication, and US-016 correction drafts.
- Keep design implementation-agnostic; task breakdown can map this direction onto concrete contracts, persistence, remote drivers, and components.

## Validation Plan

- Validate that an invited member can edit campaign-log sections and save a new draft revision.
- Validate that another invited member later sees the saved revision as the latest saved draft.
- Validate that unsaved edits are local and not visible to another member before save.
- Validate that saving a draft revision does not mutate the latest official record or existing published versions.
- Validate that all accepted MVP sections remain present in stable order, including empty sections.
- Validate save pending, save success, validation error, unavailable, denied, and mobile states.
- Validate that no publish, approval, compare, restore, branch, merge, comment, suggestion, provider diagnostic, or real-time collaboration controls are introduced by US-013.
- Validate that source/reference metadata remains review support and provider internals, prompts, raw provider responses, raw audio URLs, and private storage keys are not exposed or logged.
- Validate mobile no-overflow behavior, readable editor fields, reachable save/discard controls, and no overlapping status text.
- Record stale-save conflict handling as either explicitly deferred to US-014 or covered by minimal non-overwrite behavior if the implementation touches concurrency responses in US-013.

## Release-Readiness Note

US-013 can be independently planned and later validated with seeded draft campaign logs, seeded revision history, and fake/local adapters. It does not close the M001 release-readiness gap for real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, or gated real-provider validation.

## Open Questions

- None blocking.
- Non-blocking: task breakdown should decide whether US-013 exposes a compact revision-history list immediately or records revision history only through persistence and latest-saved-draft behavior.
- Non-blocking: task breakdown should decide how much stale-save conflict UI belongs in US-013 versus US-014 while still avoiding any last-write-wins save posture.

## Design Review (2026-06-14)

- Verdict: pass.
- Scope fits `US-013`: editing and saving campaign-log draft revisions, not publication, approvals, comments, suggestions, compare/restore, branching, merge workflows, real-time collaboration, or provider debugging.
- Traceability is complete from product direction through the US-013 acceptance criteria: saved revisions become the latest saved draft, other invited members later see that latest draft, and corrected draft content is available for later publication.
- ADR-006 is preserved: saves are framed as revision-based, stale/conflict posture must not imply last-write-wins, and local unsaved text must be preserved when save conflicts occur.
- ADR-007 is preserved: saving a draft revision does not mutate official published versions or supporting transcript snapshots.
- Product-surface direction preserves campaign-log primacy while keeping transcript tools as supporting material below the editor.
- Release-readiness gap remains visible: US-013 can be designed and validated with seeded/fake draft revision data, but real Voxtral/Mistral processing readiness remains open for the later MVP release gate.

## Readiness

Ready for task breakdown.
