# Context Map

## Purpose

Track current and candidate product/domain boundaries without prematurely creating full context docs for every possible capability.

This map follows a deliberately conservative DDD posture: split a bounded context when language, rules, lifecycle, ownership, or integration relationships diverge enough to make one model inconsistent. Capabilities stay inside the current context until that evidence appears.

## Current Contexts

| Context | Status | Purpose | Owns | Collaborates with |
|---|---|---|---|---|
| Campaign Record | Current | Preserve DnD session memory for a table as reviewed, versioned campaign records. | Campaigns, sessions, raw audio reference, transcripts, campaign logs, publication lifecycle, vocabulary hints, table visibility rules. | Transcription System, Summary System. |

## Candidate Future Contexts

These are not accepted bounded contexts yet. They should be challenged during discovery or architecture direction before creating full context docs.

| Candidate | Why it might split later | Why it stays inside Campaign Record for now |
|---|---|---|
| Session Processing | Long-running transcription and summary jobs may have their own lifecycle, retries, cost controls, and observability. | MVP discovery is still product-level; technical job ownership belongs in architecture direction. |
| Collaboration and Versioning | Shared editing, publication, version history, restore, and conflict behavior may grow into a distinct document collaboration model. | MVP uses simple sequential editing and published snapshots. |
| Membership and Access | Invitations, roles, permissions, public sharing, and private DM content may become complex. | MVP uses campaign membership as the access rule. |
| Campaign Knowledge | Future glossary, characters, spells, NPCs, locations, and lore may become a richer knowledge model. | MVP only needs campaign-level vocabulary hints. |

## Candidate Split Triggers

| Candidate | Split when this evidence appears |
|---|---|
| Session Processing | It develops its own language and lifecycle around jobs, chunks, providers, cost, retries, queues, failures, observability, or reprocessing that campaign users do not need to understand directly. |
| Collaboration and Versioning | Editing/versioning develops rules no longer specific to DnD session records: conflict resolution, permissions per document section, branching/merging drafts, comments/suggestions, restore workflows, audit trails, or reusable document collaboration across other product areas. |
| Membership and Access | Access develops its own language and rules: invitations, roles, ownership transfer, public links, guest access, billing seats, removed players, private DM-only records, spoiler visibility, audit/security policies, or permissions reused across future character/spell/campaign-knowledge features. |
| Campaign Knowledge | The product starts managing reusable campaign facts with their own lifecycle: NPCs, locations, factions, character sheets, spells, items, lore entries, aliases, relationships, spoiler visibility, rule references, or automatic extraction/confirmation of facts from session records. |

## Relationships

- `Campaign Record` -> `Transcription System`: sends raw audio and vocabulary context; receives draft transcript with best-effort speaker labels.
- `Campaign Record` -> `Summary System`: sends transcript and vocabulary context; receives draft structured campaign log.

## Open Questions

- None for current bounded-context discovery. Revisit candidate contexts during architecture direction and later product discovery.
