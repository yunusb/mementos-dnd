# Session Processing Rules

## Actors

- `Processing Worker`: Runs asynchronous processing steps.
- `Transcription System`: External or internal provider that converts audio into transcript text.
- `Summary System`: External or internal provider that converts transcript and captured processing context into a structured campaign log.

## Commands / Queries

- `Start Session Processing`: Create a processing job for retained raw audio.
- `Run Transcription Step`: Convert processing-ready audio into a draft transcript outcome.
- `Repair Failed Transcription Requests`: Reuse eligible successful request results, replace only failed plan items, and rebuild aggregate transcription outcomes within the same run.
- `Reconcile Session Voice Groups`: Evaluate request-local speaker evidence and emit provisional session-local Voice Groups with honest attention states.
- `Run Campaign Log Generation Step`: Convert transcript data into a structured draft campaign log outcome.
- `Retry Failed Processing Step`: Retry from the failed step without requiring re-upload when retained raw audio is available.
- `Regenerate With Latest Context`: Start a distinct idempotent Processing Run over retained audio with a newly captured eligible context snapshot.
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
- `Transcription Repair Started`
- `Transcription Result Set Selected`
- `Transcription Outcome Sealed`
- `Transcription Partial Repair Unavailable`
- `Voice Reconciliation Started`
- `Voice Reconciliation Reel Created`
- `Provisional Voice Groups Produced`
- `Voice Reconciliation Attention Required`
- `Transcript Draft Outcome Produced`
- `Campaign Log Generation Step Started`
- `Campaign Log Draft Outcome Produced`
- `Processing Step Failed`
- `Processing Step Retried`
- `Processing Run Regenerated`
- `Processing Job Completed`
- `Processing Job Abandoned`
- `Late Provider Outcome Fenced`
- `Processing Allowance Reserved`
- `Processing Allowance Reconciled`
- `Processing Allowance Released`
- `Processing Allowance Unavailable`
- `Processing Allowance Override Applied`

## Rules And Invariants

- Processing starts only after Campaign Record has accepted and retained raw audio.
- Cost-bearing processing starts only after an idempotent allowance reservation succeeds. Reservation and durable job/attempt creation share one consistency boundary.
- The Base Transcription Request Plan is immutable and frozen before base-attempt reservation/dispatch. It binds run/snapshot, pinned and normalized audio, Canonical Recording Clock/Audio Timebase Mapping, ordered Logical Request Slots and exact source/core/overlap intervals, Provider Context Manifest compatibility fingerprints and request profile, provider/model, required timestamp/diarization controls, normalization/output contracts, and reconstruction/reconciliation policy versions.
- Base-plan activation atomically creates the first numbered plan generation, its base attempt and full reservation, and an initial Transcription Selection Revision owned by that attempt, even when no complete Selected Transcription Result Set exists yet.
- A base-transcription Processing Attempt reserves the configured maximum processed-audio and monetary exposure for its complete planned provider-request set, including overlap, before the first request is dispatched. Provider-request usage is recorded as attempt-owned line items and reconciles the attempt reservation only when accounting reaches a known terminal state.
- Repair activation uses compare-and-set against the expected Transcription Selection Revision, advances it to an attempt-owned successor, and atomically records the predecessor revision, reused result IDs, complete replacement-slot set, attempt identity, and reservation before dispatch. Claiming the successor immediately makes the predecessor selection lineage/set and every derived job or outcome non-current. Duplicate concurrent repair commands resolve to one attempt/reservation.
- A Repair Processing Attempt reserves only the configured maximum exposure of its complete replacement-slot set. Reused Transcription Request Results retain their originating attempt/usage lineage, are never copied/reparented, and create no new allowance or monetary usage; later repairs may compose eligible results from several earlier attempts with full origin lineage.
- Before every external call, Session Processing durably records a unique Provider Request invocation intent with its run, owning attempt, operation-specific lineage, idempotency identity, and reserved exposure, then verifies that lineage is still current. Base/repair transcription adds plan generation, Logical Request Slot, and selection revision; a reconciliation reel adds its reel attempt/manifest and current selected-set fingerprint; summary generation adds its current Processing Generation Lineage and separate Input Transcript Lineage. A crash after intent creation but without a provably terminal provider state is an unknown outcome and is not automatically redispatched; provider idempotency or status lookup may resolve it when supported.
- A user's rolling processed-audio allowance includes finalized audio-bearing usage from the preceding 30 days plus active reservations across all campaigns.
- Audio-bearing paid failures and retries consume processed-audio allowance; every paid attempt contributes to the independent deployment monetary ceiling.
- An attempt that cannot reach a provider releases its reservation. An unknown provider outcome remains reserved and operator-visible until reconciled.
- Operator override requires a current global Operator Grant from Membership and Access, is audited, and does not grant campaign-material access.
- Processing jobs are asynchronous; users do not need to stay on the session page.
- Processing must be idempotent enough that retried provider callbacks or worker retries do not create duplicate Campaign Record drafts.
- Failed transcription or campaign-log generation must expose a clear failed state and support retry from the failed step.
- Retry uses retained raw audio and the same run-scoped Processing Context Snapshot; it must not require re-upload or refresh live campaign context.
- Automatic retry, queue recovery, provider/chunk repair, and member-triggered failed-step retry stay in the same Processing Run. Redelivery or lease recovery of an already activated attempt resumes that same idempotent attempt and reservation; only newly authorized provider exposure creates a new attempt, selection revision, and reservation.
- Regeneration is a new idempotent Processing Run with a new snapshot and allowance decision; it never mutates an earlier run or published version.
- A Transcription Request Result is reusable only within the same Processing Run when it is a terminal validated success and run/snapshot, pinned and normalized audio, exact logical slot interval/overlap, plan/timebase/context-manifest compatibility fingerprint, provider/model/profile, timestamp/diarization controls, normalization/output-contract, and reconstruction/reconciliation policy versions match. Deleted, abandoned, expired, corrupt, superseded, or mismatched results are ineligible. A provider-execution plan mismatch under unchanged run-level invariants requires a successor full-plan generation; a changed snapshot, pinned retained audio, pipeline scope, or output-contract version requires regeneration.
- An incompatible full-plan fallback stays in the same run only before transcription sealing and must preserve that run's snapshot, pinned retained-audio identity, pipeline scope, and output-contract version. One compare-and-set transaction advances the run-scoped Transcription Selection Revision, creates and activates a successor Base Transcription Request Plan generation with its base attempt and complete-plan reservation, and immediately supersedes the prior plan, results for selection, aggregate jobs, and outcomes. A change to any run-level invariant is regeneration in a new run; old Provider Requests remain origin accounting facts only.
- A Selected Transcription Result Set maps every required Logical Request Slot to exactly one validated result and is durable before reconstruction. Publishing it requires the owning attempt's Transcription Selection Revision to remain current; an exact duplicate callback is idempotent, a conflicting duplicate is quarantined, and a late/superseded result cannot replace selection implicitly.
- When every base-plan slot has one validated result, the base attempt uses its initial current revision to publish the first complete Selected Transcription Result Set before reconstruction. A failed or incomplete base attempt leaves no fabricated complete set; a repair claims the next revision from the plan's current fence.
- Every reconstruction, timebase projection, reconciliation/reel, Voice Group, campaign-log job/result, and Processing Outcome carries its plan generation, Transcription Selection Revision, and selected-set fingerprint. It verifies currentness before committing or emitting; paid stale work may reconcile usage but cannot restore predecessor state.
- Claiming a successor selection revision immediately invalidates and fences reconstructed-transcript continuation, aggregate timebase projections, overlap/reel evidence, selected reel intervals and results, provisional Voice Groups, campaign-log work, and unsealed outcomes from the predecessor. The later complete Selected Transcription Result Set deterministically rebuilds all of them; reused request-local labels remain immutable inputs but prior aggregate groupings do not survive.
- After transcript reconstruction and Voice Group reconciliation finish for the current complete set, Session Processing atomically records a Transcription Outcome Seal naming the source run, snapshot, plan generation, selection revision, selected-set fingerprint, and policy versions before emitting any transcript outcome. Sealing closes technical transcription repair for that run; the expected Campaign Record revision belongs only to Processing Generation Lineage.
- Technical transcription repair is allowed only while the current transcription lineage is unsealed. Any retranscription after sealing is deliberate regeneration with a new run and candidate/adoption guards; Campaign Record adoption is not the cross-context authority for repair eligibility.
- Campaign-log retry reuses the sealed transcript/Voice Group artifact pinned to the run. Summary-only regeneration records the new run/snapshot/attempt and expected Campaign Record revision as Processing Generation Lineage while preserving the older source seal separately as Input Transcript Lineage; no Provider Request Result crosses runs.
- Execution terminal state and accounting terminal state are distinct. Each attempt reconciles its own dispatched Provider Requests; aggregate/run usage sums each unique invocation once by origin and never infers repair cost from selected results.
- An unknown provider result or accounting state is not reusable success or free failure. Automatic repair waits for reconciliation; a deliberate duplicate dispatch requires separate reservation/usage lineage, both possible exposures count meanwhile, and both outcomes remain chargeable if later confirmed paid.
- After a crash, recovery resumes the already activated attempt. Before any durable Provider Request intent it may continue or release under the existing attempt identity; after an invocation becomes ambiguous it must reconcile or wait rather than silently create replacement exposure. A deliberately authorized duplicate uses a successor attempt/revision and separate reservation.
- The current unsealed transcription selection lineage holds a bounded retention lease over the sensitive results and manifests needed by its provider attempt, reconstruction, and Voice Group reconciliation through seal or fence, never beyond the configured maximum repair deadline. Session deletion, abandonment, or deadline expiry atomically fences/abandons the lineage and owning attempt before cleanup. Late work may reconcile content-free usage only and cannot recreate deleted sensitive state; recovery exposes a newly reserved full-plan path.
- Base-request result reuse never crosses Processing Runs. Transcription regeneration creates a fresh plan, full base reservation, and new results; summary-only regeneration may consume a pinned transcript/Voice Group artifact but does not reuse Provider Request results.
- Only a retry of the exact same reconciliation reel against an unchanged reconstructed transcript may reuse its manifest and source intervals. Any input, mapping, interval, or selection-policy change creates a new reel attempt and invalidates its prior result.
- Processing must not query Campaign Knowledge or Campaign Record persistence directly during provider execution or retry.
- The run, snapshot, initial execution state, and required reservation are durable before provider dispatch.
- Snapshot, provider-manifest, Transcription Request Result, request-local label, detailed overlap/reel evidence, reel source-offset manifest, and provisional-group provenance are sensitive session-derived material. They follow bounded processing retention and session deletion, and must not enter operational logs, analytics, or operator cost views; only content-free usage, cost, failure, and cleanup facts may remain under operational retention policy.
- When Campaign Record deletes an unpublished active-processing session, Session Processing records the job as abandoned and stops local work that has not already completed.
- Provider cancellation is attempted only when the active provider supports it.
- Late provider callbacks, worker completions, or retry deliveries for abandoned jobs are idempotent no-ops for result selection, derived artifacts, Campaign Record outcomes, and deleted product state. Trustworthy content-free usage/cost and cleanup metadata still reconciles against the originating attempt exactly once.
- Session Processing may create normalized audio or chunks for provider compatibility, but Campaign Record remains the owner of retained raw audio.
- Every timestamped processing outcome maps normalized-audio, provider-request, and provider-response offsets through a versioned monotonic Audio Timebase Mapping to Campaign Record's Canonical Recording Clock. Reels use an ordered interval manifest whose individual spans map to non-contiguous source intervals rather than pretending the whole reel has one monotonic source timeline.
- A transcription request profile must retain segment timestamps and diarization for this flow. When the provider contract makes an optional explicit language or lexical-context control incompatible with either requirement, the adapter omits that optional control and records the reduced-context reason in the Provider Context Manifest.
- Provider speaker labels are request-local and must never be joined by equal label text alone.
- Clear cross-request continuity may be derived from globally aligned overlap evidence under a versioned, deterministic reconciliation policy. Weak or contradictory evidence remains unresolved.
- A bounded Voice Reconciliation Reel may be created only for unresolved labels, sent through the same Transcription System adapter, and mapped back to its source timestamps. Its output is additional evidence, not identity.
- Reconciliation reels are private job-scoped processing artifacts. They must be deleted after use and through failed/abandoned-job cleanup, and they must never become retained campaign clips, reusable voice samples, or stable URLs.
- Automatic reconciliation emits provisional session-local Voice Groups and attention states. Campaign Record owns durable manual merge, split, participant-mapping, unknown, and passage-correction decisions.
- Participant names, character names, dialogue content, and lexical context bias cannot establish recorded-speaker identity.
- M003 does not persist voice embeddings, voiceprints, reusable reference samples, or cross-session acoustic comparisons.
- Every cost-bearing reconciliation Processing Attempt receives one bounded attempt identity, allowance reservation/reconciliation, and deployment-ceiling decision; its provider requests record attempt-owned usage line items.
- A denied, failed, or exhausted optional reconciliation-reel attempt must fall back to attention-required Voice Groups rather than failing an otherwise usable transcript.
- Campaign-log generation may begin only after voice reconciliation has completed, degraded explicitly to attention-required, or been skipped as unnecessary and the current transcription lineage is sealed; request-local provider labels are not campaign-log identity references.
- A generated entity-reference identity is retained only as an unverified candidate when its identity and source knowledge revision exist in the immutable Processing Context Snapshot. Raw or fabricated provider IDs and link syntax are rejected, and a valid candidate still requires current Campaign Knowledge validation plus invited-member review before Campaign Record can create an Entity Reference Occurrence.
- A Generated Knowledge Suggestion for a new entry carries no provider-minted stable identity. A suggested update may target only an identity and revision present in the immutable Processing Context Snapshot; its evidence offsets map through the outcome's Audio Timebase Mapping to the Canonical Recording Clock.
- Generated Knowledge Suggestion fields are schema-bounded inert untrusted data. Provider IDs/order cannot become Campaign Record stream/facet identity, generated markup/routes/URLs cannot become links or fetched input, and every later presentation escapes the content.
- Generated Entity Reference Candidates and Generated Knowledge Suggestions remain distinct untrusted outcome fields. Session Processing never reviews them, writes Campaign Knowledge, creates Knowledge Integration Intents, or decides which adopted suggestions become eligible Campaign Record proposal sources.
- Reconciliation/repair telemetry may contain identifiers, plan/slot/selection revisions, reused and replacement counts, durations, evidence counts, attention states, costs, failure classes, and cleanup outcomes but not audio, transcript text, names, prompts, Transcription Request Result contents, or raw provider responses.
- A transcript outcome carries its Processing Generation Lineage plus the new Transcription Outcome Seal. A campaign-log outcome carries its current Processing Generation Lineage separately from its Input Transcript Lineage; Campaign Record idempotently rejects missing, mismatched, superseded, or stale provenance instead of conflating summary-only regeneration with same-run retry. Accepted outcomes become Campaign Record draft materials.
- Provider details, raw provider responses, and processing telemetry are not user-facing campaign materials unless explicitly modeled later.

## External Systems

- `Transcription System`: Converts processing-ready base audio and capability-compatible bounded recognition context into transcript text with request-local best-effort speaker labels; it may separately diarize bounded temporary Voice Reconciliation Reels using only their minimum required controls.
- `Summary System`: Converts transcript and bounded campaign-continuity context into structured campaign log data.

## Deferred Rules

- Provider/model selection UI.
- Full user-visible processing cancellation.
- Partial live transcript/results during processing.
- Reprocessing published records.
- Queue priority controls.
