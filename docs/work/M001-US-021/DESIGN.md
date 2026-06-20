# M001 US-021 Design - Local MVP Product Readiness

## Purpose

US-021 proves that M001 is a usable local MVP, not only a set of implemented behaviors. The design target is the authenticated campaign workspace as a calm, private campaign-memory product that can be exercised end to end through the local stack.

## Source Direction

- [Product Direction](../../PRODUCT_DIRECTION.md)
- [Design](../../DESIGN.md)
- [M001](../../product/milestones/M001/M001.md)
- [US-021](../../product/milestones/M001/user-stories/US-021-prove-local-mvp-product-readiness.md)

## Product-Surface Quality Bar

- The user can tell which campaign and session they are viewing without relying on the URL.
- The surface makes identity/access state explicit enough for invited member, non-member, unauthenticated, and local test persona paths.
- The current material state is visible: no session, uploaded, waiting, transcribing, generating campaign log, failed, ready for review, draft saved, published, corrected version, deleted, or abandoned.
- The primary action is obvious and safe for the current state.
- Generated material is framed as draft review work until published.
- The campaign log remains the primary reading/review surface when it exists; transcript, raw audio, processing details, and vocabulary context stay supporting.
- Long campaign-log and transcript content remain readable on desktop and mobile.
- Empty, loading, failed, denied, unavailable, validation, stale, and success states use product language and do not look broken.
- The UI does not leak raw audio, transcript content, campaign-log content, private URLs, prompts, provider payloads, or secrets in denied or evidence artifacts.

## Critical Screens / Flows

- Campaign workspace with session list, visible membership/access context, and review/publication cues.
- Session upload and accepted/rejected upload states.
- Processing status, retry, failed step, deleted, and abandoned states.
- Draft transcript review/search/correction/speaker-label support.
- Draft campaign-log review, save, stale-save conflict, and publication confirmation.
- Latest official published record and version history.
- Correction draft from latest published record and corrected publication.
- Unpublished deletion confirmation and post-delete unavailable state.
- Non-member, unauthenticated, direct-link, and listing denial paths.

## Evidence Requirements

- Store durable rendered evidence under `docs/work/M001-US-021/evidence/`.
- Include desktop and mobile evidence for the critical happy path and the most important failure/access states.
- Use sanitized/redacted fixtures when private campaign content would appear.
- Evidence must be traceable to the accepted product/design direction, not only to "no overlap" or "test passed".
- Browser validation should exercise the app through normal navigation and direct links where access matters.
- If evidence uses seeded/sanitized data, record the substitution and the real-path owner in the task evidence.

## Responsive And Accessibility Requirements

- Mobile must preserve campaign/session context, material state, and primary action.
- Long text should read in a single comfortable column on small screens.
- Transcript and revision-heavy surfaces should use progressive disclosure rather than cramped side-by-side layouts on mobile.
- Focus states, form labels, specific validation errors, and status updates must be visible and not rely on color alone.
- Buttons and controls must keep stable dimensions; dynamic labels must not resize or shift the surrounding layout.

## Non-Goals

- Cloud deployment UI.
- Marketing or landing-page work.
- Decorative fantasy restyling.
- New public sharing, private DM notes, fine-grained permissions, or published-record deletion surfaces.
