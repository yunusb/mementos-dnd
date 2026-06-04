# Session Transcription Discovery Checkpoint

## Goal / Desired Impact

Help a DnD table preserve and reuse session memory after play by turning long session recordings into shared, reviewed, versioned campaign records.

## Actors

- `Invited Table Member`: A campaign member who can access raw audio, drafts, and published records.
- `DM / Session Owner`: A table member who often uploads recordings and reviews generated output, but does not exclusively control publication in MVP.
- `Player`: A table member who catches up, searches details, edits drafts, and can publish official versions.
- `Transcription System`: External or internal service that converts raw audio into a draft transcript.
- `Summary System`: External or internal service that converts transcript and vocabulary context into a structured campaign log.

## MVP Product Shape

- Long session audio upload.
- Async processing with progress states.
- Draft transcript generation with best-effort speaker labels.
- Draft structured campaign log generation.
- Sequential shared editing of drafts with version history.
- Published official session record versions.
- Searchable full transcript as supporting material.
- Campaign-level vocabulary hints for important names and DnD terms.
- French-first sessions with occasional English DnD vocabulary.

## Reference Happy Path

After a 6-hour French DnD session with occasional English DnD terms, one invited table member uploads a single audio file. The system processes it asynchronously, produces a draft transcript and structured campaign log, the table edits the drafts later through sequential shared editing, and any invited table member publishes a stable session record before the next game.

## Published Campaign Log Sections

- Recap
- Key events
- NPCs encountered
- Locations visited
- Quest updates
- Loot / rewards
- Character moments
- Unresolved questions
- Next-session hooks

## Candidate Event Flow

| Step | Command / trigger | Event | Actor / system | Policy / rule | Hotspot |
|---|---|---|---|---|---|
| 1 | Upload session audio | Session Audio Uploaded | Invited table member | Audio can be around 6 hours. | Architecture update: upload constraints are accepted in ADR-003. |
| 2 | Start transcription | Transcript Drafted | Transcription System | Output is draft and speaker labels are best-effort. | Accuracy and cost remain risks. |
| 3 | Generate structured log | Campaign Log Drafted | Summary System | Log uses fixed MVP sections. | Hallucination and missing details remain risks. |
| 4 | Review and edit | Session Ready for Review | Table | Draft is collaboratively edited before publication. | Sequential edit conflict behavior needs scenario testing. |
| 5 | Publish record | Session Record Published | Invited table member | Any invited table member can publish. | Version conflicts and trust need scenario testing. |
| 6 | Snapshot version | Session Record Versioned | Product system | Published versions are stable official snapshots. | Restore/compare behavior is later unless needed. |

## Edge / Failure Scenarios Tested

| Scenario | Accepted behavior | Status |
|---|---|---|
| Alice is editing the draft while Bob publishes it. | Publishing snapshots the latest saved draft version, not unsaved edits. Alice's unsaved edits remain in her editor; ADR-006 requires rebasing on the latest saved draft before they can become a later saved draft revision. The published version number must be visible. | Accepted |
| A table member uploads the wrong audio file or a file containing private/non-game conversation. | MVP allows deletion of an unpublished session draft, including raw audio, transcript, and generated campaign log. Deletion of published session records remains a later policy decision. | Accepted |
| A published session record is later found to be wrong. | The old published version is not mutated. The table edits a draft from the current record and publishes a new version that becomes the latest official version. Older published versions remain available in version history. | Accepted |

## Accepted Deferrals

- Full campaign glossary management.
- Session-specific vocabulary hints.
- Real-time collaborative editing and live cursors.
- Voice samples for speaker identification.
- Public sharing.
- Private DM notes and spoiler controls.
- Fine-grained permissions.
- Partial live transcript/results during processing.
- Processing cancellation.
- Deletion controls for published session records.
- Character creation, spells, and rules management.

## Consolidation To Do Before Milestone Planning

- Complete. Scenario drilling, bounded-context challenge, and publication confirmation rules are stable enough for milestone planning.

## Remaining Open Questions

- Non-blocking: Should deletion controls for published session records be part of MVP or later?
- Non-blocking: Should public sharing, private DM notes, and finer permissions be introduced later?

## Historical Workflow Note

Current lifecycle state and next action live in [STATE.md](../../../STATE.md).

At this discovery checkpoint, the recommended next workflow was `milestone-planner` because the product outcome, actors, canonical language, lifecycle, rules, edge scenarios, bounded-context posture, and non-goals were stable enough to define a first milestone and User Stories.
