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

It helps a DnD table turn long session recordings into trusted, reviewed, searchable, and versioned session records, then connect those records to durable campaign knowledge. The product should make the table's memory feel organized, recoverable, and shared without becoming a general-purpose worldbuilding suite, full character builder, rules engine, or decorative fantasy app.

## Actors And Jobs

- `Invited Table Member`: accesses audio, drafts, campaign knowledge, and official records for a campaign they belong to; resolves speakers; curates the Campaign Codex; and contributes to campaign spell policy.
- `Admin / Operator`: keeps cost-bearing processing available and safe through allowance visibility, deployment-wide spend controls, and audited overrides without reading private campaign content.
- `Transcription System`: converts retained raw audio and eligible recognition context into a draft transcript with timestamped voice groups.
- `Summary System`: converts the current transcript and eligible continuity context into a structured draft campaign log.

DM and player remain useful table personas, but they are not separate authorization roles through M005.

A `Campaign Member` is a real person with campaign access. A `Table Participant` is a real person heard in a recording and may be a linked member or an unlinked guest. A `Player Character` is a fictional campaign entity. These concepts may be linked, but they are never interchangeable; recording a guest does not grant that guest campaign access.

## Accepted Product Horizons

M001 established the recording-to-official-record workflow. M002 established complete French and English interface localization plus sustainable processing controls.

The following post-M002 horizons are accepted product direction, not yet formal Milestone or User Story plans:

- `M003 — Trust the Session Record`: make a long session feel continuous, resolve who spoke, use relevant campaign and prior-session context, and let reviewers verify any claim against the retained recording.
- `M004 — Campaign Knowledge and Character Continuity`: turn verified people, places, items, creatures, factions, and other recurring facts into a linked Campaign Codex with lightweight character identity and cross-session history.
- `M005 — Campaign Spell Policy`: give invited table members an edition-aware, licensed spell catalog and an efficient campaign overlay for allowed, restricted, banned, and homebrew spells.

M006 has no accepted product outcome yet. Campaign invitations, broader access evolution, and any M006 release posture are intentionally deferred.

## Primary User Flows

### M003 — Review A Trustworthy Session

- **Actor and start state:** an invited table member starts with one retained long-session recording; the campaign may already have Codex knowledge and a prior official session record.
- **Actions:** the member starts processing, follows its durable state, opens the continuous result, resolves or leaves uncertain voice groups, seeks transcript and campaign-log evidence in the full recording, corrects the draft, and deliberately publishes it.
- **Promised terminal state:** the table has a stable official session record whose important claims can be traced to the current session and whose unresolved speaker uncertainty remains honest.
- **Durable side effects:** the session retains its transcript, evidence timeline, reviewed speaker mappings, processing-context provenance, campaign-log draft history, and immutable official version.

### M004 — Curate Campaign Continuity

- **Actor and start state:** an invited table member starts with verified official sessions, manual Codex entries, and unresolved or newly recurring campaign mentions.
- **Actions:** the member reviews proposed knowledge, creates or corrects entries, links participants and player characters, resolves aliases or conflicts, and follows backlinks to supporting session evidence.
- **Promised terminal state:** invited members can move between a verified campaign entity or character and the official sessions that established or changed it.
- **Durable side effects:** verified Codex identity, aliases, relationships, appearances, character links, and evidence references remain available to later sessions.

### M005 — Define The Campaign Spell Policy

- **Actor and start state:** an invited table member starts with an edition-aware spell catalog and a campaign whose initial policy posture is explicit.
- **Actions:** the member searches and filters by the useful spell dimensions, applies understandable bulk policy, adds per-spell exceptions or conditions, records campaign-scoped homebrew entries, and reviews the resulting policy before saving.
- **Promised terminal state:** the table has one understandable campaign spell policy showing which spell version is allowed, restricted, or banned and why.
- **Durable side effects:** the campaign retains its catalog references, policy decisions, conditions, notes, and distinct homebrew spell origins.

## Primary Product Artifacts

The campaign log remains the primary player-facing record of a played session.

The transcript and retained full-session audio are supporting evidence for search, correction, speaker resolution, and regeneration. They should behave as one continuous session even if processing uses internal segments.

The `Campaign Codex` is the durable, reusable knowledge layer. It holds verified campaign entities, aliases, references, and appearances across sessions. The existing vocabulary-hint concept evolves into a processing-oriented projection of Codex names and aliases; it is not a second knowledge base that users must maintain.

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

The table preserves one played session by uploading raw audio and selecting or confirming relevant campaign context. Capture surfaces should show campaign/session context, access state, accepted file expectations, processing-allowance availability, draft state, and what happens after upload. A known allowance denial should stop the transfer before bytes are sent.

### Process

The system turns retained raw audio into draft transcript and campaign-log material. Processing should feel durable and observable, not magical. Users should see waiting, allowance unavailable, transcribing, campaign-log generation, failed, ready-for-review, deleted, and abandoned states in product language rather than provider internals.

Processing may use eligible verified Codex entries and the latest relevant official session record. That context improves recognition and continuity; it does not become evidence that an event occurred in the current session.

### Review

Invited table members inspect draft transcript and campaign-log material, resolve voice groups to known participants where possible, follow evidence timestamps into the full recording, correct mistakes, and prepare a shared record. Generated content is draft, not truth. Unknown and uncertain speakers remain explicit until reviewed.

### Curate

Invited table members maintain durable campaign knowledge in a dedicated Campaign Codex instead of crowding session capture and review screens. Through M005, Codex knowledge is shared within the campaign under the existing membership model; special curator roles, DM-only entries, and spoiler permissions remain deferred.

### Publish

An invited table member publishes a stable official session record version. Publication should feel deliberate and safe: users should understand what becomes official, what remains supporting material, and that previous versions remain stable.

## Experience Principles

- Start from the table's record. Campaign, session, material state, and official/draft status should be easier to understand than system mechanics.
- Make collaboration visible but calm. Ownership, saved state, publication state, and conflicts should be legible without making the surface feel like live chat.
- Treat access and privacy as part of the experience. Denied, retained, deleted, and unauthenticated states should be explicit without leaking private campaign material.
- Keep AI in a supporting role. Generated material should be framed as draft work for review, not as product authority.
- Prefer durable memory over momentary automation. Processing progress, saved drafts, official versions, linked campaign knowledge, and revision history should feel persistent and recoverable.
- Use tabletop flavor with restraint. The product should read unmistakably as a DnD campaign-memory workspace through domain language, table-memory semantics, and small tabletop cues; novelty fantasy styling must not compete with reading, reviewing, or publishing.
- Design for returning before the next game. The app should make it obvious what changed, what needs attention, and what record the table can rely on.
- Reveal complexity progressively. Common actions stay simple while advanced metadata, filtering, and policy tools remain available when needed.

## M003 Session Trust Direction

### Continuous Session Experience

Processing segmentation is an operational detail, not a user-facing organizing concept. The product presents one continuous transcript and one full recording timeline.

- The completed transcript should minimize discontinuities caused by internal processing boundaries.
- The full-session timeline must not duplicate or omit speech where internal segments meet.
- Full-session evaluation matters more than success on short samples. Quality review must cover speaker continuity, uncommon-name recognition, boundary behavior, and evidence seeking across a realistic long session.
- If processing quality degrades or a fallback path is used, reviewers should see an understandable quality or attention state rather than provider mechanics.

### Speaker Resolution

Voice diarization identifies recurring voice groups; it does not know the real identity of a person or the fictional identity being portrayed.

- A voice group begins as an explicit temporary label such as `Unknown speaker 2`.
- Speaker review is session-level and attention-led. Reviewers see how many voice groups were detected and which groups still need attention; internal processing segments never become the review structure.
- Each unresolved group offers one short, clear timestamped excerpt first, with another excerpt or a focused same-person comparison available only when needed.
- Likely session attendees may be prioritized as choices, but reviewers can choose any existing Table Participant, add a Table Participant representing an unlinked guest, merge with another voice group, mark that a group contains several people, or leave it uncertain.
- One confirmed mapping applies to every occurrence currently assigned to that voice group. Passage-level correction remains available when processing incorrectly combined different people.
- Reviewers can map one or more voice groups to a Table Participant, whether that person is a linked campaign member or an unlinked named guest.
- Multiple voice groups may resolve to the same person when processing split one voice across the session.
- A reviewer may leave a group unknown or uncertain. The product must not invent confidence.
- Character identity is linked separately. A table participant speaking as an NPC is still the recorded speaker unless a reviewer deliberately adds an in-character attribution.
- Later sessions reuse the reviewed participant roster as manual choices. They do not acoustically compare voices across sessions, auto-identify a person, or make a prior mapping authoritative.

### Evidence-Linked Audio

The retained recording becomes a first-class evidence surface while remaining private campaign material.

- A member can play the full recording with a session-level timeline.
- Every transcript passage and campaign-log evidence reference can seek the same player to the relevant timestamp or interval.
- Speaker-review excerpts also seek and temporarily bound playback on this same full-session timeline; they are not separate user-visible recordings.
- Evidence does not require a separately stored audio clip when a stable timestamp into the authorized full recording is sufficient.
- Playback and evidence links must preserve membership checks and must not expose stable public audio locations.

## Campaign Codex Direction

The Campaign Codex replaces scattered vocabulary maintenance with a dedicated, browsable campaign-knowledge surface.

M003 establishes only the foundation needed to improve the session record:

- a dedicated Codex surface away from capture and review clutter;
- manual create, view, edit, and archive behavior for typed entries;
- canonical names, aliases, recognition hints, and external references;
- entity autocomplete and stable references while authoring;
- derived processing vocabulary.

M004 adds campaign continuity:

- proposed entries and updates from reviewed session material;
- relationships, conflicts, aliases, and change review;
- participant and lightweight player-character pages;
- authorized backlinks, session appearances, and supporting evidence;
- cross-session search, automatic link proposals, and lightweight themes or tags.

### Entry Model

Initial entry types are:

- player character;
- NPC;
- creature or monster;
- place;
- faction;
- item or loot;
- spell;
- other named campaign concept.

Every entry has a stable identity, canonical name, and type. Optional details include aliases, pronunciation or recognition hints, concise context, external references, relationships, and source evidence. Renaming an entry must not break earlier references.

### Shared Campaign Scope

- Every invited table member can create, correct, archive, reference, and use Campaign Codex entries through M005.
- Codex entries, autocomplete, generated references, backlinks, and spell-policy decisions are visible to invited members under the existing shared campaign-access model.
- M003–M005 do not introduce a DM / curator assignment workflow, private Codex entries, spoiler controls, or per-entry permissions.
- M006 may revisit roles and visibility, but later access changes must not silently rewrite immutable official records.

### References And Authoring

- Typing `@` opens entity autocomplete and creates a reference to stable Codex identity rather than merely inserting matching text.
- General authoring references target active Campaign Codex entries only. Player Characters participate through their Codex entry and are presented by character name.
- Table Participants are not Codex entries, general authoring reference targets, or `@` autocomplete results. Their real-person identity remains confined to speaker and attendance resolution.
- References render as clear links to the current authorized view of an entry. Exported or plain-text representations may use a readable link notation, but reference identity must survive display-name changes.
- In M004, typing `#` may attach lightweight themes or tags; tags do not replace typed Codex entities.
- In M004, the system may propose automatic entity links when a match is unambiguous. Ambiguous aliases require review instead of silently linking the wrong entity.
- In M004, entry pages show authorized backlinks, session appearances, and supporting evidence so users can move from a campaign fact to where the table encountered it.

### Processing Vocabulary

Recognition vocabulary is derived from verified Codex names, aliases, and pronunciation hints. Users should not have to maintain the same term in a separate crowded session form.

The system should select context relevant to the session rather than blindly sending the entire Codex. Users need a way to understand which campaign knowledge informed processing and to correct poor or ambiguous vocabulary choices.

## Processing Context And Continuity

M003 should use campaign memory without confusing prior knowledge with current-session evidence.

- Transcription receives a compact set of names and phrases selected from verified Codex entries and relevant official prior-session context.
- Campaign-log generation receives the current transcript, verified campaign knowledge, and the latest relevant official session record.
- Draft or superseded prior records do not silently become continuity context.
- Each processing result preserves an understandable snapshot of the continuity context that informed it, so later Codex or record edits do not rewrite provenance.
- A fact from a prior record can explain context, but a claim that something happened now must be supported by the current session transcript or audio.
- If no prior official record or usable Codex context exists, processing remains available and communicates the reduced context plainly.

## M004 Character And Campaign Continuity Direction

M004 makes reviewed session knowledge reusable without turning Mementos into a full character-sheet or worldbuilding product.

### Lightweight Character Identity

- A campaign member may be linked to multiple player characters over the life of a campaign.
- Table Participant identity remains a supporting speaker/attendance concept and has no standalone Campaign Codex page through M005. Speaker resolution may link a participant to membership or Player Characters without making that person generally referenceable.
- Product-facing character continuity centers Player Character names and pages rather than player dossiers.
- A player character may carry a display name, aliases, pronouns, optional portrait, optional class and level summary, external character-sheet reference, narrative status, and campaign relationships.
- Character pages collect authorized session appearances, speaker associations, campaign-log references, and evidence.
- NPCs and monsters are Codex entities controlled through campaign knowledge, not campaign members.
- Character identity should enrich references and continuity without owning combat state, inventory accounting, prepared spells, hit points, spell slots, dice rolling, or level-up automation.

### Cross-Session Knowledge

- Reviewed session material may propose new Codex entries or updates, but a generated mention must not overwrite verified campaign knowledge automatically.
- Codex entries show how knowledge changed or appeared across official sessions.
- Conflicting names, aliases, and relationships are review states, not silent merges.
- Search and navigation connect official records, transcript evidence, characters, and Codex entries while respecting campaign membership.

### Generated Knowledge Review

- A generated suggestion becomes reviewable only after its processing result is adopted into the current session and it carries eligible current-session evidence. Deleted, withdrawn, stale, unsupported, or evidence-free sources do not create actionable proposals.
- A suggestion to link an existing Codex Entry to session material is an Entity Reference Proposal inside Campaign Record. One invited table member explicitly confirms or rejects that occurrence; confirmation does not mutate the Codex Entry.
- A suggested new alias, relationship, or Codex Entry is a Knowledge Proposal inside Campaign Knowledge. A new-entry proposal has no generated stable identity; accepting it creates the campaign identity through the normal member command.
- Provider confidence may prioritize the review queue, but it never verifies knowledge, creates a reference, or bypasses evidence and current-revision checks.
- One invited table member's explicit, current-revision acceptance is sufficient through M005. Mementos does not add voting, quorum, or a special curator role.
- A suggestion spanning more than one product decision is split into related, non-atomic review actions. Creating an entry, adding an alias, adding a relationship, and linking a session occurrence remain independently understandable choices.
- Rejection leaves the suggestion unverified. A materially changed later suggestion requires a new review decision rather than inheriting an earlier acceptance or rejection.

## M005 Campaign Spell Policy Direction

M005 gives invited table members an efficient, campaign-specific view of which spells are available without reproducing an entire rules platform.

### Catalog And Campaign Overlay

- Invited members work in one campaign spell catalog, not separate official and homebrew catalogs. Search, sorting, filtering, bulk policy, and per-spell review operate across imported licensed SRD spells and campaign-scoped homebrew spells in the same surface.
- Importing a supported SRD release makes its licensed spells available in that unified catalog; creating a homebrew spell adds it to the same catalog for that campaign.
- The first built-in licensed release is SRD 5.2.1 for the revised fifth-edition rules, with its licensed English and French material. The catalog identifies it precisely as `SRD 5.2.1` rather than implying that Mementos itself is an official Wizards product.
- The base catalog is edition-aware and source-aware. Different versions of a spell must not be silently merged.
- Built-in reusable content is limited to sources licensed or otherwise permitted for redistribution and carries required attribution.
- For non-redistributable sources, Mementos may store user-authored campaign metadata and external references, but must not copy protected rules text merely because another website displays it.
- Spell origin and campaign policy are separate. Every row visibly identifies its origin as an imported licensed catalog reference or campaign-scoped homebrew; either origin can then receive a campaign policy.
- Spell identity, spell version, catalog release, homebrew revision, and campaign-policy revision remain distinct. The current applicable version is shown by default, while prior referenced versions remain understandable rather than being destructively overwritten.
- The campaign policy marks a spell `allowed`, `restricted`, or `banned`, with an optional campaign note. `Restricted` means the spell is available only when the stated campaign condition is satisfied, such as an approved class, character, source, story unlock, or explicit table decision.
- An imported spell and a homebrew spell with the same or a similar name remain distinct rows unless a member deliberately resolves the homebrew entry; Mementos never silently merges their identity or provenance.
- Homebrew spells remain visibly distinct from imported spells and retain their campaign scope without being relegated to a separate workflow.

### Table Experience

The primary view is a dense but readable table inspired by effective spell-reference workflows. It supports search, sorting, filtering, and batch policy changes without requiring a member to open hundreds of individual forms.

Useful columns and filters include:

- spell name and edition;
- level and school;
- eligible classes;
- casting-time or action-economy category, including action, bonus action, reaction, and longer casting;
- ritual and concentration;
- components;
- source and external reference;
- origin, campaign policy status, restriction summary, and campaign note.

Common columns remain visible by default. Less common metadata and compound filters use progressive disclosure. Bulk rules by source, class, level, or other stable catalog dimensions should coexist with explicit per-spell exceptions, with precedence made understandable before changes are applied.

Spell references use the same stable Codex authoring and backlink behavior as other campaign entities. The policy affects campaign guidance and discovery; it does not implement casting, prepared-spell tracking, or character-sheet automation.

## Language And Localization Direction

M002 supports the complete app-owned interface in French and English while keeping interface locale separate from campaign-content language.

- On first use, choose a supported browser language when available and otherwise fall back to French. A visible language control lets the person choose French or English and keeps that choice across reloads and later visits.
- Localize app-owned navigation, actions, forms, validation, access states, processing states, allowance/operator surfaces, confirmations, accessible names, document metadata, dates, times, durations, and numbers.
- Do not translate or mutate user-authored campaign/session names, Codex entries, raw-audio metadata, transcript text, generated campaign-log content, saved drafts, publication snapshots, provider payloads, or audit identifiers when the interface locale changes.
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

The product should progressively move from campaign memory to supporting evidence:

1. Campaign identity and membership/access context.
2. Campaign home with session recency, processing, review, and publication cues.
3. Dedicated Campaign Codex for typed entries, aliases, references, and cross-session history.
4. Lightweight character pages connected to members, Codex entities, session appearances, and evidence.
5. Session workspace with continuous audio, processing state, transcript, campaign log, continuity context, and latest official record.
6. Review surfaces focused on speaker resolution, evidence, and draft correction.
7. Publication and version-history surfaces focused on stable records.
8. Campaign spell-policy workspace when M005 is planned and delivered.
9. Admin and cost visibility only where the actor needs it.

Campaign and session context should remain visible enough that users do not need to infer where they are from a URL or browser tab. Codex management should not compete with the main session action on capture and review surfaces.

## State And Privacy Direction

Every meaningful app surface should answer:

- Which campaign, session, character, or Codex entry am I viewing?
- Am I an invited table member, admin, non-member, or unauthenticated/local test user?
- What is the current state of the session or material?
- What is the primary action available now?
- Why is anything empty, denied, unavailable, loading, failed, uncertain, or disabled?
- What should I do next?

Access states are first-class product states. A non-member, unauthenticated user, invited table member, and admin may see different affordances, but no state should look broken by default. Campaign names or relationships must not be inferable by callers who cannot access the campaign.

Failure and conflict states should name the affected product work, not provider internals. Examples: transcription failed, campaign-log generation failed, upload validation failed, draft save became stale, or speaker resolution changed during review. A stale result preserves the member's pending choice and explains how to review the latest state.

## Responsive And Accessibility Direction

Mobile is a primary validation target, not a compressed desktop fallback.

- The first screen should carry useful campaign/session context on mobile.
- Primary actions should remain reachable without awkward scrolling.
- Long campaign-log content should read comfortably in a single column.
- Transcript, Codex, spell-table, and revision-heavy views should favor progressive disclosure on small screens.
- Dense spell information needs a deliberate small-screen reading and filtering experience rather than a squeezed desktop table.
- Navigation and state summaries should not overlap browser UI, system overlays, or each other.
- Use semantic structure, keyboard navigation, visible focus, labeled forms, specific errors, and status text that does not rely on color alone.
- Audio playback, timestamp seeking, autocomplete, and table operations must remain keyboard-operable and expose meaningful accessible names and states.

## Content Tone

The product should speak plainly and specifically.

Prefer:

- "No sessions visible to you" when access matters.
- "Unknown speaker 2" when identity has not been resolved.
- "This draft used the latest official record from Session 12" when continuity context matters.
- "Processing has not produced a campaign log yet" when system state is known.
- "Latest official version" for published records.
- "Draft campaign log" for editable generated material.

Avoid generic "Something went wrong" copy, marketing claims inside authenticated workflow surfaces, lore-heavy operational copy, exposing provider terminology, and treating AI output as canonical before review or publication.

## Visual Design Context

Concrete visual-system direction lives in [Design](DESIGN.md).

Story-specific UI direction lives in `docs/work/<milestone-story>/DESIGN.md`.

## Non-Goals

- General-purpose campaign management or worldbuilding comparable to a campaign wiki suite.
- Full character sheets, character building, combat state, inventory accounting, dice rolling, prepared-spell tracking, or level-up automation.
- A general DnD rules compendium or unlicensed reproduction of third-party spell and rules content.
- Real-time collaborative editing and live cursors.
- Automatic biometric voice identification, acoustic comparison across sessions, or stored voiceprints.
- Public sharing.
- DM-only Codex entries, spoiler controls, curator roles, or fine-grained permissions before M006 receives an accepted access outcome.
- Partial live transcript/results during processing.
- Full user-visible processing cancellation outside active-draft deletion.
- Deletion controls for published session records.
- Billing plans, payments, and user-purchased processing allowances.
- Campaign invitation or broader access redesign before M006 receives an accepted product outcome.

## Open Product Decisions

The M003–M005 direction is accepted, while these narrower choices remain open for the next lifecycle stages:

- Whether a new campaign spell policy begins permissive, restrictive, or from a selected source bundle, and how bulk policies visibly interact with explicit spell exceptions.
- Which subset of licensed SRD 5.2.1 metadata and rules fields the first M005 catalog displays locally, including the boundary between locally displayed material and external references.
- Whether saving a meaningful Homebrew Spell revision explicitly carries its current policy forward, asks for a new policy decision, or applies the campaign's accepted default posture.
- How members deliberately adopt a later catalog release and review changed, added, removed, or ambiguous spells without disrupting their current policy.
- M006 campaign access, invitation, and release posture.

## Readiness

The product direction for M003–M005 is accepted and stable enough for formal Milestone planning. M003 preserves one continuous authorized recording and evidence experience, attention-led speaker uncertainty review, and context-aware session processing without exposing internal audio segmentation. M004 and M005 preserve the accepted Codex, character-continuity, and campaign spell-policy outcomes for invited table members. General authoring references resolve only to active Codex entries, including Player Characters by character name; Table Participants remain behind speaker/attendance resolution. Generated knowledge remains evidence-backed proposal-only work, and one invited member's explicit current-revision acceptance is sufficient. Historical references, eventual appearance/proposal collaboration, and the unified versioned SRD 5.2.1 plus homebrew catalog now have accepted technical contracts. M005 story design must still resolve its default-policy, bulk-precedence, displayed-field, and later-release migration experience before frontend task breakdown. M006 access and invitation evolution remains deferred.

M006 remains deliberately out of scope until separate product discovery resumes.
