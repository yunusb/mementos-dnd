# US-010 Design

## Source

- User Story: [US-010 - Correct Draft Transcript Text](../../product/milestones/M001/user-stories/US-010-correct-draft-transcript-text.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Related story design: [US-006 Design](../M001-US-006/DESIGN.md), [US-009 Design](../M001-US-009/DESIGN.md)
- Related decisions: [ADR-006](../../decisions/ADR-006-detect-stale-campaign-log-draft-saves.md), [ADR-007](../../decisions/ADR-007-snapshot-published-session-records.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Actor And Job

`Invited Table Member` wants to correct generated transcript text so later review can rely on the table's corrected wording instead of raw transcription output.

Transcript correction should feel like careful support-material editing inside the session workspace. It improves the draft transcript for review, search, and future decisions without making the transcript the primary player-facing artifact or implying that the campaign log is automatically regenerated.

## Surfaces

- Session workspace: existing campaign/session context, material hierarchy, processing status, draft campaign log, draft transcript, raw audio, and official record areas.
- Draft transcript reading surface: current saved transcript text, speaker-label state, timestamps or segment context where already present, and search support from US-009.
- Transcript correction surface: an edit mode for generated transcript text, visible unsaved state, save action, cancel/discard action, pending state, saved confirmation, and save failure state.
- Other-member visibility: another member opening the session sees only the last saved transcript text, not unsaved local edits.
- Unavailable/denied state: unchanged access posture; transcript text, unsaved edits, save controls, and correction status must not leak to non-members or unauthenticated users.

## First-Screen Contract

When a member opens a session with a draft transcript, the first screen should answer:

- which campaign session is open;
- that the campaign log remains the primary memory artifact when present;
- that the transcript is draft supporting material and can be corrected;
- whether correction is available now;
- whether the visible transcript text is saved;
- how to start editing transcript text;
- that saving transcript corrections does not automatically rewrite the draft campaign log or existing published versions.

The correction affordance should live with the draft transcript. It should not turn the whole session page into an editor, and it should not compete with campaign-log review or publication surfaces.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
|---|---|---|---|---|
| Draft transcript exists, read mode | Current saved draft transcript with a correction affordance and saved/draft framing. | Read, search, and start correcting transcript text. | Edit fields, unsaved warning, campaign-log regeneration claims. | Member can find correction affordance without losing transcript hierarchy. |
| Entering edit mode | Transcript text becomes editable while speaker labels and segment context remain stable. | Edit transcript text; save; cancel or discard edits. | Speaker-mapping controls, campaign-log editor, live collaborator state. | Edit mode is scoped to transcript text. |
| Unsaved local edits | Clear unsaved state near the transcript editor. | Continue editing; save corrections; discard local changes. | Any suggestion that other members can already see the edits. | Unsaved edits are visibly local and not treated as saved. |
| Saving pending | Save action shows pending state and prevents duplicate submits. | Wait; keep edited text visible. | New saved confirmation before persistence succeeds. | Pending state is accessible and preserves entered text. |
| Save succeeds | Corrected text is shown as the current saved draft transcript. | Continue reading/searching; make another correction later. | Claims that campaign-log content or older official versions changed. | Reopening the session shows corrected text. |
| Save fails | Specific failure state while edited text remains available locally. | Retry save; keep editing; discard edits. | Stack traces, provider payloads, private storage keys, lost editor text. | Failed save does not lose local corrections or publish partial content. |
| Cancel/discard | Return to the last saved transcript text. | Continue reading/searching or edit again. | Discarded text as saved content. | Cancel does not mutate saved transcript. |
| Another member opens while edits are unsaved | Other member sees only the last saved draft transcript. | Read/search saved transcript; make their own correction if available. | Unsaved text, local editor state, draft-in-progress indicators for another user's browser. | Unsaved correction is not visible across member sessions. |
| Transcript search exists | Search remains a read/recovery tool for the saved transcript. | Search before editing; clear or rerun search after saving. | Search highlights that obscure editable text or imply unsaved text is searchable to others. | Search and correction do not confuse saved vs unsaved state. |
| Named speakers | Speaker names remain visible as context while text is edited. | Correct text without changing speaker identity. | Speaker remapping controls. | Text correction does not alter speaker labels. |
| Placeholder or unavailable speakers | Existing placeholder/unavailable label treatment remains visible. | Correct text without needing speaker mapping first. | Error language that blocks correction because speaker labels are imperfect. | Missing labels do not block text correction. |
| Campaign log exists | Campaign log remains primary; transcript correction is supporting work. | Correct transcript text as supporting material. | Copy implying campaign log has been regenerated or corrected automatically. | Campaign-log-first hierarchy is preserved. |
| Campaign-log generation in progress | Transcript correction, if available, is framed as saving the draft transcript, not changing in-flight generation. | Correct saved transcript text if the product makes editing available. | Claims that the running generation will consume unsaved or newly saved edits. | In-progress processing copy does not overpromise regeneration. |
| Latest official record exists | Official record remains stable; draft transcript correction is separate. | Correct current draft transcript. | Claims that older published versions changed. | Published-version stability is explicit. |
| No draft transcript yet | Transcript correction is unavailable until a draft transcript exists. | Inspect processing/upload state. | Disabled editor with hidden transcript content. | Missing transcript state is clear. |
| Transcription failed | Existing failed transcription state; no correction editor. | Use existing retry affordance when available. | Transcript editor, snippets, provider internals. | Failed transcription does not expose correction controls. |
| Non-member / unauthenticated | Existing unavailable state. | Navigate away or use a permitted account. | Transcript text, correction controls, unsaved state, saved status, processing details. | Denied paths leak no transcript/correction detail. |
| Mobile viewport | Correction controls and editable transcript segments stack in one column. | Edit, save, discard, and read segment context without horizontal scrolling. | Fixed-width editing grids or controls that cover transcript text. | Mobile browser check for no overlap and reachable controls. |

## Low-Fidelity Wireframes

Read mode with correction affordance:

```text
[Campaign session]                         [Campaign]
Session 1
Raw audio, processing, draft materials, and official record.

[Draft campaign log]  [Draft, not official]
Generated from the draft transcript. Review before publication.
...

[Draft transcript]
Draft supporting material
Correct transcript text when the generated wording is wrong.

[Search transcript...] [Search]                  [Correct transcript]

Speaker 1          We reached the old bridge before dawn.
Clara              I checked the runes on the pillar.
Speaker 2          The ravens circled above the road.
```

Edit mode:

```text
[Draft transcript]
Editing draft transcript
Unsaved changes are only visible to you until saved.

[Save corrections] [Discard changes]

Speaker 1
[We reached the old bridge before dawn.              ]

Clara
[I checked the runes on the pillar.                  ]

Speaker 2
[The ravens circled above the road.                  ]
```

Save failure:

```text
[Draft transcript]
Editing draft transcript
Save failed. Your local edits are still here.

[Retry save] [Discard changes]

Speaker 1
[We reached the old bridge before dawn.              ]
```

Mobile edit:

```text
Session 1

[Draft transcript]
Editing
Unsaved changes are only visible to you.

[Save corrections]
[Discard]

Speaker 1
[We reached the old bridge before dawn.]

Clara
[I checked the runes on the pillar.]
```

## Interaction Notes

- Correction is scoped to draft transcript text for the current session.
- Speaker labels, speaker mapping, timestamps, raw audio, campaign-log content, official versions, processing status, and publication state are not edited by this story.
- Unsaved edits are local draft input. They must not appear to another member until a save succeeds.
- Saving makes the corrected text the current saved draft transcript for invited table members.
- Cancel or discard returns the editor to the last saved transcript text.
- If save fails, keep the user's edited text available and make the failure clear.
- Avoid real-time collaboration language, live cursors, merge workflows, compare/restore UX, and revision-history UI.
- Search can help a member find text before editing, but edit mode should keep saved vs unsaved text clear. Search results may be cleared, suspended, or refreshed after saving as long as the behavior is predictable.
- Do not imply that corrected transcript text automatically regenerates or updates the draft campaign log.
- Do not imply that later transcript corrections mutate older published record versions.
- If task breakdown identifies a concurrency rule for simultaneous transcript saves, it must be recorded explicitly. US-010 only requires that unsaved edits remain private and that saved corrections become the current draft transcript.

## Responsive Notes

- On mobile, transcript editing should be a single-column flow with segment context above editable text.
- Save and discard controls should remain reachable without covering transcript text.
- Long transcript segments, long speaker names, and long edited text should wrap naturally.
- Avoid fixed-width tables or side-by-side editor/result panes.
- Pending, saved, failed, and unsaved states must remain visible near the edit controls.
- The campaign log should still appear before the transcript when it exists; the transcript editor should not pull the whole session into an editing-first layout.

## Accessibility Notes

- The correction entry point needs a clear accessible name scoped to the draft transcript.
- Editable transcript fields need labels that include useful segment context, such as speaker label and sequence.
- Unsaved, saving, saved, and failed states should be exposed as status text, not color alone.
- Keyboard users should be able to start editing, move through editable segments, save, discard, retry after failure, and return to reading.
- Discarding unsaved changes should be deliberate enough to avoid accidental loss.
- Focus after save should return predictably to the saved transcript state or saved confirmation.
- Denied states must not include transcript snippets, speaker names, unsaved text, saved status, or correction controls.

## Visual Notes

- Follow [Design](../../DESIGN.md): quiet workspace, useful density, document-first hierarchy, and restrained review accents.
- Treat correction as editorial support inside the draft transcript section, not as a full-page writing app.
- Keep the transcript editor calmer than an error or warning surface; unsaved state should be visible but not alarming.
- Save success should feel durable and recoverable.
- Failure state should be explicit and practical without exposing system internals.
- Avoid nested cards, decorative editor chrome, oversized toolbars, provider/debug panels, and layouts that make transcript correction look more important than campaign-log review.

## Component Strategy

- Extend the draft transcript surface established by US-006 and the transcript-local tooling pattern from US-009.
- Keep correction behavior separate from transcript search, speaker mapping, campaign-log editing, publication, deletion, provider diagnostics, and admin/cost controls.
- The session workspace remains the containing product surface; correction is local to the transcript support area.
- Keep implementation-specific component choices and file paths out of this design doc; task breakdown can map this direction onto the current UI foundation.

## Validation Plan

- Component or browser validation that an invited member can enter edit mode from a draft transcript and save corrected text.
- Validation that reopening the session shows the corrected transcript text as the current saved draft.
- Validation that unsaved local edits are not visible to another member/session.
- Validation that cancel/discard does not mutate the saved transcript.
- Validation that save pending and save failure states preserve edited text and avoid duplicate/confusing saves.
- Validation that correction works with named-speaker, placeholder-speaker, and no-reliable-label transcript states when those fixtures are available.
- Validation that transcript search and transcript correction do not confuse saved vs unsaved text.
- Validation that draft campaign-log content and latest official record content are not changed or described as changed by transcript correction.
- Security validation that non-member direct links and listings do not expose transcript text, correction controls, unsaved text, saved status, or correction errors.
- Mobile browser validation for no horizontal overflow, reachable save/discard controls, readable editable text, and no overlap with long transcript content.
- Accessibility validation for labels, keyboard editing flow, focus, status announcements, and deliberate discard.
- Boundary/redaction validation that transcript text and unsaved correction content are not written to operational logs.

## Release-Readiness Note

US-010 can be independently validated with seeded draft transcripts and fake/local adapters. It does not close the M001 release-readiness gap for real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, or gated real-provider validation.

## Open Questions

- None blocking.
- Non-blocking: simultaneous transcript saves may need an explicit product/architecture rule if task breakdown determines that current-draft persistence alone is not safe enough for the correction flow.
- Non-blocking: later product/architecture work may decide whether saved transcript corrections can inform a future campaign-log regeneration workflow. Automatic summary regeneration remains out of scope for US-010.

## Readiness

Ready for task breakdown.
