# Campaign Knowledge Context

## Purpose

The Campaign Knowledge context owns durable, reusable campaign facts and identities across sessions. It provides the Campaign Codex, participant and player-character continuity, stable references, and campaign spell policy while leaving session evidence and publication to Campaign Record.

## Ubiquitous Language

| Term                      | Meaning                                                                                                                                 | Notes                                                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Campaign Codex            | The campaign-scoped collection of verified reusable knowledge.                                                                          | Shared with invited members through M005.                                                                              |
| Codex Entry               | One typed campaign entity with stable identity and lifecycle.                                                                           | Examples include Player Character, NPC, place, faction, creature, item, spell, or another named concept.               |
| Canonical Name            | The current primary display name for a Codex Entry.                                                                                     | Renaming must not change stable identity.                                                                              |
| Alias                     | An alternate name or spelling associated with a Codex Entry.                                                                            | May improve resolution and processing recognition.                                                                     |
| Recognition Hint          | A name, phrase, or pronunciation aid eligible for processing context.                                                                   | Derived from verified campaign knowledge rather than maintained as a second list.                                      |
| Stable Entity Reference   | A campaign-scoped Codex identity that can resolve independently from mutable display text.                                              | Campaign Record freezes occurrence text and type under ADR-026.                                                        |
| Reference Candidate       | An authorized, revision-identified Campaign Knowledge view used to create an Entity Reference Occurrence.                               | Carries stable identity, suggested label, trusted type, and source knowledge revision.                                 |
| Validated Reference Basis | The server-derived identity, type, and exact source revision returned after commit-time candidate validation.                           | The only trusted Campaign Knowledge input to a Campaign Record occurrence command.                                     |
| Source Knowledge Revision | The entry-level revision that identifies the Campaign Knowledge state used by a Reference Candidate.                                    | Opaque non-content-bearing provenance/concurrency identity, not a full snapshot.                                       |
| Knowledge Proposal        | An evidence-backed unverified new entry, alias, or relationship suggested by adopted current-session material.                          | One invited member may explicitly accept it at current source/proposal/entity revisions; generation never verifies it. |
| Proposal Source Basis     | A server-derived Campaign Record source-eligibility basis obtained after current Membership and Access authorization for acceptance.    | Request-bound, not reusable/client-echoed, and not a cross-context lock.                                               |
| Proposal Source Facet     | One projected Campaign Record-generated candidate source mapped by its stable stream and facet identities to Knowledge Proposal review. | The proposal decision itself or semantic deduplication.                                                                |
| Applied Source Revision   | The highest non-reused ordered Campaign Record Knowledge Source Revision applied for one source stream.                                 | Not the entry-level Source Knowledge Revision; stored atomically with the source effect.                               |
| Projection Read Basis     | A lease-bounded immutable active projection generation/revision used for one paginated discovery scan.                                  | Not authorization or a distributed present-time snapshot.                                                              |
| Table Participant         | A real person heard in a recording, linked to a Campaign Member or represented as an unlinked guest.                                    | Supporting speaker/attendance identity only; no standalone Codex page or general reference eligibility.                |
| Player Character          | A fictional campaign Codex entry that may be linked to a Table Participant.                                                             | Referenced by character name; not a Campaign Member or access identity.                                                |
| Relationship              | A verified campaign-scoped connection between knowledge identities.                                                                     | Conflicts require review rather than silent replacement.                                                               |
| Appearance                | A derived current projection that a knowledge identity appears in a session's latest official fact set.                                 | The source artifact and immutable version history remain owned by Campaign Record.                                     |
| Backlink                  | A derived current locator from Campaign Knowledge identity to eligible Campaign Record evidence.                                        | Not authorization, copied evidence content, or a stable public route.                                                  |
| Campaign Spell Policy     | Independently revisioned campaign-scoped decisions that mark exact spell versions allowed, restricted, or banned.                       | Separate from spell origin and catalog activation.                                                                     |
| Homebrew Spell            | A stable campaign-scoped spell identity created by invited members with append-only meaningful revisions.                               | Distinct from a licensed catalog lineage and release.                                                                  |
| Spell Lineage Identity    | Stable logical identity across explicitly mapped compatible spell versions.                                                             | Licensed lineages are source-scoped; homebrew identities are campaign-scoped.                                          |
| Spell Version Identity    | An immutable exact licensed version or homebrew revision targeted by campaign policy.                                                   | Never reused for materially different content.                                                                         |
| Catalog Release           | One immutable complete licensed snapshot such as SRD 5.2.1.                                                                             | Publication makes it available; campaign adoption remains deliberate.                                                  |
| Campaign Catalog Binding  | The licensed Catalog Release selected for one campaign's unified spell catalog.                                                         | Does not copy or grant mutation authority over licensed records.                                                       |
| Knowledge Projection      | A bounded representation of verified knowledge for autocomplete, processing context, or another explicit consumer.                      | Does not expose Campaign Knowledge persistence models.                                                                 |
| Spell Catalog             | Versioned licensed, edition-, locale-, and source-aware reference snapshots consumed through a read-only port.                          | ADR-028 keeps it as a driven adapter until an independent lifecycle emerges.                                           |

## Ownership

- Owns Codex Entry identity and lifecycle, canonical names, aliases, recognition hints, relationships, Knowledge Proposals, conflicts, verification state, entry-level source revisions, and current reference resolution.
- Owns Table Participant and Player Character identity plus their campaign-scoped links.
- Owns appearance/backlink projections, Proposal Source Facets and their proposal mappings, and applied-source receipts while Campaign Record owns source stream/facet identities, fact sets, eligibility, session material, and evidence.
- Owns campaign spell-policy revisions, campaign Catalog Release binding, campaign-scoped Homebrew Spell identity/revisions, and the unified Campaign Spell Catalog query contract.
- Owns knowledge projections exposed to authoring and processing orchestration.
- Does not own campaign membership, authentication, session audio, transcripts, campaign logs, evidence timestamps, publication, processing jobs, or provider calls.
- Does not own global licensed source artifacts or Catalog Release ingestion; it consumes immutable licensed snapshots through a read-only port.

## Public Contracts

- Create, inspect, edit, archive, list, and search Campaign Codex entries for an authorized campaign member.
- Resolve aliases and autocomplete queries to campaign-scoped, revision-identified Reference Candidates.
- Validate a Reference Candidate's authorization and same-campaign visibility before its reference eligibility and expected source revision, then return a core-owned Validated Reference Basis without exposing persistence types.
- Resolve a stored stable identity for an authorized current read as active, archived, or generically unavailable without requiring Campaign Record to change its frozen occurrence.
- Support Table Participants only inside speaker/attendance resolution, and manage Player Characters, links, and relationships without changing campaign membership.
- Record, inspect, accept, or reject knowledge proposals and conflicts.
- Produce internally consistent, revision-identified bounded knowledge projections for processing-context composition and other named consumers, including eligible non-biometric Table Participant names and aliases when requested.
- Idempotently replace one complete official-session or generated-candidate source contribution by stable stream identity and ordered revision, including an explicit empty retraction.
- Return bounded candidate-locator pages from one Projection Read Basis; application orchestration combines it with Campaign Record's Source Eligibility Read Basis before returning accessible rows, details, navigation, or a completed basis-relative count.
- Accept a session-derived Knowledge Proposal only with a current server-derived Proposal Source Basis, current proposal revision, and any affected current entity revision.
- Create and append Homebrew Spell revisions, change campaign policy through revision guards, bind a campaign deliberately to an available Catalog Release, and return one authorized unified Campaign Spell Catalog composed from licensed versions, current homebrew revisions, and current policy.

## Policies And Invariants

- Only Membership and Access may decide whether a person is an invited campaign member.
- Every invited member has the same Campaign Knowledge authority through M005.
- A Table Participant or Player Character link never grants or removes product access.
- Only active, reference-eligible Codex Entries may produce general authoring Reference Candidates. Player Characters participate as Codex Entries by character name; Table Participants never appear in general autocomplete or become Entity Reference Occurrences.
- Stable identity survives canonical-name and alias changes.
- Codex and Homebrew Spell stable identities are campaign-scoped, never reused, and cannot be attached to an artifact from another campaign.
- Source Knowledge Revision is entry-level and carried by the Reference Candidate, so an unrelated Codex change cannot make an authoring choice stale.
- A Source Knowledge Revision is never reused for the same entity and changes on every reference-relevant mutation, including canonical-name or alias presentation, type, lifecycle or reference eligibility, archive, and deletion/tombstone state.
- Candidate creation or validation returns one indistinguishable unavailable result for denied, missing, deleted, hidden, and foreign-campaign targets. Only an authorized, visible, same-campaign target may disclose stale-revision or not-referenceable detail.
- Client-provided or provider-provided type and revision values are not trusted. Only the Validated Reference Basis supplies the type and exact source revision that Campaign Record may freeze.
- A stale Reference Candidate is rejected explicitly and is never silently retargeted or refreshed to another entity.
- Rename, type correction, archive, or later deletion never pushes a rewrite into a Campaign Record occurrence.
- Current denied, missing, deleted, or hidden targets resolve to one generic unavailable result that does not reveal current entity metadata or existence.
- Generated proposals cannot overwrite verified knowledge without invited-member review.
- A generated Knowledge Proposal source is eligible only from an adopted current-session result with an eligible evidence locator, a supported bounded suggestion kind, and a current source. Deleted, withdrawn, stale, unsupported, evidence-free, or already-verified equivalent material is not actionable proposal work.
- Provider confidence may order proposal attention but cannot create verified knowledge or bypass current source, proposal, and affected-entity revision checks.
- One currently authorized invited member's explicit acceptance is sufficient through M005; no vote, quorum, or special curator role is required.
- New-entry proposals carry no provider-created stable identity. Alias and relationship proposals target current campaign identities, and a relationship is actionable only when its endpoints are verified. Combined entry, alias, relationship, and occurrence suggestions remain related but independently accepted actions.
- Internal projection authority may apply only bounded source facts and receipts; it cannot accept a proposal, create verified knowledge, or decide member review.
- Applying a source revision and its receipt is atomic: an exact duplicate succeeds idempotently, an older revision is a no-op, a newer complete set replaces the prior contribution, an empty set retracts it, and conflicting content for the same revision is quarantined.
- Source-facet identity is independent from semantic grouping. Reorder/exact-equivalent replacement preserves the mapping; removal withdraws only that facet, and a new/materially changed facet requires a new review decision rather than inheriting accepted/rejected state. Multiple eligible facets may support one review presentation without losing independent provenance.
- A projection, count, proposal source, or Backlink is not authorization. Current reads and evidence navigation re-establish membership and current Campaign Record source eligibility.
- Discovery uses a short-lived confidential server handle bound to consumer/purpose/campaign, immutable Projection and Source Eligibility Read Bases, query fingerprint/order, and scan position. It contains no plaintext metadata, is body-only/log-cache-free, advances forward-only under fixed expiry, and is invalidated by affected deletion. Membership is rechecked per page; expired/retired bases or outage fail closed. Count exactness is relative to that named basis pair.
- Generated proposal text is bounded inert untrusted data and is escaped in every rendering/export context. Generated Markdown, routes, and URLs are not links or identity; an external reference requires explicit member review plus allowed-scheme validation and canonical normalization.
- A Proposal Source Basis is trusted only when supplied directly by server orchestration for one acceptance invocation and when its actor, campaign, source stream/revision, proposal/revision, and affected target/revision match the command. It is never persisted or replayed. A source deletion may race only an already-running trusted acceptance; retraction makes the evidence unavailable but does not roll back the accepted knowledge.
- Campaign Knowledge must not mutate Campaign Record drafts, transcripts, evidence, or published versions.
- A Knowledge Projection contains only the bounded facts needed by its named consumer.
- Retraction removes a deleted source facet and its candidate payload from active and shadow generations. Sole-source pending proposals are deleted; accepted/rejected records retain at most content-free audit, while independently verified Campaign Knowledge is not rolled back. Campaign deletion removes all campaign proposal, projection/shadow, export, and verified-knowledge content.
- Reconciliation shadows are server-only and undiscoverable until atomic promotion; failed, expired, or abandoned generations receive bounded cleanup.
- Licensed Catalog Releases and Catalog Spell Versions are immutable. Publication is atomic, a conflicting replay is rejected, and no campaign query may observe a partial release.
- Spell lineage, exact spell version, Catalog Release, Homebrew Spell revision, and Campaign Spell Policy revision are distinct identities. A materially changed licensed or homebrew spell receives a new version rather than overwriting history.
- Licensed cross-release lineage comes only from a trusted versioned transition manifest, never fuzzy title matching. Same-name licensed and homebrew spells remain distinct.
- Campaign Spell Policy targets an exact Spell Version Identity. Publishing a later release never changes policy; a deliberate campaign migration may carry it forward only to a manifest-verified unchanged successor through a new policy revision.
- The first licensed release is SRD 5.2.1 with validated English and French representations. Locale selection changes presentation only and never mutates spell identity, campaign policy, or user-authored campaign content.
- The unified catalog row carries a typed `licensed_srd` or `homebrew` origin and precise release/revision provenance. Presentation must not imply that Mementos is endorsed by the licensed source publisher.
- A licensed-catalog outage returns an explicit incomplete/unavailable state. It cannot produce a false exact count or successful bulk action over missing licensed rows; authorized homebrew and retained policy remain usable when Campaign Knowledge persistence is healthy.

## Boundaries And Relationships

- `Campaign Knowledge -> Membership and Access`: requests campaign-material authorization before a person exposes or changes knowledge; ADR-027's server-only projection command uses only its narrower internal authority.
- Application orchestration mediates synchronous `Campaign Record` and `Campaign Knowledge` validation, resolution, and proposal-review checks. A separate application dispatcher claims Campaign Record-owned durable intents, resolves bounded complete source fact sets through its public API, submits Campaign Knowledge-owned idempotent replacement commands, then acknowledges or reschedules without accessing either context's tables.
- Application orchestration requests one internally consistent, revision-identified processing projection; Session Processing captures selected exact values in a run-scoped immutable snapshot and never queries Campaign Knowledge persistence during execution or retry.
- `Campaign Knowledge -> Spell Catalog`: reads locally available immutable licensed snapshots through a core-owned port. Ingestion is an offline or trusted administrative release operation with pinned artifacts, license/attribution provenance, staged validation, atomic publication, and rollback; member request paths never fetch D&D Beyond.

## Open Questions

- No current boundary question blocks planning. ADR-028 requires a new boundary review if multiple publishers/license regimes, independent editorial workflows, several command consumers, or independent deployment needs emerge.
