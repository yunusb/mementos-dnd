# ADR-023: Promote Campaign Knowledge To A Bounded Context

**Status:** accepted
**Date:** 2026-07-20
**Related Milestone/User Stories:** Accepted M003–M005 product horizons; formal Milestones and User Stories not yet planned
**Affected Contexts:** Campaign Knowledge, Campaign Record, Membership and Access, Session Processing

**Extended by:** [ADR-024: Capture Immutable Processing Context Per Run](ADR-024-capture-immutable-processing-context-per-run.md). ADR-024 resolves how Campaign Knowledge and prior official-session projections are captured and reused by Session Processing. [ADR-026: Freeze Thin Historical Entity References](ADR-026-freeze-thin-historical-entity-references.md) resolves the historical occurrence payload and current authorized entity-resolution boundary shared with Campaign Record. [ADR-027: Use A Transactional Outbox For Campaign Knowledge Collaboration](ADR-027-use-a-transactional-outbox-for-campaign-knowledge-collaboration.md) resolves appearance, backlink, retraction, and generated-proposal collaboration through Campaign Record-owned durable intents and Campaign Knowledge-owned idempotent projections.

## Context

M001 kept lightweight vocabulary hints inside Campaign Record because they existed only to improve one session-processing flow. The accepted M003–M005 direction introduces a Campaign Codex with stable entity identity, aliases, relationships, participants, player characters, proposals, backlinks, cross-session appearances, homebrew spells, and campaign spell policy.

These concepts have mutable lifecycles and rules independent from session audio, transcript drafts, campaign-log drafts, publication, and immutable official versions. They satisfy the Campaign Knowledge split trigger recorded in the context map. Keeping them in Campaign Record would mix durable cross-session facts with the lifecycle of evidence-backed session records.

The application already uses hexagonal bounded-context modules in one deployable application. A new context does not require a network service or a new deployment unit.

## Decision

Promote `Campaign Knowledge` to a current bounded context implemented as a fourth hexagonal module in the existing modular monolith.

Campaign Knowledge owns:

- Campaign Codex entries and their create, edit, archive, and verification lifecycle;
- stable campaign-entity identities, canonical names, aliases, recognition hints, relationships, and reference resolution;
- Table Participant identity and links to Campaign Members without granting access;
- Player Character identity and links to Table Participants;
- generated knowledge proposals, review state, conflicts, appearances, and backlink projections;
- campaign-scoped homebrew spell identity and campaign spell-policy decisions;
- knowledge projections used to compose processing context.

Campaign Record continues to own campaigns, sessions, retained raw audio, transcripts, provisional voice groups, session evidence occurrences, campaign logs, draft revision history, publication, and immutable published versions. Session artifacts may reference Campaign Knowledge identities, but Campaign Knowledge does not own or rewrite the artifacts.

Membership and Access remains the sole owner of campaign membership and campaign-material authorization. Through M005, the existing invited-member decision applies equally to Campaign Knowledge and Campaign Record materials. A Table Participant link never grants campaign access.

Session Processing continues to own jobs, exact processing inputs and their provenance, provider orchestration, retries, usage, and outcomes. It consumes an immutable knowledge/context input assembled through explicit contracts; it must not read or write Campaign Knowledge repositories or tables directly.

The licensed base spell catalog is not promoted to a separate bounded context by this decision. Campaign Knowledge owns campaign policy and homebrew identity and accesses licensed catalog data through a read-only `Spell Catalog` port. A later architecture decision may promote the catalog if its source, edition, licensing, ingestion, or update lifecycle becomes independently complex.

Legacy Campaign Record vocabulary hints remain compatibility data until a planned migration converts them to Campaign Knowledge entries or aliases. Already queued processing inputs remain readable and retryable; this decision does not reinterpret completed M001/M002 records.

All cross-context collaboration uses core-owned public contracts and application adapters. Direct cross-context repository, schema, or table access remains forbidden by ADR-010 and ADR-011.

## Alternatives Considered

- Keep Campaign Knowledge inside Campaign Record: lowest immediate migration and coordination effort, but it ignores the documented split trigger and couples mutable campaign facts and policy to session-record and publication lifecycles.
- Create Campaign Knowledge and a separate Rules / Spell Catalog context now: cleaner separation for global licensed catalog data, but premature while the initial editions, sources, attribution rules, and update lifecycle remain open.

## Rationale

One Campaign Knowledge context is the smallest boundary that matches the accepted product language. It isolates cross-session facts without changing the deployment model, preserves Membership and Access as the authorization owner, and leaves a reversible seam for a later spell-catalog split.

## Consequences

### Positive

- Campaign Record stays focused on evidence-backed, reviewed, and versioned session memory.
- Codex, participant, character, relationship, proposal, and spell-policy rules can evolve together under one explicit owner.
- Stable entity identities can outlive display-name changes without mutating official session history.
- Session Processing can consume a captured projection without becoming coupled to mutable knowledge tables.
- The shared Postgres and one-deployable baseline remain unchanged.

### Negative / Risks

- Existing vocabulary-hint behavior needs a compatibility and migration path.
- Cross-context orchestration must avoid a dependency cycle among Campaign Record, Campaign Knowledge, and Session Processing.
- Backlinks and appearances require explicit ownership and consistency rules between session evidence and campaign knowledge.
- Import-boundary rules and validation must include the new module.
- The licensed spell catalog may later justify another boundary and migration.

## Reversibility

The module remains in the same deployable application and may initially share the same Postgres instance, so adapters and collaboration style can evolve without network migration. Merging Campaign Knowledge back into Campaign Record would become expensive after stable references and policy data accumulate. Splitting a future Rules / Spell Catalog context remains feasible because catalog access is kept behind a read-only port.

## Validation

Architecture review and later task breakdown must confirm:

- Campaign Knowledge has an explicit framework-free service API and SPIs;
- Campaign Knowledge tables and repositories have one owner;
- Campaign Record and Session Processing do not import Campaign Knowledge infrastructure or persistence types;
- Membership and Access authorizes Campaign Knowledge material through the existing campaign-membership rule;
- processing receives an immutable captured context rather than live knowledge-table access;
- legacy queued context and completed publication snapshots remain readable;
- import-boundary checks cover the fourth context.
