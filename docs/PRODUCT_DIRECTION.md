# Product Direction

## Purpose

This document is the stable product-facing direction for Mementos DnD. It consolidates accepted product strategy, domain posture, and experience direction without repeating detailed discovery history.

Use this before architecture direction, milestone planning, story design, task breakdown, implementation, and product-surface review.

Detailed discovery history remains in:

- [M001 discovery checkpoint](product/milestones/M001/discovery/CHECKPOINT.md)
- [M001 product/domain decisions](product/milestones/M001/discovery/DECISIONS.md)
- [Context map](CONTEXT_MAP.md)
- [Context docs](contexts/)

## Product Thesis

Mementos DnD is a shared campaign memory workspace.

It helps a DnD table turn long session recordings into reviewed, searchable, versioned session records before the next game. The product should make the table's memory feel organized, recoverable, and shared without turning private campaign material into a generic file manager or decorative fantasy app.

## Actors And Jobs

- `Invited Table Member`: accesses raw audio, drafts, and published records for a campaign they belong to.
- `DM / Session Owner`: often uploads recordings and reviews generated output, but does not exclusively control publication in M001.
- `Player`: catches up, searches details, edits drafts, and can publish official versions.
- `Admin / Operator`: keeps cost-bearing processing available and safe through allowance visibility, deployment-wide spend controls, and audited overrides without reading private campaign content.
- `Transcription System`: converts retained raw audio into a draft transcript.
- `Summary System`: converts transcript and vocabulary context into a structured campaign log.

## Product Scope

M001 turns one long DnD session recording into shared session material for invited table members:

- long session audio upload;
- asynchronous processing with durable status;
- draft transcript generation with best-effort speaker labels;
- draft structured campaign log generation;
- campaign-level vocabulary hints;
- sequential shared editing with version history;
- publication of stable official session record versions;
- deletion of unpublished mistaken uploads and active unpublished drafts;
- French-first sessions with English DnD terms supported through vocabulary hints.

## Primary Product Artifacts

The campaign log is the primary player-facing artifact.

The transcript is supporting material for search, correction, evidence, and regeneration. Raw audio is retained private material, not a primary browsing surface. Vocabulary hints are input context that improves processing, not a campaign knowledge base.

M001 campaign logs use these accepted sections:

- Recap
- Key events
- NPCs encountered
- Locations visited
- Quest updates
- Loot / rewards
- Character moments
- Unresolved questions
- Next-session hooks

## Product Modes

### Capture

The table preserves one played session by uploading raw audio and optional vocabulary hints. Capture surfaces should show campaign/session context, access state, accepted file expectations, processing-allowance availability, draft state, and what happens after upload. A known allowance denial should stop the transfer before bytes are sent.

### Process

The system turns retained raw audio into draft transcript and draft campaign log material. Processing should feel durable and observable, not magical. Users should see waiting, allowance unavailable, transcribing, campaign-log generation, failed, ready-for-review, deleted, and abandoned states in product language rather than provider internals.

### Review

Invited table members inspect draft transcript and campaign log material, correct mistakes, and prepare a shared record. Generated content is draft, not truth. Speaker labels are best-effort until reviewed.

### Publish

An invited table member publishes a stable official session record version. Publication should feel deliberate and safe: users should understand what becomes official, what remains supporting material, and that previous versions remain stable.

## Experience Principles

- Start from the table's record. Campaign, session, material state, and official/draft status should be easier to understand than system mechanics.
- Make collaboration visible but calm. Ownership, saved state, publication state, and conflicts should be legible without making the surface feel like live chat.
- Treat access and privacy as part of the experience. Denied, hidden, retained, deleted, and unauthenticated states should be explicit without leaking private campaign material.
- Keep AI in a supporting role. Generated material should be framed as draft work for review, not as product authority.
- Prefer durable memory over momentary automation. Processing progress, saved drafts, official versions, and revision history should feel persistent and recoverable.
- Use tabletop flavor with restraint. The product should read unmistakably as a DnD campaign-memory workspace through domain language, table-memory semantics, and small tabletop cues; novelty fantasy styling must not compete with reading, reviewing, or publishing.
- Design for returning before the next game. The app should make it obvious what changed, what needs attention, and what record the table can rely on.

## Language And Localization Direction

M002 supports the complete app-owned interface in French and English while keeping interface locale separate from campaign-content language.

- On first use, choose a supported browser language when available and otherwise fall back to French. A visible language control lets the person choose French or English and keeps that choice across reloads and later visits.
- Localize app-owned navigation, actions, forms, validation, access states, processing states, allowance/operator surfaces, confirmations, accessible names, document metadata, dates, times, durations, and numbers.
- Do not translate or mutate user-authored campaign/session names, vocabulary hints, raw-audio metadata, transcript text, generated campaign-log content, saved drafts, publication snapshots, provider payloads, or audit identifiers when the interface locale changes.
- The session or material language remains a content/processing fact. It must not silently select or be overwritten by the interface locale.
- Changing language preserves the current campaign/session context and must not silently discard unsaved review or correction work. If a safe in-place change is unavailable, explain the reload consequence and require deliberate confirmation.
- Private campaign links and authenticated workflow locations remain stable across language changes; a person should not need to edit or reinterpret a campaign URL to switch language.
- Missing or invalid translations must fail validation before release rather than exposing message keys, empty labels, or mixed-language operational states.

M002 does not include automated translation of campaign material, translator collaboration/TMS workflows, locale-specific provider prompts, right-to-left language support, or locales beyond French and English. The locale architecture should allow later additions without changing domain records or campaign access rules.

## Processing Allowance Direction

Cost-bearing processing uses a rolling allowance rather than a lifetime upload quota.

- Each authenticated user has one rolling 30-day processed-audio allowance across all campaigns. Creating another campaign does not create another allowance.
- Upload attempts and accepted raw-audio retention do not consume the allowance by themselves. Audio-bearing processing attempts consume processed-audio minutes, including paid failed attempts and paid retries; every cost-bearing processing attempt still contributes to the deployment monetary ceiling.
- The system should reserve expected allowance immediately before cost-bearing processing begins and reconcile the reservation with recorded usage after each attempt.
- A separate deployment-wide monetary ceiling protects the operator independently of the user allowance. Reaching either control pauses new cost-bearing processing without making existing campaign records unavailable.
- Request throttling is a distinct anti-abuse control. It may slow repeated upload or processing commands, but it must not become another permanent content quota.
- The experience should check likely allowance before transferring a recording, then make an authoritative decision after trusted media validation and before cost-bearing processing. A post-validation denial must clean temporary multipart data rather than leave orphaned storage.
- Members should see remaining processing time, the rolling renewal timing, and a clear next action. They should not need to understand provider pricing, model names, or internal cost calculations.
- Admin/operator overrides are explicit and auditable. An override may allow one attempt beyond the user's rolling allowance, but it cannot bypass the hard deployment monetary ceiling. Overrides do not grant access to private campaign materials or weaken campaign membership checks.
- Exact allowance quantities, deployment monetary ceilings, reservation tolerances, and request-throttling thresholds are operational policy values. They must be bounded and visible to operators without becoming hard-coded lifetime product limits.

## Information Architecture Direction

The product should progressively move from table memory to session detail:

1. Campaign identity and membership/access context.
2. Session list with status, recency, and review/publication cues.
3. Session workspace containing raw audio state, processing state, transcript, campaign log, vocabulary context, and latest official record.
4. Review and editing surfaces focused on draft material.
5. Publication and version history surfaces focused on stable records.
6. Admin/cost visibility only where the actor needs it.

Campaign and session context should remain visible enough that users do not need to infer where they are from the URL or browser tab.

## State And Privacy Direction

Every meaningful app surface should answer:

- Which campaign or session am I viewing?
- Am I an invited table member, admin, non-member, or unauthenticated/local test user?
- What is the current state of the session or material?
- What is the primary action available now?
- Why is anything empty, denied, unavailable, loading, failed, or disabled?
- What should I do next?

Access states are first-class product states. A non-member, unauthenticated user, invited table member, and admin may see different affordances, but no state should look broken by default.

Failure states should name the failed product step, not provider internals. Examples: transcription failed, campaign-log generation failed, upload validation failed, stale save rejected.

## Responsive And Accessibility Direction

Mobile is a primary validation target, not a compressed desktop fallback.

- The first screen should carry useful campaign/session context on mobile.
- Primary actions should remain reachable without awkward scrolling.
- Long campaign-log content should read comfortably in a single column.
- Transcript and revision-heavy views should favor progressive disclosure on small screens.
- Navigation and state summaries should not overlap browser UI, system overlays, or each other.
- Use semantic structure, keyboard navigation, visible focus, labeled forms, specific errors, and status text that does not rely on color alone.

## Content Tone

The product should speak plainly and specifically.

Prefer:

- "No sessions visible to you" when access matters.
- "Choose a local test persona" in local development when identity affects the page.
- "Processing has not produced a campaign log yet" when system state is known.
- "Latest official version" for published records.
- "Draft campaign log" for editable generated material.

Avoid generic "Something went wrong" copy, marketing claims inside authenticated workflow surfaces, lore-heavy operational copy, and treating AI output as canonical before review or publication.

## Visual Design Context

Concrete visual-system direction lives in [Design](DESIGN.md).

Story-specific UI direction lives in `docs/work/<milestone-story>/DESIGN.md`.

## Non-Goals

- Generic campaign management, character sheets, spells, items, or rules management.
- Full campaign glossary management.
- Session-specific vocabulary hints.
- Real-time collaborative editing and live cursors.
- Voice samples for speaker identification.
- Public sharing.
- Private DM notes and spoiler controls.
- Fine-grained permissions.
- Partial live transcript/results during processing.
- Full user-visible processing cancellation outside active-draft deletion.
- Deletion controls for published session records.
- Billing plans, payments, and user-purchased processing allowances.

## Readiness

This product direction is stable enough to guide M001 architecture, milestone planning, task breakdown, and story design. It should be revisited when discovery changes the target actor, core workflow, privacy model, primary artifact, collaboration model, or publication behavior.
