# Session Transcription Decisions

## MVP Shared Campaign Record

**Status:** accepted

The MVP serves the whole DnD table as a shared campaign record, not a private DM-only assistant.

## Review Before Canonical

**Status:** accepted

AI-generated transcript and campaign log output remain draft until reviewed and published.

## Structured Campaign Log As Primary Artifact

**Status:** accepted

The primary player-facing output is a structured campaign log. The full transcript is searchable supporting material.

## Campaign Log Sections

**Status:** accepted

MVP campaign logs include recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.

## Sequential Collaboration

**Status:** accepted

MVP collaboration uses sequential shared editing with version history, not real-time simultaneous editing.

**Architecture update 2026-06-01:** Campaign log draft saves use optimistic concurrency by base draft revision per [ADR-006](../../../../decisions/ADR-006-use-optimistic-concurrency-for-campaign-log-draft-saves.md). Stale saves are rejected without changing the latest saved draft.

## Publishing Permission

**Status:** accepted

Any invited table member can publish an official session record version.

## Access Model

**Status:** accepted

Campaign membership controls MVP access. Every invited table member can access raw audio, draft transcripts, draft campaign logs, and published session records.

## Raw Audio Retention

**Status:** accepted

Raw session audio is retained by default after processing. Unpublished mistaken uploads can be deleted with their raw audio, transcript, and generated campaign log. Deletion controls for published session records are deferred.

## Processing Model

**Status:** accepted

Long audio processing is asynchronous with clear progress states. Partial live results are deferred.

## Failure / Retry

**Status:** accepted

Failed transcription or campaign-log generation shows a clear failed state and can be retried from the failed step. Cancellation is deferred.

## Language Model

**Status:** accepted

MVP assumes one primary spoken language per campaign or session. French is the expected first primary language, with English DnD terms supported through vocabulary context.

## Vocabulary Hints

**Status:** accepted

MVP supports optional campaign-level vocabulary hints. A full campaign glossary and session-specific hints are deferred.

## Speaker Labels

**Status:** accepted

Speaker labels are best-effort in MVP. Players should identify themselves at the start of a recording; voice samples are deferred.

## Reference Happy Path

**Status:** accepted

After a 6-hour French DnD session with occasional English DnD terms, one invited table member uploads a single audio file. The system processes it asynchronously, produces a draft transcript and structured campaign log, the table edits the drafts later through sequential shared editing, and any invited table member publishes a stable session record before the next game.

## Publication Snapshot Behavior

**Status:** accepted

Publishing snapshots the latest saved draft version, not unsaved in-progress edits. Unsaved edits remain in the editor and can be used for a later draft revision after rebasing on the latest saved draft. Published version numbers should be visible.

**Architecture update 2026-06-01:** If another save or publication makes an editor's base draft revision stale, the save is rejected as a conflict. The editor's unsaved text should be preserved client-side and can be used for a later draft after rebasing on the latest saved draft.

**Architecture update 2026-06-01:** Published versions snapshot the campaign-log draft revision and a stable supporting transcript snapshot/reference, but not raw audio, per [ADR-007](../../../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md).

## Wrong Or Private Upload Deletion

**Status:** accepted

MVP allows deletion of an unpublished session draft, including raw audio, transcript, and generated campaign log, when the wrong file or private/non-game conversation is uploaded. Deletion of published session records remains a later policy decision.

## Published Record Correction

**Status:** accepted

Published versions are not mutated in place when later found to be wrong. The table edits a draft from the current record and publishes a new version that becomes the latest official version. Older published versions remain available in version history.

## Current Bounded Context

**Status:** accepted

`Campaign Record` remains the only current product bounded context for MVP discovery. `Session Processing`, `Collaboration and Versioning`, `Membership and Access`, and `Campaign Knowledge` are candidate future contexts, not accepted bounded contexts yet.

**Architecture update 2026-06-01:** `Membership and Access` has been promoted to a current architecture bounded context for M001 by [ADR-001](../../../../decisions/ADR-001-split-membership-and-access-from-campaign-record.md). `Session Processing` has been promoted to a current architecture bounded context by [ADR-004](../../../../decisions/ADR-004-split-session-processing-from-campaign-record.md). These decisions supersede the candidate-only posture for access and processing before implementation.

## Session Processing Split Trigger

**Status:** accepted

`Session Processing` should split later if it develops its own language and lifecycle around jobs, chunks, providers, cost, retries, queues, failures, observability, or reprocessing that campaign users do not need to understand directly.

**Architecture update 2026-06-01:** The split is accepted now for M001 because async provider/job ownership is blocking implementation planning. Session Processing owns jobs, provider orchestration, retries, progress, and failure state.

## Collaboration And Versioning Split Trigger

**Status:** accepted

`Collaboration and Versioning` should split later if editing/versioning develops rules that are no longer specific to DnD session records: conflict resolution, permissions per document section, branching/merging drafts, comments/suggestions, restore workflows, audit trails, or reusable document collaboration across other product areas.

## Membership And Access Split Trigger

**Status:** accepted

`Membership and Access` should split later if access develops its own language and rules: invitations, roles, ownership transfer, public links, guest access, billing seats, removed players, private DM-only records, spoiler visibility, audit/security policies, or permissions reused across future character/spell/campaign-knowledge features.

**Architecture update 2026-06-01:** The split is accepted now for M001 because campaign-material access is the first production prerequisite and the user prefers clear context separation. Deferred access features remain out of M001 scope.

## Campaign Knowledge Split Trigger

**Status:** accepted

`Campaign Knowledge` should split later when the product starts managing reusable campaign facts with their own lifecycle: NPCs, locations, factions, character sheets, spells, items, lore entries, aliases, relationships, spoiler visibility, rule references, or automatic extraction/confirmation of facts from session records.

## Publication Confirmation

**Status:** accepted

MVP publishing requires a clear confirmation, not a review checklist. The confirmation should make the action explicit, for example: "Publish version X as the official session record visible to the table?" Version history and correction-by-new-version handle mistakes.
