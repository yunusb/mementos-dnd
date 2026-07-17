# Session Processing Context

## Purpose

The Session Processing context owns asynchronous work that turns retained raw audio into draft outputs within a rolling processing allowance. It coordinates allowance reservations, usage reconciliation, deployment monetary protection, normalization, chunking, provider calls, retries, progress, and failure state while Campaign Record owns the durable session materials produced for the table.

## Ubiquitous Language

| Term                        | Meaning                                                                                            | Not this                                        | Notes                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------- |
| Processing Job              | Durable backend work for a session audio processing pipeline.                                      | The user-facing session record.                 | Owns provider attempts, progress, retries, and failure state.                         |
| Processing Step             | A stage within a job, such as transcription or campaign-log generation.                            | A user story.                                   | M001 starts with transcription followed by summary generation.                        |
| Processing Attempt          | One try at running a processing step.                                                              | A published version.                            | Used for retries and provider failure diagnosis.                                      |
| Normalized Audio            | Processing-ready audio derived from retained raw audio.                                            | The retained raw audio itself.                  | May be transient or internal to processing.                                           |
| Audio Chunk                 | A bounded segment sent to a provider or worker.                                                    | A campaign-log section.                         | Exists to support long recordings and provider limits.                                |
| Provider Request            | A call to a transcription or summary provider.                                                     | A Campaign Record command.                      | May carry provider job IDs and retry metadata.                                        |
| Processing Outcome          | A success or failure notification returned to Campaign Record.                                     | The raw provider response as a public artifact. | Success creates draft transcript or draft campaign log data in Campaign Record.       |
| Processing Allowance        | The authenticated user's rolling 30-day capacity for audio-bearing processing across campaigns.    | Upload count, storage quota, or billing plan.   | Includes finalized processed-audio usage and active reservations.                     |
| Allowance Reservation       | An idempotent hold created with a processing attempt before cost-bearing work can start.           | Final usage or accepted-upload count.           | Reconciled with actual usage, released before dispatch, or held for unknown outcomes. |
| Deployment Monetary Ceiling | The operator-wide bound on estimated and recorded cost-bearing processing.                         | A user's processing allowance.                  | Applies independently across users and campaigns.                                     |
| Allowance Unavailable       | A processing state where private retained audio exists but new cost-bearing work cannot start yet. | Upload failure or deleted audio.                | Can recover after rolling usage expires or an audited override is granted.            |

## Ownership

- Owns processing jobs, processing steps, attempts, provider job IDs, retries, progress, failure state, rolling allowance, active reservations, usage reconciliation, deployment monetary-ceiling decisions, normalization, chunking, and processing telemetry.
- Owns integration with Transcription System and Summary System providers.
- Does not own campaigns, membership, raw audio retention, transcript drafts, campaign log drafts, publication, or published versions.
- Does not decide whether a user can see campaign materials; Membership and Access owns that policy.

## Public Contracts

- Start processing for a Campaign Record session with retained raw audio and vocabulary context.
- Inspect a user's cross-campaign rolling processing allowance without exposing campaign content.
- Atomically reserve allowance while starting or retrying processing, then reconcile or release the reservation through an idempotent attempt identity.
- Report processing progress and failure state for a session.
- Retry a failed processing step from the failed step when allowed.
- Emit processing outcomes that Campaign Record can persist as draft transcript and draft campaign log materials.

## Open Language Questions

- None blocking for M001.
- Future queue priority and reprocessing policies may expand this context's language later.
- Provider usage/cost records, processing allowance, and model/provider selection are covered by ADR-013, ADR-016, and ADR-021.
