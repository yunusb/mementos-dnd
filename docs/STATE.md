---
stage: milestone-planner
depth: D4
recommended_next_skill: review-and-retrospective
discovery_ready: true
milestone_ready: true
architecture_ready: false
tasks_ready: false
active_contexts:
  - campaign-record
last_updated: 2026-05-27
---

# State

## Current Focus

Plan the first Mementos DnD milestone: turning long DnD session audio into a shared published campaign record.

## Stable Product Direction

- The product is a SaaS for remembering DnD sessions as a shared campaign record for the whole table.
- MVP focuses on long session audio upload, transcription, structured campaign logs, review, collaboration, and publication.
- The primary player-facing artifact is a structured campaign log; the full transcript is supporting material for search and correction.
- Drafts are collaborative through sequential shared editing with version history, not real-time editing.
- Any invited table member can publish an official session record version.
- Campaign membership controls MVP access to raw audio, drafts, and published records.
- Raw audio is retained by default after processing.
- MVP is French-first with English DnD terms supported through campaign-level vocabulary hints.

## Current Consolidation Status

- A cleaner documentation model is now in place:
  - `docs/product/milestones/M001/` as the stable milestone folder.
  - `MILESTONE.md` for the outcome plan.
  - `USER_STORIES.md` for stories and acceptance criteria.
  - `discovery/CHECKPOINT.md`, `discovery/DECISIONS.md`, and `discovery/questions.jsonl` for milestone-owned discovery history.
  - context docs for domain language and rules.
- Scenario drilling, bounded-context challenge, and publication confirmation rules are complete.
- Milestone M001 has been drafted with User Stories and acceptance criteria.

## Open Questions

- Non-blocking: Should deletion controls for published session records be part of MVP or later?
- Non-blocking: Should public sharing, private DM notes, and finer permissions be introduced later?

## Next Action

Review M001. If accepted, move to architecture direction for upload, async processing, transcription, summary generation, access enforcement, draft editing, and versioning.
