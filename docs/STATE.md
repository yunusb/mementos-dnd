---
stage: product-discovery
depth: D4
recommended_next_skill: milestone-planner
discovery_ready: true
milestone_ready: false
architecture_ready: false
tasks_ready: false
active_contexts:
  - campaign-record
last_updated: 2026-05-26
---

# State

## Current Focus

Deepen product discovery for the first Mementos DnD milestone: turning long DnD session audio into a shared campaign record.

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
  - `CHECKPOINT.md` for the current coherent product model.
  - `DECISIONS.md` for accepted product/domain decisions.
  - `questions.jsonl` for traceability of discovery questions.
  - context docs for domain language and rules.
- Scenario drilling, bounded-context challenge, and publication confirmation rules are complete. Discovery is ready for milestone planning.

## Open Questions

- Non-blocking: Should deletion controls for published session records be part of MVP or later?
- Non-blocking: Should public sharing, private DM notes, and finer permissions be introduced later?

## Next Action

Move to milestone planning for the first outcome: turning a long DnD recording into a shared published campaign record.
