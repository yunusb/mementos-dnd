# US-019 - Delete an Unpublished Draft During Active Processing

## Status

proposed

## Story

As an `Invited Table Member`, I want deletion during active processing to prevent later generated artifacts from reappearing, so that private or wrong material stays removed.

## Acceptance Criteria

- Given an unpublished session draft is in `Transcribing` or `Generating Campaign Log`, when an invited table member deletes the draft, then product-accessible session materials are removed from the campaign workspace.
- Given deletion is requested while processing is active, when deletion completes, then later processing results do not expose or recreate the deleted draft artifacts in the campaign workspace.
- Given invited table members later open the campaign, when the active-processing deletion has completed, then the deleted session draft and its generated artifacts are no longer available.

## Rules / Edge Cases

- Processing cancellation remains deferred unless architecture direction chooses a backend cancellation behavior.
- M001 requires removal from product-accessible campaign materials; provider-side cleanup policy is not defined here.

## Dependencies

- US-018 defines normal unpublished-draft deletion behavior.
- For independent validation, use seeded unpublished sessions in active processing states; live processing does not need to run.

## Non-goals

- Published-record deletion policy.
- Audit retention.
- Legal hold behavior.
- Full processing cancellation UX.

## Open Questions

- Blocking before implementation: Architecture direction should define storage cleanup, provider callback handling, and whether any backend cancellation is attempted when active processing exists.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
