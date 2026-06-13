# US-011 Design

## Source

- User Story: [US-011 - Map Speaker Labels](../../product/milestones/M001/user-stories/US-011-map-speaker-labels.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Related story design: [US-006 Design](../M001-US-006/DESIGN.md), [US-009 Design](../M001-US-009/DESIGN.md), [US-010 Design](../M001-US-010/DESIGN.md)
- Related decisions: [ADR-007](../../decisions/ADR-007-snapshot-published-session-records.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Actor And Job

`Invited Table Member` wants to rename or map best-effort transcript speaker labels so the table can read the transcript and campaign-log evidence with less confusion.

Speaker mapping should feel like transcript support work, not identity management. It improves labels for the current session's draft transcript while keeping the campaign log primary, leaving uncertain labels acceptable, and avoiding claims of voice recognition or global speaker learning.

## Surfaces

- Session workspace: existing campaign/session context, processing state, draft campaign log, draft transcript, raw audio, and official record areas.
- Draft transcript surface: current saved speaker labels, transcript text, transcript search from US-009, transcript text correction from US-010, and a speaker-label mapping affordance when labels are available.
- Speaker-label mapping surface: a compact edit mode or panel for current-session labels, with unsaved state, save, discard, pending, success, validation, and failure states.
- Transcript reading surface after save: corrected labels are reflected on the current saved draft transcript without changing transcript text.
- Unavailable/denied state: unchanged access posture; transcript text, speaker labels, unsaved label edits, saved status, and mapping controls must not leak to non-members or unauthenticated users.

## First-Screen Contract

When a member opens a session with a draft transcript and speaker labels, the first screen should answer:

- which campaign session is open;
- that the campaign log remains the primary memory artifact when present;
- that transcript speaker labels are best-effort and can be mapped for this session;
- which labels are currently saved;
- whether mapping is available now;
- how to start mapping labels without editing transcript text;
- that unmapped or uncertain labels do not block review or later publication workflows.

The mapping affordance should live with the draft transcript. It should not turn the session page into a people directory, and it should not imply cross-session voice recognition.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
|---|---|---|---|---|
| Draft transcript with named labels | Transcript segments show current saved labels and a label-mapping affordance. | Read, search, correct transcript text, or start mapping labels. | Global speaker profile controls, voice identity claims. | Existing labels stay visible and mapping entry point is discoverable. |
| Draft transcript with placeholder labels | Placeholder labels such as `Speaker 1` remain visible with copy that labels are best-effort. | Map placeholders to table names or clearer labels. | Error language that treats placeholders as failed transcription. | Placeholder labels can be mapped without blocking review. |
| Draft transcript without reliable labels | Transcript remains readable; mapping is unavailable because there are no reliable labels to map. | Read/search/correct transcript text if available. | Disabled label editor that exposes hidden labels or implies recovery is required. | No-label state remains calm and non-blocking. |
| Entering label mapping | A compact label editor lists distinct current saved labels. | Edit label names; save; discard. | Transcript text editor, voice samples, live collaborator state. | Mapping mode is scoped to labels only. |
| Unsaved label edits | Clear local unsaved state near the label editor. | Continue editing, save, discard. | Any suggestion that other members already see edits. | Unsaved labels are visibly local. |
| Validation error | Specific inline error such as a blank or unsupported label when relevant. | Fix the label and retry save. | Stack traces, provider payloads, private internals. | Invalid labels do not save partial state. |
| Saving pending | Save action shows pending state and prevents duplicate submits. | Wait while edited labels remain visible. | Success copy before persistence succeeds. | Pending state is accessible and preserves label edits. |
| Save succeeds | Corrected labels replace the old saved labels in transcript segments. | Read/search/correct transcript text; map labels again later if needed. | Claims that transcript text, campaign-log content, or older official versions changed. | Reopening the session shows saved labels. |
| Save fails | Failure state appears while edited labels remain available locally. | Retry save; keep editing; discard. | Lost edits, provider diagnostics, private storage details. | Failed save does not lose local label edits. |
| Discard | Editor returns to the last saved labels. | Continue reading or start mapping again. | Discarded labels as saved labels. | Discard does not mutate the saved transcript. |
| Another member opens while labels are unsaved | Other member sees only the last saved speaker labels. | Read/search saved transcript; make their own label changes if available. | Unsaved label names or draft-in-progress indicators from another browser. | Unsaved labels are not visible across member sessions. |
| Transcript search exists | Search remains a read/recovery tool for the saved transcript and saved labels. | Search before mapping or after saving. | Search results that imply unsaved labels are saved. | Search and mapping do not confuse saved vs unsaved state. |
| Transcript correction exists | Text correction remains separate from speaker-label mapping. | Correct transcript text or map labels, one focused edit mode at a time. | Combined text-and-label bulk editor unless later accepted. | The user can distinguish label edits from transcript text edits. |
| Campaign log exists | Campaign log remains primary and unchanged by label mapping. | Map labels as supporting transcript work. | Copy implying campaign-log regeneration or automatic correction. | Campaign-log-first hierarchy is preserved. |
| Latest official record exists | Official record remains stable; label mapping affects the current draft transcript only. | Map current draft transcript labels. | Claims that older published versions changed. | Published-version stability is explicit. |
| Non-member / unauthenticated | Existing unavailable state. | Navigate away or use a permitted account. | Transcript text, speaker labels, mapping controls, unsaved labels, saved status. | Denied paths leak no transcript or label detail. |
| Mobile viewport | Label editor and transcript segments stack in one column. | Edit, save, discard, and read context without horizontal scrolling. | Fixed-width grids or controls that cover transcript text. | Mobile check for reachability, wrapping, and no overlap. |

## Low-Fidelity Wireframes

Read mode with mapping affordance:

```text
[Campaign session]                         [Campaign]
Session 1
Raw audio, processing, draft materials, and official record.

[Draft campaign log]  [Draft, not official]
Generated from the draft transcript. Review before publication.
...

[Draft transcript]
Draft supporting material
Speaker labels are best-effort. Map labels for this session when they are unclear.

[Search transcript...] [Search]        [Correct transcript] [Map speaker labels]

Speaker 1          We reached the old bridge before dawn.
Clara              I checked the runes on the pillar.
Speaker 2          The ravens circled above the road.
```

Mapping mode:

```text
[Draft transcript]
Mapping speaker labels
Unsaved label changes are only visible to you until saved.

[Save labels] [Discard changes]

Current label       Save as
Speaker 1           [Ysolde                         ]
Clara               [Clara                          ]
Speaker 2           [Marek                          ]

Transcript preview
Ysolde              We reached the old bridge before dawn.
Clara               I checked the runes on the pillar.
Marek               The ravens circled above the road.
```

No reliable speaker labels:

```text
[Draft transcript]
Speaker labels were not reliable for this recording.
Transcript text is still available as supporting material.

[Search transcript...] [Search]        [Correct transcript]

We reached the old bridge before dawn.
I checked the runes on the pillar.
```

Mobile mapping:

```text
Session 1

[Draft transcript]
Mapping speaker labels
Unsaved label changes are only visible to you.

Speaker 1
[Ysolde]

Clara
[Clara]

[Save labels]
[Discard changes]
```

## Interaction Notes

- Mapping is scoped to speaker labels on the current session's draft transcript.
- Mapping does not edit transcript text, raw audio, campaign-log content, official records, processing status, or future sessions.
- Speaker labels remain best-effort even after table review; the product should not imply identity proof.
- Placeholder labels are valid saved labels until a member changes them.
- Multiple generated labels may be mapped to the same displayed name when the table recognizes they refer to the same person.
- Uncertain or unmapped labels do not block review, correction, publication, or later workflows.
- Unsaved label edits are local draft input and must not appear to another member until a save succeeds.
- Save makes corrected labels the current saved draft transcript labels for invited table members.
- Discard returns the editor to the last saved speaker labels.
- If save fails, keep edited label values available and show a practical failure state.
- Transcript search should use saved labels only. Mapping mode may clear, suspend, or hide search results to avoid implying unsaved label names are saved.
- Transcript text correction and speaker-label mapping should be separate modes. Starting one focused edit mode should avoid leaving the other in an unsaved state.
- Do not introduce voice samples, automated player recognition, global speaker profiles, cross-session speaker memory, confidence analytics, or speaker diarization controls.
- Do not imply that saved label mappings automatically regenerate or update the draft campaign log.
- Do not imply that label mappings mutate older published record versions.

## Responsive Notes

- On mobile, label edit controls should stack by label with context above the input.
- Save and discard controls should remain reachable without covering transcript text.
- Long player names, placeholder labels, and transcript text should wrap naturally.
- Avoid fixed-width tables or side-by-side editor/result panes on narrow viewports.
- Pending, saved, failed, validation, and unsaved states must remain visible near the mapping controls.
- The campaign log should still appear before the transcript when it exists.

## Accessibility Notes

- The mapping entry point needs a clear accessible name scoped to draft transcript speaker labels.
- Label edit fields need labels that include the current saved speaker label.
- Unsaved, saving, saved, validation, and failed states should be exposed as status or alert text, not color alone.
- Keyboard users should be able to start mapping, move through label fields, save, discard, retry after failure, and return to reading.
- Focus after entering mapping should move predictably to the first editable label or the mapping region.
- Focus after save should return predictably to the saved status or the transcript labels.
- Discarding unsaved label changes should be deliberate enough to avoid accidental loss.
- Denied states must not include transcript snippets, speaker names, unsaved labels, saved status, or mapping controls.

## Visual Notes

- Follow [Design](../../DESIGN.md): quiet workspace, useful density, document-first hierarchy, and restrained review accents.
- Treat speaker mapping as transcript support work, lighter than campaign-log editing or publication.
- Keep label editing compact and scannable. It should feel like clarifying labels, not managing contacts.
- Failure and validation states should be explicit without exposing system internals.
- Avoid nested cards, decorative identity chips, avatar systems, voice-profile metaphors, provider/debug panels, or layouts that make speaker mapping look more important than campaign-log review.

## Component Strategy

- Extend the draft transcript surface established by US-006 and the transcript-local tooling from US-009 and US-010.
- Keep speaker-label mapping separate from transcript text correction, campaign-log editing, publication, deletion, provider diagnostics, and admin/cost controls.
- The session workspace remains the containing product surface; mapping is local to the transcript support area.
- Keep implementation-specific component choices and file paths out of this design doc; task breakdown can map this direction onto the current UI foundation.

## Validation Plan

- Component or browser validation that an invited member can enter mapping mode from a draft transcript and save corrected speaker labels.
- Validation that reopening the session shows corrected labels as the current saved draft transcript labels.
- Validation that unsaved local label edits are not visible to another member/session.
- Validation that discard does not mutate saved labels.
- Validation that pending, validation-error, and save-failure states preserve edited label values and prevent confusing repeated saves.
- Validation that mapping works with named-speaker and placeholder-speaker transcript states.
- Validation that no-reliable-label transcripts remain readable and do not render mapping controls.
- Validation that transcript search and speaker mapping do not confuse saved vs unsaved labels.
- Validation that transcript text correction remains separate from speaker-label mapping.
- Validation that draft campaign-log content and latest official record content are not changed or described as changed by speaker mapping.
- Security validation that non-member direct links and listings do not expose transcript text, speaker labels, mapping controls, unsaved labels, saved status, or mapping errors.
- Mobile browser validation for no horizontal overflow, reachable save/discard controls, readable label fields, and no overlap with long transcript content.
- Accessibility validation for labels, keyboard flow, focus, status announcements, validation errors, and deliberate discard.
- Boundary/redaction validation that transcript text and unsaved label values are not written to operational logs.

## Release-Readiness Note

US-011 can be independently planned and later validated with seeded draft transcripts and fake/local adapters. It does not close the M001 release-readiness gap for real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, or gated real-provider validation.

## Open Questions

- None blocking.
- Non-blocking: later product/architecture work may decide whether saved speaker-label mappings can inform future campaign-log regeneration. Automatic campaign-log regeneration remains out of scope for US-011.
- Non-blocking: simultaneous label saves may need an explicit conflict rule if task breakdown determines that current-draft persistence alone is not safe enough for the mapping flow.

## Design Review (2026-06-14)

- Verdict: pass.
- Scope fits `US-011`: current-session speaker-label mapping for draft transcripts, not transcript text correction, campaign-log editing/regeneration, voice samples, automated recognition, global speaker profiles, publication, deletion, provider diagnostics, or admin controls.
- Traceability is complete from product direction through the US-011 acceptance criteria: labels remain visible, invited members can map/rename them and later reopen saved labels, and uncertain labels do not block review or later publication workflows.
- The design preserves privacy and product hierarchy: denied states leak no transcript/label detail, mapping stays inside the draft transcript support area, and the draft campaign log remains primary when present.
- Mobile, accessibility, save/discard/failure, unsaved-local, no-reliable-label, transcript-search coexistence, and transcript-correction separation expectations are explicit enough for task breakdown.
- Review correction: duplicate target labels are allowed because multiple generated labels may refer to the same table member.

## Readiness

Ready for task breakdown.
