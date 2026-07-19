# US-023 - See Processing Availability Before Uploading

## Status

implemented

## Story Type

Product User Story

## Story

As an `Invited Table Member`, I want to know whether processing capacity is available before uploading a recording, so that I do not transfer a large private file that cannot be processed.

## Primary User Flow

An authenticated invited member opens an upload-ready session, selects a supported recording, and receives an allowance preflight based on their rolling cross-campaign usage. When capacity is available, the member can start the normal private multipart upload. When capacity is known to be insufficient, the terminal state explains remaining processing time and renewal timing and no multipart attempt or file bytes are created. The preflight query itself has no campaign-content side effect; any request-throttle counter is an abuse-control fact, not allowance usage. Seeded allowance states may support independent UI evidence, while US-026 owns the Postgres migration path and US-027 owns final provider accounting.

## Acceptance Criteria

- Given an invited member with available rolling capacity, when they select a supported recording, then the capture surface shows remaining processing time and allows upload to start without exposing provider or pricing internals.
- Given a member whose known remaining capacity cannot cover the selected recording estimate, when they attempt to start upload, then no multipart attempt or uploaded bytes are created and the surface shows the next rolling renewal time and a safe retry action.
- Given the same authenticated user has audio-bearing usage in another campaign within the preceding 30 days, when allowance is inspected in this campaign, then that usage reduces the same remaining allowance.
- Given historical accepted-upload rows but no rolling usage that exhausts capacity, when preflight runs, then the user is not denied because of accepted-upload count.
- Given repeated upload-initiation commands exceed the configured request throttle, when another command arrives, then the user sees a temporary throttled state and retry timing that is distinct from processing-allowance denial and does not consume allowance.
- Given a member inspects availability, then they receive only their own remaining time and renewal boundary, not another user's activity, operator monetary totals, or private campaign content.
- Sanitized light/dark desktop/mobile evidence covers available, known-denied, and throttled states with labeled, keyboard-reachable actions and no horizontal overflow.

## Rules / Edge Cases

- Preflight is advisory because browser/file metadata is not authoritative; trusted media validation and Session Processing reservation remain required later.
- A request throttle may delay commands but must never create a lifetime content quota.
- Missing or indeterminate estimated duration should not be presented as confirmed allowance approval.

## Dependencies

- Product and architecture direction: ADR-021.
- For independent UI validation, use seeded sanitized allowance states and a fake clock.
- US-026 owns final Postgres migration/cleanup evidence and US-027 owns real-provider accounting; both block M002 completion.

## Non-goals

- Starting provider processing or reconciling actual usage.
- Operator grant management, overrides, or deployment monetary-ceiling changes.
- Showing prices, provider names, model names, or billing-plan controls.

## Open Questions

- Blocking: None.
- Non-blocking: Exact configured allowance and throttle values remain operational policy.

## Source

- Milestone: [M002](../M002.md)
- Product direction: [Processing Allowance Direction](../../../../PRODUCT_DIRECTION.md#processing-allowance-direction)
- Decision: [ADR-021](../../../../decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md)
