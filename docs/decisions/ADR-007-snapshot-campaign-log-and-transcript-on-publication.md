# ADR-007: Snapshot Campaign Log and Transcript on Publication

**Status:** accepted
**Date:** 2026-06-01
**Related Milestone/User Stories:** [M001](../product/milestones/M001/M001.md), [US-015](../product/milestones/M001/user-stories/US-015-publish-an-official-session-record-version.md), [US-016](../product/milestones/M001/user-stories/US-016-start-a-correction-draft-from-the-latest-published-record.md), [US-017](../product/milestones/M001/user-stories/US-017-publish-a-corrected-version-and-preserve-history.md)
**Affected Contexts:** Campaign Record, Membership and Access

**Extended by:** [ADR-026: Freeze Thin Historical Entity References](ADR-026-freeze-thin-historical-entity-references.md). Entity Reference Occurrences are frozen with their authored artifact rather than resolving mutable Codex fields into an existing published version. [ADR-027: Use A Transactional Outbox For Campaign Knowledge Collaboration](ADR-027-use-a-transactional-outbox-for-campaign-knowledge-collaboration.md) atomically advances the published session's current official knowledge fact set and durable integration intent without mutating older versions.

## Context

M001 makes the structured campaign log the primary player-facing memory artifact. The full transcript remains searchable supporting material for correction and detail recovery. Published versions must be stable historical records, and later corrections must create new versions rather than mutating older published records.

US-015 left open whether publication snapshots only the campaign log or also snapshots / links supporting transcript material.

## Decision

Publishing a session record creates an immutable published version with:

- a visible version number;
- publication metadata, including publishing actor and published-at time;
- an immutable snapshot of the latest saved campaign log draft revision;
- the source campaign-log draft revision ID;
- a stable supporting transcript snapshot or transcript revision reference from publication time.

Raw audio is not part of the published version snapshot. Raw audio remains retained session-level material governed by campaign membership and deletion policies.

Later campaign-log draft edits, transcript corrections, speaker-label changes, or processing outcomes must not mutate an existing published version. Corrections to published records are made by creating a new correction draft from the latest published campaign-log snapshot and publishing a new version.

## Alternatives Considered

- Snapshot only the campaign log: keeps published versions smaller, but lets supporting transcript context drift if transcript corrections change later.
- Snapshot campaign log and raw audio: overly heavy and conflates retained source material with the official published record.
- Keep published versions as live references to mutable drafts: simplest storage model, but violates stable published history.

## Rationale

The campaign log is the canonical table-facing record, but the transcript is important supporting material. A stable transcript snapshot/reference preserves the context behind each published version without duplicating or freezing raw audio.

## Consequences

### Positive

- Published records remain stable even if drafts or transcript corrections continue.
- Version history can show the official campaign log with the supporting transcript state used at publication time.
- Raw audio retention stays separate from published version history.
- Correction-by-new-version remains the only way to change official published content.

### Negative / Risks

- Transcript corrections after publication do not automatically improve older published versions.
- Implementation must model a stable transcript snapshot/reference, even if draft transcript editing itself remains simple in M001.
- Storage needs increase compared with campaign-log-only snapshots.

## Reversibility

This can evolve by adding richer compare/restore views or transcript revision management later. It becomes harder to change if implementation stores published versions as live pointers to mutable draft records.

## Validation

- Task breakdown must require publication to snapshot campaign-log content and supporting transcript state.
- Implementation validation must confirm old published versions do not change after later campaign-log draft edits, transcript corrections, or speaker-label changes.
- Implementation validation must confirm raw audio is not duplicated into the published version snapshot.
- Review must flag published-version reads that depend on mutable latest draft content.
