# US-007 Design

## Source

- User Story: [US-007 - Receive a Draft Campaign Log](../../product/milestones/M001/user-stories/US-007-receive-a-draft-campaign-log.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- Related decisions: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-009](../../decisions/ADR-009-use-mistral-processing-and-mvp-cost-guardrails.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-016](../../decisions/ADR-016-use-mistral-small-4-for-campaign-log-generation.md)

## Actor And Job

`Invited Table Member` wants processing to produce a structured draft campaign log from the draft transcript so the table has a reviewable memory artifact.

The campaign-log experience should make the generated session memory easy to read and assess before later review/edit/publish stories. It should be visibly draft content, not an official record, and it should present the accepted MVP sections without requiring the user to understand provider schemas or model behavior.

## Surfaces

- Session workspace: draft campaign-log availability and primary reading surface for the current session.
- Draft campaign-log material surface: structured generated content with the accepted MVP sections.
- Processing status surface: unchanged from US-005, but should make clear when campaign-log generation is pending, running, failed, or complete.
- Draft transcript surface: supporting material from US-006, useful as context but secondary to the campaign log once the log exists.
- Unavailable/denied state: unchanged access posture; draft campaign-log content must not leak to non-members or unauthenticated users.

## First-Screen Contract

When a member opens a session with a produced draft campaign log, the first screen should answer:

- which campaign session this draft belongs to;
- that the campaign log is the primary draft memory artifact for the session;
- that the log is generated draft content and not an official published record;
- whether all accepted MVP sections are present, even if some sections are empty;
- whether any uncertainty or missing-context notes need table attention;
- what the next useful action is: read the draft, compare with the transcript, wait for generation, or understand that retry support belongs to a later flow if generation failed.

When the draft campaign log exists, it should outrank transcript and raw audio in visual hierarchy. The transcript remains supporting material for evidence, correction, and later search.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
|---|---|---|---|---|
| No draft transcript | Campaign-log area explains that a draft transcript is needed before campaign-log generation can produce a draft. | Inspect upload/transcription state if available. | Empty campaign-log sections that imply generation happened. | Missing dependency state is clear and not broken. |
| Generating campaign log | Processing status remains `Generating Campaign Log`; campaign-log area explains the draft is being prepared from the transcript. | Leave and return later; read the draft transcript if available. | Partial generated sections, provider progress, prompts, raw model output. | No speculative campaign-log content is shown. |
| Campaign-log generation failed | Failed processing state identifies campaign-log generation; campaign-log area explains no draft campaign log is available. | Wait for retry support in later flow. | Provider error details, stack traces, raw provider payloads. | Failure state names the product step without leaking internals. |
| Draft campaign log produced | `Draft campaign log` appears as the primary session material with all MVP sections. | Read generated memory and use transcript as supporting context. | Official publication language, edit/save/publish controls, provider details. | All required sections render in a stable order. |
| Section has no detected items | The section remains visible with concise empty copy, such as no loot or rewards detected in the draft. | Continue reviewing other sections. | Omitted sections or blank panels that look like rendering errors. | Empty sections are explicit and accessible. |
| Low-confidence or missing-context notes | Uncertainty notes appear as review context near the draft summary or affected sections. | Treat the item as needing table review. | Claims that low-confidence facts are official truth. | Uncertainty is visible without dominating the whole page. |
| Ready for review | Campaign log and transcript are both available as drafts. | Review the generated materials. | Publication or saved-revision state before those stories exist. | Ready state frames the campaign log as draft content. |
| Latest official record exists | Official record remains clearly separate from the generated draft. | Compare status at a high level; publication/correction actions remain later stories. | Any implication that the new draft mutates an official version. | Draft and official language do not conflict. |
| Non-member / unauthenticated | Existing unavailable state. | Navigate away or use a permitted account. | Campaign-log content, transcript text, processing details. | Denied paths leak no private material. |
| Loading | Existing route loading pattern with session context where possible. | Wait. | Speculative campaign-log state. | Loading state remains accessible. |
| Mobile viewport | Draft campaign log appears in one column with section headings and readable item spacing. | Read the log without horizontal scrolling. | Dense side-by-side section grids that require horizontal panning. | Mobile browser check for no overlap or overflow. |

## Low-Fidelity Wireframes

Session workspace with draft campaign log available:

```text
[Campaign session]                         [Campaign]
Session 1
Raw audio, processing, draft materials, and official record.

[Processing status]
Ready for Review
Draft transcript and draft campaign log are available.

[Draft campaign log]  [Draft, not official]
Generated from the draft transcript. Review before publication.

[Recap]
The party crossed the old bridge at dawn and found...

[Key events]
1. The ravens circled above the road.
2. Clara decoded the pillar runes.

[NPCs encountered]        [Locations visited]
Ireena - helped...        Old bridge - crossing...

[Quest updates]           [Loot / rewards]
Find the relic...         No loot detected in this draft.

[Character moments]
Nadia refused the bargain...

[Unresolved questions]
Who sent the raven warning?

[Next-session hooks]
Return to the chapel before nightfall.

[Draft transcript] supporting material
[Raw audio]
```

Campaign-log generation still running:

```text
[Processing status]
Generating Campaign Log
The draft transcript is ready. The campaign log is being prepared.

[Draft campaign log]
Campaign log is not available yet.

[Draft transcript]
Speaker labels are best-effort.
...
```

Mobile draft:

```text
Session 1
[Processing status]

[Draft campaign log]
Draft, not official

Recap
The party crossed the old bridge...

Key events
1. The ravens circled above the road.
2. Clara decoded the pillar runes.

NPCs encountered
Ireena
Helped the party...
```

## Interaction Notes

- Generated content should consistently say `Draft campaign log`.
- The draft label should be near the section title and visible before the user starts reading generated content.
- The campaign log should be structured by the accepted MVP sections: recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- All sections should appear in a stable order. Empty sections should explain that nothing was detected in the draft rather than disappearing.
- Uncertainty notes should help the table know what needs review, without turning the whole surface into an error state.
- Source transcript references or confidence indicators may appear as supporting metadata only when already available in the draft material contract; they should not expose provider internals.
- Editing, saving revisions, stale-save handling, publication, correction drafts, section review controls, and quality benchmarking are out of scope for US-007.
- Do not add controls that imply US-012, US-013, US-014, or US-015 behavior is already implemented.

## Responsive Notes

- On mobile, render the campaign log as a single-column document with clear section headings.
- Avoid horizontal section grids for the core reading experience on small screens.
- Keep the session heading, processing state, draft label, and first campaign-log section visible before long generated content dominates the page.
- Long generated items should wrap naturally and preserve readable spacing.
- On wider screens, sections may be grouped for scanning, but the recap and primary review context should remain visually dominant.
- Transcript and raw-audio material should remain reachable but secondary once the draft campaign log exists.

## Accessibility Notes

- Use semantic headings for the campaign-log title and each MVP section.
- Preserve reading order: session context, processing state, draft campaign-log summary, campaign-log sections, supporting transcript.
- Do not rely on color alone to distinguish draft, empty, low-confidence, or failed states.
- Empty sections need accessible text, not only icons or blank space.
- Generated lists should be readable with keyboard and screen-reader navigation.
- Denied states must not include generated campaign-log snippets, transcript snippets, or section titles with private content.

## Component Strategy

- Reuse the session workspace hierarchy established by US-005 and US-006.
- Treat the campaign log as the primary draft material once available.
- Keep draft campaign-log reading behavior separate from transcript reading, upload controls, and processing-status controls.
- Avoid nested cards inside the long-form campaign-log reading area; the section structure should read like a draft document.
- Keep implementation-specific component choices and file paths out of the design; task breakdown can map this direction onto the current UI foundation.

## Validation Plan

- Component or browser validation that a produced draft campaign log renders all accepted MVP sections in stable order.
- Validation that empty sections remain visible with explicit empty copy.
- Validation that the draft campaign log is visibly draft content and not labeled as an official published record.
- Validation that the draft campaign log can be visible with the transcript as supporting material.
- Validation that generation-pending and generation-failed states do not show speculative campaign-log content.
- Security validation that non-member direct links and listings do not expose campaign-log content.
- Mobile browser validation for no horizontal overflow, no overlapping section content, and readable first-screen hierarchy.
- Boundary/redaction validation that prompts, raw provider responses, transcript content, campaign-log content, and provider details are not logged or exposed through UI-safe reads.

## Open Questions

- None blocking.
- Non-blocking: exact source-reference presentation may change when US-012 review design and US-013 draft revision design are created.
- Non-blocking: the amount of visible confidence metadata may change after benchmark evidence exists for real provider output quality.

## Design Review (2026-06-12)

- Verdict: pass.
- Scope fits `US-007`: receiving and reading a structured draft campaign log, not editing, saving revisions, publishing, retrying, benchmarking, or exposing provider mechanics.
- Traceability is complete from product direction through the US-007 acceptance criteria: the draft campaign log is primary, all MVP sections are visible, draft/non-official status is explicit, and denied states protect private campaign material.
- The design remains implementation-agnostic and ready for task breakdown.

## Readiness

Ready for task breakdown.
