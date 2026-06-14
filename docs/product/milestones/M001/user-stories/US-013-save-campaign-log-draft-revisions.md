# US-013 - Save Campaign Log Draft Revisions

## Status

implemented

## Story

As an `Invited Table Member`, I want to edit and save campaign log draft revisions, so that the latest draft reflects table corrections before publication.

## Acceptance Criteria

- Given a draft campaign log exists, when an invited table member edits and saves it, then a new draft revision is recorded and becomes the latest saved draft.
- Given a latest saved draft exists, when another invited table member later opens the draft, then they see the latest saved draft.
- Given generated output is wrong or incomplete, when an invited table member edits and saves it, then the corrected saved draft is available for publication.

## Rules / Edge Cases

- M001 supports sequential shared editing with version history, not real-time collaboration.
- Saving uses optimistic concurrency against the latest saved draft revision, as defined in ADR-006.
- Saving records draft revision history; compare, restore, branching, and merge workflows remain out of scope.

## Dependencies

- US-012 provides normal campaign log review in production.
- For independent validation, use a seeded campaign log draft; processing and publication are not required.

## Non-goals

- Live cursors.
- Comments.
- Suggestions.
- Branching.
- Merge workflows.
- Publication.

## Open Questions

- None blocking.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
