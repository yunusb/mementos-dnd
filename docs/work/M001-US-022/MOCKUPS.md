# M001 US-022 Mockups - Adventurer's Dossier

## Purpose

This artifact maps the current M001 user journeys and app features to a coherent visual mockup set. It uses the preferred `Adventurer's Dossier` concept as the visual reference for deeper UI work.

The mockups are product-surface direction, not implementation scope. They do not create new features, routes, providers, data models, or component imports.

## Source Inputs

- [Product Direction](../../PRODUCT_DIRECTION.md)
- [Design](../../DESIGN.md)
- [US-022](../../product/milestones/M001/user-stories/US-022-harden-m001-campaign-workspace-ux.md)
- [US-022 Design](DESIGN.md)
- Preferred visual reference: [Adventurer's Dossier](../../design/assets/mementos-concept-adventurers-dossier-2026-06-21.png)

## Journey And Feature Map

| Journey | Current M001 features | Mockup target |
| --- | --- | --- |
| Campaign workspace entry | identity/auth orientation, campaign list, empty first run, create/select campaign, member/private context | campaign archive shell, campaign ledger, first-run and member context |
| Capture session inputs | create session, upload recording, upload validation, accepted upload, retained private audio, vocabulary hints | upload-ready and accepted capture states with vocabulary as supporting context |
| Observe and recover processing | durable processing status, transcribing, campaign-log generation, failed retryable step, retry unavailable/deleted/unavailable states | processing ledger, safe retry, private retained materials, no provider jargon |
| Review transcript evidence | transcript search, speaker labels, corrections/mapping, folded or expanded evidence | transcript evidence as a supporting panel and mobile Evidence tab |
| Review and revise campaign log | draft campaign log sections, save, unsaved state, stale/conflict state, source/evidence references | campaign log as the central parchment record sheet |
| Publish and correct official record | publish confirmation, official record, version history, correction draft, corrected publication | deliberate official-record workflow and stable history ledger |
| Delete or deny access safely | unpublished deletion, active-processing deletion, deleted/unavailable, non-member and unauthenticated denial | privacy-safe deletion and denied states with no private content leakage |
| Cross-surface component vocabulary | app shell, status badges, d20 tokens, wax seals, tabs, forms, alerts, loading states | reusable Adventurer's Dossier visual vocabulary for implementation |

## Mockup Set

### Journey Flow

![Journey flow mockup](mockups/mementos-mockup-journey-flow-2026-06-21.png)

Use for end-to-end flow coherence: campaign archive, create session, upload recording, processing/retry, draft review, official record, and private access denial.

### Campaign Entry And Capture

![Campaign entry and capture mockup](mockups/mementos-mockup-campaign-capture-2026-06-21.png)

Use for the campaign overview, session ledger, new-session/capture area, upload accepted state, vocabulary hints, and mobile capture hierarchy.

### Processing And Recovery

![Processing and recovery mockup](mockups/mementos-mockup-processing-recovery-2026-06-21.png)

Use for durable processing state, retryable transcription failure, pending campaign-log generation, private retained audio, transcript availability, and deleted/unavailable treatment.

### Session Review

![Session review mockup](mockups/mementos-mockup-session-review-2026-06-21.png)

Use for the primary review workspace. Campaign log stays central; transcript evidence supports review. Mobile uses Log, Evidence, and History progression.

### Publication, Correction, And Privacy

![Publication and privacy mockup](mockups/mementos-mockup-publication-privacy-2026-06-21.png)

Use for official record presentation, publish confirmation, correction draft start, version history, deletion confirmation, access denial, and session unavailable states.

### Component Vocabulary

![Component vocabulary mockup](mockups/mementos-mockup-component-vocabulary-2026-06-21.png)

Use for deeper component-level work: app header, campaign context header, parchment record sheet, session ledger row, transcript evidence row, upload dropzone, processing timeline, status badges, dice tokens, wax seals, alerts, denied states, loading states, and mobile Log/Evidence/History tabs.

## Interpretation Rules

- Treat the mockups as direction for hierarchy, visual language, density, and state treatment.
- Do not treat image text, exact layouts, icons, counts, copy, or decorative details as canonical.
- Current product docs and accepted M001 scope override mockup text when they conflict.
- Keep `Adventurer's Dossier` materiality strong: parchment records, dice/status tokens, wax seals, character-sheet grids, binder tabs, and map-line dividers.
- Keep M001 scope tight: no public sharing, invitation management, maps pages, NPC management, inventory, rules, exports, player handouts, live recording, or public links.
- Do not expose raw audio URLs, private transcript/campaign-log content, provider names, queue internals, prompts, secrets, internal IDs, or private URLs.
- Do not copy official Dungeons & Dragons trade dress, logos, ampersands, setting/module names, monsters, Etsy sheets, Homebrewery templates, or official sourcebook layouts.

## Component Depth Plan

After page-level visual agreement, go deeper in this order:

1. App shell and campaign context header.
2. Parchment record sheet and campaign-log section rhythm.
3. Session ledger row and d20/status token system.
4. Processing timeline and retry/failure panels.
5. Transcript evidence row, search, speaker mapping, and mobile Evidence tab.
6. Publication/history/correction panels.
7. Denied, deleted, empty, loading, validation, stale/conflict, and unavailable states.

## Rejected Drift

Earlier generated variants introduced out-of-scope ideas such as live recording, request access, sharing, exports, handouts, maps, NPC/location/item management, notes, and timeline surfaces. Those variants were not selected as final mockups. The selected set above is the reference set for current M001.
