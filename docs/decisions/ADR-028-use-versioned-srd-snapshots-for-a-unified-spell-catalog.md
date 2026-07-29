# ADR-028: Use Versioned SRD Snapshots For A Unified Spell Catalog

**Status:** accepted

**Date:** 2026-07-29

**Related Milestone/User Stories:** M005 direction; formal Milestone and User Stories not yet planned

**Affected Contexts:** Campaign Knowledge; licensed Spell Catalog driven adapter

## Context

M005 promises one campaign spell catalog in which invited members can search, filter, review, and apply policy across licensed reference spells and campaign-scoped homebrew spells. The product must keep those origins visibly distinct without forcing members into separate catalog workflows.

Licensed reference content and campaign-owned content have different lifecycles:

- licensed catalog records are global, source-derived, read-only, edition-aware, locale-aware, and subject to attribution and redistribution constraints;
- homebrew spell identities and edits are mutable, private, campaign-scoped Campaign Knowledge;
- campaign spell policy is also campaign-scoped and changes independently from either spell origin;
- a later source release must be importable as one complete batch without mutating prior history, homebrew content, or policy silently.

The first accepted licensed source is Wizards of the Coast's [System Reference Document 5.2.1](https://www.dndbeyond.com/srd) for the revised fifth-edition rules, using the official [English](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf) and [French](https://media.dndbeyond.com/compendium-images/srd/5.2/FR_SRD_CC_v5.2.1.pdf) artifacts published under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The source release and license are independently versioned, and future source releases may change, add, or remove spells.

The existing architecture already gives Campaign Knowledge ownership of homebrew spell identity and campaign spell policy while treating licensed Spell Catalog data as a read-only driven dependency. There is not yet evidence that the licensed catalog needs an independently operated bounded context.

## Decision

### Boundary And User-Facing Model

Keep the licensed `Spell Catalog` as a read-only driven adapter consumed by Campaign Knowledge through core-owned ports. Do not create a fifth bounded context for M005.

Campaign Knowledge exposes one authorized `Campaign Spell Catalog` service API to member-facing drivers. That API returns one unified, filterable campaign view composed from:

1. the campaign's selected licensed Catalog Release;
2. the campaign's current Homebrew Spell revisions;
3. the campaign's current Spell Policy revisions.

The unified view is a read model, not a shared write model. Licensed records remain immutable and globally reusable; homebrew and policy commands remain campaign-scoped Campaign Knowledge behavior.

Every returned row uses a core-owned tagged origin:

- `licensed_srd`, presented with precise source and release such as `SRD 5.2.1`; or
- `homebrew`, presented as campaign-scoped content.

`Official` is not the stored or primary displayed origin label. A precise source badge avoids implying that Wizards endorses Mementos. A licensed and homebrew spell with the same or similar name remain separate identities unless a later explicit product workflow deliberately relates them.

### Identity And Version Model

Separate these concepts:

- **Spell Lineage Identity:** stable logical identity across compatible versions. A licensed lineage is scoped to its catalog source and an app-owned, versioned import-manifest key. A Homebrew Spell identity is scoped to its campaign.
- **Spell Version Identity:** an immutable exact version within one lineage. It is never reused for materially different content.
- **Catalog Release:** an immutable complete licensed snapshot, such as SRD 5.2.1, containing exact Catalog Spell Versions and localized representations.
- **Source Artifact Revision:** the exact locale-specific upstream artifact and digest used to derive a Catalog Release representation.
- **Homebrew Spell Revision:** an immutable revision under one campaign-scoped Homebrew Spell identity. Meaningful edits append a revision rather than destructively rewriting history.
- **Campaign Spell Policy Revision:** an independently revisioned campaign decision targeting an exact Spell Version Identity.

English and French representations of the same validated SRD spell version share lineage and rules-version identity while retaining their own source-artifact identity, locale, source digest, and transformed-content digest. Choosing a representation for display never mutates spell identity, campaign policy, or campaign-content language.

The importer must not infer cross-release identity from a normalized title or fuzzy similarity. A versioned transition manifest explicitly maps predecessor and successor source records and classifies them as unchanged, changed, added, removed, or ambiguous.

### Licensed Source And Provenance

The first supported Catalog Release is SRD 5.2.1 with its official English and French source artifacts. Each imported release retains:

- catalog source and release identity;
- rules edition;
- source locale and source URL;
- exact source-artifact digest;
- importer/normalization contract version;
- app-owned lineage and version identities;
- transformed-content digest;
- license identity and URL;
- the source-prescribed attribution notice;
- an indication that extraction, normalization, or other changes were made.

Attribution must remain available from the catalog experience and any export that redistributes licensed catalog content. Imported data is limited to fields accepted by product direction and permitted by the source license. A website displaying protected material is not an ingestible source merely because it is technically reachable.

### Import, Publication, And Rollback

Licensed catalog ingestion is an explicit offline or operator-controlled release operation, not a member command and not a runtime fetch from D&D Beyond.

An import:

1. reads pinned source artifacts and a versioned manifest;
2. verifies allowlisted source/license metadata and artifact digests;
3. builds a complete staged Catalog Release;
4. validates required fields, identity uniqueness, locale mappings, attribution, transition mappings, and transformed digests;
5. rejects or quarantines an incomplete, conflicting, or invalid release;
6. atomically publishes the entire valid release as available.

No reader may observe a partially imported release. Import is idempotent for the same release and manifest digest; the same identity with conflicting content is an error, never an overwrite.

Publishing a release makes it available but does not force every campaign to migrate. Each campaign binds its licensed portion of the unified catalog to one available Catalog Release. The initial M005 binding is SRD 5.2.1. Later campaign migration is deliberate and revision-guarded.

Prior releases remain immutable and historically resolvable. Operational rollback changes which release is available or recommended without deleting a release already referenced by campaign policy or history.

### Policy Carry-Forward

Campaign policy targets exact spell versions and never changes merely because a new Catalog Release is published.

During a deliberate campaign migration:

- a trusted transition manifest may carry policy forward to a verified unchanged successor through a new Campaign Spell Policy Revision;
- a changed or ambiguous successor requires explicit review under the campaign's accepted default-policy behavior;
- an added spell receives that accepted default behavior;
- a removed spell remains historically resolvable but is unavailable in the newly selected release;
- Homebrew Spell revisions and policies are untouched.

The importer or UI must not carry policy by matching spell names. The exact default posture and review experience remain product-direction decisions rather than hidden importer behavior.

### Hexagonal Contracts

Campaign Knowledge core owns:

- the unified Campaign Spell Catalog query and result contracts;
- origin, lineage, version-reference, campaign-release-binding, homebrew-revision, and policy-revision semantics;
- authorization-independent domain rules for homebrew revision and policy change;
- typed unavailable, stale-revision, and migration-review outcomes.

Campaign Knowledge defines read-only SPIs for licensed catalog lookup and, when needed for efficient filtering/pagination, a core-owned Campaign Spell Catalog read-model SPI. A Postgres or packaged-snapshot adapter may implement those SPIs. Read optimization must not become command authority or leak database/provider DTOs into core.

Member-facing SvelteKit drivers establish authenticated campaign access through Membership and Access before invoking the Campaign Knowledge service API. Import/activation tooling is a separate trusted administrative driver and cannot read or mutate private campaign policy or homebrew content.

Core code must not import source parsers, filesystem/network clients, Drizzle query builders, SvelteKit, or concrete catalog adapters.

### Runtime And Failure Behavior

Normal application reads use the locally available immutable snapshot. There is no D&D Beyond or third-party catalog network dependency on a member request path.

If the licensed catalog adapter or selected release is unavailable:

- the service returns an explicit typed licensed-catalog-unavailable state;
- it must not claim a complete result set, exact count, or successful batch policy action over missing licensed rows;
- authorized homebrew and retained campaign-policy data remain available when Campaign Knowledge persistence is healthy;
- no fallback source, edition, locale, or release is selected silently.

Operational diagnostics may record release identities, artifact digests, import counts, importer versions, activation state, validation failures, and rollback events. They must not log private homebrew content or campaign policy notes.

### Future Split Trigger

Reconsider a separate Spell Catalog bounded context only when evidence shows an independent business or operational lifecycle, such as:

- several publishers or materially different license regimes;
- editorial correction or catalog-governance workflows;
- independently scheduled ingestion and distribution;
- multiple bounded contexts requiring catalog commands rather than read-only reference data;
- scale or availability requirements that require independent deployment.

## Alternatives Considered

- **Store licensed and homebrew spells as mutable rows in one Campaign Knowledge table:** superficially simple, but it conflates global licensed provenance with campaign-private lifecycle, makes batch overwrite and rollback dangerous, and weakens license/version invariants.
- **Create a separate Spell Catalog bounded context now:** gives independent lifecycle ownership but adds premature service/API, persistence, operational, and migration complexity for one read-only consumer and one licensed source.
- **Fetch licensed spells from a third-party API at runtime:** reduces initial ingestion work but introduces availability, licensing, privacy, reproducibility, version-drift, and vendor-lock-in risks on the primary campaign workflow.
- **Copy every licensed release into every campaign:** simplifies local joins but duplicates immutable data, makes provenance and updates expensive, and risks campaigns diverging through accidental mutation.

## Rationale

Versioned local snapshots provide one efficient member experience while preserving the fundamentally different ownership and lifecycle of licensed, homebrew, and policy data. An atomic release boundary makes ingestion, validation, rollback, and attribution auditable. Exact version references prevent a source update from silently changing what a campaign allowed.

Keeping the catalog behind a read-only port is the smallest reversible architecture that satisfies M005. The unified read model hides storage composition from the UI without erasing domain distinctions.

## Consequences

### Positive

- Members use one catalog, search, filter, and policy workflow.
- SRD releases can be imported, validated, published, and rolled back as complete batches.
- Homebrew edits and campaign policy remain private and independently revisioned.
- Historical spell references remain explainable after catalog updates.
- Runtime availability does not depend on a third-party catalog service.
- The boundary can later be promoted without changing Campaign Knowledge's core-owned catalog contracts.

### Negative / Risks

- Import manifests, explicit lineage mappings, localized representations, and transition validation add delivery work.
- Retaining immutable releases and homebrew revisions requires storage and retention policy.
- Efficient unified filtering and pagination need a carefully tested read model.
- Campaign migration needs explicit UX for changed, added, removed, and ambiguous spells.
- Product direction must still decide the initial campaign-policy posture, bulk-rule precedence, and the precise first displayed metadata/rules fields.

## Reversibility

The read-only port and core-owned version references allow the driven adapter to move from packaged data to Postgres or later to a separate service. Promoting Spell Catalog to a bounded context would preserve source/release/version identities and replace the adapter implementation.

Changing to destructive in-place updates would require discarding accepted history and is not considered a safe reversal. Adding another licensed source or edition requires a new accepted source manifest and may trigger a boundary review.

## Validation

Later task breakdown and implementation must require:

- importer contract tests for pinned artifact digests, license/attribution metadata, locale completeness, required fields, duplicate identities, transformed digests, idempotent replay, conflicting replay, staging isolation, atomic publication, and rollback;
- transition-manifest tests for unchanged, changed, added, removed, ambiguous, renamed, same-name, and cross-locale records without fuzzy identity inference;
- Campaign Knowledge core tests for stable lineage, immutable licensed versions, append-only Homebrew Spell revisions, policy revision guards, exact version targeting, deliberate campaign release migration, unchanged-only policy carry-forward, and review-required changed/ambiguous cases;
- unified read-model tests for licensed/homebrew composition, explicit origin and release metadata, same-name separation, sorting, filtering, pagination, counts, selected locale, missing-locale behavior, and no duplicate or skipped rows;
- authorization and tenant-isolation tests proving that globally reusable licensed data never bypasses campaign authorization for the unified campaign view and that homebrew/policy data never crosses campaigns;
- failure tests proving explicit partial unavailability, no false complete counts or bulk success, no silent source/locale fallback, and continued authorized homebrew access when only the licensed adapter is unavailable;
- attribution tests for the catalog experience and licensed-content exports, including transformation indication;
- a release-gate license-compliance review against the exact English and French source preambles and CC BY 4.0 obligations, including attribution placement, modification marking, endorsement language, and absence of downstream legal or technical restrictions inconsistent with the license;
- import-boundary tests proving core code imports no parser, network, filesystem, Drizzle, SvelteKit, or concrete adapter types;
- French and English component/E2E coverage plus durable desktop/mobile product-surface evidence for one unified catalog, origin/release badges, filters, homebrew creation/editing, policy revision, migration attention, and unavailable states.
