# US-005 Design

## Source

- User Story: [US-005 - Track Session Processing Status](../../product/milestones/M001/user-stories/US-005-track-session-processing-status.md)
- Milestone: [M001](../../product/milestones/M001/M001.md)
- Global Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- Related decisions: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Actor And Job

`Invited Table Member` wants durable processing status for a long-running session so they know whether the session is still being processed, ready for review, or failed and needs attention.

The status experience should make asynchronous work observable without exposing provider internals or implying percentage progress.

## Surfaces

- Session workspace: primary status surface for the current session.
- Campaign session list: compact status cue so returning members can spot sessions needing attention before opening them.
- Unavailable/denied session state: unchanged access posture; processing state must not leak to non-members.

## First-Screen Contract

The session workspace first screen should answer:

- which campaign session is open;
- that the viewer is in an invited-member session workspace;
- the latest durable processing state;
- whether the next useful action is wait, review generated drafts, retry later, or upload first;
- whether transcript and campaign-log drafts are unavailable because processing has not reached them yet.

Processing status should be visible near the session heading or immediately before the material grid. It should not be hidden below raw audio controls.

## State Matrix

| State | User Sees | User Can Do | Hidden / Not Shown | Validation |
|---|---|---|---|---|
| No retained upload | No processing has started; upload is the next step. | Upload audio if authorized. | Provider steps, retry prompts, draft-ready claims. | Session opens without processing state and does not look broken. |
| Transcribing | Durable `Transcribing` state with last meaningful timestamp when available. | Leave and return later; inspect retained raw audio if present. | Provider name, chunk details, transcript content before available. | Uploaded session shows `Transcribing` after processing starts. |
| Generating Campaign Log | Durable `Generating Campaign Log` state after transcription succeeded. | Leave and return later; inspect transcript if available. | Prompt text, summary provider details, private provider payloads. | Session reopens with `Generating Campaign Log`. |
| Ready for Review | `Ready for Review` state and clear path to draft transcript/campaign-log review. | Open generated draft materials. | No success language that treats drafts as official. | Session with both draft outputs shows ready state. |
| Failed: transcription | `Failed` state with failed step identified as transcription. | Understand retry will be possible through later retry story. | Provider stack traces, raw transcript/audio content, retry controls before US-008. | Failed transcription state identifies failed step. |
| Failed: campaign-log generation | `Failed` state with failed step identified as campaign-log generation. | Understand retry will be possible through later retry story. | Provider payloads, prompts, campaign-log private content. | Failed campaign-log state identifies failed step. |
| Loading | Existing route loading pattern with session context where possible. | Wait. | Incomplete or speculative processing state. | Loading state remains accessible. |
| Non-member / unauthenticated | Existing unavailable state. | Navigate back to campaign/workspace if available. | Processing state, raw audio, transcript, campaign-log details. | Direct link denial leaks no status. |
| Mobile viewport | Status summary appears before material details in a single column. | Read status and primary next action without horizontal scrolling. | Dense operational metadata. | Mobile screenshot or browser check for no overlap. |

## Low-Fidelity Wireframes

Session workspace:

```text
[Campaign session]                         [Campaign]
Session 1
Raw audio, processing, draft materials, and official record.

[Processing status]
Transcribing
Audio is retained. Draft transcript is being prepared.
Last updated: 12 Jun 2026, 10:04

[Draft campaign log / Official record]     [Upload audio]
                                         [Raw audio]
                                         [Draft transcript]
```

Ready state:

```text
[Processing status]
Ready for Review
Draft transcript and draft campaign log are available for table review.

[Draft campaign log]                       [Draft transcript]
```

Failed state:

```text
[Processing status]
Failed
Campaign-log generation failed. Retry support is planned for the next recovery flow.
```

Campaign session list:

```text
Session 1
[Transcribing] [No official record yet]             [Open session]

Session 2
[Ready for Review]                                  [Open session]
```

## Interaction Notes

- Processing status is a durable read, not a live progress bar.
- Do not use percentage progress in M001.
- The status message should name product steps: `Transcribing`, `Generating Campaign Log`, `Ready for Review`, `Failed`.
- Failure copy should identify the failed product step and avoid provider names unless an admin-only surface later needs them.
- Retry controls are out of scope for US-005; failed state may mention that retry belongs to a later recovery flow.
- Ready-for-review copy must distinguish draft material from official publication.

## Responsive Notes

- On mobile, show processing status before upload and material sections.
- Status labels and next-action text must wrap cleanly without truncating the failed step.
- Campaign list status badges should wrap under the session title on narrow screens.
- Avoid large vertical blank space while processing; the state summary should explain why drafts are missing.

## Accessibility Notes

- Use a semantic region or section heading for processing status.
- Do not rely on color alone; pair state tone with text and, where useful, an icon.
- Failed state should be announced through text, not only a visual badge.
- Preserve keyboard access for navigation and any future retry action.
- Denied/unavailable states must not expose private processing facts.

## Component Strategy

- Add a product-level processing-status summary/panel that can be reused on the session page and adapted to compact list badges.
- Keep implementation-specific component imports out of this design doc.
- Use existing page-shell, route loading, unavailable, and session-material composition patterns.
- Avoid placing cards inside cards; status can be an un-nested panel or section-level summary.

## Validation Plan

- Component or browser validation for session page states: transcribing, generating campaign log, ready for review, failed transcription, failed campaign-log generation, no upload/no processing, denied direct link, and mobile layout.
- Integration validation for durable state read after reopening a session.
- Security validation that non-members cannot infer processing status.
- Boundary validation that UI reads status through Campaign Record or explicit Session Processing contracts, not direct database/provider access.

## Open Questions

- None blocking.
- Non-blocking: exact retry affordance copy may change when US-008 designs retry behavior.

## Readiness

Ready for task breakdown.
