# Handoff

## Current Focus

- Active lifecycle stage: Discovery
- Active Milestone: Not created
- Active User Story: Not created
- Active Task: Not created
- Recommended next skill: product-discovery

## What Is Stable

- The product is a SaaS for remembering DnD sessions as a shared campaign record for the whole table.
- The first product focus is session audio upload, transcription, and structured session summaries.
- AI-generated output remains draft until reviewed and published.
- Draft session records should support sequential shared editing with version history; publishing creates a stable official version.
- Any invited table member can publish an official session record version in the MVP.
- Campaign membership controls access in MVP; every invited table member can access raw audio, draft transcripts, draft campaign logs, and published session records.
- Public sharing and fine-grained permissions are later enhancements.
- Raw session audio is retained by default after processing in MVP; audio deletion controls can come later.
- The primary player-facing artifact is a structured campaign log, with transcript search as supporting material.
- MVP uses optional campaign-level vocabulary hints for important names and DnD terms; full campaign glossary management and session-specific hints are deferred.
- Speaker labels are best-effort for MVP, helped by players identifying themselves at the start of a recording.
- Long audio processing should be asynchronous with progress states; partial live results are not required for MVP.
- Failed transcription or campaign log generation should show a clear failed state and allow retry from the failed step.
- Cancellation of long-running processing is not required for MVP.
- MVP should assume one primary spoken language per campaign or session; French is the expected first primary language.
- English DnD terms inside French sessions should be handled through vocabulary hints/context support.

## Recent Changes

- 2026-05-26: Discovery docs created and updated for shared campaign record, sequential collaborative drafts, table-member publishing, membership-based access, raw audio retention, published versions, structured log sections, speaker-label expectations, async processing, processing failure/retry behavior, MVP language expectations, and campaign-level vocabulary hints replacing a full glossary for MVP.

## Validation Status

- Status: Not applicable
- Evidence: Discovery/documentation only; no implementation or tests.
- Known failures: None.

## Open Questions / Risks

- Is discovery stable enough to move into milestone planning? — product-discovery

## Next Action

1. Decide whether to move from discovery to milestone planning.
