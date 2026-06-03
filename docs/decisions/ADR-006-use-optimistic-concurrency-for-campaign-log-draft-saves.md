# ADR-006: Use Optimistic Concurrency for Campaign Log Draft Saves

**Status:** accepted
**Date:** 2026-06-01
**Related Milestone/User Stories:** [M001](../product/milestones/M001/M001.md), [US-013](../product/milestones/M001/user-stories/US-013-save-campaign-log-draft-revisions.md), [US-014](../product/milestones/M001/user-stories/US-014-prevent-silent-draft-overwrites.md), [US-015](../product/milestones/M001/user-stories/US-015-publish-an-official-session-record-version.md)
**Affected Contexts:** Campaign Record

## Context

M001 uses sequential shared editing with draft revision history, not real-time collaboration. Multiple invited table members may open the same campaign log draft, and one member may save or publish while another still has unsaved editor text based on an older draft.

US-014 requires stale campaign-log saves to be detected so that another member's saved edits are not silently overwritten.

## Decision

Campaign log draft saves use optimistic concurrency.

Each save request must include the base draft revision the editor opened or last saved from. Campaign Record appends a new draft revision and advances the latest saved draft pointer only if that base revision is still the latest saved draft revision.

If the submitted base revision is stale:

- Campaign Record rejects the save with a conflict result.
- The latest saved draft revision remains unchanged.
- The conflict response identifies that a newer saved draft revision exists.
- The client must preserve the editor's unsaved text locally.
- The user must reload or otherwise base a new save on the latest draft revision before creating another saved draft revision.

If another member publishes while a user has unsaved edits, publication snapshots the latest saved draft revision. A later stale save attempt must be rejected rather than mutating the published version or silently overwriting the latest draft. The user's unsaved text can still be used as the basis for a later correction draft after rebasing on the latest saved draft.

M001 does not include auto-merge, draft locks, branching, compare/restore UX, live cursors, comments, or suggestions.

## Alternatives Considered

- Last-write-wins saves: simplest, but violates US-014 by allowing silent overwrites.
- Pessimistic draft locks: prevents conflicts, but adds ownership, timeout, recovery, and collaboration friction that M001 does not need.
- Auto-merge or branching drafts: richer collaboration, but too complex for the accepted sequential-editing MVP.

## Rationale

Optimistic concurrency preserves a simple sequential editing model while making conflicting saves explicit. It aligns with version history, keeps publication snapshots stable, and avoids prematurely introducing a full collaboration subsystem.

## Consequences

### Positive

- Prevents silent overwrites.
- Keeps latest saved draft and published versions stable.
- Supports independent validation with seeded draft revisions and stale editor state.
- Leaves room for richer collaboration later without encoding last-write-wins behavior.

### Negative / Risks

- Users may need to manually reapply unsaved edits after a conflict.
- The client must preserve unsaved text after a conflict response.
- Save and publish flows need clear revision identifiers.
- Future compare/merge UX may need additional revision metadata.

## Reversibility

This decision can evolve into merge/compare workflows, draft locks, or branching later. It becomes harder to reverse if implementation allows saves without a base revision or permits direct mutation of the latest draft content.

## Validation

- Task breakdown must include stale-save scenarios where another member saves first.
- Implementation validation must cover stale saves after a newer draft revision and after publication.
- Implementation validation must confirm the latest saved draft remains unchanged after a conflict.
- Review must flag campaign-log save paths that do not require a base draft revision.
