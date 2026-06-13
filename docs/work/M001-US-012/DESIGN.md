# US-012 Design

## Source

- User Story: [US-012 - Review Draft Campaign Log Sections](../../product/milestones/M001/user-stories/US-012-review-draft-campaign-log-sections.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Related story design: [US-007 Design](../M001-US-007/DESIGN.md), [US-009 Design](../M001-US-009/DESIGN.md), [US-010 Design](../M001-US-010/DESIGN.md), [US-011 Design](../M001-US-011/DESIGN.md)
- Related decisions: [ADR-007](../../decisions/ADR-007-snapshot-published-session-records.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Actor And Job

`Invited Table Member` wants to review the draft campaign log section by section so the table can judge whether the structured memory artifact is accurate enough to edit later and eventually publish.

US-012 should make review feel like reading and assessing a draft document, not editing, approval, publication, or provider debugging. The draft campaign log remains the primary session memory artifact, while transcript search, transcript correction, and speaker-label mapping remain supporting tools for checking facts.

## Surfaces

- Session workspace: existing campaign/session context, processing state, draft campaign log, draft transcript, raw audio, and latest official record.
- Draft campaign-log review surface: the structured campaign log with all accepted MVP sections in stable order, draft/non-official framing, empty-section copy, uncertainty notes, and readable section boundaries.
- Review navigation or section overview: lightweight orientation that helps a member scan the accepted MVP sections without creating a saved checklist.
- Supporting transcript surface: available below the campaign log for checking names, facts, and wording through search, text correction, and speaker-label mapping.
- Unavailable/denied state: unchanged access posture; draft campaign-log content, transcript content, section details, review state, and official-record detail must not leak to non-members or unauthenticated users.

## First-Screen Contract

When a member opens a session with a draft campaign log, the first screen should answer:

- which campaign session is open;
- that the campaign log is draft, generated material and not the official record;
- that the member is reviewing structured sections, not publishing or saving revisions yet;
- whether every accepted MVP section is present;
- which sections are empty, uncertain, or need table attention;
- where to go next: read sections, use transcript support to verify details, or wait for later editing behavior to make corrections.

The draft campaign log should remain ahead of the transcript and raw audio. Review cues should help scanning, not turn the surface into a project-management checklist.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
|---|---|---|---|---|
| Draft campaign log exists | `Draft campaign log` is the primary material with draft/non-official status and all MVP sections. | Read and assess each section; use transcript support below. | Publish controls, save-revision editor, official-language framing. | All sections are visible in stable order and framed as draft content. |
| Section has generated content | Section heading, generated items, confidence/source context when available, and readable item text. | Review the facts and decide whether later editing is needed. | Claims that generated facts are canonical. | Section content is readable and distinct from official records. |
| Section has no detected items | The section remains present with explicit empty copy. | Continue reviewing other sections. | Omitted sections or blank areas that look broken. | Empty sections stay visible and non-alarming. |
| Uncertainty exists | Uncertainty notes appear near the draft summary or affected review context. | Treat the item as needing table attention. | Error states, provider diagnostics, raw prompts. | Uncertainty is visible without blocking the whole draft. |
| Source references exist | Source details appear as supporting review context only when already available. | Use transcript support to verify a fact. | Provider payloads, raw transcript dumps inside the campaign-log section. | Source context helps review without leaking internals. |
| Latest official record exists | Latest official record is visually separate from the current draft. | Compare at a high level by reading both surfaces. | Any implication that reviewing the draft mutates official versions. | Published-version stability remains clear. |
| Draft transcript exists | Transcript remains supporting material below the campaign log. | Search/correct transcript text or map speaker labels when needed. | Transcript taking priority over the campaign log. | Campaign-log-first hierarchy is preserved. |
| Campaign-log generation pending | Campaign-log area explains the draft is not available yet. | Read transcript if available or wait. | Speculative sections or partial provider output. | No generated content is implied before it exists. |
| Campaign-log generation failed | Failure state names campaign-log generation as the failed product step. | Use retry flow if available from existing processing controls. | Provider errors, stack traces, raw payloads. | Failure is specific and privacy-safe. |
| Non-member / unauthenticated | Existing unavailable state. | Navigate away or use a permitted account. | Campaign-log content, transcript text, section names with private details, review controls. | Denied paths leak no private material. |
| Mobile viewport | Sections stack in a single-column reading flow with compact section overview where useful. | Read sections and reach transcript support without horizontal scrolling. | Dense side-by-side grids, sticky controls covering text. | Mobile has no horizontal overflow or overlapping text. |

## Low-Fidelity Wireframes

Draft section review:

```text
[Campaign session]                         [Campaign]
Session 1
Raw audio, draft materials, and the current official session record.

[Processing status]
Ready for Review

[Draft campaign log]  [Draft, not official]
Review generated sections before editing or publication.

Section overview
[Recap] [Key events] [NPCs] [Locations] [Quests] [Loot] [Characters] [Questions] [Hooks]

[Recap]
The party crossed the old bridge before dawn...

[Key events]
1. Old bridge crossing
   The party decoded the pillar runes.

[NPCs encountered]
Ireena
Helped the party interpret the warning.

[Loot / rewards]
No loot or rewards detected in this draft.

[Uncertainty notes]
- The warning sender may need table review.

[Draft transcript] supporting material
[Search transcript] [Correct transcript] [Map speaker labels]
```

Mobile review flow:

```text
Session 1
[Processing status]

[Draft campaign log]
Draft, not official
Review generated sections before editing or publication.

Sections
Recap
Key events
NPCs encountered
...

Recap
The party crossed the old bridge...

Key events
Old bridge crossing
The party decoded the pillar runes.
```

Pending or failed campaign-log state:

```text
[Draft campaign log]
Campaign log is not available yet.
The draft transcript is ready. Campaign-log generation is continuing.

[Draft transcript]
Supporting material remains available.
```

## Interaction Notes

- Reviewing is a read/assessment posture. Do not add saved review checkmarks, comments, approvals, editing controls, publication controls, or compare/restore behavior in US-012.
- The accepted MVP sections must remain visible and ordered: recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- Empty sections should stay visible with concise generated-draft empty copy.
- Uncertainty and confidence/source metadata may help the table review, but should not dominate the document or expose provider internals.
- If a member spots a problem, the surface may point them toward later editing behavior, but must not pretend that edits can be saved in US-012.
- The latest official record remains separate and stable. Reviewing a draft section must not imply mutation of an official version.
- The transcript remains supporting material for verification, search, correction, and speaker-label clarification.
- Do not imply automatic campaign-log regeneration from transcript corrections or speaker-label mappings.
- Do not introduce revision history, stale-save conflict handling, publication confirmation, correction drafts, deletion, provider diagnostics, benchmark scores, comments, suggestions, approval workflows, or real-time collaboration.

## Responsive Notes

- On mobile, render the campaign log as a single-column document with section headings and comfortable item spacing.
- The section overview should wrap or collapse into a compact vertical list; it must not create horizontal scrolling.
- Keep draft/non-official status visible before long generated text starts.
- Empty sections, uncertainty notes, and source context must wrap naturally.
- Transcript support should remain reachable after the campaign-log section flow, not interleaved so heavily that the primary artifact loses hierarchy.

## Accessibility Notes

- Use semantic headings for the draft campaign-log title and each MVP section.
- Preserve reading order: session context, processing state, draft campaign-log review context, section overview, sections, supporting transcript.
- Section overview links or controls need accessible names that match section headings.
- Draft, empty, uncertainty, failed, and unavailable states need text labels and must not rely on color alone.
- Generated lists should be readable with keyboard and screen-reader navigation.
- Denied states must not include generated campaign-log snippets, transcript snippets, section details, or private official-record content.

## Visual Notes

- Follow [Design](../../DESIGN.md): quiet document workspace, useful density, campaign-log-first hierarchy, and restrained review accents.
- Treat section review as reading a structured draft document, not managing workflow tasks.
- Use subtle section boundaries and compact headings to support scanning.
- Avoid nested cards, decorative fantasy styling, provider/debug panels, oversized hero treatments, and dashboard-like metrics that distract from review.
- Empty sections and uncertainty notes should feel like normal draft-review information, not system failure.

## Component Strategy

- Build on the draft campaign-log surface established by US-007.
- Keep campaign-log section review separate from campaign-log editing/revision history in US-013, stale-save handling in US-014, and publication in US-015.
- Keep route/page surfaces as session composition; the draft campaign-log review behavior should remain local to the campaign-log material area.
- Keep implementation-specific component choices and file paths out of this design doc; task breakdown can map this direction onto the current UI foundation.

## Validation Plan

- Component or browser validation that a member sees the draft campaign log as non-official draft content.
- Validation that every accepted MVP section renders in stable order.
- Validation that empty sections remain visible with explicit empty copy.
- Validation that uncertainty/source context is review support and does not expose provider internals.
- Validation that no edit, save-revision, approval, or publish controls are introduced by US-012.
- Validation that draft transcript support remains secondary and available for verification.
- Validation that reviewing sections does not mutate transcript text, draft campaign-log content, latest official record content, or published versions.
- Security validation that non-member direct links and listings do not expose campaign-log content, transcript content, section detail, review affordances, or official-record content.
- Mobile browser validation for no horizontal overflow, readable sections, usable section overview, and no overlapping text.
- Boundary/redaction validation that prompts, raw provider responses, transcript content, campaign-log content, and provider details are not logged or exposed through UI-safe reads.

## Release-Readiness Note

US-012 can be independently planned and later validated with seeded draft campaign logs and fake/local adapters. It does not close the M001 release-readiness gap for real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, or gated real-provider validation.

## Open Questions

- None blocking.
- Non-blocking: task breakdown may decide whether the existing US-007 campaign-log surface already satisfies much of US-012, or whether a lightweight section overview/review framing should be added.
- Non-blocking: exact source-reference presentation may evolve with US-013 editing and later publication/version-history stories.

## Design Review (2026-06-14)

- Verdict: pass.
- Scope fits `US-012`: reviewing generated campaign-log sections, not editing, saving revisions, publication, approvals, comments, or compare/restore workflows.
- Traceability is complete from product direction through the US-012 acceptance criteria: draft campaign-log status is explicit, all accepted MVP sections remain visible, wrong/incomplete output stays draft material for later editing behavior, and denied states protect private campaign material.
- Product-surface direction preserves the campaign log as the primary player-facing artifact while keeping transcript search, correction, and speaker-label mapping as supporting tools.
- The design remains implementation-agnostic and ready for task breakdown.
- Release-readiness gap remains visible: US-012 can be validated with seeded/fake campaign-log drafts, but real Voxtral/Mistral processing readiness remains open for the later MVP release gate.

## Readiness

Ready for task breakdown.
