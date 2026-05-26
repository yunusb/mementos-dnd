# Table Publishes a Session Record From a Long Recording

## Status

proposed

## Outcome

A DnD table can turn a long session recording into a shared, reviewed, versioned campaign record that every invited table member can use before the next game.

## Source Understanding

- Discovery: [M001 Discovery Checkpoint](discovery/CHECKPOINT.md)
- Decisions: [M001 Discovery Decisions](discovery/DECISIONS.md)
- Questions: [M001 Discovery Question Log](discovery/questions.jsonl)
- Context map: [Context Map](../../../CONTEXT_MAP.md)
- Context language: [Campaign Record Context](../../../contexts/campaign-record/CONTEXT.md)
- Context rules: [Campaign Record Rules](../../../contexts/campaign-record/RULES.md)

## Actors and Impacts

- `Invited Table Member`: Can upload audio, inspect processing, review drafts, publish official versions, and access shared records.
- `DM / Session Owner`: Can preserve session memory without becoming the only person responsible for publication.
- `Player`: Can catch up, search details, correct drafts, and publish a reliable record for the table.
- `Transcription System`: Produces a draft transcript from raw audio and vocabulary context.
- `Summary System`: Produces a draft structured campaign log from transcript and vocabulary context.

## Scope

### In Scope

- Upload one long audio recording for a campaign session.
- Retain raw audio by default after processing.
- Maintain optional campaign-level vocabulary hints for names and DnD terms.
- Process audio asynchronously with visible progress states.
- Generate a draft transcript with best-effort speaker labels.
- Generate a draft campaign log with the accepted MVP sections.
- Let invited table members search and correct the transcript.
- Let invited table members sequentially edit and save draft campaign logs.
- Publish the latest saved draft as an official session record version after confirmation.
- Keep published versions stable and visible in version history.
- Correct published records by publishing a new version.
- Retry failed transcription or campaign-log generation from the failed step.
- Delete an unpublished mistaken or private session draft with its raw audio, transcript, and generated campaign log.

### Out of Scope

- Real-time collaborative editing and live cursors.
- Voice samples for speaker identification.
- Full campaign glossary management.
- Session-specific vocabulary hints.
- Public sharing.
- Private DM notes and spoiler controls.
- Fine-grained permissions beyond campaign membership.
- Partial live transcript/results during processing.
- Processing cancellation.
- Deletion controls for published session records.
- Character creation, spells, rules database, and broader campaign knowledge management.

## Success Signals

- A French-first session recording with occasional English DnD terms can move from upload to published record.
- Invited table members can see clear processing state and recover from failed transcription or summary generation.
- The generated campaign log includes recap, key events, NPCs, locations, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- The transcript remains available as searchable supporting material.
- Published session records show a version number and remain stable after publication.
- A later correction creates a new published version without mutating earlier versions.
- A wrong or private unpublished upload can be removed with all generated artifacts.

## Affected Contexts

- `Campaign Record`: Owns sessions, raw audio reference, transcript drafts, campaign log drafts, publication, version history, vocabulary hints, and campaign-member visibility.
- `Transcription System`: External or internal system that receives raw audio and vocabulary context, then returns draft transcript data.
- `Summary System`: External or internal system that receives transcript and vocabulary context, then returns structured campaign log data.

## User Stories

User Stories and acceptance criteria live in [USER_STORIES.md](USER_STORIES.md).

## Planning Risks

- Long audio constraints: upload format, chunking, duration, cost, and timeout behavior need architecture direction.
- AI output quality: summary hallucination, transcript accuracy, and mixed French/English vocabulary need architecture direction and later validation criteria.
- Sequential editing: simultaneous save conflicts need a concrete product/technical rule before implementation.
- Access model: campaign membership is enough for M001, but future public sharing or private DM content will likely require a separate access model.
- External systems: transcription and summary provider boundaries are not decided in milestone planning.

## Recommended Next Skill

`architecture-direction`

Reason: The product outcome and User Stories are now stable enough to decide technical boundaries, persistence, processing, provider integration, access enforcement, and versioning strategy before creating implementation tasks.
