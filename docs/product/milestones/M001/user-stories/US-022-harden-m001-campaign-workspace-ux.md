# US-022 - Harden M001 Campaign Workspace UX

## Status

implemented

## Story Type

Product User Story

## Story

As an `Invited Table Member`, I want the M001 campaign workspace to feel like a clear DnD campaign-memory product across the real end-to-end journeys, so that my table can trust it before the next game without fighting generic SaaS UI, hidden states, or cramped mobile review screens.

## Primary User Flow

An invited table member starts from a local authenticated workspace and follows the real M001 journey families: enter or create a campaign, create a session, upload a recording, observe processing, recover from failure when needed, review transcript evidence, revise the draft campaign log, publish or correct an official record, and handle deletion or access-denied states.

The terminal product state is a session workspace that clearly communicates campaign/session identity, current material state, primary next action, draft or official status, and privacy/access outcome on desktop and mobile.

Durable side effects are product-surface artifacts and validation evidence: updated UI behavior, desktop/mobile screenshots or rendered-screen evidence, journey-level Playwright coverage where appropriate, and a final product-surface review against [Design](../../../../DESIGN.md) and [M001-US-022 Design](../../../../work/M001-US-022/DESIGN.md).

Seeded or sanitized fixtures may be used for rare state coverage, but the normal product path they stand in for remains the US-021 local stack journey: Better Auth identity, campaign/session creation, upload, processing, review, publication, and access/privacy validation.

## Acceptance Criteria

- Given an invited table member uses the M001 workspace on desktop or mobile, when they move through the journey families named in the story flow, then each surface makes campaign/session identity, material state, primary action, and terminal outcome clear without relying on user-story numbers, URLs, internal IDs, provider details, or seeded-data disclaimers.
- Given the workspace is viewed as a DnD campaign product, when campaign, session, upload, processing, draft review, publication, history, retry, deletion, empty, and denied states are rendered, then the visual language follows a DnD-leaning product register: campaign archive, tabletop operations, and field-note cues without parchment, novelty type, fantasy ornament, dark smoky backgrounds, or AI-gradient styling.
- Given a member reviews generated materials, when they inspect or edit the draft campaign log, then the campaign log is the primary artifact, transcript evidence is supporting, AI output is framed as draft assistance, and publish/correction actions remain deliberate and reversible through version history.
- Given a long or dense session review is opened on mobile, when the first screen and core review states are inspected, then campaign/session context, material state, and the most important action remain visible; transcript, revision, vocabulary, and operational details use progressive disclosure rather than cramped side-by-side density.
- Given upload, processing, retry, deletion, empty, loading, stale, failed, unavailable, non-member, and unauthenticated states are reached through real or seeded validation, when they render, then the state names the product step, explains what happened, offers the next safe action when available, and does not leak raw audio, transcript content, campaign-log content, private URLs, prompts, provider payloads, or secrets.
- Given UI/UX hardening is claimed complete, when final evidence is recorded, then it includes desktop and mobile rendered evidence mapped to the journey taxonomy, final product-surface review with no unresolved Critical or High findings, relevant Playwright feature-flow coverage, and a substitution ledger for any seeded or sanitized states.

## Rules / Edge Cases

- US-022 does not invalidate US-021. US-021 remains the completed local technical/readiness proof for the accepted local target; US-022 raises the product-surface bar before broader use.
- Journey coverage is organized by user flow, not by original user-story number.
- DnD-leaning means campaign-memory semantics, table artifacts, map/field-note cues, and clear domain language; it does not mean building a virtual tabletop, character sheet, rules compendium, or fantasy-themed marketing surface.
- Internal revision identifiers, transcript reference identifiers, provider status names, queue internals, and cost diagnostics belong outside normal member review surfaces unless they are explicitly needed for an admin/debug context.
- Durable product-surface evidence must use sanitized or redacted data when private campaign material would otherwise appear.

## Dependencies

- US-001 through US-021 provide the implemented M001 product behavior and local readiness evidence.
- Product direction: [PRODUCT_DIRECTION.md](../../../../PRODUCT_DIRECTION.md).
- Visual direction: [DESIGN.md](../../../../DESIGN.md).
- Story design: [M001-US-022 Design](../../../../work/M001-US-022/DESIGN.md).
- For independent validation, seeded or sanitized campaign/session states may be used for rare state coverage; the real product path owner is US-021 for the local stack and US-022 for the improved product-surface evidence.

## Non-goals

- New campaign-management, character-sheet, rules, spell, inventory, or VTT behavior.
- Cloud deployment, public sharing, private DM notes, fine-grained permissions, or published-record deletion controls.
- Real-time collaborative editing.
- AI quality tuning, prompt changes, provider selection, or full-recording quality claims.
- A marketing landing page or public brand system.

## Final Design Decisions

- The current Mementos wordmark and simple campaign monogram are sufficient for M001; a dedicated app mark is not required for this story.
- Mobile uses explicit Overview, Chronicle, Evidence, and History modes, mounts one mode at a time, and keeps edit/save actions adjacent to the affected Chronicle section.
- Mandatory rare-state evidence covers loading, accepted upload, processing, retryable failure, missing-recording recovery, stale conflict, deletion/unavailable, non-member, and unauthenticated outcomes. T006C, T006D, and T007 provide the accepted matrix.

## Source

- Milestone: [M001.md](../M001.md)
- Product direction: [PRODUCT_DIRECTION.md](../../../../PRODUCT_DIRECTION.md)
- Design: [DESIGN.md](../../../../DESIGN.md)
- Story design: [M001-US-022 Design](../../../../work/M001-US-022/DESIGN.md)
