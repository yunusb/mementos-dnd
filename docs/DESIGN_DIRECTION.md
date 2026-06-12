# Design Direction

## Purpose

This living document defines the product-level design direction for Mementos DnD. It guides story design, task planning, implementation review, and future product-surface decisions.

It is intentionally implementation-agnostic. It does not choose component libraries, frontend frameworks, route structure, providers, storage, authentication, or persistence. Tailwind CSS may be considered only as a compatibility constraint for styling tokens; the direction below describes the product experience.

## Product Experience Thesis

Mementos DnD is a shared campaign memory workspace.

The product helps a table turn long session recordings into reviewed, searchable, versioned session records before the next game. It should feel calm, legible, trustworthy, and collaborative. It should respect the emotional weight of a long-running campaign without becoming decorative fantasy software.

The primary feeling should be: "the table's memory is organized here, and I know what needs attention."

## Experience Identity

The UI should express Mementos DnD as the table's shared memory keeper.

Given the accepted product direction, the experience should stay focused on helping invited table members preserve what happened, review generated material together, and publish a stable session record the table can trust later.

The app should make the act of remembering feel shared rather than clerical. It should lower the burden on the DM or session owner without hiding that generated material needs table review before it becomes official.

Identity cues should come from product behavior first:

- campaign and session continuity;
- clear membership and access context;
- durable processing and review state;
- careful treatment of drafts, official records, and version history;
- French-first tabletop language with English DnD terms supported where the table needs them;
- restrained tabletop atmosphere that helps orientation without turning the workspace into a fantasy prop.

## Experience Posture

Mementos should sit between a document workspace and a campaign archive:

- more purposeful than a generic file manager;
- warmer than an admin dashboard;
- calmer than a fantasy-themed app;
- denser and more useful than a marketing landing page;
- trustworthy enough for private table material;
- clear enough that any invited table member can contribute, not only the DM.

The product should reveal tabletop flavor through language, pacing, and subtle material cues. It should not rely on parchment, medieval ornament, novelty typography, heavy illustration, or game-like decoration to feel related to DnD.

## Design Principles

- Start from the table's record. Campaign, session, material state, and official/draft status should be easier to understand than the underlying system mechanics.
- Make collaboration visible but calm. Any invited table member can contribute, so ownership, saved state, publication state, and conflicts should be legible without making the surface feel like a live-chat tool.
- Treat access and privacy as part of the experience. Denied, hidden, retained, deleted, and unauthenticated states should be explicit without leaking private campaign material.
- Keep AI in a supporting role. Generated transcript and campaign-log material should be framed as draft work for review, not as the voice of the product or a source of authority.
- Prefer durable memory over momentary automation. Processing progress, saved drafts, official versions, and revision history should feel persistent and recoverable.
- Use tabletop flavor with restraint. Language and small material cues can carry the DnD context; novelty fantasy styling must not compete with reading, reviewing, or publishing.
- Design for returning before the next game. The app should make it obvious what changed, what needs attention, and what record the table can rely on.

## Core Product Modes

Design should support four recurring modes.

### Capture

The table preserves one played session by uploading raw audio and optional vocabulary hints.

The UI should make the capture state clear:

- campaign and session context;
- who is acting;
- whether the user has access;
- upload limits and accepted file expectations;
- whether a session is still only a draft;
- what happens after upload.

### Process

The system turns retained raw audio into draft transcript and draft campaign log material.

Processing should feel durable and observable, not magical. Users should see enough state to trust that work is happening or failed safely, without exposing provider mechanics.

Processing surfaces should distinguish:

- waiting to start;
- processing transcription;
- generating campaign log;
- failed step with retry path;
- processed and ready for review;
- deleted or abandoned unpublished material.

### Review

Invited table members inspect draft transcript and campaign log material, correct mistakes, and prepare a shared record.

Review surfaces should prioritize comparison, correction, and confidence:

- generated content is draft, not truth;
- transcript is supporting material;
- campaign log is the primary player-facing artifact;
- speaker labels are best-effort until reviewed;
- vocabulary hints are lightweight help, not a full glossary;
- unsaved and stale edits must be understandable.

### Publish

An invited table member publishes a stable official session record version.

Publication should feel deliberate and safe. The user should understand what will become official, what remains supporting material, and that previous published versions remain stable.

## Information Architecture Direction

The product should progressively move from table memory to session detail:

1. Campaign identity and membership/access context.
2. Session list with status, recency, and review/publication cues.
3. Session workspace containing raw audio state, processing state, transcript, campaign log, vocabulary context, and latest official record.
4. Review and editing surfaces focused on draft material.
5. Publication and version history surfaces focused on stable records.
6. Admin/cost visibility only where the actor needs it.

Campaign and session context should remain visible enough that users do not need to infer where they are from the URL or browser tab.

## Primary Artifact Hierarchy

The campaign log is the main player-facing artifact.

The transcript is supporting material for search, correction, evidence, and regeneration. Raw audio is retained private material, not a primary browsing surface. Vocabulary hints are input context that improves processing, not a campaign knowledge base.

Design hierarchy should reflect that:

- published session record and latest draft campaign log deserve the clearest reading surface;
- transcript views can be dense and searchable;
- raw audio controls should be present but not dominate;
- vocabulary hints should feel lightweight and campaign-scoped;
- provider or operational details should stay secondary unless an admin is viewing them.

## First-Screen Contract

Every meaningful app surface should answer these questions without external context:

- Which campaign or session am I viewing?
- Am I an invited table member, admin, non-member, or unauthenticated/local test user?
- What is the current state of the session or material?
- What is the primary action available now?
- Why is anything empty, denied, unavailable, loading, failed, or disabled?
- What should I do next?

If a screen cannot answer those questions, it is not ready for frontend task breakdown.

## Visual Direction

- Overall tone: restrained, warm, focused, and document-aware.
- Layout: workspace-first, with stable headers, clear sections, and compact repeated-use surfaces.
- Density: enough information to scan campaign/session status without feeling like a spreadsheet.
- Typography: strong page titles for campaign/session identity; compact section headings inside tools and materials; readable long-form text for campaign logs.
- Color: neutral foundation with functional accents for action, review state, warning, failure, and publication status.
- Texture: subtle, if used at all. Avoid visual noise around long text.
- Motion: purposeful feedback for async state, not decorative animation.
- Spacing: consistent rhythm; avoid large blank first screens unless they intentionally focus a critical state.

## Navigation Direction

Navigation should make the campaign table and current session feel persistent.

Expected orientation cues:

- current campaign;
- current session when applicable;
- membership/access state when it changes available actions;
- processing/review/publication status;
- route back to the campaign's session list.

The root app surface should behave like an entry to the user's campaign memory workspace, not as a marketing hero page.

## Interaction Direction

- Primary actions should sit near the state they affect.
- Forms should preserve input and explain validation failures inline.
- Disabled actions should explain why they are unavailable when the reason is not obvious.
- Destructive actions should state what material is removed, what remains, and whether recovery exists.
- Async work should show durable status and last meaningful event rather than only a spinner.
- Publication and versioning actions should distinguish draft, latest saved draft, official version, and older versions.
- Local fake/test identity should be visible in development surfaces so mobile and Tailscale testing are understandable.

## State Design

Important product states must explain:

- what is happening;
- why the user sees this state;
- what is intentionally hidden or unavailable;
- what the user can do next.

Access states are first-class product states. A non-member, unauthenticated user, invited table member, and admin may see different affordances, but no state should look broken by default.

Empty states should distinguish:

- no session exists yet;
- no session is visible to this user;
- processing has not produced this material yet;
- the material exists but this request cannot open it;
- the material was deleted or abandoned.

Failure states should name the failed product step, not provider internals. For example: transcription failed, campaign-log generation failed, upload validation failed, stale save rejected.

## Responsive Direction

Mobile is a primary validation target, not a compressed desktop fallback.

- The first screen should carry useful campaign/session context on mobile.
- Primary actions should remain reachable without awkward scrolling.
- Long campaign-log content should read comfortably in a single column.
- Transcript and revision-heavy views should favor progressive disclosure on small screens.
- Navigation and state summaries should not overlap browser UI, system overlays, or each other.
- Large blank vertical gaps should be treated as a design defect unless intentionally used.

## Accessibility Baseline

- Use semantic structure for headings, forms, buttons, links, lists, and tables.
- Preserve keyboard navigation and visible focus.
- Pair labels and descriptions with inputs and errors.
- Do not rely on color alone for status.
- Ensure responsive text does not overlap, truncate critical meaning, or overflow controls.
- Keep state messages specific and concise.

## Content Tone

The product should speak plainly and specifically.

Prefer:

- "No sessions visible to you" when access matters.
- "Choose a local test persona" in local development when identity affects the page.
- "Processing has not produced a campaign log yet" when the system state is known.
- "Latest official version" for published records.
- "Draft campaign log" for editable generated material.

Avoid:

- generic "Something went wrong" copy when the product state is known;
- marketing claims inside authenticated workflow surfaces;
- lore-heavy copy that makes operational states harder to understand;
- treating AI output as canonical before review or publication.

## Anti-Patterns

- Generic landing pages as the main app experience.
- Decorative fantasy visuals that reduce clarity.
- Large empty first screens with a single button and no app context.
- Unavailable states with no identity, access, or recovery explanation.
- Cards inside cards and repeated card grids where a workspace, list, document, or table would be clearer.
- Mobile screens that pass tests but do not explain where the user is or what to do.
- Treating component-library correctness as product-surface quality.
- Showing provider/process internals to regular table members when a product state would be clearer.

## Relationship To Other Direction Docs

Product discovery defines the problem, actors, language, and outcomes.

This document defines the product-surface direction that should shape milestone planning, story design, architecture direction, task breakdown, implementation, and review.

Architecture direction defines the technical choices and boundaries that support the product and design direction. Technical direction should not force the look and feel by accident.

Per-story `DESIGN.md` files translate this direction into concrete story-level surfaces, state matrices, and low-fidelity wireframes before frontend task breakdown.

## Readiness

This direction is stable enough to guide M001 story design and architecture updates. It should be revisited when product discovery changes the target actor, core workflow, privacy model, primary product artifact, or expected review/publication behavior.
