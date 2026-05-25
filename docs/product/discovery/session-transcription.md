# DnD Session Transcription Discovery

## Current Understanding

- The product is a SaaS for remembering DnD sessions as a shared campaign record for the whole table.
- The first product focus is session audio upload, transcription, and summary, not character creation or spell management.
- Sessions can be long, potentially around 6 hours.
- Processed output should remain in draft until reviewed and published.
- Draft session records should support collaboration by the table.
- Publication should create a stable published version that represents the table's official memory for that session.
- Published session records should be visible to the table.
- Optional vocabulary hints should help with important names and DnD terms in MVP.
- A full managed campaign glossary is a later iteration, not part of the MVP.
- The primary published output should be a structured campaign log, with the full transcript available as searchable supporting material.
- MVP campaign logs should include recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- Speaker labels should be best-effort in the MVP, not a launch blocker.
- Players should be encouraged to identify themselves at the beginning of a recording to help map detected speakers to table members.
- Player voice samples may help speaker identification later, but should be treated as a higher-complexity feature because it adds consent, privacy, and data-handling concerns.
- Long audio processing should be asynchronous in the MVP, using progress states instead of partial live results.
- Partial transcript/results during processing are a later enhancement, not required for MVP.
- MVP sessions should assume one primary spoken language, with French as the expected first primary language.
- Occasional English DnD terms, such as spell names or official locations, should be supported through optional vocabulary hints rather than treated as full multilingual transcription.
- MVP collaboration should use sequential shared editing with version history, not true real-time simultaneous editing.
- Live cursors and conflict-free simultaneous editing are later enhancements, not launch requirements.
- Any invited table member should be able to publish an official session record version in the MVP.
- If transcription or campaign log generation fails, the session should show a clear failed state and allow retry from the failed step.
- Cancellation of long-running processing is a later enhancement unless wrong-file uploads become a common problem.
- Every invited table member can access raw audio, draft transcripts, draft campaign logs, and published session records in the MVP.
- Public sharing and fine-grained permissions are later enhancements, not required for MVP.
- Raw session audio should be retained by default after transcription and campaign-log generation in the MVP.
- Audio deletion should be supported later so tables can manage storage and privacy.
- Vocabulary hints should live at campaign level only in the MVP.
- Session-specific vocabulary hints are deferred to keep upload simple.

## Impact Map

**Goal:** Help a DnD table preserve and reuse session memory after play.

| Actor | Desired behavior change / impact | Candidate capability |
|---|---|---|
| DM / Session owner | Can turn a long recording into a trusted shared record without manually writing everything from scratch. | Upload audio, provide vocabulary hints, review drafts, publish session record. |
| Player | Can catch up, remember decisions, and find details from past sessions. | View published session logs, search transcript, browse campaign memory, collaborate on draft records. |
| Table | Shares one canonical version of what happened in the campaign while still collaborating on drafts. | Shared campaign workspace, sequential collaborative drafts, published session archive, version history. |

## EventStorming Notes

| Event | Caused by | Actor/system | Policy/rule | Hotspot |
|---|---|---|---|---|
| Session Audio Uploaded | Upload session audio | DM / session owner | Audio may be several hours long. | Upload limits and processing duration remain open. |
| Transcript Drafted | Transcription completed | Transcription system | Output is draft, not automatically shared as canonical. Speaker labels are best-effort. Vocabulary hints can provide context. | Accuracy remains open. |
| Campaign Log Drafted | Summary generation completed | Summary system | The main output is structured for DnD memory needs. | Editing is sequential with version history in MVP. |
| Session Ready for Review | Transcript and campaign log are generated | Product system | The table can review and edit before publication. | Deletion controls remain later. |
| Session Processing Failed | Transcription or summary generation failed | Transcription system or summary system | The failed step should be visible and retryable. | Cancellation behavior remains a later enhancement. |
| Session Record Published | Publish action | Invited table member | Published output becomes the table's official memory for the session. | Public-link sharing remains out of scope unless explicitly added. |
| Session Record Versioned | Publish action or explicit version save | Product system | Published versions should be stable snapshots. | Restore and comparison behavior remain open. |
| Session Audio Retained | Processing completed | Product system | Raw audio remains available for audit, correction, and reprocessing. | Deletion controls are later. |

## Candidate Bounded Contexts

- `Campaign Record`: Owns campaigns, campaign-level vocabulary hints, sessions, transcripts, published logs, table visibility, and session publication lifecycle.

## Decisions

- MVP serves the whole table as a shared campaign record.
- AI output should have a review/publish gate before becoming the canonical shared record.
- Draft session records should be collaborative.
- Session records should have stable published versions, similar in spirit to versioned collaborative documents.
- The primary session output should be a structured campaign log, not only a narrative recap or raw transcript.
- MVP campaign logs should include recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- Full transcript should be searchable supporting material.
- MVP should support optional vocabulary hints for transcription and campaign-log context.
- Vocabulary hints should be campaign-level only in the MVP.
- Session-specific vocabulary hints are a later enhancement.
- Full campaign glossary management is deferred to a later iteration.
- Speaker labels should be best-effort for MVP, with table members able to map detected speakers to player names.
- Players identifying themselves at the start of the audio is the preferred first approach for speaker naming.
- Player voice samples are a possible later feature, not required for MVP.
- Long session audio should be processed asynchronously with clear progress states.
- MVP does not require partial transcript/results while processing is still running.
- MVP supports one primary spoken language per campaign or session; French is the expected first primary language.
- English DnD vocabulary can appear inside French sessions and should be handled through vocabulary hints/context support.
- MVP collaboration should support sequential shared editing with version history.
- Real-time simultaneous editing, live cursors, and advanced conflict resolution are later enhancements.
- Any invited table member can publish an official session record version in the MVP.
- Long-running processing failures should identify the failed step and allow retry from that step.
- Processing cancellation is not required for MVP.
- Campaign membership controls access in the MVP.
- Every invited table member can access raw audio, draft transcripts, draft campaign logs, and published session records.
- Public sharing, private DM notes, hidden spoilers, and fine-grained permissions are later enhancements.
- Raw session audio is retained by default after processing in the MVP.
- Audio deletion controls are later enhancements.

## Open Questions

- Is discovery stable enough to move into milestone planning?
