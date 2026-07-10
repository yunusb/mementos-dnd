# M001 US-022 Design - Campaign Workspace UX Hardening

## Purpose

US-022 makes the M001 workspace clear, DnD-native, mobile-usable, and trustworthy across the real campaign-record journey. `Living Campaign Chronicle` remains the product register and the accepted `Editorial Ledger` composition from [Design](../../DESIGN.md) defines its concrete visual execution.

The decisive change is structural: the session workspace presents one user mode at a time instead of stacking capture, processing, review, publication, history, transcript, deletion, and raw-audio controls into one page.

This artifact defines product-surface behavior and low-fidelity structure. It does not create implementation Tasks or prescribe component imports.

## Source

- [Product Direction](../../PRODUCT_DIRECTION.md)
- [Design](../../DESIGN.md)
- [M001](../../product/milestones/M001/M001.md)
- [US-022](../../product/milestones/M001/user-stories/US-022-harden-m001-campaign-workspace-ux.md)

Earlier generated concepts and [mockups](MOCKUPS.md) are historical exploration only. Their parchment, prop, feature, and exact-layout details are not implementation direction.

## Accepted Editorial Ledger Reference

The accepted reference package is:

- [Campaign archive — desktop and mobile](../../design/assets/mementos-editorial-ledger-archive-2026-07-10.svg)
- [Chronicle — desktop and mobile](../../design/assets/mementos-editorial-ledger-chronicle-2026-07-10.svg)
- [Evidence, History, dark Chronicle, semantic states, and focus](../../design/assets/mementos-editorial-ledger-operations-2026-07-10.svg)
- [Generated synthesis — secondary visual summary](../../design/assets/mementos-editorial-ledger-generated-synthesis-2026-07-10.png)

The SVG boards are canonical for structure, labels, proportion, and responsive intent. The generated PNG communicates the combined visual character but does not override the SVGs or add features.

Across every US-022 surface, the shared signature is a compact running head, one current state, one visually primary action, a narrow index gutter, hairline rules, and whitespace before enclosure. Routine metadata is not pill-shaped; repeated records are not individual cards; icons remain unboxed.

## Actor And Job

The primary actor is an `Invited Table Member` returning before the next game.

They need to understand the current campaign and session, see whether work is still processing or needs attention, review the campaign log as the table's primary record, consult transcript evidence when necessary, and deliberately publish or correct an official version.

## Primary User Flow

Start state: an invited table member enters the authenticated campaign workspace with zero or more sessions. A session may need capture, be processing, need recovery, be ready for review, or have an official record.

Action sequence:

1. Select or create a campaign and see the session ledger.
2. Create or open a session.
3. Use `Overview` to upload the recording, understand processing, or recover a failed step.
4. When draft material is ready, use `Chronicle` to review and revise the campaign log.
5. Use `Evidence` only when transcript search, correction, speaker labels, or source context is needed.
6. Save the draft and deliberately publish an official record.
7. Use `History` to inspect stable official versions or start a correction from the latest official record.

Terminal product state: the member can identify the campaign, session, access role, current material state, selected mode, and next safe action; the latest saved draft or official version is clear on desktop and mobile.

Durable side effects: accepted upload state, durable processing state, saved draft revisions, publication snapshots, correction versions, deletion outcomes, and access denials remain owned by the existing product behavior. US-022 adds durable desktop/mobile product-surface evidence and browser-flow validation.

Substitutions: sanitized seeded states may represent rare failures, conflicts, deletion, and denial in visual evidence. US-021 owns the accepted local Better Auth and real-provider path; US-022 owns the revised product surface and feature-flow evidence.

## Surface Model

### Campaign Archive

The campaign page is a working archive, not a dashboard.

- Campaign identity, membership/access role, and one primary action lead the page.
- A compact session ledger is the main surface.
- Each row exposes session number/title, date or recency, processing/review/official state, and one contextual next action.
- Summary counts support scanning but do not dominate the first viewport.
- Vocabulary hints are supporting campaign context and stay secondary to the ledger.
- Empty first run presents one creation action and explains what the first session will become.
- The campaign list is one continuous ruled ledger. An unboxed monogram and numeric gutter carry identity; statistics remain a compact sentence rather than metric tiles.

### Session Workspace

The session workspace keeps a stable context header and four modes:

- `Overview` — capture, retained-audio summary, processing/retry state, and destructive session controls behind deliberate disclosure.
- `Chronicle` — draft or official campaign log, section navigation, editing, save state, and publish/correction action.
- `Evidence` — transcript search, speaker labels, corrections, source references, and raw-audio metadata where relevant.
- `History` — current official version, older versions, correction origin, and correction start.

The default mode follows state:

| Session state                 | Default mode                 | Primary action                            |
| ----------------------------- | ---------------------------- | ----------------------------------------- |
| No accepted upload            | Overview                     | Choose and upload recording               |
| Waiting or processing         | Overview                     | Check durable status or leave safely      |
| Failed retryable step         | Overview                     | Retry the failed product step             |
| Draft ready, not official     | Chronicle                    | Review or save campaign log               |
| Saved draft ready to publish  | Chronicle                    | Publish latest saved draft                |
| Official record current       | Chronicle                    | Read latest official record               |
| Correction draft active       | Chronicle                    | Review and publish correction             |
| Deleted or unavailable        | Standalone unavailable state | Return to campaign when allowed           |
| Non-member or unauthenticated | Standalone denied state      | Sign in or return without private context |

Mode changes preserve unsaved work or require a clear confirmation before abandoning it. A mode does not render unrelated modes below itself.

The session shell uses one compact running head rather than a band of summary cards. Campaign/session identity, role or material state, selected mode, and the relevant primary action appear once before the selected work begins.

## First-Screen Contract

Within the first mobile viewport and the top region of desktop, the user can determine:

- product and campaign identity;
- current session title or safe generic unavailable context;
- invited-member, non-member, unauthenticated, or local-test identity when relevant;
- current material state: capture, processing, draft, official, conflict, failed, deleted, or unavailable;
- selected mode;
- one primary next action;
- whether it is safe to leave and return when work is asynchronous.
- the beginning of the selected mode's primary work, without scrolling through orientation or summary-card bands.

Do not place three summary cards, long explanatory paragraphs, or repeated status panels before the primary work when a compact context bar can answer the same questions.

## Chronicle Interaction

- The campaign log opens in reading-oriented form. Editing is available without turning every section into a large textarea by default.
- A section index provides direct access to the nine accepted campaign-log sections.
- The Chronicle is one continuous warm folio with a visible `01–09` spine and ruled section divisions; it is not a rounded container holding nine smaller panels.
- On desktop, selecting a section may focus its inline editor while the rest of the record remains readable.
- On mobile, sections use compact summaries and one-at-a-time expansion or equivalent progressive disclosure.
- Save state and conflict state stay next to the save action.
- Publish acts on the latest saved draft, explains that unsaved changes are excluded, and requires deliberate confirmation.
- The latest official record is visually stable and read-only. Correction begins from explicit version context.
- Internal revision IDs and transcript-reference IDs never appear in normal member copy.

## Evidence Interaction

- Transcript is supporting evidence, not a second primary document.
- Search leads the mode, followed by compact timestamped speaker rows.
- Speaker mapping and text correction are task-specific actions, not permanent explanatory cards.
- Source references link a chronicle section to relevant evidence without exposing raw identifiers.
- Full transcript disclosure is explicit on mobile and does not force the entire transcript into the initial page.
- Raw audio appears as private retained-material metadata and availability, not as a public URL or primary browsing surface.
- Evidence results form one cool ruled ledger with timestamps in the index gutter. Speaker correction and transcript correction remain utility actions rather than explanatory cards.

## Overview And Recovery Interaction

- Before upload, show file expectations, limit, privacy posture, and what happens next close to the file control.
- After acceptance, replace the large upload form with a compact retained-audio summary and the next processing step. A new upload action remains secondary.
- Processing uses a compact stepper or state rail with the current step, last meaningful update, durability, and safe next action.
- Failure names the product step and offers retry when available; provider and queue internals remain hidden.
- Deletion is available only in eligible states and is grouped under session controls after the impact is explained. It never sits between status and the campaign log as a routine warning panel.

## History Interaction

- Show the current official version first, with publication date and source draft/correction context in member-safe language.
- Older versions use a compact ledger or disclosure rather than repeated full cards.
- Version, publication, origin, and action align as a flat ruled ledger on desktop and reflow into flat ruled rows on mobile.
- Starting a correction clearly preserves earlier official versions.
- Publication success, correction success, and current history do not expose timestamps in raw machine format.

## Low-Fidelity Wireframes

### Campaign Archive - Desktop

```text
+--------------------------------------------------------------------------+
| Mementos                     Campaign M001 · Invited member      Theme/User |
+--------------------------------------------------------------------------+
| Campaign Record                                     [Create session]      |
| Shared record for 6 sessions · 1 needs review · 1 official               |
+--------------------------------------------------------------------------+
| SESSION LEDGER                                      | CAMPAIGN CONTEXT    |
| 06  Ashes at Dawn       Needs review   2h 14m  [Review] | Vocabulary      |
| 05  The Old Bridge      Official v2    Jun 06  [Open]   | Privacy/access  |
| 04  Chapel Warning      Processing     18m ago [Status] |                 |
+--------------------------------------------------------------------------+
```

### Session Chronicle - Desktop

```text
+--------------------------------------------------------------------------+
| Campaign M001 / Session 6 · Ashes at Dawn     Draft · Saved   [Publish]   |
| Overview | Chronicle | Evidence | History                                |
+------------------------------------------------+-------------------------+
| CHRONICLE                                      | EVIDENCE CONTEXT        |
| Recap · Events · NPCs · Locations · Quests ... | Search transcript       |
|                                                | 18:42  Speaker 1 ...     |
| Recap                                          | 21:03  Speaker 2 ...     |
| The party crossed the old bridge... [Edit]     | [Open Evidence]         |
|                                                |                         |
| Key events                                     | Draft note              |
| • Old bridge crossing ...             [Edit]   | 2 unresolved references |
+------------------------------------------------+-------------------------+
| Saved 2m ago                                        [Save draft] [Publish]|
+--------------------------------------------------------------------------+
```

### Session Overview - Mobile

```text
+--------------------------------+
| Mementos                 User  |
| Campaign M001 / Session 6      |
| Ashes at Dawn · Processing     |
| Overview Chronicle Evidence History |
+--------------------------------+
| Transcribing                   |
| Audio is retained privately.  |
| Safe to leave and return.      |
| Upload ✓  Transcribe ●  Log ○  |
| [Check status]                 |
+--------------------------------+
| Retained audio        Details |
| Session controls      Closed  |
+--------------------------------+
```

### Session Chronicle - Mobile

```text
+--------------------------------+
| Campaign M001 / Session 6      |
| Ashes at Dawn · Draft · Saved  |
| Overview [Chronicle] Evidence History |
+--------------------------------+
| Recap                          |
| The party crossed...   [Edit] |
| Key events (3)         [Open] |
| NPCs encountered (1)   [Open] |
| Locations visited (2)  [Open] |
| ...                            |
+--------------------------------+
| Saved 2m ago     [Save] [Publish] |
+--------------------------------+
```

## State Matrix

| State                      | User sees                                         | User can do                               | Intentionally hidden                      | Evidence expectation              |
| -------------------------- | ------------------------------------------------- | ----------------------------------------- | ----------------------------------------- | --------------------------------- |
| Empty first run            | Campaign orientation and one creation action      | Create campaign/session                   | Internal setup language                   | Desktop and mobile                |
| Upload validation          | Specific invalid condition beside preserved input | Fix selection and retry                   | Storage/provider detail                   | Mobile plus focused validation    |
| Upload accepted            | Private retained-material summary and next step   | Check status or leave                     | Multipart/storage internals               | Desktop and mobile terminal state |
| Waiting/processing         | Current product step, durability, last update     | Leave, return, refresh when useful        | Fake percentages and provider names       | Mobile state sequence             |
| Failed retryable           | Failed product step and retry action              | Retry safely                              | Raw provider error                        | Mobile terminal retry state       |
| Retry unavailable          | Clear unavailable reason and safe alternative     | Return or keep existing material          | Queue/internal identifiers                | Mobile                            |
| Draft ready                | Chronicle first, draft status, save state         | Review, edit, save, publish when eligible | Raw transcript by default                 | Desktop and mobile                |
| Unsaved/stale              | Persistent action-adjacent warning                | Save, load latest, discard deliberately   | Silent overwrite                          | Mobile interaction evidence       |
| Published                  | Latest official record and stable state           | Read, inspect history, start correction   | Draft-only controls                       | Desktop and mobile                |
| Correction draft           | Source official version and draft status          | Review/save/publish correction            | Mutable older versions                    | Mobile                            |
| Deleted/unavailable        | Generic unavailable explanation                   | Return when allowed                       | Campaign/session/private content          | Mobile direct-link evidence       |
| Non-member/unauthenticated | Generic access explanation                        | Sign in or return                         | All private campaign identity and content | Mobile direct-link evidence       |

## Responsive Notes

- Mobile shows one session mode at a time. The old all-in-one vertical stack is not an acceptable mobile fallback.
- Mode navigation remains reachable near the stable session context; it may become horizontally scrollable only if every label remains discoverable.
- Save/publish actions may use a sticky safe-action area while edits exist, without covering content or browser controls.
- Chronicle sections collapse to readable summaries rather than nine full-size editors.
- Transcript, history, vocabulary, raw-audio detail, and destructive controls use explicit progressive disclosure.
- Desktop uses width for related context, not for unrelated cards or permanent empty columns.

## Accessibility Notes

- Use semantic headings, navigation labels, forms, lists, and disclosure state.
- Mode navigation exposes selected state and works by keyboard.
- Focus moves predictably when a mode or chronicle section opens.
- Sticky actions do not obscure focused controls or validation messages.
- Status never relies on color alone.
- All theme/state combinations maintain readable text and control contrast; warning surfaces are checked in dark mode specifically.
- Motion respects reduced-motion preferences.

## Visual Notes

- Follow the `Living Campaign Chronicle — Editorial Ledger` direction and accepted references in [Design](../../DESIGN.md).
- Remove the persistent `Adventurer's Dossier` subtitle and global graph-paper canvas.
- Use tabletop identity through campaign/session hierarchy, Newsreader/Public Sans role separation, the numbered record spine, ruled ledger rhythm, unboxed monograms, and semantic ink/moss/brass/oxblood/slate roles.
- Keep controls, upload, processing, errors, and access states plainly digital.
- Do not use parchment, leather, binder, dice, map, wax-seal decoration, or generated concept layouts as a substitute for this information architecture.
- Do not use nested cards, routine status pills, rounded-square icon tiles, repeated state summaries, or browser-default typography as a substitute for authored composition.

## Validation Plan

- Capture sanitized desktop and mobile rendered evidence for campaign archive, Overview, Chronicle, Evidence, and History.
- Capture light and dark evidence for shared chrome, the chronicle, processing, warning/failure, official state, and denied state.
- Prove mobile mode separation: the initial Chronicle screen must not contain the full transcript, history, upload form, raw-audio panel, and destructive controls below it.
- Prove terminal user states for accepted upload, retry, saved draft, stale conflict resolution, publication/correction, deletion/unavailable, non-member denial, and unauthenticated denial.
- Review rendered evidence against [Design](../../DESIGN.md) and this artifact; no unresolved Critical or High finding may pass US-022.
- Run a contrast-focused inspection of warning, muted, disabled, processing, failure, and official surfaces in both themes.
- Store durable artifacts under `docs/work/M001-US-022/evidence/` and keep all content sanitized or redacted.

## Open Questions

- Accepted for this pass: campaign identity uses an unboxed initials monogram; a later safe emblem set may replace it without changing layout.
- Accepted for this pass: desktop Chronicle may show a narrow contextual Evidence rail only when evidence directly supports the current record; Evidence remains a full mode.
- Accepted for this pass: the mobile safe-action area uses explicit text labels and a compact save-state summary.

None of these decisions changes product scope or blocks task breakdown.

## Readiness

The information architecture, state model, responsive behavior, and Editorial Ledger visual references are accepted and ready for task breakdown. T006B remains the behavior and information-architecture regression baseline; a replacement implementation Task must own visual conformance before T007 final evidence resumes. Follow [State](../../STATE.md) for the current lifecycle pointer.
