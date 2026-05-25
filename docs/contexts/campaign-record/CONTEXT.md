# Campaign Record Context

## Purpose

The Campaign Record context preserves DnD session memory for a table by turning session audio into reviewed, published records that players and DMs can revisit.

## Ubiquitous Language

| Term | Meaning | Not this | Notes |
|---|---|---|---|
| Campaign | A shared DnD game space containing sessions and campaign memory. | A generic project workspace. | Long-term home for the table's record. |
| Table | The group of people participating in a campaign. | A database table. | Includes DM and players. |
| Invited Table Member | A person invited into the campaign workspace. | Public anonymous viewer. | Controls MVP access to campaign materials. |
| Session | One played DnD meeting that may have an audio recording, transcript, and published record. | A login session. | Can be several hours long. |
| Raw Audio | The original uploaded session recording. | The transcript or campaign log. | Retained by default in MVP for audit, correction, and reprocessing. |
| Transcript | Text generated from session audio. | The final recap. | Supports search and summary generation. |
| Campaign Log | Structured published memory of what happened in a session. | Raw transcript. | Primary player-facing output with recap, key events, NPCs, locations, quests, loot/rewards, character moments, unresolved questions, and next-session hooks. |
| Vocabulary Hints | A lightweight optional campaign-level list of important names and terms used to help transcription and summaries. | Full glossary management, session-specific hints, or a DnD rules database. | MVP support for names, places, NPCs, factions, homebrew terms, items, spells, and player names. |
| Campaign Glossary | A later managed knowledge feature for campaign-specific vocabulary. | MVP vocabulary hints. | Deferred until after the first transcription-focused iteration. |
| Primary Language | The main spoken language expected in a campaign or session. | Full multilingual support. | French is the expected first primary language. |
| DnD Vocabulary | English or official DnD terms used inside play. | General bilingual conversation. | Spell names and official locations may be English inside French sessions and can be included in vocabulary hints. |
| Speaker Label | A best-effort name or placeholder attached to transcript segments. | Guaranteed voice identification. | May start as `Speaker 1` and be mapped to a player during review. |
| Voice Sample | A player-provided recording used to help recognize that player's voice. | Required player profile data. | Possible later feature due to consent, privacy, and data-handling concerns. |
| Draft | AI-generated or collaboratively edited content not yet canonical for the table. | Published record. | Can change before publication. |
| Published Session Record | Reviewed session memory visible to the table as an official version. | Unreviewed AI output or mutable draft. | Canonical shared record for the session. |
| Version | A stable snapshot of a session record. | The mutable draft. | Published versions preserve table memory over time. |
| Sequential Editing | Shared editing where changes are saved over time with version history, without true simultaneous real-time collaboration. | Live cursors or Google Docs-level collaboration. | MVP collaboration model. |

## Actors

- `DM / Session Owner`: Uploads session audio, reviews generated output, and participates in publishing the session record.
- `Player`: Reads published session records, uses them to remember campaign events, and collaborates on draft records.
- `Invited Table Member`: Can access raw audio, draft transcripts, draft campaign logs, and published session records in the MVP.
- `Table`: The group that shares the campaign record.

## Domain Events

- `Session Audio Uploaded`: Audio was added for processing.
- `Transcript Drafted`: A draft transcript was generated from audio.
- `Campaign Log Drafted`: A structured draft log was generated from the transcript.
- `Session Ready for Review`: Draft transcript and campaign log are available for review.
- `Session Processing Failed`: Transcription or summary generation failed and can be retried from the failed step.
- `Session Audio Retained`: The original uploaded recording remains available after processing.
- `Session Record Published`: The reviewed record became visible to the table.
- `Session Record Versioned`: A stable snapshot was created for later reference.

## Commands / Decisions

- `Upload Session Audio`: A DM or session owner submits audio for a session.
- `Maintain Vocabulary Hints`: A table member updates campaign-level important names or terms.
- `Review Draft Transcript`: A DM or session owner checks and corrects generated text.
- `Edit Draft Campaign Log`: Table members collaborate sequentially on structured memory before publication.
- `Map Speakers`: Table members connect detected speaker labels to player names.
- `Publish Session Record`: An invited table member makes the reviewed record visible to the table as an official version.
- `Retry Processing Step`: A table member retries failed transcription or campaign log generation.

## Business Rules and Invariants

- AI-generated transcript and summary output is not canonical until reviewed and published.
- Draft session records can be collaborative.
- Publication creates a stable official version for the table.
- Published session records are visible to the table.
- MVP collaboration uses sequential shared editing with version history.
- Real-time simultaneous editing, live cursors, and advanced conflict resolution are later enhancements.
- Any invited table member can publish an official session record version in the MVP.
- Campaign membership controls access in the MVP.
- Every invited table member can access raw audio, draft transcripts, draft campaign logs, and published session records.
- Public sharing, private DM notes, hidden spoilers, and fine-grained permissions are later enhancements.
- Raw session audio is retained by default after processing in the MVP.
- Audio deletion controls are later enhancements.
- The campaign log is the primary player-facing memory artifact.
- MVP campaign logs include recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- The full transcript is supporting material for search and detail recovery.
- Speaker labels are best-effort in MVP and should not block transcription or publication.
- Players should be encouraged to identify themselves at the beginning of a recording.
- Voice samples are a possible later feature, not required for MVP.
- Long audio processing is asynchronous in MVP.
- Partial transcript/results during processing are not required for MVP.
- MVP assumes one primary spoken language per campaign or session.
- French is the expected first primary language.
- English DnD terms can appear inside French sessions and should be handled through vocabulary hints/context support.
- MVP uses optional vocabulary hints instead of full campaign glossary management.
- Vocabulary hints are campaign-level only in the MVP.
- Session-specific vocabulary hints are a later enhancement.
- Full campaign glossary management is a later enhancement.
- Failed transcription or campaign log generation should show a clear failed state.
- Failed processing steps can be retried from the failed step.
- Cancellation of long-running processing is not required for MVP.

## Lifecycle / States

- `Uploaded`: Audio exists and is ready for processing.
- `Transcribing`: Audio is being converted into text.
- `Generating Campaign Log`: Transcript is being converted into structured campaign memory.
- `Failed`: Transcription or campaign log generation failed and can be retried.
- `Ready for Review`: Transcript and campaign log are available as editable drafts.
- `Draft Transcript`: Transcript exists but is not canonical.
- `Collaborative Draft`: Structured log exists and can be edited before publication.
- `Published Version`: Reviewed session record is visible to the table as an official snapshot.

## External Systems

- `Transcription System`: Converts audio into transcript text.
- `Summary System`: Converts transcript and vocabulary context into a structured campaign log.

## Open Questions

- Is discovery stable enough to move into milestone planning?
