# Product Surface Review Rubric

Use for screenshots, browser reviews, route/page/component surfaces, or frontend Tasks.

## Final Readiness Gate

For UI-facing story, milestone, MVP, or release-readiness reviews, produce a verdict against `docs/DESIGN.md`, the relevant story `DESIGN.md`, and durable desktop/mobile evidence. Critical or High findings block readiness. Screenshots, no-overflow checks, and passing E2E runs are supporting evidence only.

## Checks

- Durable desktop and mobile screenshots or equivalent rendered-screen artifacts exist for meaningful UI work under the relevant `docs/work/<story>/evidence/` folder. If private content makes screenshots unsafe, a sanitized fixture or redacted artifact is required.
- First screen explains where the user is, who they are acting as when relevant, current state, primary action, and next step.
- Empty, denied, loading, unavailable, validation, success, and failure states are intentional.
- Mobile is usable, not merely non-overflowing.
- Accessibility basics are credible: semantics, labels, focus, keyboard behavior, contrast, and non-color status.
- Visual hierarchy supports scanning and repeated use.
- Product surface follows `docs/PRODUCT_DIRECTION.md` and relevant visual context from `docs/DESIGN.md`.
- Review compares rendered evidence to product/design direction, not only automated text assertions or no-overflow checks.
- Evidence links are stable enough for a later reviewer to inspect without rerunning the app.
- UI implementation follows the accepted architecture and component rules.
- Sensitive material remains protected in denied and unauthenticated states.
- Local fake/dev identity is understandable when it affects testing.

## AI-Looking UI Signals

Flag:

- generic hero pages for app workflows;
- card stacks without information architecture;
- decorative effects that do not support the task;
- oversized empty areas;
- vague unavailable states;
- repeated helper copy that does not help the user act.
