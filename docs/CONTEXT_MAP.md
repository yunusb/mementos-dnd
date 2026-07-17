# Context Map

## Purpose

Track current and candidate product/domain boundaries without prematurely creating full context docs for every possible capability.

This map follows a deliberately conservative DDD posture: split a bounded context when language, rules, lifecycle, ownership, or integration relationships diverge enough to make one model inconsistent. Capabilities stay inside the current context until that evidence appears.

## Current Contexts

| Context               | Status  | Purpose                                                                                                          | Owns                                                                                                                                                                                                   | Collaborates with                                                             |
| --------------------- | ------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Campaign Record       | Current | Preserve DnD session memory for a table as reviewed, versioned campaign records.                                 | Campaigns, sessions, raw audio reference, transcripts, campaign logs, publication lifecycle, vocabulary hints, and published version history.                                                          | Membership and Access, Session Processing.                                    |
| Membership and Access | Current | Control who can reach campaign-scoped materials and who holds global operational authority.                      | Campaign membership, invited table member access policy, campaign-material decisions, and global Operator Grants.                                                                                      | Campaign Record, Session Processing, external authentication.                 |
| Session Processing    | Current | Run asynchronous transcription and campaign-log generation from retained raw audio within processing allowances. | Processing jobs, provider orchestration, normalization/chunking, retries, progress/failure state, rolling allowance, reservations, usage reconciliation, deployment ceiling, and processing telemetry. | Campaign Record, Membership and Access, Transcription System, Summary System. |

## Candidate Future Contexts

These are not accepted bounded contexts yet. They should be challenged during discovery or architecture direction before creating full context docs.

| Candidate                    | Why it might split later                                                                                                            | Why it stays inside Campaign Record for now                 |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Collaboration and Versioning | Shared editing, publication, version history, restore, and conflict behavior may grow into a distinct document collaboration model. | MVP uses simple sequential editing and published snapshots. |
| Campaign Knowledge           | Future glossary, characters, spells, NPCs, locations, and lore may become a richer knowledge model.                                 | MVP only needs campaign-level vocabulary hints.             |

## Candidate Split Triggers

| Candidate                    | Split when this evidence appears                                                                                                                                                                                                                                                         |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Collaboration and Versioning | Editing/versioning develops rules no longer specific to DnD session records: conflict resolution, permissions per document section, branching/merging drafts, comments/suggestions, restore workflows, audit trails, or reusable document collaboration across other product areas.      |
| Campaign Knowledge           | The product starts managing reusable campaign facts with their own lifecycle: NPCs, locations, factions, character sheets, spells, items, lore entries, aliases, relationships, spoiler visibility, rule references, or automatic extraction/confirmation of facts from session records. |

## Relationships

- `Campaign Record` -> `Membership and Access`: asks whether an authenticated person is an invited table member before exposing or changing campaign-scoped materials.
- `Campaign Record` -> `Session Processing`: inspects processing allowance, requests allowance-reserved transcription and campaign-log generation for retained raw audio, and receives processing outcomes or allowance-unavailable results.
- `Membership and Access` -> external authentication: consumes an authenticated subject identity; it does not own login/session authentication in M001.
- `Session Processing` -> `Membership and Access`: resolves provider-independent Operator Grants for overrides and redacted operational visibility; operator authority never substitutes for campaign membership.
- `Session Processing` -> `Transcription System`: sends processing-ready audio and vocabulary context; receives draft transcript with best-effort speaker labels.
- `Session Processing` -> `Summary System`: sends transcript and vocabulary context; receives draft structured campaign log.

## Open Questions

- None for current bounded-context discovery. Revisit candidate contexts during architecture direction and later product discovery.
