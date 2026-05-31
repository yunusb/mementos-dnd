---
stage: milestone-planner
depth: D4
recommended_next_skill: architecture-direction
discovery_ready: true
milestone_ready: true
architecture_ready: false
tasks_ready: false
active_contexts:
  - campaign-record
last_updated: 2026-06-01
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
  - `M001.md` for the outcome plan.
  - `M001.md` as the milestone overview and User Story index.
  - `milestone-planner/references/user-story-template.md` as the User Story template.
  - `user-stories/US-###-*.md` for individual User Stories and acceptance criteria.
  - `discovery/CHECKPOINT.md`, `discovery/DECISIONS.md`, and `discovery/questions.jsonl` for milestone-owned discovery history.
  - context docs for domain language and rules.
- Scenario drilling, bounded-context challenge, and publication confirmation rules are complete.
- Milestone M001 has been drafted with 19 indexed User Stories, individual story files, and acceptance criteria.
- User Stories have been reviewed, split, and renumbered for INVEST-style independence, smaller validation surfaces, observable BDD criteria, and explicit dependency notes.

## Open Questions

- Non-blocking: Should deletion controls for published session records be part of MVP or later?
- Non-blocking: Should public sharing, private DM notes, and finer permissions be introduced later?
- Blocking before implementation: Architecture direction should define stale-save conflict behavior, publication snapshot boundaries, active-processing deletion semantics, upload constraints, and provider/job boundaries.

## Next Action

Move to architecture direction for upload constraints, async processing, transcription, summary generation, access enforcement, draft editing and conflict behavior, publication snapshot boundaries, deletion semantics, and versioning.
