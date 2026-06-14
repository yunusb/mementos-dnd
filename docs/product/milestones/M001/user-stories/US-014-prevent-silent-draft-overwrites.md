# US-014 - Prevent Silent Draft Overwrites

## Status

implemented

## Story

As an `Invited Table Member`, I want stale campaign-log saves to be detected, so that another member's saved edits are not silently overwritten.

## Acceptance Criteria

- Given an invited table member opened a draft campaign log, and another member saved a newer draft revision after that, when the first member tries to save, then the product prevents silent overwrite.
- Given a stale save is prevented, when the editor sees the result, then it is clear that a newer saved draft revision exists.
- Given a stale save is prevented, when the campaign log is later opened normally, then the newer saved draft revision remains the latest saved draft.

## Rules / Edge Cases

- This story protects sequential collaboration without introducing real-time collaboration.
- Stale-save behavior is accepted in ADR-006: saves use optimistic concurrency with a base draft revision; stale saves are rejected without changing the latest saved draft.
- The client must preserve unsaved editor text after stale-save rejection.

## Dependencies

- US-013 defines saved draft revisions in production.
- For independent validation, use seeded draft revisions and a stale editor state.

## Non-goals

- Real-time collaboration.
- Live cursors.
- Branching.
- Merge workflows.
- Compare or restore UX.

## Open Questions

- None blocking.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
