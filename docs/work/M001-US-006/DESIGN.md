# US-006 Design

## Source

- User Story: [US-006 - Receive a Draft Transcript](../../product/milestones/M001/user-stories/US-006-receive-a-draft-transcript.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- Related decisions: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-009](../../decisions/ADR-009-use-mistral-only-ai-processing-for-m001.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-015](../../decisions/ADR-015-use-provider-limit-aware-audio-chunking.md)

## Actor And Job

`Invited Table Member` wants transcription to produce a draft transcript with best-effort speaker labels so the table has supporting material for search, correction, and campaign-log review.

The transcript experience should make generated text available and inspectable without treating it as canonical or blocking on perfect speaker labels.

## Surfaces

- Session workspace: transcript availability and supporting-material status for the current session.
- Draft transcript reading surface: a readable transcript draft with segment text, best-effort speaker labels or placeholders, and generation context.
- Processing status surface: unchanged from US-005, but should make clear when transcription is still pending, failed, or complete.
- Unavailable/denied state: unchanged access posture; transcript content and speaker labels must not leak to non-members.

## First-Screen Contract

When a member opens a session with a produced transcript, the first screen should answer:

- which campaign session the transcript belongs to;
- that the transcript is a draft supporting material, not the official record;
- whether speaker labels are best-effort names, placeholders, or unavailable;
- whether the transcript is ready to inspect while campaign-log generation may still continue;
- what the next useful action is: read the draft, use it as supporting context, wait for processing, or retry later if transcription failed.

The transcript should be visible enough to reassure the table that processing produced usable material, but it should not outrank the campaign log as the primary player-facing artifact.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
|---|---|---|---|---|
| No retained upload | Transcript area explains that audio must be uploaded before transcription can exist. | Upload audio if authorized. | Transcript placeholders that imply processing happened. | Empty transcript state is clear and not broken. |
| Transcribing | Processing status remains `Transcribing`; transcript area explains the draft is not available yet. | Leave and return later; inspect retained raw audio if present. | Partial live transcript, provider progress, chunk details. | No speculative transcript content is shown. |
| Transcription failed | Failed processing state identifies transcription; transcript area explains no draft transcript is available. | Wait for retry support in later flow. | Provider error details, stack traces, raw provider payloads. | Failure state names transcription without leaking internals. |
| Transcript produced with speaker labels | Draft transcript appears with segment text and best-effort speaker labels. | Read and use as supporting material. | Canonical/official language; speaker-confidence internals unless later modeled. | Labels and text render in a readable sequence. |
| Transcript produced with placeholder speakers | Draft transcript appears with placeholder labels such as `Speaker 1`; copy explains labels are best-effort. | Read transcript; understand speaker mapping comes later. | Blocking or error language that treats placeholders as failure. | Placeholders do not block transcript availability. |
| Transcript produced without reliable labels | Draft transcript appears without forcing speaker grouping; copy explains labels were unavailable. | Read transcript as supporting material. | Empty label columns, broken badges, or unavailable-state styling. | Transcript availability is not blocked. |
| Transcript exists while campaign log is still generating | Transcript is available as supporting material; campaign-log status may still be in progress. | Read transcript while waiting for campaign log. | Any claim that the session is ready for final review. | Transcript and processing status can coexist clearly. |
| Ready for review | Transcript and campaign log are both available as drafts. | Review both generated materials. | Official/publication language before publication. | Ready state frames transcript as draft support. |
| Non-member / unauthenticated | Existing unavailable state. | Navigate away or use a permitted account. | Transcript text, speaker labels, processing details. | Denied paths leak no transcript content. |
| Loading | Existing route loading pattern with session context where possible. | Wait. | Speculative transcript state. | Loading state remains accessible. |
| Mobile viewport | Transcript summary appears before long transcript text; segments read in one column. | Scan speaker labels and text without horizontal scrolling. | Dense tables that require horizontal pan. | Mobile screenshot or browser check for no overlap. |

## Low-Fidelity Wireframes

Session workspace with transcript available:

```text
[Campaign session]                         [Campaign]
Session 1
Raw audio, processing, draft materials, and official record.

[Processing status]
Generating Campaign Log
Transcription is complete. Draft campaign log is being prepared.

[Draft transcript]
Draft supporting material
Speaker labels are best-effort and can be corrected later.

Speaker 1          We reached the old bridge before dawn.
Clara              I checked the runes on the pillar.
Speaker 2          The ravens circled above the road.

[Draft campaign log unavailable / generating]       [Upload audio]
[Raw audio]
```

Transcript produced without reliable labels:

```text
[Draft transcript]
Draft supporting material
Speaker labels were not reliable for this recording.

We reached the old bridge before dawn.
I checked the runes on the pillar.
The ravens circled above the road.
```

Mobile transcript:

```text
Session 1
[Processing status]

[Draft transcript]
Speaker labels are best-effort.

Speaker 1
We reached the old bridge before dawn.

Clara
I checked the runes on the pillar.
```

## Interaction Notes

- Generated transcript copy should consistently say `Draft transcript`.
- Speaker labels should be framed as best-effort support, not identity proof.
- Placeholder labels are valid output, not a failed state.
- Missing speaker labels should not block transcript availability.
- Transcript search, correction, and speaker mapping controls are out of scope for US-006; do not add controls that imply those later stories are implemented.
- If the campaign log is still generating, members may still read the draft transcript as supporting material.
- Long transcript text should be scannable by segment, with enough spacing to distinguish speakers and turns.

## Responsive Notes

- On mobile, show transcript status/summary before the long transcript body.
- Transcript segments should stack into a single column; avoid fixed-width speaker columns on small screens.
- Long speaker names and placeholders must wrap without covering transcript text.
- The transcript body should not create horizontal scrolling.
- The session heading, processing status, and transcript summary should remain visible before the user reaches long transcript text.

## Accessibility Notes

- Use semantic headings for transcript sections.
- Preserve reading order: session context, processing state, transcript summary, transcript content.
- Do not rely on color alone to distinguish draft/supporting/placeholder speaker states.
- Speaker labels should be text, not only icons or initials.
- Transcript segments should be reachable and readable with keyboard and screen-reader navigation.
- Denied states must not include transcript snippets, speaker names, or generated content.

## Component Strategy

- Reuse the session workspace hierarchy established by US-005.
- Treat the transcript as a supporting material section with a clear draft label and generation context.
- Keep long transcript reading behavior separate from upload and processing-status controls.
- Avoid nested cards; transcript content can use a document-like section or segmented list.
- Keep implementation-specific component choices and file paths out of the design; task breakdown can map this direction onto the current UI foundation.

## Validation Plan

- Component or browser validation for transcript produced with named speakers, placeholder speakers, and no reliable speaker labels.
- Browser validation that a member can open a session with a draft transcript and read transcript content without horizontal scrolling on mobile.
- Security validation that non-member direct links and listings do not expose transcript text or speaker labels.
- Validation that a transcript can be visible while campaign-log generation is still in progress.
- Validation that failed transcription does not show draft transcript content.
- Accessibility validation for headings, speaker labels, and readable segment order.

## Open Questions

- None blocking.
- Non-blocking: exact transcript segment density may change when US-009 search and US-010 correction design are created.

## Readiness

Ready for task breakdown.
