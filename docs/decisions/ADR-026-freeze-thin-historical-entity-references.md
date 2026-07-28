# ADR-026: Freeze Thin Historical Entity References

**Status:** accepted
**Date:** 2026-07-21
**Related Milestone/User Stories:** Accepted M003–M005 product horizons; formal Milestones and User Stories not yet planned
**Affected Contexts:** Campaign Record, Campaign Knowledge, Membership and Access, Session Processing
**Extends:** [ADR-007: Snapshot Campaign Log and Transcript on Publication](ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-016: Use Mistral Small 4 for Campaign Log Generation](ADR-016-use-mistral-small-4-for-campaign-log-generation.md), [ADR-023: Promote Campaign Knowledge To A Bounded Context](ADR-023-promote-campaign-knowledge-to-a-bounded-context.md), [ADR-024: Capture Immutable Processing Context Per Run](ADR-024-capture-immutable-processing-context-per-run.md)
**Extended by:** [ADR-027: Use A Transactional Outbox For Campaign Knowledge Collaboration](ADR-027-use-a-transactional-outbox-for-campaign-knowledge-collaboration.md), which resolves delivery of current appearance/backlink/retraction fact sets and Campaign Knowledge-directed proposal sources.

## Context

The accepted Campaign Codex direction requires authoring-time autocomplete, links from session material to stable campaign identities, and immutable published history. Those needs pull in different directions: a Codex entry's canonical name, type, and lifecycle can change, while a reviewed transcript, evidence item, draft revision, or published session record must continue to show what its author actually wrote at that point in time.

A live identity alone preserves the target but lets a later rename or type correction rewrite historical presentation. Copying a complete Codex entry into every occurrence preserves history but duplicates descriptions, aliases, relationships, external references, and future fields that the source artifact does not own. Persisting a route or Markdown URL would couple domain identity to presentation and still would not define archive, authorization, or missing-target behavior.

The architecture therefore needs one small cross-context reference contract that preserves historical meaning without turning Campaign Record into a second Campaign Knowledge store.

## Decision

Campaign Record owns a versioned `Entity Reference Occurrence` in each transcript, evidence item, campaign-log draft revision, or published artifact that contains a reviewed reference. Its semantic reference envelope contains exactly:

- the stable, campaign-scoped Campaign Knowledge entity identity;
- the frozen authored display label for that occurrence;
- the frozen Campaign Knowledge entity type selected for that occurrence;
- the opaque source knowledge revision of the Campaign Knowledge reference candidate used to create it.

The enclosing Campaign Record artifact supplies campaign scope. The stable identity is never reused and must belong to that same campaign. Serialized artifact contracts remain versioned so future readers can preserve unknown entity types with a generic fallback, but serialization metadata is not additional copied Codex knowledge.

The authored display label is the exact bounded text accepted for that occurrence. It may be the canonical name, an alias, or deliberately different readable wording. It is inert Campaign Record text, not markup, executable content, a nested link, or a request to rename the Codex entry; every HTML, Markdown-like export, and other presentation context escapes it appropriately. The frozen type is the trusted Campaign Knowledge type at selection time. The source knowledge revision is the opaque, non-content-bearing entry-level provenance and concurrency identity carried by the Reference Candidate; it is not a transient candidate token, a hash of private entry content, a campaign-global revision, a full entity snapshot, or a promise that Campaign Knowledge will retain a dereferenceable historical snapshot forever.

For one stable entity identity, Campaign Knowledge never reuses a source knowledge revision. It changes the revision whenever a reference-relevant mutation could change a candidate or current resolution, including canonical name or alias presentation, entity type, lifecycle or reference eligibility, archive state, and deletion/tombstone state. Physical absence still resolves as unavailable even if no tombstone revision remains.

The envelope does not copy the current canonical name, aliases, description, recognition hints, relationships, external references, current lifecycle status, internal route, or application URL. A stored identity is structured domain data. `@` autocomplete, Markdown-like `[label](reference)` export, and any internal navigation shape are presentation concerns and never become the authoritative identity.

### Ownership And Write Contract

Campaign Knowledge owns entity identity, canonical name, current type and lifecycle, source revision, autocomplete candidates, and current authorized resolution. Campaign Record owns the occurrence, frozen envelope, artifact placement, draft history, and publication snapshot.

An authorized application driver creates or replaces an occurrence through public core contracts:

1. Membership and Access authorizes the actor for the Campaign Record artifact and Campaign Knowledge material.
2. Campaign Knowledge returns a campaign-scoped `Reference Candidate` containing the stable identity, suggested display label, trusted type, and entry-level source knowledge revision.
3. The driver submits only the candidate identity and expected revision for server-side validation plus the member's bounded authored label; a client echo of type or revision is never trusted reference content.
4. Campaign Knowledge first establishes authorization and same-campaign visibility, then validates reference eligibility and expected source revision. Success returns a core-owned `Validated Reference Basis` containing the authoritative stable identity, type, and exact source revision.
5. The driver maps only that server-derived basis plus the authored label into a Campaign Record-owned command. It does not pass Campaign Knowledge persistence or transport types into Campaign Record. Campaign Record separately applies its existing artifact or draft-revision concurrency guard before storing the frozen envelope.

Denied, missing, deleted, hidden, and foreign-campaign candidate targets produce one indistinguishable external `unavailable` result before any revision or lifecycle detail is returned. Only a currently authorized, visible, same-campaign target may return a specific stale-revision or not-referenceable result. Campaign Record artifact conflicts are likewise disclosed only after artifact authorization. Every failure preserves the authored text and pending choice so the member can refresh or leave it as plain text. A stale candidate is never silently retargeted or upgraded to a different entity. There is no distributed transaction or cross-context lock: if the entity changes immediately after successful validation, the historical envelope remains valid and its later live resolution reports the new current state.

A mutable draft can deliberately replace or refresh an occurrence through a new guarded draft revision. Campaign Knowledge never pushes an automatic rewrite into Campaign Record. Publication freezes the occurrence with the rest of the official version.

### Read And Resolution Contract

Campaign Record can render an authorized artifact from its frozen envelope even when Campaign Knowledge is temporarily unavailable. Historical and published views use the frozen label and type by default.

After authorizing the current reader, application orchestration may resolve the stable identity through Campaign Knowledge and enrich the read result without writing it back:

- `active`: the frozen label links to the current authorized Codex entry; current name or type may be shown only as supplemental current information;
- `archived`: the frozen label remains and the authorized link or reference is visibly marked archived;
- `unavailable`: the frozen label remains, the target is not linked as current material, and the surface shows one generic unavailable state.

Denied, missing, deleted, and deliberately hidden targets collapse to the same unavailable result. Resolution must not reveal the current name, type, lifecycle state, or even whether an entity still exists to a reader who lacks current authorization. An authorized archive does not cascade into Campaign Record. A rename, type correction, archive, later deletion, resolver outage, or future access-policy change never mutates an existing occurrence or published version.

An infrastructure or resolver failure is not evidence that a target is unavailable. The caller renders the frozen envelope without current enrichment and may show a generic temporary-resolution state; it does not assert that the entity is missing, denied, or archived.

The current resolved view is ephemeral Campaign Knowledge material. It is not part of Campaign Record's immutable snapshot, and the source knowledge revision does not require a historical Codex lookup for the occurrence to remain readable.

### Generated And Legacy Material

Provider text, raw link syntax, or a provider-suggested entity identity is never authoritative. Session Processing may emit a Generated Entity Reference Candidate only when the identity and source revision validate against the immutable Processing Context Snapshot supplied to that run. That Campaign Record-owned review item remains an unverified Entity Reference Proposal until normal current Campaign Knowledge validation and invited-member review create a Campaign Record occurrence. A distinct Generated Knowledge Suggestion may propose Campaign Knowledge-owned state under ADR-027, but it cannot invent a stable identity for a new entry or silently attach one to Campaign Record material.

Existing M001/M002 plain text and legacy vocabulary remain readable as plain text. Migration must not infer identities, auto-link old material, or rewrite published artifacts. A member may explicitly add a reference to a mutable successor draft, producing a new revision or published version under existing Campaign Record rules.

### Explicitly Deferred

This decision does not choose which Campaign Knowledge entity kinds are referenceable. ADR-027 subsequently chose the hybrid delivery boundary for occurrence appearances, backlinks, retractions, and Campaign Knowledge-directed proposal sources; exact referenceable kinds remain a separate product/domain decision.

## Alternatives Considered

- Store only stable entity identity and always render the current Codex name and type: smallest payload, but historical wording and meaning drift after a rename or correction.
- Embed the complete Codex entry snapshot in every occurrence: strongest local history, but duplicates unrelated sensitive knowledge, increases migration cost, and couples Campaign Record to the Campaign Knowledge model.
- Store a Markdown link, route, or external URL: readable in raw form, but presentation paths are not durable identity and cannot enforce campaign scope, authorization, archive behavior, or current resolution.

## Rationale

Stable identity plus a frozen authored label, type, and source revision is the smallest envelope that preserves both historical truth and current navigation. It keeps mutable knowledge under Campaign Knowledge, immutable occurrence history under Campaign Record, and access decisions under Membership and Access without copying a full entity or introducing a cross-context persistence dependency.

## Consequences

### Positive

- Published wording and type remain stable across Codex rename, correction, archive, deletion, or outage.
- Authorized readers can still navigate to the current entity and understand archived or unavailable targets honestly.
- Campaign Record can render history without a live Campaign Knowledge dependency.
- Entry-level revisions detect stale authoring choices without conflicts from unrelated Codex edits.
- The contract is compatible with autocomplete, readable export, later backlink projection, and future presentation changes.

### Negative / Risks

- Historical and current labels or types can legitimately differ, so read models and UI copy must distinguish them clearly.
- Reference creation needs two context validations and two independent concurrency decisions.
- The same label and type are intentionally duplicated across occurrences, although the rest of the entity is not.
- Later fine-grained visibility rules must treat the frozen envelope as part of the already-authorized Campaign Record artifact while separately protecting current Codex enrichment.
- Unknown future entity types require a compatibility fallback rather than a reader failure.

## Reversibility

The envelope can later gain a new serialized contract version or optional historical facets without changing the stable identity. A future decision could retain richer Campaign Knowledge revision history and offer an authorized historical detail view, but existing occurrences would remain readable. Moving to current-name-only rendering would be a deliberate product change because it would weaken historical fidelity; adding full snapshots would be a migration rather than a prerequisite.

## Validation

Later task breakdown and implementation must include:

- Campaign Knowledge core tests for campaign-scoped candidate creation, non-reused revisions on every reference-relevant mutation, entry-level revision conflicts, archive/ineligible behavior, authoritative Validated Reference Basis results, current active/archived/unavailable resolution, and denied/not-found/foreign-campaign non-disclosure;
- Campaign Record core tests for frozen inert-label/type persistence, authored-label bounds, draft-revision concurrency, explicit replacement, publication immutability, resolver-outage rendering, and unknown-type fallback;
- application integration tests for tampered candidate type/revision values, forged cross-campaign identities, indistinguishable write-side unavailable results, stale candidate plus stale artifact races, no silent retargeting, and translation from server-derived validated values through public contracts without direct repositories or persistence types;
- generated-candidate tests proving provider identities must exist in the captured snapshot, remain proposals, and pass current validation plus invited-member review before becoming occurrences;
- compatibility tests proving legacy plain text and old published versions remain unchanged;
- presentation and browser evidence for keyboard-operable autocomplete, authored-label preservation and context-appropriate escaping, current authorized navigation, and archived/unavailable states on desktop and mobile;
- redaction tests proving authored labels, current names, aliases, external references, and private Codex content do not enter operational logs or analytics, and denied/missing/foreign-target operations remain indistinguishable outside authorized inspection;
- migration, serialization-version, import-boundary, and no-cross-context-cascade validation.
