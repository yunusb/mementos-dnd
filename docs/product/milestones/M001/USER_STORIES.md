# M001 User Stories

## Source Milestone

- Milestone: [Table Publishes a Session Record From a Long Recording](MILESTONE.md)
- Discovery: [M001 Discovery Checkpoint](discovery/CHECKPOINT.md)
- Decisions: [M001 Discovery Decisions](discovery/DECISIONS.md)

## User Stories

### US-001 - Share Session Materials With the Table

**Story:** As an `Invited Table Member`, I want campaign membership to control access to session materials, so that the whole table can use the same shared campaign record.

**Acceptance Criteria:**

- Given an invited table member belongs to a campaign, when they open a session, then they can access the raw audio, draft transcript, draft campaign log, and published session record for that campaign.
- Given a person is not an invited table member, when they try to access campaign session materials, then the product does not expose those materials.
- Given a session record is published, when any invited table member opens the campaign, then the latest published version is visible.

**Rules / Edge Cases:**

- Campaign membership is the MVP access boundary.
- Any invited table member can publish in M001.

**Dependencies:** Campaign membership exists at product level.

**Non-goals:** Public links, guest access, private DM notes, spoiler visibility, fine-grained roles.

**Open Questions:** None blocking.

### US-002 - Upload a Long Session Recording

**Story:** As an `Invited Table Member`, I want to upload a long DnD session audio recording, so that the table can generate shared session memory from actual play.

**Acceptance Criteria:**

- Given an invited table member is in a campaign, when they upload an audio recording for a session, then a session enters the `Uploaded` state.
- Given audio is uploaded, when processing begins, then the raw audio is retained by default.
- Given the audio is around a long table session length, when upload is accepted, then the user can leave processing to continue asynchronously.

**Rules / Edge Cases:**

- The discovery target includes recordings that may be around 6 hours.
- Exact file size, format, and duration constraints are architecture questions.

**Dependencies:** Campaign membership access.

**Non-goals:** Processing cancellation, partial live results.

**Open Questions:** Exact upload constraints are non-blocking for milestone planning and should be handled in architecture direction.

### US-003 - Provide Campaign Vocabulary Hints

**Story:** As an `Invited Table Member`, I want to maintain campaign-level vocabulary hints, so that French-first transcription and summaries handle names and English DnD terms better.

**Acceptance Criteria:**

- Given a campaign has vocabulary hints, when a session is processed, then the hints are available as context for transcription and summary generation.
- Given a hint includes a character name, NPC, location, faction, item, spell, or player name, when generated output uses that term, then the term can be reflected consistently in the transcript or campaign log.
- Given no vocabulary hints exist, when a session is processed, then transcription and summary generation can still proceed.

**Rules / Edge Cases:**

- Vocabulary hints are optional and campaign-level in M001.
- The primary expected language is French with occasional English DnD vocabulary.

**Dependencies:** Campaign exists before session processing.

**Non-goals:** Full glossary management, aliases, relationships, rules references, session-specific hints.

**Open Questions:** None blocking.

### US-004 - Track Processing and Retry Failures

**Story:** As an `Invited Table Member`, I want to see processing progress and retry failed steps, so that a long-running transcription workflow is understandable and recoverable.

**Acceptance Criteria:**

- Given audio has been uploaded, when processing starts, then the session shows a `Transcribing` state.
- Given transcription succeeds, when campaign-log generation starts, then the session shows a `Generating Campaign Log` state.
- Given transcription or campaign-log generation fails, when a table member opens the session, then the failed step is visible and retry is available from that step.
- Given campaign-log generation fails after a transcript exists, when retry is triggered, then the user does not need to re-upload the original audio.

**Rules / Edge Cases:**

- Failed processing should be clear enough for users to know whether they can retry.
- Retry from failed step is in scope; cancellation is deferred.

**Dependencies:** External or internal transcription and summary systems.

**Non-goals:** Provider choice, queue design, cost controls, observability implementation.

**Open Questions:** Processing provider and job architecture should be resolved in architecture direction.

### US-005 - Review and Search the Draft Transcript

**Story:** As a `Player`, I want to review and search the draft transcript, so that I can recover details and correct generated text before publication.

**Acceptance Criteria:**

- Given a transcript has been drafted, when an invited table member opens it, then the transcript is visible as draft supporting material.
- Given transcript text contains a searched term, when an invited table member searches the transcript, then matching transcript content is discoverable.
- Given speaker labels are uncertain, when the transcript is displayed, then labels can appear as best-effort names or placeholders.
- Given a speaker label is wrong or unclear, when a table member maps or renames it, then the corrected label is reflected in the transcript view.

**Rules / Edge Cases:**

- Speaker labels are best-effort and do not block publication.
- Players should be encouraged to identify themselves at the beginning of recordings.

**Dependencies:** Transcript draft exists.

**Non-goals:** Guaranteed diarization, voice samples, automated player recognition.

**Open Questions:** None blocking.

### US-006 - Review and Edit the Draft Campaign Log

**Story:** As an `Invited Table Member`, I want to review and edit the draft campaign log, so that the official record reflects table memory rather than raw AI output.

**Acceptance Criteria:**

- Given a campaign log has been drafted, when an invited table member opens it, then it contains the accepted MVP sections.
- Given a table member edits the draft campaign log, when they save changes, then the saved draft becomes the latest draft revision.
- Given another table member later opens the draft, when the latest revision has been saved, then they see the latest saved draft.
- Given generated output is wrong or incomplete, when a table member edits it, then publication can proceed from corrected content.

**Rules / Edge Cases:**

- AI-generated output is not canonical until reviewed and published.
- M001 supports sequential shared editing with version history, not real-time collaboration.

**Dependencies:** Campaign log draft exists.

**Non-goals:** Live cursors, comments, suggestions, branching, merge workflows.

**Open Questions:** Exact conflict behavior for simultaneous saves should be addressed in architecture direction.

### US-007 - Publish an Official Session Record Version

**Story:** As an `Invited Table Member`, I want to publish the latest saved draft as an official version, so that the table has a stable shared record before the next session.

**Acceptance Criteria:**

- Given a saved draft campaign log is ready for review, when an invited table member confirms publication, then a published session record version is created.
- Given a session record is published, when the table views it, then the published version number is visible.
- Given Alice has unsaved edits while Bob publishes, when Bob confirms publication, then the published version snapshots the latest saved draft and Alice's unsaved edits remain unpublished in her editor.
- Given any invited table member confirms publication, when the session has a saved draft, then publication is allowed.

**Rules / Edge Cases:**

- Publishing requires a clear confirmation, not a review checklist.
- Published versions are stable official snapshots.

**Dependencies:** Latest saved draft exists.

**Non-goals:** Approval workflows, DM-only publication rights, per-section permissions.

**Open Questions:** None blocking.

### US-008 - Correct a Published Session Record

**Story:** As an `Invited Table Member`, I want to correct a published session record by publishing a new version, so that mistakes can be fixed without rewriting history.

**Acceptance Criteria:**

- Given a published session record contains a mistake, when a table member creates or edits a draft from the current record and publishes it, then a new published version becomes the latest official version.
- Given a new version is published, when a table member opens version history, then older published versions remain available.
- Given an older published version exists, when a correction is made, then that older version is not mutated in place.

**Rules / Edge Cases:**

- Correction-by-new-version is the MVP behavior for published mistakes.

**Dependencies:** Published session record version exists.

**Non-goals:** Compare/restore UX beyond basic access to prior versions unless architecture direction finds it necessary.

**Open Questions:** None blocking.

### US-009 - Delete a Wrong or Private Unpublished Upload

**Story:** As an `Invited Table Member`, I want to delete an unpublished mistaken or private upload, so that wrong audio or private conversation does not remain in the campaign workspace.

**Acceptance Criteria:**

- Given a session has not been published, when an invited table member deletes the session draft, then the raw audio, transcript, and generated campaign log are removed from the campaign workspace.
- Given a deleted unpublished draft had generated artifacts, when invited table members later open the campaign, then those artifacts are no longer available.
- Given a session record has already been published, when a table member needs deletion, then M001 does not define the published deletion flow.

**Rules / Edge Cases:**

- Unpublished mistaken or private drafts can be deleted with their generated artifacts.
- Deletion controls for published session records are deferred.

**Dependencies:** Session is still unpublished.

**Non-goals:** Published-record deletion policy, audit retention, legal hold behavior.

**Open Questions:** Published deletion policy remains non-blocking and deferred.
