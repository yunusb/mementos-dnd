# Session Processing Rules

## Actors

- `Processing Worker`: Runs asynchronous processing steps.
- `Transcription System`: External or internal provider that converts audio into transcript text.
- `Summary System`: External or internal provider that converts transcript and vocabulary context into a structured campaign log.

## Commands / Queries

- `Start Session Processing`: Create a processing job for retained raw audio.
- `Run Transcription Step`: Convert processing-ready audio into a draft transcript outcome.
- `Run Campaign Log Generation Step`: Convert transcript data into a structured draft campaign log outcome.
- `Retry Failed Processing Step`: Retry from the failed step without requiring re-upload when retained raw audio is available.
- `Abandon Processing Job`: Mark active work as abandoned after Campaign Record deletes an unpublished session.
- `Inspect Processing Status`: Report job progress, current step, and failure state.
- `Inspect Processing Allowance`: Report remaining rolling processed-audio capacity and renewal timing for an authenticated person across campaigns.
- `Reserve Processing Allowance`: Atomically reserve capacity while creating a cost-bearing processing attempt.
- `Reconcile Processing Usage`: Finalize recorded audio/cost usage or release a reservation that cannot reach a provider.

## Domain Events / Outcomes

- `Processing Job Started`
- `Audio Normalized`
- `Audio Chunked`
- `Transcription Step Started`
- `Transcript Draft Outcome Produced`
- `Campaign Log Generation Step Started`
- `Campaign Log Draft Outcome Produced`
- `Processing Step Failed`
- `Processing Step Retried`
- `Processing Job Completed`
- `Processing Job Abandoned`
- `Late Provider Callback Ignored`
- `Processing Allowance Reserved`
- `Processing Allowance Reconciled`
- `Processing Allowance Released`
- `Processing Allowance Unavailable`
- `Processing Allowance Override Applied`

## Rules And Invariants

- Processing starts only after Campaign Record has accepted and retained raw audio.
- Cost-bearing processing starts only after an idempotent allowance reservation succeeds. Reservation and durable job/attempt creation share one consistency boundary.
- A user's rolling processed-audio allowance includes finalized audio-bearing usage from the preceding 30 days plus active reservations across all campaigns.
- Audio-bearing paid failures and retries consume processed-audio allowance; every paid attempt contributes to the independent deployment monetary ceiling.
- An attempt that cannot reach a provider releases its reservation. An unknown provider outcome remains reserved and operator-visible until reconciled.
- Operator override requires a current global Operator Grant from Membership and Access, is audited, and does not grant campaign-material access.
- Processing jobs are asynchronous; users do not need to stay on the session page.
- Processing must be idempotent enough that retried provider callbacks or worker retries do not create duplicate Campaign Record drafts.
- Failed transcription or campaign-log generation must expose a clear failed state and support retry from the failed step.
- Retry uses retained raw audio and persisted processing inputs; it must not require re-upload.
- When Campaign Record deletes an unpublished active-processing session, Session Processing records the job as abandoned and stops local work that has not already completed.
- Provider cancellation is attempted only when the active provider supports it.
- Late provider callbacks, worker completions, or retry deliveries for abandoned jobs must be idempotent no-ops.
- Session Processing may create normalized audio or chunks for provider compatibility, but Campaign Record remains the owner of retained raw audio.
- Transcript drafts and campaign log drafts become Campaign Record materials after successful processing outcomes.
- Provider details, raw provider responses, and processing telemetry are not user-facing campaign materials unless explicitly modeled later.

## External Systems

- `Transcription System`: Converts processing-ready audio and vocabulary context into transcript text with best-effort speaker labels.
- `Summary System`: Converts transcript and vocabulary context into structured campaign log data.

## Deferred Rules

- Provider/model selection UI.
- Full user-visible processing cancellation.
- Partial live transcript/results during processing.
- Reprocessing published records.
- Queue priority controls.
