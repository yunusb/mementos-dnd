# Campaign Record Rules

## Actors

- `Invited Table Member`: Authorized by Membership and Access to use raw audio, draft transcripts, draft campaign logs, and published session records in the MVP.
- `DM / Session Owner`: Often uploads session audio and reviews generated output, but does not exclusively control publication in MVP.
- `Player`: Reads published session records, catches up, searches details, collaborates on drafts, and can publish official versions.

## Domain Events

- `Session Audio Uploaded`: Audio was added for processing.
- `Transcript Drafted`: A draft transcript was generated from audio.
- `Campaign Log Drafted`: A structured draft log was generated from the transcript.
- `Session Ready for Review`: Draft transcript and campaign log are available for review.
- `Session Processing Failed`: Transcription or campaign log generation failed and can be retried from the failed step.
- `Session Processing Allowance Unavailable`: Retained raw audio exists, but cost-bearing processing cannot start until allowance renews or an audited override is applied.
- `Session Audio Retained`: The original uploaded recording remains available after processing.
- `Unpublished Session Draft Deleted`: A mistaken or private unpublished session draft and its generated artifacts were removed.
- `Active Processing Session Draft Deleted`: An unpublished active-processing session draft was removed from product-accessible campaign materials.
- `Campaign Log Draft Revision Saved`: A campaign log draft revision was saved and became the latest saved draft.
- `Stale Draft Save Rejected`: A campaign log save was rejected because it was based on an older draft revision.
- `Session Record Published`: The reviewed record became visible to the table.
- `Session Record Versioned`: A stable snapshot was created for later reference.

## Commands

- `Upload Session Audio`: An invited table member submits audio for a session.
- `Check Processing Allowance`: An invited table member receives an advisory preflight before transferring a recording.
- `Maintain Vocabulary Hints`: An invited table member updates campaign-level important names or terms.
- `Review Draft Transcript`: An invited table member checks and corrects generated text.
- `Edit Draft Campaign Log`: Invited table members collaborate sequentially on structured memory before publication.
- `Save Campaign Log Draft Revision`: An invited table member saves a campaign log draft based on the latest saved draft revision.
- `Map Speakers`: Invited table members connect detected speaker labels to player names.
- `Publish Session Record`: An invited table member makes the reviewed record visible to the table as an official version.
- `Retry Processing Step`: An invited table member retries failed transcription or campaign log generation through Session Processing.
- `Delete Unpublished Session Draft`: An invited table member removes a mistaken or private unpublished draft, including raw audio, transcript, and generated campaign log.

## Rules And Invariants

- AI-generated transcript and campaign log output is not canonical until reviewed and published.
- Draft session records can be edited collaboratively.
- Campaign log draft saves must include the base draft revision the editor used.
- A campaign log draft save succeeds only when the submitted base draft revision is the latest saved draft revision.
- A stale campaign log draft save is rejected without changing the latest saved draft.
- Clients must preserve unsaved editor text after stale-save rejection.
- Publication creates a stable official version for the table.
- Publishing requires a clear confirmation, not a review checklist, in MVP.
- Publication snapshots the latest saved draft version, not unsaved in-progress edits.
- Publication snapshots a stable supporting transcript snapshot/reference from publication time.
- Raw audio is retained at session level but is not part of the published version snapshot.
- Unsaved edits can be used for a later draft revision after rebasing on the latest saved draft.
- Published version numbers should be visible.
- Published versions are not mutated in place when later found to be wrong.
- Later transcript corrections or speaker-label changes must not mutate older published versions.
- Corrections to published records are made by editing a draft from the current record and publishing a new version.
- Older published versions remain available in version history.
- Any invited table member can publish an official session record version in MVP.
- Membership and Access owns campaign membership and controls MVP access.
- Every invited table member can access raw audio, draft transcripts, draft campaign logs, and published session records.
- Raw session audio is retained by default after processing.
- Unpublished mistaken or private session drafts can be deleted with their raw audio, transcript, and generated campaign log.
- Deleting an unpublished session during active processing removes product-accessible campaign materials immediately and asks Session Processing to abandon the active job.
- Late processing outcomes for deleted sessions must not recreate transcript drafts, campaign log drafts, or raw audio links.
- The campaign log is the primary player-facing memory artifact.
- The full transcript is supporting material for search and detail recovery.
- Speaker labels are best-effort and should not block transcription or publication.
- Players should be encouraged to identify themselves at the beginning of a recording.
- Long audio processing is asynchronous in MVP.
- A known processing-allowance denial should stop upload before bytes transfer. Accepted raw-audio retention does not itself consume processing allowance.
- If allowance becomes unavailable after trusted media validation, private retained audio may remain available for later processing while temporary multipart artifacts are removed.
- Failed transcription or campaign-log generation should show a clear failed state and can be retried from the failed step.
- Session Processing owns processing jobs, provider calls, retries, progress, and failure state.
- Campaign Record owns transcript drafts and campaign log drafts created from successful processing outcomes.
- MVP assumes one primary spoken language per campaign or session.
- French is the expected first primary language.
- English DnD terms can appear inside French sessions and should be handled through vocabulary hints/context support.
- MVP uses optional campaign-level vocabulary hints instead of full campaign glossary management.

## Lifecycle / States

- `Uploaded`: Audio exists and is ready for processing.
- `Allowance Unavailable`: Private retained audio exists, but processing is paused until rolling capacity renews or an audited override is applied.
- `Transcribing`: Audio is being converted into text.
- `Generating Campaign Log`: Transcript is being converted into structured campaign memory.
- `Failed`: Transcription or campaign log generation failed and can be retried.
- `Ready for Review`: Transcript and campaign log are available as editable drafts.
- `Draft Transcript`: Transcript exists but is not canonical.
- `Collaborative Draft`: Structured log exists and can be edited before publication.
- `Draft Revision`: One saved campaign log draft state in the sequential editing history.
- `Transcript Snapshot`: Stable supporting transcript state attached to a published version.
- `Published Version`: Reviewed session record is visible to the table as an official snapshot.

## Collaborating Contexts

- `Membership and Access`: Collaborating bounded context that decides whether an authenticated person is an invited table member for campaign-scoped materials.
- `Session Processing`: Collaborating bounded context that runs asynchronous processing and returns transcript/campaign-log outcomes.

## External Systems

- None directly for M001 processing; Session Processing owns provider integrations with Transcription System and Summary System.

## Deferred Rules

- Public sharing.
- Private DM notes and spoiler controls.
- Fine-grained permissions.
- Deletion controls for published session records.
- Session-specific vocabulary hints.
- Full campaign glossary management.
- Real-time collaborative editing.
- Voice samples for speaker identification.
- Partial live results during processing.
- Full user-visible processing cancellation.

## Open Rule Questions

- None blocking for milestone planning.
