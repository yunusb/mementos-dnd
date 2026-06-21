# M001 US-022 Design - Campaign Workspace UX Hardening

## Purpose

US-022 turns the user's UI/UX feedback into an explicit product-surface bar: M001 should feel clearly and deliberately DnD-native while staying clean, simple, mobile-readable, and trustworthy for private campaign records.

This design artifact is for journey review, moodboard direction, and wireframe-level guidance. It does not create implementation Tasks.

## Source Direction

- [Product Direction](../../PRODUCT_DIRECTION.md)
- [Design](../../DESIGN.md)
- [M001](../../product/milestones/M001/M001.md)
- [US-022](../../product/milestones/M001/user-stories/US-022-harden-m001-campaign-workspace-ux.md)
- [US-022 Adventurer's Dossier Mockups](MOCKUPS.md)

## External Research Inputs

- [Microsoft HAX Toolkit guidelines](https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/) for AI systems as bounded, correctable assistance.
- [NN/g empty-state guidance](https://www.nngroup.com/articles/empty-state-interface-design/) for explaining no data, loading, error, and next action states.
- [Carbon progress guidance](https://carbondesignsystem.com/components/progress-bar/usage/) for determinate versus indeterminate progress labels and helper text.
- [NN/g mobile navigation patterns](https://www.nngroup.com/articles/mobile-navigation-patterns/) for preserving discoverable navigation while keeping scarce mobile space focused on content.

## Journey Taxonomy

| Journey                             | Covers                                                                                                       | UX outcome                                                                                                           |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Enter the campaign workspace        | Local identity, campaign create/select, member/non-member/unauthenticated access, first session creation     | The user understands where they are, who they are, and what to do next.                                              |
| Capture session inputs              | Upload, upload validation, upload accepted state, vocabulary hints                                           | The user sees a session-ready capture surface with limits, accepted file state, and optional DnD vocabulary support. |
| Observe and recover processing      | Waiting, queued, transcribing, campaign-log generation, failed step, retry, ready for review, abandoned      | The user sees durable work, honest progress, and safe retry without provider jargon.                                 |
| Review and repair transcript        | Transcript search, correction, speaker mapping, no results, saved corrections                                | Transcript stays supporting evidence and remains usable on mobile through progressive disclosure.                    |
| Review and revise campaign log      | Draft sections, edit/save, unsaved state, stale save, source/evidence references                             | Campaign log is the hero artifact and AI is clearly draft assistance.                                                |
| Publish and correct official record | Publish confirmation, latest official version, version history, correction draft, corrected publication      | Publication feels deliberate, stable, and recoverable.                                                               |
| Remove or deny access safely        | Unpublished deletion, active-processing deletion, post-delete unavailable, non-member/unauthenticated denial | Privacy, deletion, and denial states are explicit without leaking private material.                                  |
| Cross-surface readiness             | Visual direction, mobile density, rare state evidence, privacy-safe screenshots                              | The product feels coherent across real flows rather than polished only on happy paths.                               |

## Moodboard Register

Primary direction: `Adventurer's Dossier`.

- The app should feel like an active campaign binder and table record: parchment-toned record sheets, dice status tokens, character-sheet boxes, map-grid traces, field-note rails, wax/seal-like status tokens, ledger rows, archive panels, and chapter/session language should be visible on real workflow screens.
- Neutral document canvas, charcoal ink, subtle stone borders, warm brass/amber draft accents, stable green published accents, restrained red failure accents.
- Campaign-log sections should feel like a durable DnD paper sheet: readable, annotated, versioned, and safe to publish.
- Avoid novelty display type, one-note beige, dark fantasy panels, loose decorative dice, and ornament that competes with reading. Dice, parchment, character-sheet grids, and wax seals are expected when they carry state, hierarchy, or identity.

Theme model:

- Light mode should feel like a prepared campaign dossier: cool neutral canvas, parchment record sheets, ink, map-grid traces, brass review marks, green official seals, and readable white/off-white document panels.
- Dark mode should feel like a night-session archive: deep ink canvas, muted map traces, brass review marks, green official seals, and high-contrast document panels without turning into a smoky fantasy dashboard.
- Both modes must use the same semantic roles so action, review, official, processing, failure, private, and supporting states remain predictable.

Atomic design direction:

- Atoms: theme tokens, icon tokens, status badges, section labels, buttons, inputs, and small field-note markers.
- Molecules: campaign context header, session state summary, processing status panel, empty/denied state panel, upload status, and ledger row.
- Organisms: campaign workspace, session review workspace, review document, publication/history group, and transcript evidence group.
- Product surfaces should compose these organisms consistently; repeated token, status, and surface styling should not remain ad hoc across journeys.

Operational overlay: `Tabletop Operations`.

- Use compact ledgers, timelines, status tokens, count summaries, and explicit next actions for upload, processing, retry, deletion, access, and version history.
- Preserve a quiet SaaS discipline for state-heavy surfaces: labels, helper text, tabular numerals where useful, and no fake progress percentages.

Review overlay: `Arcane Field Notes`.

- Use subtle map-line dividers, source/evidence markers, bookmark-like section anchors, unresolved-question cues, and field-note labels for transcript and draft review.
- Keep uncertainty visible without magical AI language or confidence theater.
- A stronger DnD feel is required when it improves context and hierarchy. The constraint is clarity, not timidity.

## Wireframe-Level Direction

### Campaign Workspace

Desktop:

```text
[App/campaign context] [Member/access state] [Primary action]
[Campaign summary: sessions, draft needs review, published records]
[Session ledger: title, date, duration, state, next action]
[Supporting panel: vocabulary hints, recent official records, privacy/access notes]
```

Mobile:

```text
[Campaign title + member state]
[Primary action: create session or continue review]
[State summary strip]
[Session list as compact ledger]
[Vocabulary/supporting context collapsed below sessions]
```

### Session Upload And Processing

Desktop:

```text
[Session identity + state]
[Upload/control surface or accepted upload summary]
[Processing timeline: upload -> queued -> transcribing -> campaign log -> review]
[Evidence/status side panel: retained audio, transcript, campaign-log draft, retry]
```

Mobile:

```text
[Session title + current step]
[Primary action or disabled reason]
[Upload/accepted state]
[Vertical processing timeline]
[Details disclosure: attempts, retained material, vocabulary]
```

Use determinate progress only for known upload bytes or known chunk work. Use labeled indeterminate states for provider work where the user cannot know exact progress.

### Draft Campaign-Log Review

Desktop:

```text
[Session identity] [Draft/official status] [Save/publish actions]
[Document surface: campaign log sections]
[Evidence panel: transcript search, source snippets, speaker labels, unresolved cues]
[Revision/history/status row]
```

Mobile:

```text
[Session title + draft/official badge]
[Segmented sections: Log | Evidence | History]
[Campaign log single-column document]
[Sticky safe action area for save/publish only when applicable]
```

The document surface should not expose internal revision/reference identifiers to regular members. If identifiers are needed for debugging, they belong in an admin or diagnostic surface.

### Official Record And Correction

Desktop:

```text
[Latest official version summary]
[Published campaign-log snapshot]
[Version history ledger]
[Correction draft action with source-version explanation]
```

Mobile:

```text
[Official version badge + date]
[Published record]
[History collapsed with version count]
[Correction action after context, not before]
```

### Denied, Deleted, And Rare States

```text
[Generic unavailable/denied title]
[Specific non-sensitive reason]
[Allowed next action: sign in, return to campaigns, retry, or none]
[No campaign/session names, transcript text, campaign-log content, raw-audio refs, private URLs, provider payloads, or secrets]
```

## State Matrix

| State family                  | Required treatment                                                                           |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| Empty first run               | Explain that no campaign/session exists yet and expose one clear creation action.            |
| Upload validation             | Keep non-sensitive input context, name the invalid condition, and preserve layout stability. |
| Upload accepted               | Show retained private audio state and the next processing step.                              |
| Processing waiting            | Show durable state, last update when available, and that the user can leave and return.      |
| Failed retryable step         | Name the product step, show retry action, keep failed step visible, avoid provider errors.   |
| Draft ready                   | Lead with campaign-log review, not raw transcript or operational details.                    |
| Unsaved or stale draft        | Make save state and conflict visible before destructive overwrite risk.                      |
| Published                     | Show latest official version and stable history, not editable-draft controls.                |
| Correction draft              | Explain source version and preserve prior official record visibility.                        |
| Deleted or abandoned          | Confirm the unavailable state without surfacing deleted private content.                     |
| Non-member or unauthenticated | Deny access generically and avoid private identifiers.                                       |

## Evidence Plan

- Capture desktop and mobile screenshots or equivalent rendered-screen artifacts for each journey family.
- Capture both light and dark mode evidence for the shared visual foundation before T002 is treated as complete.
- Include at least one mobile long-review artifact showing campaign log first, supporting transcript/evidence behind progressive disclosure, and reachable safe actions.
- Include rare states that previously lacked first-class evidence: waiting, abandoned/deleted unavailable, stale save, retry failed step, and direct-link denial.
- Map evidence to this design artifact and [Design](../../DESIGN.md), not only to Playwright pass/fail output.
- Use sanitized or redacted fixtures. Do not commit or log raw audio, transcript content, campaign-log content, private URLs, prompts, provider payloads, or secrets.
- Final product-surface review must record a verdict. Critical or High findings block US-022 completion.

## Generated Moodboard Prompt

Generated `imagegen` concepts are persisted in [Design](../../DESIGN.md). The `Productized DnD Sheet` concept is the primary implementation-facing reference; the `Adventurer's Dossier` concept sets the stronger tabletop atmosphere; the earlier campaign archivist, polished desktop workspace, and mobile table companion concepts remain supporting references for structure, density, and mobile hierarchy.

The journey-specific mockup set is recorded in [US-022 Adventurer's Dossier Mockups](MOCKUPS.md). Use those mockups for page-level journey work and component-depth follow-up.

The prompt's practical interpretation for US-022:

- Use the DnD signal through parchment record sheets, dice/status tokens, character-sheet grids, campaign archive, map/field-note, wax/seal, and session-ledger cues.
- Keep SaaS clarity for state-heavy flows.
- Make campaign log review feel like the primary work.
- Make mobile first screens answer campaign, session, state, and next action.

## Non-Goals

- Component implementation details.
- Route structure or provider decisions.
- New domain behavior.
- Marketing or public brand surfaces.
- Final pixel-perfect visual specification.

## Readiness

This design direction is ready for `task-breakdown`. Implementation tasks should split by journey family or surface cluster, preserve privacy/access behavior, and require fresh desktop/mobile evidence before completion.
