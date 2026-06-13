# US-008A Design

## Source

- User Story: [US-008A - Align Visual Experience With Product Direction](../../product/milestones/M001/user-stories/US-008A-align-visual-experience-with-product-direction.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Generated visual reference: [Mementos product UI concept](../../DESIGN.md#generated-examples)
- Implemented surfaces to inspect: US-001 through US-008 campaign, session, upload, vocabulary, processing, transcript, campaign-log, retry, and denied states.

## Actor And Job

`Invited Table Member` wants the implemented M001 campaign and session workspace to visually match the product direction so the shared campaign record feels coherent, trustworthy, and easy to review before the next game.

This story is a product-surface alignment pass. It should identify and correct visual hierarchy, density, state clarity, accessibility, responsive behavior, and privacy-state mismatches across implemented surfaces without adding new domain behavior.

## Surfaces

- Campaign workspace: campaign identity, local test identity, session list, latest official metadata, vocabulary hints, empty and denied states.
- Session workspace: campaign/session context, upload state, processing status, draft campaign log, draft transcript, raw audio, latest official record, retry states, unavailable states.
- Draft campaign log: primary memory artifact when present, draft/not-official framing, section hierarchy, empty sections, uncertainty/review cues.
- Transcript: supporting material with best-effort speaker labels and dense reading behavior.
- Raw audio and upload: retained private material, upload limits, accepted/rejected/canceled/guardrail states.
- Processing and retry: durable product state, failed-step recovery, pending/active/success/repeated-failure states.
- Access states: non-member and unauthenticated/local identity states that do not leak private campaign material.
- Mobile and desktop variants of the same surfaces.

## First-Screen Contract

When an invited table member opens a campaign or session surface, the first screen should make these facts visible without requiring task-doc knowledge:

- which campaign or session is open;
- which local test identity or member context is active when it affects data visibility;
- what the current material state is: no session, upload needed, processing, retryable failure, draft ready, or official version available;
- which artifact is primary now: campaign log when present, otherwise the next actionable state;
- which surfaces are supporting: transcript, raw audio, vocabulary hints, and operational processing status;
- what action is currently reasonable: upload, wait, retry, review, navigate, or switch identity;
- that private material remains protected in denied and unauthenticated states.

The visual direction should feel like a calm shared campaign memory workspace: document-first, restrained tabletop cues, specific state labels, and enough density for repeated review.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
|---|---|---|---|---|
| Campaign with visible sessions | Campaign name, member context, session list, status/review cues, vocabulary hints. | Open a session, manage vocabulary hints, scan which sessions need attention. | Private sessions outside access scope. | Desktop and mobile campaign first screen preserve context and readable session cues. |
| Empty campaign/session list | Specific empty copy tied to campaign visibility. | Understand there are no visible sessions or use a permitted flow when available. | Fake private data, generic empty art. | Empty state is specific and not a decorative card grid. |
| Session with draft campaign log | Session context, processing/review state, draft campaign log as primary artifact, transcript as support. | Read campaign log, inspect transcript/raw audio as supporting material. | Official/publication claims before publication stories. | Campaign log appears before transcript and has strongest reading hierarchy. |
| Session with transcript but no campaign log | Transcript as useful supporting material, campaign-log unavailable or generating state. | Read transcript, wait or retry campaign-log generation when failed. | Speculative campaign-log content. | Transcript remains readable without becoming the primary product promise. |
| Upload needed or upload in progress | Upload constraints, current attempt state, safe action labels. | Start, complete, cancel, or understand failure. | Raw storage keys, upload tokens, provider details. | Upload state fits workspace hierarchy and does not dominate completed materials. |
| Processing active | Durable product step such as transcribing or generating campaign log. | Wait, leave and return later. | Provider progress internals, prompts, raw payloads. | Status is visible without feeling like an infrastructure dashboard. |
| Retryable failure | Failed product step, retained raw audio or transcript reuse, retry action. | Retry failed step. | Provider stack traces, prompts, raw responses, unrelated retry controls. | Failed state is specific, calm, reachable, and visually consistent with other status states. |
| Denied or non-member | Explicit access/unavailable state and safe navigation context. | Switch identity or navigate away when available. | Failed step, retryability, transcript text, campaign-log content, raw-audio details. | Denied screen does not look broken and leaks no private material. |
| Loading/pending | Stable skeleton or status text near the target surface. | Wait. | Speculative private material or fake success claims. | Loading/pending states do not shift layout awkwardly or overlap text. |
| Mobile viewport | Single-column campaign/session context, reachable primary action, readable long-form material. | Scan, upload/retry, read draft material. | Fixed-width tables, cramped sidebars, overlapping state labels. | No horizontal overflow; primary action remains reachable. |

## Low-Fidelity Wireframes

Recommended desktop session workspace:

```text
+--------------------------------------------------------------+
| Mementos DnD / Campaign name                    Member state |
| Session title  | current material/status cue                 |
+--------------------------------------------------------------+
| Session status / retry / ready-for-review summary             |
+-------------------------------+------------------------------+
| Draft campaign log            | Supporting context            |
| Primary reading surface        | - Transcript summary          |
| Sections in stable order       | - Raw audio / upload state    |
| Empty/review cues inline       | - Vocabulary / official state |
+-------------------------------+------------------------------+
```

Recommended mobile session workspace:

```text
Campaign name
Session title
Current state / primary action

[Draft campaign log or next actionable state]
[Transcript support]
[Upload/raw audio support]
[Vocabulary/latest official support]
```

Recommended campaign workspace:

```text
+--------------------------------------------------------------+
| Campaign name                                    Member state |
| Shared campaign memory workspace                              |
+-------------------------------+------------------------------+
| Sessions and status cues       | Vocabulary hints / context    |
| Empty/denied/list states       | Latest official cue if any    |
+-------------------------------+------------------------------+
```

## Interaction Notes

- Treat this as a visual alignment and review story, not a new feature story.
- Keep campaign/session context more prominent than implementation mechanics.
- Preserve current domain behavior and accepted story scope; do not add edit, save, publish, search, deletion, admin, provider, or billing controls unless an existing story already implemented them.
- Use concrete state labels rather than generic unavailable or error copy.
- Keep one clear primary action per state: upload, retry, review/wait, navigate, or switch identity.
- Favor document surfaces, lists, inline status rows, and compact panels over repeated card grids.
- Preserve local fake identity clarity where it affects what data appears.

## Responsive Notes

- Mobile is a primary validation target.
- Campaign/session context must remain visible before long transcript or campaign-log content.
- Long campaign-log sections and transcript segments should read in a single column.
- Avoid fixed-width grids, tables, buttons, badges, and labels that can create horizontal overflow.
- Primary actions such as upload and retry should remain reachable near the relevant state summary.
- Supporting surfaces may stack below the primary artifact on mobile.

## Accessibility Notes

- Use semantic headings and status text so campaign, session, material, and access states are navigable.
- Do not rely on color alone for draft, ready, failed, denied, retryable, or success states.
- Preserve keyboard access, visible focus, specific form labels, and specific validation errors.
- Long-form material needs readable line length and sufficient contrast.
- Denied and unauthenticated states must be explicit without exposing private material.
- Pending states should announce what is happening and prevent duplicate action confusion.

## Visual Notes

- Follow [Design](../../DESIGN.md): product register, quiet document workspace, campaign archive, editorial review surface, restrained tabletop cues, and private-team SaaS clarity.
- Use the generated product UI concept as a mood, density, and hierarchy reference, not a pixel target.
- Campaign log should be the strongest document-like surface when it exists.
- Transcript, raw audio, vocabulary hints, processing details, and latest official metadata should read as supporting surfaces.
- Use warm review accents sparingly for draft/needs-review states; use distinct failure and success roles with text labels.
- Avoid parchment, medieval ornament, novelty typefaces, purple-blue gradients, glassmorphism, bokeh/orbs, dark fantasy chrome, oversized empty-state art, nested cards, and decorative card grids.
- The palette should not collapse into a one-note beige, dark slate dashboard, or fantasy game theme.

## Validation Plan

- Product-surface audit for implemented campaign and session routes on desktop and mobile.
- Browser evidence for the main member campaign/session path, draft campaign-log path, transcript-support path, upload/processing/retry states, and denied/non-member states.
- Mobile no-horizontal-overflow checks for campaign list, session workspace, draft campaign log, transcript, upload, processing, and retry states.
- Accessibility-focused checks for headings, labels, focus-visible controls, status text, validation errors, and non-color-only state communication.
- Security/privacy checks proving denied and non-member states do not expose transcript text, campaign-log content, raw-audio details, retryability, failed step, storage keys, provider details, prompts, or private URLs.
- Visual anti-pattern review against the design rules: no authenticated-workflow hero, no cards-inside-cards, no decorative fantasy styling, no vague empty/denied/error states, no single-hue visual system.
- Regression validation through existing component and Playwright suites after any UI alignment changes.

## Open Questions

- None blocking.
- Non-blocking: later brand-facing, public-sharing, or marketing surfaces may need a separate visual direction pass.

## Readiness

Ready for task breakdown.

## Design Review (2026-06-13)

- Verdict: pass.
- Scope matches `US-008A`: visual alignment across implemented US-001 through US-008 campaign/session surfaces, not new domain behavior.
- Traceability is complete across the US-008A acceptance criteria: desktop hierarchy, mobile usability, empty/denied/loading/unavailable/failed/retryable/draft/ready/success states, generated visual reference usage, and anti-pattern capture.
- Product direction is preserved: campaign/session context stays visible, campaign log is primary when present, transcript/raw audio remain supporting, and sensitive access states are explicit without leaking private material.
- Visual context is preserved: product register, document-first hierarchy, restrained tabletop cues, warm review accents, and avoidance of fantasy ornament, generic hero layouts, nested cards, one-note palettes, and provider/debug surfaces.
- Validation expectations are concrete enough for task breakdown, including browser evidence, mobile no-horizontal-overflow checks, accessibility basics, privacy checks, visual anti-pattern review, and regression validation.
