# ADR-027: Use A Transactional Outbox For Campaign Knowledge Collaboration

**Status:** accepted
**Date:** 2026-07-21
**Related Milestone/User Stories:** Accepted M003–M005 product horizons; formal Milestones and User Stories not yet planned
**Affected Contexts:** Campaign Record, Campaign Knowledge, Membership and Access, Session Processing
**Extends:** [ADR-005: Delete Unpublished Sessions During Active Processing](ADR-005-delete-unpublished-sessions-during-active-processing.md), [ADR-007: Snapshot Campaign Log and Transcript on Publication](ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-023: Promote Campaign Knowledge To A Bounded Context](ADR-023-promote-campaign-knowledge-to-a-bounded-context.md), [ADR-024: Capture Immutable Processing Context Per Run](ADR-024-capture-immutable-processing-context-per-run.md), [ADR-026: Freeze Thin Historical Entity References](ADR-026-freeze-thin-historical-entity-references.md)

## Context

Campaign Record is the source of truth for session artifacts, evidence, Entity Reference Occurrences, revision history, publication, and deletion. Campaign Knowledge owns Knowledge Proposals plus the derived appearances and backlinks that make one campaign identity useful across sessions. One member action can therefore create a Campaign Record fact whose derived Campaign Knowledge view must appear, move, or retract.

Writing both contexts synchronously would make a session edit or publication depend on Campaign Knowledge availability and would create partial-failure pressure across independently owned persistence. Publishing an ephemeral event after a Campaign Record commit could lose the collaboration fact if the process crashes between the commit and publish. Treating Campaign Knowledge's projection as authoritative would let delivery lag or stale indexes expose deleted evidence or rewrite session history.

ADR-026 already requires synchronous authorization, same-campaign validation, and revision checks before an authoritative Entity Reference Occurrence is committed. The remaining collaboration can be eventual if it is durable, idempotent, replayable, and never becomes an authorization or source-of-truth boundary.

## Decision

Use a deliberate hybrid:

- interactive authorization, ADR-026 reference validation, Campaign Record artifact concurrency, and Campaign Knowledge proposal review remain synchronous core commands;
- Campaign Record Official Session Knowledge Fact Sets and Generated Knowledge Candidate Fact Sets reach Campaign Knowledge asynchronously;
- every Campaign Record source change and its durable `Knowledge Integration Intent` commit atomically inside the Campaign Record persistence boundary;
- an application-owned dispatcher delivers those intents at least once through public core contracts;
- Campaign Knowledge applies each source revision idempotently and owns the resulting projection or proposal state.

There is no distributed transaction, direct cross-context table write, or claim of exactly-once delivery. The durable outcome is exactly-once effect per source revision through at-least-once delivery and an idempotent consumer.

### Synchronous Boundary

The initiating member command first uses Membership and Access and the owning context's current concurrency policy. Creating or replacing an Entity Reference Occurrence follows ADR-026 and receives a server-derived Validated Reference Basis before Campaign Record writes anything.

Publishing does not revalidate already reviewed ADR-026 occurrences against live Campaign Knowledge. It snapshots the stored Campaign Record values and commits the new Official Session Knowledge Fact Set plus its intent. Likewise, adopting valid generated material into Campaign Record does not wait for Campaign Knowledge proposal ingestion. Current Campaign Knowledge validation occurs when a member creates/confirms an authoritative occurrence or accepts a Campaign Knowledge mutation, not merely because background projection is running.

The member-visible Campaign Record command succeeds when the source artifact and its Knowledge Integration Intent are durable. Campaign Knowledge projection delay does not roll back or fail that committed source change. The application may report knowledge synchronization as pending when lag is material, but it must not misrepresent a successful source save as failed or an undelivered projection as complete.

Proposal classification follows the context that would own the accepted mutation:

- an `Entity Reference Proposal` suggests linking existing Campaign Knowledge identity to Campaign Record material and remains Campaign Record review material until a member confirms it through ADR-026; and
- a `Knowledge Proposal` suggests a new entry or a change to an alias, relationship, or other Campaign Knowledge-owned state and is ingested and reviewed inside Campaign Knowledge.

This classification is exhaustive. A generated suggestion that implies both changes becomes two related review actions and never promises atomic composite acceptance. Campaign Record-owned Entity Reference Proposals never enter Campaign Knowledge proposal ingestion. Accepting a Knowledge Proposal mutates Campaign Knowledge only; confirming an Entity Reference Proposal creates or replaces the Campaign Record occurrence and later contributes to an Official Session Knowledge Fact Set when eligible.

Knowledge Proposal rejection is a synchronous Campaign Knowledge command under current authorization and proposal revision. Before accepting a session-derived Knowledge Proposal, application orchestration obtains an authorized current Campaign Record `Proposal Source Basis`. It is a server-derived, request-bound, core-owned value bound to actor, campaign, source stream/revision, proposal identity/revision, and any affected target identity/revision; it passes directly between trusted application/core boundaries for one invocation and is never persisted, serialized for retry, cached, replayed, or accepted as a client echo. Campaign Knowledge checks those bindings and its current proposal/target revisions in the local acceptance transaction. A source already deleted, withdrawn, or stale when Campaign Record issues the basis cannot be silently accepted. There is deliberately no distributed lock: only a trusted acceptance call already running when source deletion commits may finish, and later retraction removes or marks supporting evidence unavailable without rolling back the member-verified knowledge. Acceptance still never writes Campaign Record.

### Source Facts And Intent Ownership

Campaign Record owns:

- the source occurrence, evidence locator, generated proposal source, artifact lifecycle, and source eligibility decision;
- a stable campaign-scoped `Knowledge Source Stream Identity` and non-reused, totally ordered `Knowledge Source Revision` for each projected stream; this Campaign Record token is not ADR-026's Campaign Knowledge entry-level `Source Knowledge Revision`;
- a stable, non-reused `Generated Knowledge Source Facet Identity` for each candidate inside a generated stream and a Campaign Record-wide opaque monotonic `Knowledge Integration Checkpoint` for export/catch-up completeness;
- the Knowledge Integration Intent lifecycle, including pending, leased, delivered, retryable-failed, superseded, and quarantined outcomes;
- authorized bounded source-fact, source-locator-eligibility batch, and reconciliation-export queries used by trusted application drivers.

Campaign Knowledge owns:

- current Appearance and Backlink projections;
- Knowledge Proposal identity, mapping from Campaign Record source facets, ingestion state, semantic conflict/grouping, review revision, and accept/reject lifecycle;
- idempotent application receipts and the highest applied source revision for each Knowledge Source Stream Identity.

Campaign Record exposes two independently versioned, bounded, complete state-replacement streams:

- an `Official Session Knowledge Fact Set`, keyed by session, derived from that session's latest official published version, and containing the structured reference/evidence locators eligible for current appearances and backlinks;
- a `Generated Knowledge Candidate Fact Set`, with one stable stream per campaign/session/Campaign Record-owned generated-source slot, containing that slot's current session-derived candidates eligible for Campaign Knowledge proposal ingestion. A new Processing Run or outcome lineage updates the same logical slot stream rather than defining identity by provider/run identifiers.

Draft reference edits do not become official appearances. Publishing a correction advances and completely replaces that session's current Official Session Knowledge Fact Set while older published versions remain immutable in Campaign Record history. An explicit empty fact set retracts a stream's prior current projection. Generated-candidate eligibility is accepted product/domain policy: only adopted current-session results with eligible current evidence may contribute proposal sources; confidence only orders review, and one invited member's explicit current-revision acceptance verifies an independently reviewable action. Any eligible source revision is a complete replacement rather than a dependent delta.

Each candidate in a Generated Knowledge Candidate Fact Set carries a Campaign Record-assigned Generated Knowledge Source Facet Identity. Provider identity, array order, and generated wording similarity never choose it. During guarded replacement, Campaign Record deterministically preserves the facet identity only for exact-equivalent normalized candidate kind, target identity/revision when applicable, bounded content, and evidence locators; reordering is irrelevant. Addition receives a new identity, removal withdraws the old facet, and any material change receives a new identity that may name the old facet as a predecessor but requires a new review decision. Distinct evidence produces distinct facets even when suggestions are semantically similar; an exact duplicate inside one source set is collapsed by the versioned normalization policy. Campaign Knowledge may group several independent facets into one review presentation, but removal of one facet cannot remove another source, and no new/changed facet inherits an accepted or rejected decision.

A Knowledge Integration Intent is a durable delivery pointer, not a second copy of campaign content. It contains the minimum routing and causation facts needed to recover delivery: a stable intent identity, contract version, campaign identity, source kind and stream identity, expected source revision, opaque Knowledge Integration Checkpoint, replace/retract state, source command causation, and commit time. It does not contain authored labels, transcript text, evidence excerpts, proposal descriptions, provider payloads, prompts, routes, or external URLs.

The dispatcher resolves the corresponding bounded complete fact set through Campaign Record's public contract. It may contain only the fields Campaign Knowledge needs for its named consumer: stable target identities, Campaign Record-owned source/evidence locators and canonical timestamps for official appearances, or bounded candidates for proposal ingestion. If the requested source revision has been superseded or deleted, Campaign Record returns the current higher revision and complete replacement or empty/retracted fact set rather than reconstructing removed content.

Session Processing never writes Campaign Knowledge or its integration intents. It may emit two distinct lineage-bearing, schema-validated forms to Campaign Record: a `Generated Entity Reference Candidate` that may target only an identity and source revision present in the immutable run snapshot, and a `Generated Knowledge Suggestion` for a possible new entry or Campaign Knowledge-owned change. A new-entry suggestion carries no provider-minted stable identity; an update suggestion may target only a snapshot-known identity and revision. Evidence locators map through the adopted Campaign Record artifact to the Canonical Recording Clock. Campaign Record first adopts the processing outcome under its existing lineage and revision guards, assigns stream and facet identities, and then atomically stores any eligible Campaign Knowledge-directed suggestion source and Knowledge Integration Intent. Entity Reference Proposals remain Campaign Record review material and never enter this proposal-ingestion stream.

All provider-generated proposal content remains bounded, inert, untrusted data before and after ingestion. Every UI, HTML, Markdown-like export, and other presentation context escapes it. Provider-generated Markdown, application routes, and URLs never become links, identity, or fetched input automatically. A proposed external reference becomes Campaign Knowledge only through explicit member review plus allowed-scheme validation and canonical normalization; accepting other proposal fields cannot smuggle it through. Provider-generated identifiers or text never bypass ADR-026 or become verified knowledge.

### Delivery, Ordering, And Idempotency

The dispatcher is an application driver, not either context core. It claims durable intents through a Campaign Record service API, resolves the source fact through another Campaign Record public contract, translates it into a Campaign Knowledge-owned command, invokes Campaign Knowledge, and acknowledges or reschedules the intent through Campaign Record. It never reads either context's tables or passes persistence/transport types across the boundary.

Delivery is at least once and global ordering is not required. Campaign Knowledge applies complete fact sets by Knowledge Source Stream Identity and Knowledge Source Revision:

- an exact duplicate is an idempotent success;
- an older revision is a stale no-op and may be acknowledged;
- a newer revision atomically replaces that stream's complete prior projection contribution, including moving occurrences to other target identities;
- an empty/retraction revision hides or removes that stream's current projection or withdraws its pending proposal sources;
- the same source revision with conflicting normalized content is quarantined and never resolved by last-write-wins.

The Campaign Knowledge transaction applies the projection/proposal change and its idempotency receipt together. Complete state-replacement fact sets make skipped intermediate revisions recoverable: the latest accepted revision fully describes that stream's current projected state without replaying every delta. One quarantined stream cannot block unrelated sessions, streams, or campaigns.

Stream plus facet identity prevents transport duplicates without confusing semantic similarity with source identity. Campaign Knowledge preserves unchanged facet-to-proposal mappings across reorder and newer complete-set revisions, and it may group semantically related facets for review without collapsing their independent source histories. Removing one facet withdraws only that source support; a pending proposal remains while another eligible facet supports it. A new or materially changed facet requires a new review decision and cannot inherit prior acceptance/rejection. Retraction never rolls back verified Campaign Knowledge created by a member.

### Failure, Replay, And Rebuild

The dispatcher acknowledges an intent only after Campaign Knowledge commits the idempotent result. A crash before acknowledgement causes safe redelivery. Transient failures remain durable and retry with bounded leases and backoff. A malformed or unsupported contract, cross-campaign mismatch, conflicting same-revision payload, or invariant violation is quarantined with content-free diagnostics and requires explicit repair or replay; it is never silently dropped.

Within an otherwise valid complete fact set, a source target that is no longer available receives an idempotent terminal item disposition and contributes no current Appearance or Backlink; it does not block eligible items in that stream or change the frozen Campaign Record artifact. Archived targets remain eligible for current authorized resolution under ADR-026. A cross-campaign target or malformed stream still quarantines rather than being treated as ordinary unavailability. A rejected projection remains operator-visible by identifiers and failure class and can be retried after repair.

Campaign Record remains the rebuild authority. Every source revision transaction also advances an opaque, Campaign Record-wide monotonic Knowledge Integration Checkpoint; this checkpoint proves export/catch-up completeness but does not impose delivery order or replace per-stream revisions. Starting a reconciliation export captures a checkpoint plus a durable, lease-bounded manifest of current stream identities and exact revisions at that checkpoint. Its opaque cursor pages that immutable manifest, so concurrent publication or replacement cannot change page membership; required fact-set revisions remain readable to that export until completion or bounded abandonment.

Creating the export also registers a Campaign Record-owned reconciliation retention lease at its capture checkpoint. While any lease remains active, acknowledgement or ordinary compaction cannot remove integration-journal entries strictly after the oldest capture checkpoint or the exact source revisions those entries require. Campaign Knowledge builds an undiscoverable shadow projection generation from the complete manifest, then replays immutable journal pages strictly after the captured checkpoint through a later promotion checkpoint. A dispatcher/reconciliation fence ensures the shadow has applied every journal entry through that promotion checkpoint before atomic promotion and that later entries route to the promoted generation; no change can fall between catch-up and promotion. Promotion, explicit abort, or lease expiry releases that reconciliation's pin; abort/expiry discards its shadow before compaction can advance. Source/campaign deletion invalidates and aborts any reconciliation pin that would retain deleted sensitive payload, then requires a fresh export rather than extending deletion retention.

An interrupted/partial export never retracts or replaces the active generation. Rebuild can omit absent streams because the shadow starts empty, never infers identities from legacy plain text, and preserves source-facet mappings by their stable identities. Normal delivery remains globally unordered because per-stream revisions still decide effects.

Reconciliation export/replay is available only to the same server-only, campaign-scoped integration/reconciliation authority; it is not a member or generic data-export API. Shadow generations are not user-readable before promotion and fail closed. Failed, expired, or abandoned exports and shadows receive bounded cleanup, and source/campaign deletion applies across active and shadow generations. Campaign Knowledge projections and pending source facets are disposable and reconstructible; content-free reviewed-decision audit and verified Codex mutations follow their separate retention rules rather than being reconstructed from source payloads.

The immediate local/Hetzner path uses the shared Postgres runtime for Campaign Record's durable outbox and worker claims while preserving table ownership. A future Cloudflare adapter may relay committed intents through Cloudflare Queues, but the outbox remains authoritative until Campaign Knowledge acknowledges the effect. Redis, a message broker, and network-separated services are not introduced by this decision.

### Authorization, Deletion, And Privacy

The original source command records that authorization succeeded, but asynchronous delivery uses a narrowly scoped internal integration authority rather than pretending the initiating actor is still present or still a member. It is not Campaign Membership or an Operator Grant, is not exposed through member-facing drivers, and cannot be reused for a user read or command. Campaign Knowledge validates trusted dispatcher provenance, campaign scope, source identity, and revision; an in-process adapter relies on explicit server-only wiring, while any later external relay must authenticate the transport envelope. This authority can apply only the bounded projection/proposal-source contract; it cannot accept a proposal, create verified knowledge, or decide a member review. Current member authorization is still required for every user read, proposal review, or current Codex action.

Appearance and Backlink projections are discovery indexes, not authorization decisions and not proof that source material still exists. After current Membership and Access authorization, server orchestration creates a lease-bounded `Knowledge Discovery Read Basis` that names one immutable Campaign Knowledge projection generation/revision and one Campaign Record source-eligibility snapshot revision. Campaign Knowledge returns bounded candidate-locator pages from that fixed generation; Campaign Record batch-resolves unique campaign-scoped locators against that fixed eligibility snapshot.

Pagination uses a short-lived, unguessable confidential server-side handle, not a decodable signed cursor. Its bounded server state binds authenticated consumer, discovery purpose, campaign, both basis identities, query fingerprint/order, and scan position; the handle contains no plaintext query, campaign content/metadata, locator, or basis value. It is carried only in a protected request body, never a URL/referrer, and neither handle nor state enters access logs, analytics, telemetry, or generic caches. Page use is forward-only: a successful use consumes the current handle and returns one successor under the original fixed expiry; an idempotent retry may reproduce the recorded response/successor but cannot advance twice or extend the lease. Cross-consumer/purpose/campaign reuse, expiry, membership revocation, retired state, or either context's unavailability fails closed and requires a fresh scan.

Application orchestration iterates those fixed candidate pages to fill an accessible page. A completed count is exact for the named pair of independently captured read bases, not a claim of one distributed cross-context snapshot or perpetual present-time truth. A source deletion committed before Campaign Record issues the eligibility basis is excluded; a read already linearized on an earlier basis may finish, while evidence navigation and content retrieval always perform a fresh separately authorized Campaign Record read. Proposal acceptance additionally uses its separate current Proposal Source Basis. A projection never stores a route, stable public URL, transcript/evidence text, audio location, or private display snippet.

Deleting or making a Campaign Record source ineligible commits its product-surface removal and empty/retraction fact-set intents atomically for every affected session-generated source slot/facet and, when policy permits, any affected official stream. It also invalidates affected discovery handles before the command returns; only a server composition call already executing may finish, and no successor cursor remains usable. ADR-005 still fences late Session Processing outcomes so they cannot recreate facts or intents. The source becomes unavailable through Campaign Record immediately even if Campaign Knowledge has not consumed the retraction. Until convergence, stale projection/proposal rows cannot expose the deleted source to a newly linearized read because current authorized composition filters unresolved/ineligible locators; Campaign Record also stops issuing Proposal Source Bases. Only that already-executing read or a trusted acceptance call already running on its documented invocation-bound basis may finish across the deletion race. Retraction then makes source evidence unavailable without undoing resulting member-verified Campaign Knowledge.

Knowledge Integration Intents, bounded source facts, projections, shadow generations, discovery-handle state, and proposal contents are sensitive campaign material. Their payloads stay out of logs, analytics, operator cost views, generic caches, and generic dead-letter tooling. Retraction removes the deleted source facet and its sensitive candidate payload from every projection generation. A sole-source pending proposal is deleted; a multi-source pending proposal retains only still-eligible source content. Accepted/rejected proposal records retain at most content-free audit unless accepted content now exists independently as member-verified Campaign Knowledge. Campaign deletion removes all discovery handles, proposal, projection/shadow, export, outbox, and verified campaign-knowledge content. Operational records may retain content-free intent/source identities, revisions, states, attempt counts, lag, and failure classes under bounded retention; a content-free idempotency tombstone may remain only under the accepted retention policy.

## Alternatives Considered

- Fully synchronous cross-context projection: gives immediate backlinks, but couples Campaign Record availability to Campaign Knowledge and still cannot atomically guarantee both independently owned writes without weakening the context boundary.
- Fully asynchronous delivery without synchronous source validation: keeps the write path short, but permits forged, stale, or cross-campaign references and delays actionable member feedback already required by ADR-026.
- Publish an event only after the source commit without an outbox: simple when healthy, but a crash between database commit and publish permanently loses the projection change.
- Let Campaign Knowledge scan Campaign Record tables: avoids delivery machinery, but violates persistence ownership, creates hidden coupling, and bypasses public authorization and source-eligibility rules.

## Rationale

The hybrid keeps interactive trust decisions synchronous while moving rebuildable derived work off the member's critical path. A Campaign Record-owned transactional outbox closes the commit/publish loss window; at-least-once delivery plus source revisions closes duplicate and ordering races; authorized source resolution prevents stale projections from becoming privacy or truth boundaries.

## Consequences

### Positive

- Session editing, publication, correction, and deletion remain available during Campaign Knowledge projection outages.
- Appearance, Backlink, retraction, and proposal ingestion facts cannot be lost after a successful source commit.
- Projection delivery is replayable, idempotent, and provider/runtime independent.
- Campaign Record remains authoritative for evidence while Campaign Knowledge remains authoritative for knowledge and proposal review.
- Source deletion is enforced for every newly linearized read before asynchronous projection convergence; only an already-running basis-bound read has the documented race.

### Negative / Risks

- Backlinks and proposals are eventually consistent and need honest pending/lag handling.
- Two contexts store source/projection identifiers and idempotency state, with explicit sensitive-data retention duties.
- Dispatch, quarantine, reconciliation, and rebuild paths add operational complexity.
- Malformed, conflicting, or cross-campaign source data can leave a quarantined item/stream that requires repair or deliberate acknowledgement.
- A later change to generated-candidate eligibility or the one-member review rule would require explicit compatibility handling for pending source facets and review decisions.

## Reversibility

The core contracts are transport-neutral. A Postgres outbox dispatcher can later relay through a managed queue without changing source ownership, idempotency, or read authorization. Moving to synchronous delivery would remove availability and replay guarantees and would require a superseding ADR. Splitting contexts into services later remains possible because no transaction spans their persistence.

## Validation

Later task breakdown and implementation must include:

- Campaign Record core tests proving publication/correction produces a complete latest-official fact set, adopted generated-source slots produce independently revisioned complete candidate sets, and every replacement or empty/retraction state atomically yields the correct non-reused stream revision, integration checkpoint, and Knowledge Integration Intent;
- generated facet tests for provider-order independence, exact-equivalent identity preservation, exact-duplicate collapse, reordering, addition, partial removal, materially changed successor identity, distinct evidence, duplicate-similar suggestions, multiple supporting streams, regeneration, and rebuild preservation without inherited review decisions;
- Campaign Knowledge core tests for exact duplicate, stale revision, missing intermediate revision, newer complete replacement, target move, item-level unavailable target, empty retraction, same-revision conflict quarantine, stream isolation, semantic grouping without source collapse, pending withdrawal, and accepted/rejected audit plus verified-knowledge preservation;
- dispatcher contract/integration tests for claim leases, acknowledgement-after-commit, crash redelivery, retry/backoff, superseded source resolution, quarantine, and no direct cross-context persistence access;
- deletion tests proving every affected generated-source slot/facet and applicable official stream retracts, newly linearized reads become unavailable immediately, documented in-flight read/accept races cannot expose fresh evidence, sole-source pending proposal content is deleted, multi-source content retains only eligible facets, accepted/rejected records become content-free audit, verified knowledge is not rolled back, campaign deletion removes all campaign content, and sensitive intent/projection/export/shadow payloads follow deletion and retention;
- reconciliation/rebuild tests proving an immutable checkpointed manifest plus strictly-after catch-up reproduces projections, writes/deletions at page and catch-up boundaries cannot be lost, intent acknowledgement/compaction cannot pass the oldest active retention floor, exact journal/source revisions remain pinned during delayed catch-up, source deletion aborts conflicting pins, promotion/abort/expiry releases pins safely, a partial rebuild cannot retract current rows, promotion fencing cannot miss later journal entries, absent streams remain absent, facet mappings survive, legacy plain text is never inferred, shadows are undiscoverable, and failed/expired rebuilds clean up;
- authorization and tenant-isolation tests for internal integration/reconciliation provenance, server-only entry points, same-campaign enforcement, current member reads/review, revoked initiating members, denied source locators, and forbidden member/operator access to exports or shadows;
- fail-closed read-composition tests for fixed projection/eligibility bases, unguessable confidential handle state and consumer/purpose/campaign/query binding, tamper/cross-consumer rejection, body-only transport and log/analytics/referrer/cache redaction, forward-only/idempotent retry without lease extension, concurrent projection/source mutation, filtered page filling without skip/duplicate inside the basis, count exactness for the named basis pair, membership recheck, expiry/restart, Campaign Record outage, deletion invalidation/replay, the already-executing race, and fresh evidence-navigation denial;
- generated-proposal tests proving Session Processing writes only to Campaign Record outcomes, Entity Reference Proposals never enter Campaign Knowledge ingestion, combined suggestions split into two review actions, exact source duplicates ingest once, provider content stays unverified/inert/escaped, generated Markdown/routes/URLs do not become links, external references require explicit review plus allowed-scheme normalization, invocation-bound Proposal Source Bases cannot be forged/cached/replayed or used after deletion, an already-running acceptance race has the documented result, and Knowledge Proposal acceptance never writes Campaign Record;
- local Postgres integration evidence for atomic source/outbox persistence and concurrent dispatcher claims, with any future queue adapter covered by the same delivery contract;
- observability/redaction tests for pending age, projection lag, retries, quarantine, and repair without campaign content, labels, evidence text, proposal text, prompts, provider payloads, or stable private URLs;
- terminal browser evidence that a successful source save survives projection delay, eventual backlink/proposal convergence becomes visible, and deleted/denied evidence never becomes reachable.
