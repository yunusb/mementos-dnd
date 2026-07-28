# Campaign Record Rules

## Actors

- `Invited Table Member`: Authorized by Membership and Access to use raw audio, draft transcripts, draft campaign logs, and published session records in the MVP.

## Domain Events

- `Session Audio Uploaded`: Audio was added for processing.
- `Transcript Drafted`: A draft transcript was generated from audio.
- `Voice Groups Drafted`: Session-local provisional Voice Groups and attention states were produced from transcript processing.
- `Speaker Resolution Saved`: An invited table member confirmed, merged, split, mapped, or left a Voice Group uncertain.
- `Stale Speaker Resolution Rejected`: A Voice Group resolution or retranscription adoption was based on an older transcript or speaker-resolution revision.
- `Campaign Log Drafted`: A structured draft log was generated from the transcript.
- `Session Ready for Review`: Draft transcript and campaign log are available for review.
- `Session Processing Failed`: Transcription or campaign log generation failed and can be retried from the failed step.
- `Session Processing Allowance Unavailable`: Retained raw audio exists, but cost-bearing processing cannot start until allowance renews or an audited override is applied.
- `Session Audio Retained`: The original uploaded recording remains available after processing.
- `Unpublished Session Draft Deleted`: A mistaken or private unpublished session draft and its generated artifacts were removed.
- `Active Processing Session Draft Deleted`: An unpublished active-processing session draft was removed from product-accessible campaign materials.
- `Campaign Log Draft Revision Saved`: A campaign log draft revision was saved and became the latest saved draft.
- `Stale Draft Save Rejected`: A campaign log save was rejected because it was based on an older draft revision.
- `Entity Reference Occurrence Saved`: A revision-validated Campaign Knowledge candidate and authored label were frozen in a Campaign Record artifact.
- `Stale Entity Reference Rejected`: A reference save was rejected because its Campaign Knowledge candidate or Campaign Record artifact base was no longer current.
- `Entity Reference Proposal Reviewed`: An unverified suggestion to link existing Campaign Knowledge identity to Campaign Record material was confirmed or rejected.
- `Knowledge Source Stream Advanced`: A complete official-session or generated-candidate fact set became the current non-reused source revision.
- `Knowledge Integration Intent Recorded`: A minimal durable projection pointer was committed with its Campaign Record source revision.
- `Session Record Published`: The reviewed record became visible to the table.
- `Session Record Versioned`: A stable snapshot was created for later reference.

## Commands

- `Upload Session Audio`: An invited table member submits audio for a session.
- `Check Processing Allowance`: An invited table member receives an advisory preflight before transferring a recording.
- `Reference Campaign Knowledge`: Session material links to stable Campaign Knowledge identities through explicit contracts.
- `Review Entity Reference Proposal`: An invited table member confirms or rejects an existing-identity link suggestion inside Campaign Record.
- `Review Draft Transcript`: An invited table member checks and corrects generated text.
- `Edit Draft Campaign Log`: Invited table members collaborate sequentially on structured memory before publication.
- `Save Campaign Log Draft Revision`: An invited table member saves a campaign log draft based on the latest saved draft revision.
- `Resolve Voice Groups`: Invited table members confirm, merge, split, map, or leave detected Voice Groups uncertain using timestamped recording evidence.
- `Play Session Recording`: An invited table member plays or seeks the retained full-session recording through an authorized delivery path.
- `Publish Session Record`: An invited table member makes the reviewed record visible to the table as an official version.
- `Retry Processing Step`: An invited table member retries failed transcription or campaign log generation through Session Processing.
- `Regenerate With Latest Context`: An invited table member deliberately requests a new Processing Run over retained audio using newly eligible campaign context.
- `Delete Unpublished Session Draft`: An invited table member removes a mistaken or private unpublished draft, including raw audio, transcript, and generated campaign log.

## Rules And Invariants

- AI-generated transcript and campaign log output is not canonical until reviewed and published.
- Draft session records can be edited collaboratively.
- Campaign log draft saves must include the base draft revision the editor used.
- A campaign log draft save succeeds only when the submitted base draft revision is the latest saved draft revision.
- A stale campaign log draft save is rejected without changing the latest saved draft.
- Clients must preserve unsaved editor text after stale-save rejection.
- An Entity Reference Occurrence freezes exactly the stable campaign-scoped entity identity, authored display label, trusted entity type, and entry-level source knowledge revision supplied through the accepted reference contract.
- The authored label is bounded inert text. It never executes or becomes nested markup/link identity, and every HTML, Markdown-like export, or other rendering context escapes it appropriately.
- Reference creation and replacement require Campaign Knowledge's server-derived Validated Reference Basis plus the current Campaign Record artifact or draft base revision. Only the authored label may come from the member; client- or provider-supplied type and revision values are not trusted.
- Denied, missing, deleted, hidden, and foreign-campaign targets return one indistinguishable unavailable result before target revision or eligibility detail. Only an authorized, visible, same-campaign target may return a stale-candidate or not-referenceable result.
- A stale candidate, unavailable target, or stale artifact base is rejected without silently retargeting the reference or discarding the authored text and pending choice.
- The stored identity is structured domain data. Raw Markdown, internal routes, application URLs, external URLs, and provider-generated link text are not reference identity.
- Historical rendering uses the frozen label and type even when current Campaign Knowledge resolution is archived, unavailable, or temporarily unreachable.
- Current active or archived links are optional authorized read enrichment. Denied, missing, deleted, and hidden targets expose one generic unavailable state without leaking current Codex metadata or existence.
- A Codex rename, type correction, archive, or later deletion cannot mutate an existing occurrence. A mutable draft may explicitly replace or refresh it only through a new guarded revision.
- Generated entity mentions or identities remain unverified proposals until they validate against captured processing context and current Campaign Knowledge and an invited member reviews them.
- An Entity Reference Proposal changes only Campaign Record when confirmed through ADR-026. A suggestion for a new entry, alias, relationship, or other Campaign Knowledge-owned state is a distinct Knowledge Proposal; a combined suggestion becomes two related, non-atomic review actions.
- An adopted generated mention of an existing snapshot-known Codex Entry may become an evidence-backed Entity Reference Proposal. An adopted generated alias, relationship, or new-entry suggestion may enter the Generated Knowledge Candidate Fact Set only while its current-session evidence source remains eligible. Provider confidence may order attention but never creates an occurrence or verified knowledge.
- One currently authorized invited member explicitly confirms an Entity Reference Proposal or accepts a Knowledge Proposal at current revisions. No vote, quorum, or special curator role is required through M005; mixed suggestions remain separate decisions.
- Generated proposal/source content stored or previewed in Campaign Record is bounded inert untrusted data and escaped in every rendering/export context. Provider Markdown, routes, and URLs are not links, fetched input, or identity.
- Draft reference edits never create official Appearance or Backlink contributions. Publication atomically stores the latest complete Official Session Knowledge Fact Set and a minimal Knowledge Integration Intent without revalidating already reviewed occurrences against live Campaign Knowledge.
- Publishing a correction advances the session's non-reused Knowledge Source Revision and replaces its complete current official fact set. Older published versions remain immutable history; an empty successor retracts the current projection contribution.
- Adopting a valid Session Processing outcome may atomically advance a separate Generated Knowledge Candidate Fact Set and intent. Entity Reference Proposals never enter that Campaign Knowledge proposal-ingestion stream.
- A materially changed generated suggestion receives a new candidate/proposal review identity or explicit successor revision; it cannot inherit an earlier suggestion's accepted or rejected decision.
- Each Generated Knowledge Candidate Fact Set stream is stable per campaign/session/generated-source slot, not per Processing Run or suggestion. Campaign Record assigns non-reused facet identities: exact-equivalent normalized content/target/evidence preserves identity despite reorder; additions receive new identities, removals withdraw them, and material changes receive new identities requiring new review. Provider IDs and ordering never decide identity.
- Every source-revision transaction also advances an opaque Campaign Record-wide Knowledge Integration Checkpoint. Reconciliation pages an immutable manifest captured at one checkpoint and replays journal entries strictly after it. An active bounded retention lease prevents intent acknowledgement/compaction from removing journal entries or exact source revisions after the oldest capture checkpoint; promotion/abort/expiry releases the pin, and deletion aborts any pin that would retain deleted sensitive content.
- Knowledge Integration Intents contain routing, source identity/revision, causation, and lifecycle only; they must not duplicate authored labels, transcript/evidence/proposal text, prompts, provider payloads, routes, or external URLs.
- Projection delivery is at least once. An intent is acknowledged only after Campaign Knowledge commits its idempotent result; retry, quarantine, and reconciliation never grant access or change Campaign Record source truth.
- Authorized appearance/proposal-source composition resolves bounded unique locator batches against one lease-bounded Source Eligibility Read Basis. A short-lived confidential server handle binds consumer/purpose/campaign, the Campaign Knowledge basis, query fingerprint/order, and scan position; it is body-only, forward-only under fixed expiry, log/cache-free, and invalidated by affected deletion. Membership is rechecked per page. A completed count is exact only for that named pair of independently captured bases.
- Deleting or making a source ineligible atomically advances every affected generated-source slot/facet and applicable official stream to empty/retracted fact sets and records intents. Newly linearized product reads stop resolving the source immediately, active reconciliation pins retaining it abort, and late Session Processing outcomes cannot recreate it.
- A Proposal Source Basis is server-derived after current authorization, bound to the actor, campaign, source stream/revision, proposal/revision, and affected target/revision, and passed directly for one acceptance invocation. It is never client-provided, serialized for retry, cached, or replayed. If source deletion commits after the trusted acceptance call has begun, that already-running acceptance may complete; retraction then makes its evidence unavailable without undoing member-verified Campaign Knowledge.
- Legacy plain text remains plain text; migration must not infer entity identity, auto-link it, or rewrite an older published artifact.
- Publication creates a stable official version for the table.
- Publishing requires a clear confirmation, not a review checklist, in MVP.
- Publication snapshots the latest saved draft version, not unsaved in-progress edits.
- Publication freezes every Entity Reference Occurrence with the authored artifact; later live resolution never writes current Codex values back into that published version.
- Publication snapshots a stable supporting transcript snapshot/reference from publication time.
- Raw audio is retained at session level but is not part of the published version snapshot.
- Unsaved edits can be used for a later draft revision after rebasing on the latest saved draft.
- Published version numbers should be visible.
- Published versions are not mutated in place when later found to be wrong.
- Later transcript corrections or speaker-label changes must not mutate older published versions.
- Corrections to published records are made by editing a draft from the current record and publishing a new version.
- Older published versions remain available in version history.
- Any invited table member can publish an official session record version in MVP.
- Membership and Access owns campaign membership and controls MVP access.
- Every invited table member can access raw audio, draft transcripts, draft campaign logs, and published session records.
- Raw session audio is retained by default after processing.
- Unpublished mistaken or private session drafts can be deleted with their raw audio, transcript, and generated campaign log.
- Deleting an unpublished session during active processing removes product-accessible campaign materials immediately and asks Session Processing to abandon the active job.
- Late processing outcomes for deleted sessions must not recreate transcript drafts, campaign log drafts, or raw audio links.
- The campaign log is the primary player-facing memory artifact.
- The full transcript is supporting material for search and detail recovery.
- Provider speaker labels and automatic Voice Groups are provisional and should not block transcription or publication.
- Internal processing chunks and provider labels are not user-facing review structure.
- The default speaker review shows session-level Voice Groups that need attention rather than requiring confirmation for every group or provider request.
- A Speaker Review Excerpt is a timestamp interval into the same authorized full-session recording, not a separately retained user-visible clip.
- One confirmed Voice Group mapping applies to all current occurrences assigned to that group; passage-level correction remains possible when a group contains several people.
- Speaker-resolution changes name the transcript and Speaker Resolution Revision on which they were based; stale changes are rejected without discarding the member's pending choice.
- Several Voice Groups may map to one Table Participant, and any group may remain unknown or uncertain.
- General Entity Reference Occurrences may target only active, reference-eligible Campaign Codex Entries, including Player Characters by character name. Table Participants remain exclusive to speaker/attendance resolution and never appear in `@` autocomplete or general authoring references.
- Participant or character names in transcript context are not proof of the recorded speaker's identity.
- Prior-session mappings may order manual choices but must not automatically identify a voice in a later session.
- Invited table members may optionally identify themselves at the beginning of a recording or record attendance to reduce later review effort.
- Every full-recording or excerpt playback request must preserve campaign authorization and must not expose a stable public audio location.
- Long audio processing is asynchronous in MVP.
- A known processing-allowance denial should stop upload before bytes transfer. Accepted raw-audio retention does not itself consume processing allowance.
- If allowance becomes unavailable after trusted media validation, private retained audio may remain available for later processing while temporary multipart artifacts are removed.
- Failed transcription or campaign-log generation should show a clear failed state and can be retried from the failed step.
- A failed-step retry reuses the original Processing Run context; it does not silently refresh Campaign Knowledge or prior-session context.
- A transcript outcome is accepted only when it carries current Processing Generation Lineage plus a Session Processing Transcription Outcome Seal naming the source run, snapshot, plan generation, selection revision/result-set fingerprint, and policy versions. Missing, mismatched, or different same-run lineage is rejected; the generation lineage's expected Campaign Record revision guards adoption, and exact duplicate delivery is idempotent.
- A campaign-log outcome carries its current Processing Generation Lineage separately from the Input Transcript Lineage it summarized. Campaign Record requires that source transcript lineage to already exist, persists both with the draft, and does not take ownership of Session Processing's internal request results. Out-of-order campaign-log delivery is retried rather than retained as a pending unbound outcome.
- Regeneration creates a new run and candidate outcome. A late regenerated outcome must not overwrite newer human edits or an official version without deliberate adoption.
- Summary-only regeneration that reuses the pinned transcript also reuses its Voice Groups and reviewed mappings. Retranscription produces a separate candidate Voice Group set; prior mappings remain historical/manual choices and are not transferred automatically.
- Adopting retranscribed Voice Groups must name the current transcript and speaker-resolution revision. A stale candidate is rejected, and affected mappings require explicit review rather than silent replacement.
- Session Processing owns processing jobs, provider calls, retries, progress, and failure state.
- Campaign Record owns transcript drafts and campaign log drafts created from successful processing outcomes.
- MVP assumes one primary spoken language per campaign or session.
- French is the expected first primary language.
- English DnD terms can appear inside French sessions and should be supplied through bounded Campaign Knowledge processing context.
- Legacy vocabulary hints remain readable until migrated, but their future lifecycle belongs to Campaign Knowledge.

## Lifecycle / States

- `Uploaded`: Audio exists and is ready for processing.
- `Allowance Unavailable`: Private retained audio exists, but processing is paused until rolling capacity renews or an audited override is applied.
- `Transcribing`: Audio is being converted into text.
- `Generating Campaign Log`: Transcript is being converted into structured campaign memory.
- `Failed`: Transcription or campaign log generation failed and can be retried.
- `Ready for Review`: Transcript and campaign log are available as editable drafts.
- `Draft Transcript`: Transcript exists but is not canonical.
- `Collaborative Draft`: Structured log exists and can be edited before publication.
- `Draft Revision`: One saved campaign log draft state in the sequential editing history.
- `Transcript Snapshot`: Stable supporting transcript state attached to a published version.
- `Published Version`: Reviewed session record is visible to the table as an official snapshot.

## Collaborating Contexts

- `Membership and Access`: Collaborating bounded context that decides whether an authenticated person is an invited table member for campaign-scoped materials.
- `Campaign Knowledge`: Collaborating bounded context that owns durable campaign identities, Codex knowledge, participants, characters, and campaign spell policy.
- `Session Processing`: Collaborating bounded context that runs asynchronous processing and returns transcript/campaign-log outcomes.

## External Systems

- None directly for M001 processing; Session Processing owns provider integrations with Transcription System and Summary System.

## Deferred Rules

- Public sharing.
- Private DM notes and spoiler controls.
- Fine-grained permissions.
- Deletion controls for published session records.
- Session-specific vocabulary hints.
- Real-time collaborative editing.
- Reusable voice enrollment or speaker identification; any later version requires a separate consent, privacy, retention, and architecture decision.
- Partial live results during processing.
- Full user-visible processing cancellation.

## Open Rule Questions
