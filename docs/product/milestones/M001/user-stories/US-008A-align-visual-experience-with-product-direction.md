# US-008A - Align Visual Experience With Product Direction

## Status

implemented

## Story

As an `Invited Table Member`, I want the M001 campaign and session workspace to visually match the product direction, so that the shared campaign record feels coherent, trustworthy, and easy to review before the next game.

## Acceptance Criteria

- Given an invited table member opens implemented M001 campaign and session surfaces, when they view the workspace on desktop, then the surfaces follow [Product Direction](../../../../PRODUCT_DIRECTION.md) and [Design](../../../../DESIGN.md): campaign/session context is visible, the campaign log is treated as the primary memory artifact when present, transcript/raw-audio surfaces remain supporting, and visual hierarchy supports repeated review work.
- Given an invited table member opens implemented M001 campaign and session surfaces on mobile, when they scan the first screen and core material areas, then the layout preserves campaign/session context, reachable primary actions, readable long-form material, and no horizontal overflow or overlapping state text.
- Given empty, denied, loading, unavailable, failed, retryable, draft, ready-for-review, and success states are reachable through implemented M001 flows or seeded local states, when they are rendered, then their visual treatment is consistent, specific, accessible, and does not leak private campaign material.
- Given the generated visual example in [Design](../../../../DESIGN.md) is used as reference, when product surfaces are reviewed, then the review checks for intended mood, density, hierarchy, and restrained tabletop cues without requiring pixel parity or adding out-of-scope product behavior.
- Given a surface uses generic visual patterns that conflict with the direction, when it is reviewed, then the mismatch is captured as a finding or follow-up before the surface is treated as product-ready.

## Rules / Edge Cases

- This story validates visual alignment across implemented M001 surfaces; it does not create new domain behavior.
- Product-surface quality includes visual hierarchy, state clarity, responsive behavior, accessibility basics, and sensitive-material protection.
- The generated image in `docs/DESIGN.md` is a direction reference, not a production implementation spec.
- Use product register for authenticated workspaces; marketing or brand-facing surfaces remain out of scope unless later planned.

## Dependencies

- `docs/PRODUCT_DIRECTION.md` and `docs/DESIGN.md` define the accepted product and visual direction.
- US-001 through US-008 provide enough campaign/session/upload/processing/draft/retry surfaces to validate the initial M001 visual system.
- For independent validation, use seeded local campaigns, sessions, draft materials, processing states, and access states; the full processing happy path does not need to run.

## Non-goals

- New product behavior.
- Visual-system implementation tasks.
- Component library replacement.
- Marketing landing pages.
- Pixel-perfect matching of generated example imagery.
- Final polish for stories not yet implemented.

## Open Questions

- Non-blocking: Should later milestones introduce a separate brand-facing story for public marketing or sharing surfaces?

## Source

- Milestone: [M001.md](../M001.md)
- Product Direction: [PRODUCT_DIRECTION.md](../../../../PRODUCT_DIRECTION.md)
- Design: [DESIGN.md](../../../../DESIGN.md)
