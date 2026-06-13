# US-009 Design

## Source

- User Story: [US-009 - Search the Draft Transcript](../../product/milestones/M001/user-stories/US-009-search-the-draft-transcript.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Related story design: [US-006 Design](../M001-US-006/DESIGN.md), [US-007 Design](../M001-US-007/DESIGN.md), [US-008A Design](../M001-US-008A/DESIGN.md)
- Related decisions: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Actor And Job

`Invited Table Member` wants to search the draft transcript so they can recover details from a long session without rereading hours of generated text.

Transcript search should feel like a focused support tool inside the session workspace. It helps a member find evidence, exact wording, names, or moments in the draft transcript, while the draft campaign log remains the primary player-facing memory artifact when it exists.

## Surfaces

- Session workspace: existing session context, processing/material state, draft campaign log, draft transcript, raw audio, and official record hierarchy.
- Draft transcript search surface: query input, submitted query state, match count, no-match state, and clear/reset affordance.
- Draft transcript reading surface: ordered segments with matching text visibly marked and reachable.
- Search results navigation: lightweight movement between matching transcript segments or a compact result list that anchors back to matching segments.
- Unavailable/denied state: unchanged access posture; transcript text, speaker labels, match counts, query results, and processing details must not leak to non-members or unauthenticated users.

## First-Screen Contract

When a member opens a session with a draft transcript, the first screen should answer:

- which campaign session is open;
- that the campaign log remains the primary memory artifact when present;
- that the transcript is draft supporting material for search and detail recovery;
- whether transcript search is available now;
- where to enter a search term;
- whether a current search has matches, no matches, or has not been submitted;
- how to move from a match summary to the matching transcript segment.

Search should not take over the session workspace. It should live with the draft transcript, preserve the campaign-log-first hierarchy established by US-007 and US-008A, and avoid implying that search results are official facts.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
|---|---|---|---|---|
| Draft transcript exists, no query | Draft transcript section with a search input and readable segments. | Enter a search term; read transcript normally. | Match counts, highlighted matches, empty-result warnings. | Search affordance is visible without changing transcript hierarchy. |
| Query has matches | Match count and matched transcript segments are highlighted or listed with navigation to each match. | Move between matches; inspect surrounding segment context; clear or change query. | Campaign-log search claims, provider internals, hidden transcript snippets outside member access. | Matching transcript segments are shown or navigable. |
| Query has multiple matches | Result position or count makes it clear there is more than one match. | Navigate next/previous or choose a result from the compact list. | Dense global search UI, advanced filters, unrelated material results. | Multiple matches are reachable without horizontal overflow. |
| Query has no matches | Specific no-match state tied to the searched term. | Change or clear the query; continue reading transcript. | Blank transcript area that looks broken; suggestions that content was deleted. | Absence of matching content is visible. |
| Query is blank or only whitespace | Inline validation or disabled submit explains that a term is needed. | Type a usable term. | A misleading zero-match result. | Blank search does not run as a meaningful search. |
| Transcript produced with named speakers | Matches appear in segments with speaker names. | Search text and inspect speaker context. | Speaker confidence internals. | Speaker labels remain readable with highlights. |
| Transcript produced with placeholder or unavailable labels | Matches still work with placeholder labels or unlabeled segments. | Search text without needing speaker mapping first. | Error language that treats missing speaker labels as search failure. | Search is independent of speaker-label quality. |
| Transcript exists while campaign log is generating | Transcript search is available as supporting material while campaign-log generation continues. | Search transcript while waiting. | Claims that the campaign log is ready or official. | Search can coexist with active campaign-log processing. |
| No draft transcript yet | Transcript area explains that transcript search is unavailable until a draft transcript exists. | Inspect processing/upload state if available. | Disabled search controls that imply hidden transcript content. | Missing transcript state is explicit. |
| Transcription failed | Failed transcription state remains primary for transcript availability. | Retry through the existing retry flow when available. | Search input, transcript snippets, provider error details. | Failed transcription does not expose search or transcript content. |
| Draft campaign log exists | Campaign log remains visually primary; transcript search appears in the supporting transcript section. | Read campaign log first or search transcript for supporting details. | UI that promotes transcript search above the campaign log. | Campaign-log-first hierarchy is preserved. |
| Latest official record exists | Official record remains separate and stable; transcript search searches the draft transcript, not official history. | Search draft transcript for support. | Claims that search changes or validates official versions. | Official and draft language do not conflict. |
| Loading | Existing route loading pattern with session context where possible. | Wait. | Speculative result counts or search matches. | Loading state remains accessible. |
| Non-member / unauthenticated | Existing unavailable state. | Navigate away or use a permitted account. | Transcript text, speaker labels, search controls, query results, match counts, processing details. | Denied paths leak no transcript/search detail. |
| Mobile viewport | Search input, result status, and transcript segments stack in one column. | Search, clear, navigate matches, and read segment context without horizontal scrolling. | Fixed-width result tables or side panels that require panning. | Mobile browser check for no overlap and reachable controls. |

## Low-Fidelity Wireframes

Session workspace with draft campaign log and searchable transcript:

```text
[Campaign session]                         [Campaign]
Session 1
Raw audio, processing, draft materials, and official record.

[Processing status]
Ready for Review
Draft transcript and draft campaign log are available.

[Draft campaign log]  [Draft, not official]
Generated from the draft transcript. Review before publication.
...

[Draft transcript]
Draft supporting material
Search this transcript to recover exact session details.

[ Search transcript...                    ][Search]

Speaker 1          We reached the old bridge before dawn.
Clara              I checked the runes on the pillar.
Speaker 2          The ravens circled above the road.
```

Search with matches:

```text
[Draft transcript]
Draft supporting material

[ old bridge                            ][Search] [Clear]
2 matches
[Previous]  Match 1 of 2  [Next]

Speaker 1          We reached the [old bridge] before dawn.
Clara              The map says the [old bridge] crosses the ravine.
Speaker 2          The ravens circled above the road.
```

Search with no matches:

```text
[Draft transcript]
Draft supporting material

[ silver key                            ][Search] [Clear]
No matches for "silver key".
Try another term or keep reading the transcript.

Speaker 1          We reached the old bridge before dawn.
Clara              I checked the runes on the pillar.
```

Mobile search:

```text
Session 1

[Draft campaign log]
Draft, not official
...

[Draft transcript]
Search transcript
[old bridge                 ]
[Search] [Clear]
2 matches
Match 1 of 2

Speaker 1
We reached the [old bridge] before dawn.

Clara
The map says the [old bridge] crosses the ravine.
```

## Interaction Notes

- Search is scoped to the draft transcript for the current session.
- Use plain search behavior: a term entered by the member finds matching transcript text. Advanced filters, fuzzy search options, speaker-only filters, campaign-wide search, official-record search, and raw-audio search are out of scope.
- A submitted query should produce one of three clear states: not searched, matches found, or no matches found.
- The result state should preserve enough surrounding segment context for the member to understand why the match matters.
- Matching text may be highlighted inside transcript segments when this can be done accessibly; otherwise a compact result list should navigate to matching segments.
- Clearing search should return the transcript to normal reading without losing the member's place more than necessary.
- Search should not mutate transcript text, speaker labels, campaign-log content, published records, processing state, or raw audio.
- Do not add transcript editing, speaker mapping, campaign-log editing, saved revisions, stale-save handling, publication, deletion, provider diagnostics, or admin/cost controls.
- Avoid presenting no-match results as a system error. The content exists; the term was not found.

## Responsive Notes

- On mobile, keep the search input, result status, and first matching segment close together.
- Result navigation should wrap cleanly and remain reachable with touch targets.
- Transcript segments should remain a single column; do not introduce fixed-width result tables.
- Long queries, long speaker names, and long matched terms must wrap without covering transcript text.
- The campaign log should still appear before the transcript when it exists, but transcript search must be easy to find once the user reaches the supporting transcript section.
- Avoid sticky search behavior unless it can avoid covering headings, transcript content, browser UI, or action feedback on small screens.

## Accessibility Notes

- The search input needs a visible label or equivalent accessible name that scopes it to the draft transcript.
- Result count and no-match messages should be announced as status text after search.
- Highlighted matches must not rely on color alone; use text context and result position/count.
- Previous/next controls need specific accessible names, such as `Previous transcript match` and `Next transcript match`.
- Keyboard users should be able to enter a query, submit search, clear search, move between matches, and continue reading transcript segments.
- Focus should move predictably after search: either to the result status or the first matching segment.
- Denied states must not include transcript snippets, speaker names, query echoes from private content, match counts, or processing details.

## Visual Notes

- Follow [Design](../../DESIGN.md): quiet workspace, document-first hierarchy, useful density, and restrained state accents.
- Treat search as a compact tool within the draft transcript section, not a new hero surface or global command center.
- Preserve campaign-log primacy when the draft campaign log exists.
- Match highlights should aid scanning without turning the transcript into a high-contrast warning surface.
- No-match and validation states should be explicit but calm.
- Avoid nested cards, decorative empty-state art, oversized search panels, provider/debug panels, and result grids that compete with long-form reading.

## Component Strategy

- Extend the draft transcript surface established by US-006.
- Keep transcript search behavior separate from upload, processing status, raw audio, campaign-log review, transcript correction, and speaker mapping.
- The session workspace remains the containing product surface; search is local to the transcript support area.
- Keep implementation-specific component choices and file paths out of this design doc; task breakdown can map this direction onto the current UI foundation.

## Validation Plan

- Component or browser validation that a member can see a draft transcript as supporting material and search it.
- Validation that a query with matches shows or navigates to matching transcript segments.
- Validation that multiple matches can be reached and the match count/position is clear.
- Validation that a query with no matches shows an explicit absence state.
- Validation that blank or whitespace-only search is handled without producing a misleading result.
- Validation that search works for named-speaker, placeholder-speaker, and no-reliable-label transcript states when those fixtures are available.
- Validation that transcript search can coexist with a draft campaign log while preserving campaign-log primacy.
- Validation that transcript search can coexist with campaign-log generation in progress when a transcript already exists.
- Security validation that non-member direct links and listings do not expose transcript text, speaker labels, search controls, match counts, query results, or processing details.
- Mobile browser validation for no horizontal overflow, readable highlights/results, reachable controls, and no overlap with long transcript content.
- Boundary/redaction validation that transcript content and searched terms are not written to operational logs unless explicitly redacted by a later accepted decision.

## Open Questions

- None blocking.
- Non-blocking: exact match behavior, such as case sensitivity, accents/diacritics, punctuation, and phrase matching, may be decided during task breakdown or implementation as long as plain term search remains predictable and testable.
- Non-blocking: result navigation may be implemented as previous/next controls, a compact result list, or both, as long as matching transcript segments are shown or navigable.

## Design Review (2026-06-13)

- Verdict: pass.
- Scope fits `US-009`: transcript-local search for detail recovery, not transcript editing, speaker mapping, campaign-wide search, official-record search, raw-audio search, saved revisions, publication, deletion, provider diagnostics, or admin controls.
- Traceability is complete from product direction through the US-009 acceptance criteria: invited members can see the draft transcript as supporting material, search terms with matches are shown or navigable, and no-match searches produce an explicit absence state.
- The design preserves privacy and product hierarchy: denied states leak no transcript/search detail, search stays inside the draft transcript support area, and the draft campaign log remains primary when present.
- Mobile, accessibility, blank-query, multiple-match, and no-match validation expectations are explicit enough for task breakdown.

## Readiness

Ready for task breakdown.
