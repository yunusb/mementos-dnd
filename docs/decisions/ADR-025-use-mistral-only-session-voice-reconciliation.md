# ADR-025: Use Mistral-Only Session Voice Reconciliation

**Status:** accepted
**Date:** 2026-07-20
**Amended:** 2026-07-21 — accepted immutable successful-request reuse with replacement-only repair exposure
**Related Milestone/User Stories:** M003 product horizon; formal Milestone and User Stories not yet planned
**Affected Contexts:** Session Processing, Campaign Record, Campaign Knowledge, Membership and Access, Transcription System

## Context

Mementos accepts recordings up to six hours, while the effective Voxtral request limit may be lower and must remain provider-capability/configuration driven under ADR-015. A long recording can therefore produce several provider requests whose generic speaker labels are local to each request. `speaker_1` in one request is not reliable evidence that `speaker_1` in another request is the same person.

The product must nevertheless present one continuous session, a small number of useful session-local Voice Groups, and an honest way for invited table members to resolve those groups to Campaign Knowledge Table Participants. Internal chunks must not become a user-facing organizing concept. Diarization is also not identity: it cannot establish a person's name or distinguish a participant from a fictional character they are portraying.

The documented Mistral transcription contract supports enabling diarization, requesting timestamps, selecting language, and supplying lexical context bias. The current offline guide warns that `timestamp_granularities` and explicit `language` cannot be combined, so the application cannot assume every useful control is simultaneously available. The contract does not expose a general diarization prompt, expected speaker count, named-speaker binding, prior-request speaker labels, reference-voice enrollment, or provider diarization confidence. Participant and campaign names may improve transcript spelling, but they cannot prove speaker identity.

Current provider sources as of 2026-07-20:

- [Mistral audio transcription API](https://docs.mistral.ai/api/endpoint/audio/transcriptions)
- [Mistral offline transcription guide](https://docs.mistral.ai/studio-api/audio/speech_to_text/offline_transcription)
- [Voxtral Transcribe 2 announcement and overlapping-speech limitation](https://mistral.ai/news/voxtral-transcribe-2/)

Introducing a local full-session diarization runtime or another hosted audio provider could improve global clustering, but it would add a second model stack or data processor before the Mistral-only path has been tested against the accepted six-hour use case. Manual naming for every provider chunk would preserve the current provider baseline at the cost of repetitive review and exposed implementation detail.

## Decision

M003 will retain Mistral as the only audio AI provider and add application-owned, session-scoped voice reconciliation after provider-limit-aware transcription.

### Provider Requests And Overlap Evidence

- Session Processing chooses the largest proven-safe provider request duration below the effective duration and size limits. Exact duration, overlap, safety margin, and concurrency remain provider capability/configuration, not product rules.
- Before the first base-transcription request is dispatched, Session Processing freezes a numbered, versioned `Base Transcription Request Plan` generation. It binds the run/snapshot, pinned and normalized audio identities, Canonical Recording Clock and Audio Timebase Mapping, ordered logical request slots with exact source/core/overlap intervals, Provider Context Manifest compatibility fingerprints and request-profile identities, provider/model, required timestamp/diarization controls, normalization/output contracts, and reconstruction/reconciliation policy versions.
- Session Processing atomically creates the plan generation, one base Processing Attempt, its initial Transcription Selection Revision, and a reservation for the configured maximum processed-audio and monetary exposure of the complete plan, including overlap. Provider requests record usage as children of the attempt; execution state and accounting state remain distinct, and the reservation reconciles only when usage reaches a known terminal accounting state. This prevents a normal six-hour plan from discovering insufficient allowance only after partially paid processing.
- Every request uses a capability-compatible profile. Segment timestamps and diarization are required for this flow. If the current provider contract makes explicit language or lexical context incompatible with those required capabilities, the adapter omits the incompatible optional control, records the reduced-context reason in the Provider Context Manifest, and relies on provider language detection rather than silently losing the recording timeline.
- Requests use deterministic source offsets, an explicit `Audio Timebase Mapping`, and sufficient shared overlap to support both transcript reconstruction and speaker-label comparison. Chunk artifacts and labels remain internal.
- Before each base or repair transcription call, Session Processing persists a unique Provider Request invocation intent carrying the run, plan generation, logical slot, owning attempt/revision, idempotency identity, and reserved exposure, then verifies that lineage is still current. Reconciliation-reel calls use the same durable-intent rule with their reel-manifest/current-selected-set lineage; summary calls carry current Processing Generation Lineage plus separate Input Transcript Lineage. A crash after intent creation becomes ambiguous rather than authorizing an automatic duplicate; provider idempotency or status lookup may resolve it when supported.
- Each successful base request is normalized into an immutable, core-owned `Transcription Request Result` bound permanently to its logical request slot, source Provider Request, and source Processing Attempt; raw provider responses never become the reusable contract.
- The base attempt owns the initial run-scoped `Transcription Selection Revision`. Once every required slot has one validated result, that attempt records the first complete `Selected Transcription Result Set` for its plan generation before reconstruction; a failed or incomplete base attempt never fabricates a complete set.
- Provider speaker labels are always treated as request-local `Request-Local Speaker Labels`.
- Duplicate words and speaker-attributed intervals in adjacent overlaps are aligned on the Canonical Recording Clock. Session Processing builds weighted same-voice and different-voice evidence between request-local labels.
- An automatic match is accepted only when evidence is mutually consistent, sufficiently supported, clearly stronger than alternatives, and free of contradiction under a versioned policy. Ambiguous labels remain separate rather than being merged optimistically.
- Names and Campaign Knowledge recognition hints may be transformed into provider lexical context when supported. They improve recognition only and never bind a speaker label to a Table Participant.

### Temporary Voice Reconciliation Reels

When overlap evidence cannot safely reconcile important labels, Session Processing may perform a bounded second pass using the same Mistral transcription/diarization adapter:

- It selects several clear, non-overlapping source intervals for each unresolved request-local label and records why each interval was selected.
- It creates a short `Voice Reconciliation Reel` that concatenates those intervals with controlled separation and retains a private mapping from reel offsets back to source timestamps and request-local labels.
- Voxtral diarizes the reel within one provider request. The resulting request-local clustering contributes additional reconciliation evidence; it does not directly name a person and is not authoritative.
- A configured maximum bounds reel duration, attempts, provider usage, and cost. Additional attempts stop when the evidence remains ambiguous rather than spending without a useful confidence gain.
- A reel is an optional quality step. If its reservation or deployment-ceiling decision is denied, its provider call fails, or its bound is exhausted, Session Processing emits the affected labels as attention-required and continues toward review instead of failing an otherwise usable transcript.
- Reel selection policy, source timestamp references, request identity, usage, reconciliation result, and cleanup status belong to the same Processing Run and immutable Processing Context Snapshot lineage.
- Reel audio is a private, job-scoped processing artifact. It is deleted after its reconciliation work completes and through failure/abandonment cleanup. It never becomes a Campaign Record attachment, a reusable voice sample, or a stable URL.

The reel technique is an application-owned hypothesis that must pass a representative real-provider benchmark. It is not treated as a documented Mistral identity or cross-request continuity guarantee.

### Session-Local Voice Groups

- Session Processing evaluates overlap, reel, and contradiction evidence through a provider-independent reconciliation policy.
- The policy produces stable, session-local Voice Group IDs, Canonical Recording Clock segment assignments, an attention state, and bounded reconciliation provenance. It must not expose invented provider-confidence percentages.
- High-confidence, non-contradictory associations may form one provisional Voice Group automatically. Weak or contradictory associations remain separate and require attention.
- A manual `same person`, `different people`, merge, split, or passage-level correction is a durable Campaign Record decision and must not be overwritten by later automatic reconciliation.
- Every speaker-resolution save names the transcript revision and current Speaker Resolution Revision on which it was based. Campaign Record rejects a stale save without discarding the member's pending choice.
- Campaign Record owns provisional Voice Groups, reviewed per-session mappings, and transcript occurrence assignments. Session Processing owns provider labels, reconciliation attempts, processing artifacts, and provider usage.
- Campaign Knowledge owns Table Participant identity. Authorized application orchestration supplies bounded participant choices and submits references through public contracts; Session Processing and Campaign Record never read or write Campaign Knowledge persistence directly.
- Several Voice Groups may map to one Table Participant. A Voice Group may remain unknown, and a mistakenly combined group may be corrected at passage level.
- Voice reconciliation completes, degrades explicitly to attention-required, or is skipped as unnecessary before the transcription outcome becomes the run's input to campaign-log generation. Request-local provider labels never become campaign-log identity references.

### Guided Review And Audio Seeking

- The default review is session-level and attention-led. It asks about unresolved or contradictory Voice Groups, not every provider chunk or every utterance.
- A review excerpt is a timestamp interval into the authorized full-session recording, optionally with bounded pre-roll and post-roll. It is not a separately retained audio clip.
- One confirmed Voice Group mapping applies to all of that group's current occurrences. Reviewers may hear another excerpt, compare two uncertain groups, merge groups, flag a mixed group, select an existing Table Participant, add a Table Participant representing an unlinked guest, or leave the result uncertain.
- The transcript may open the same resolution flow inline, but the underlying scope and durable effect remain explicit.
- Campaign Record exposes an authorized seekable-audio contract for the retained recording or a private playback-compatible derivative tied to it. Each delivery request re-establishes campaign access through Membership and Access and supports byte-range or equivalent seeking.
- The full player, transcript references, campaign-log evidence, and speaker-review excerpts share Campaign Record's `Canonical Recording Clock`. Session Processing maps normalized-audio, request, and provider-response offsets to that clock through a versioned monotonic `Audio Timebase Mapping`. A reconciliation reel instead keeps an ordered interval manifest whose individual reel spans map monotonically to non-contiguous source intervals; the reel as a whole is not treated as one monotonic source timeline.
- A playback-compatible derivative carries a mapping to the same clock and must remain within a validated seek-drift tolerance near the beginning, middle, and end of every supported input/derivative format. A derivative outside tolerance cannot back evidence seeking. Stable unauthenticated audio URLs and public reconciliation artifacts are forbidden.

### Privacy, Cost, And Retry Constraints

- M003 does not persist voice embeddings, voiceprints, reusable reference samples, or cross-session acoustic identity. Reviewed prior-session mappings may order manual participant choices only.
- Transcription Request Results, request-local labels, detailed overlap/reel evidence, reel source-offset manifests, and provisional group provenance are sensitive session-derived material. They follow the session's deletion and bounded processing-retention lifecycle and never enter operator views or analytics; after session deletion, only content-free usage, cost, failure, and cleanup audit facts may remain under operational retention policy.
- Optional attendance selection or a spoken roll call can reduce review effort, but neither becomes biometric enrollment or authoritative identity evidence.
- Transcript-content inference such as a participant name being spoken may create a review suggestion only; it cannot automatically establish who spoke. Character dialogue is especially unsafe identity evidence.
- Every cost-bearing transcription or reconciliation attempt receives its own reservation, usage reconciliation, provider identity, and redacted operational record under ADR-021. The deployment monetary ceiling remains absolute.
- A `Repair Processing Attempt` may reference unchanged immutable successful Transcription Request Results from the same unfinished or failed transcription step and dispatch only the missing, failed, or invalid logical slots. It never copies, reparents, mutates, or recharges reused results. A later repair may compose eligible results from several earlier attempts while preserving every origin.
- Repair activation compare-and-set advances the run-scoped Transcription Selection Revision to an attempt-owned successor and atomically records the predecessor revision, reused result IDs, replacement logical slots, attempt identity, and one reservation for the configured maximum complete replacement exposure before any replacement dispatch. Claiming the successor immediately makes the predecessor selection lineage/set and every derived job or unsealed outcome non-current. Concurrent duplicate repair commands resolve to one attempt/reservation; redelivery or lease recovery resumes that already activated attempt rather than creating another revision or reservation.
- Reuse is eligible only when the complete Base Transcription Request Plan compatibility identity still matches and the result is a terminal validated success. A deleted, abandoned, expired, corrupt, superseded, or otherwise mismatched result is never reused.
- If a provider-execution plan invariant must change before sealing, one compare-and-set transaction creates and activates a successor Base Transcription Request Plan generation, base attempt, initial owner revision, and full-plan reservation while immediately superseding the prior plan, results for selection, aggregate jobs, and outcomes. That generation preserves the run's snapshot, pinned retained-audio identity, pipeline scope, and output-contract version; changing any run-level invariant or retranscribing after sealing is regeneration in a new run. Old Provider Requests remain origin accounting facts only.
- Only the attempt that still owns the current Transcription Selection Revision may record a new immutable `Selected Transcription Result Set` mapping every logical slot of its plan generation to exactly one validated result. Plan generation, revision, ordered selected-result IDs, mapping versions, and policy versions form the aggregate fingerprint. Exact duplicate callbacks are idempotent; conflicting duplicates are quarantined; late outcomes may reconcile trustworthy origin usage but cannot alter selection, derived product state, or Campaign Record outcomes.
- Every reconstruction, aggregate timebase projection, overlap/reel job, provisional Voice Group result, campaign-log job, and Processing Outcome carries that fingerprint and verifies it is current before commit or emission. Claiming a successor revision immediately fences all predecessor work; the later complete selected set deterministically rebuilds every aggregate. Reused request-local labels remain immutable inputs, but no prior aggregate grouping or campaign-log result survives.
- After transcript reconstruction and Voice Group reconciliation complete for the current selected set, Session Processing atomically records a `Transcription Outcome Seal` naming the source run, snapshot, plan generation, selection revision, selected-set fingerprint, and policy versions before emitting any transcript outcome. Sealing closes technical transcription repair for that run; Campaign Record adoption is not used as the cross-context eligibility check, and its expected-revision guard belongs only to Processing Generation Lineage.
- A transcript outcome carries its current Processing Generation Lineage and new seal. A campaign-log outcome carries the current summary generation run/snapshot/attempt and expected Campaign Record revision separately from the sealed Input Transcript Lineage; the two run identities differ during summary-only regeneration. Campaign Record idempotently rejects missing, mismatched, or superseded provenance, while the current generation's expected-revision guard protects newer human work. Any retranscription after sealing is deliberate regeneration with a new run and candidate/adoption rules.
- An unknown provider result or accounting state is neither reusable success nor free failure. Automatic repair waits for reconciliation; any deliberate duplicate dispatch receives separate reservation and usage lineage, and both possible exposures count until resolved. Aggregate/run usage sums each unique Provider Request invocation exactly once by origin rather than inferring cost from the selected result set.
- Crash recovery resumes the existing attempt identity. Before any durable Provider Request invocation intent it may continue or release the existing reservation; after an invocation becomes ambiguous it reconciles or waits and cannot silently create replacement exposure. A deliberately authorized duplicate uses a successor attempt/revision and separate reservation.
- The current unsealed transcription selection lineage holds a bounded retention lease over the sensitive results and manifests needed by provider execution, reconstruction, and Voice Group reconciliation through seal or fence, never beyond the configured maximum repair deadline. Session deletion, abandonment, or deadline expiry atomically fences/abandons the lineage and owning attempt before cleanup. Late work may reconcile content-free origin usage only and cannot recreate deleted sensitive state; recovery exposes a newly reserved full-plan path instead of implying partial repair remains available.
- Base-request result reuse never crosses Processing Runs. A regeneration whose scope includes transcription creates a fresh plan, full base reservation, and new request results. Summary-only regeneration may consume its explicitly pinned transcript/Voice Group artifact, which is not Provider Request Result reuse.
- Only a retry of the same reconciliation reel against an unchanged reconstructed transcript may reuse that reel's exact manifest and source intervals. Any changed transcript, mapping, source interval, or selection-policy version produces a new reel attempt and invalidates its prior result.
- A summary-only regeneration records its new Processing Generation Lineage while reusing the older sealed transcript/Voice Group artifact as Input Transcript Lineage, including its reviewed mappings; Provider Request Results do not cross runs. A regeneration that reruns transcription produces a distinct candidate Voice Group set; prior human mappings remain in history and may order choices, but they are not acoustically or automatically transferred.
- Adopting a retranscription candidate requires Campaign Record to guard against the current transcript and speaker-resolution revision and to surface affected groups for explicit review. It cannot silently replace confirmed mappings or mutate an older published version.
- Operational telemetry records identifiers, plan generation, slot/selection/seal versions, invocation states, reuse and replacement counts, durations, evidence counts, attention states, costs, failure classes, retention-lease state, and cleanup outcomes without logging audio, transcript text, participant names, prompts, provider responses, request-result contents, or reel contents.

## Alternatives Considered

- Ask a member to name every speaker in every provider chunk: technically simple and Mistral-only, but repetitive, exposes internal chunking, and multiplies the same decision when labels reset.
- Use overlap reconciliation without a second pass: lower cost and implementation effort, but leaves more quiet or boundary-absent speakers for manual review.
- Run a local whole-session diarizer such as pyannote before chunked Voxtral transcription: offers stronger session-global clustering, but adds a Python/PyTorch model stack, capacity and licensing operations, and a separate benchmark path.
- Send the complete recording to another hosted transcription provider: may eliminate cross-request speaker reconciliation, but introduces another processor, privacy boundary, cost model, and provider adapter.
- Store reusable voice samples or embeddings: could support later identification, but introduces biometric consent, retention, deletion, and security risks that are explicitly outside M003–M005.
- Ask a general audio-understanding or text model to name speakers: may produce plausible suggestions from dialogue, but has no authoritative identity contract and is unsafe for DnD roleplay.
- Rerun the complete base request plan after any request failure: simpler selection and accounting, but needlessly repeats successful multi-hour requests and increases latency, allowance use, and provider cost.
- Mutate the reconstructed transcript or Voice Groups in place with one replacement result: superficially cheap, but permits stale overlap, timebase, reel, and campaign-log state and weakens deterministic replay.

## Rationale

This direction preserves the accepted Mistral-only provider baseline while reducing member effort to the genuinely uncertain parts of a session. It uses provider diarization where it is strongest—clustering voices heard together in one request—then keeps all cross-request decisions under explicit, testable application policy.

The approach also fits the accepted product language. Reviewers resolve session-local Voice Groups to Table Participants; they do not manage chunks or approve biometric identities. Timestamp references reuse the retained recording instead of creating a library of private audio clips.

The decision is reversible. Provider-independent reconciliation inputs and outputs allow a later whole-session diarization adapter to replace overlap or reel evidence without changing Campaign Record's Voice Group and review contracts.

Immutable request-result reuse preserves ADR-015's low-waste failed-chunk repair without trusting partially patched aggregate state. A complete Selected Transcription Result Set is the deterministic rebuild boundary, while attempt-scoped reservations keep new provider exposure explicit and prevent reused work from being charged twice.

## Consequences

### Positive

- The user sees one continuous session and reviews only unresolved Voice Groups.
- M003 does not introduce another audio provider, model runtime, or persistent biometric store.
- Automatic overlap matching handles clear boundaries without human work.
- Temporary reconciliation reels can compare voices that never received a reliable cross-request match while keeping all audio with the accepted provider family.
- Human decisions remain authoritative, inspectable, and reversible before publication.
- Transcript, evidence, and speaker review all seek the same authorized full-session recording.
- Eligible successful requests are not retranscribed or charged again after a partial failure, while every aggregate transcript and speaker outcome is rebuilt from one explicit result set.

### Negative / Risks

- Reconciliation policy, evidence graphs, bounded second-pass orchestration, and cleanup add meaningful implementation complexity.
- Reels add provider calls, processing time, allowance usage, and monetary exposure.
- The reel technique is not a documented Mistral guarantee and may fail for noise, quiet speakers, character voices, similar voices, or discontinuous excerpts.
- Voxtral may merge different people or split one person even inside one request; passage-level correction and honest uncertainty remain necessary.
- Overlapping speech may yield only one transcribed speaker, so the workflow cannot promise complete attribution.
- Six-hour quality, effective provider request limits, memory/storage pressure, and seekable playback across accepted input formats remain unproven until benchmarked.
- Immutable request-result storage, eligibility checking, result-set selection, and complete aggregate invalidation add persistence and recovery complexity.
- A bounded repair window means old failed runs can lose the partial-repair optimization and require a newly reserved full-plan attempt.

## Reversibility

The core reconciliation policy consumes provider-independent request-local labels, Canonical Recording Clock intervals, and evidence. A later adapter may supply whole-session diarization, local embeddings, or another provider's session-global labels if a separately accepted privacy/provider decision justifies it. Campaign Record's session-local Voice Groups, reviewed mappings, and timestamped playback contract remain stable.

If real-provider evidence shows that reels do not materially reduce review effort, they can be disabled while retaining overlap reconciliation and guided manual review. Exact automatic-match thresholds, reel bounds, and provider request sizes remain validated configuration/policy versions rather than hardcoded product promises.

## Validation

Later Milestone planning, task breakdown, and implementation must preserve evidence for:

- fake-provider tests covering clear overlap matches, missing speakers in overlap, ambiguous and contradictory matches, label permutation, provider retries, duplicate/out-of-order results, deterministic reconstruction, and stable Voice Group IDs;
- adapter capability-composition tests proving required timestamps and diarization are never silently dropped, incompatible optional language/context controls are omitted with a recorded reduced-context reason, and supported combinations retain eligible recognition hints;
- base-plan activation tests proving the numbered plan generation, base attempt, initial selection revision, and complete six-hour reservation including overlap are committed atomically before first dispatch; provider-request usage is aggregated idempotently; and optional reel denial degrades to review;
- automatic reconciliation-policy tests covering mutual-best evidence, evidence margins, non-transitive low-confidence associations, contradictions, stable grouping, and unresolved outcomes;
- Campaign Record speaker-resolution tests covering durable manual same/different decisions, merges, mixed groups, participant mappings, passage-level corrections, unknown states, stale changes, and protection from later automatic overwrite;
- regeneration/adoption tests proving summary-only regeneration has distinct current generation and input-transcript lineages while retaining the pinned transcript mappings, retranscription produces a separate candidate set, stale speaker-resolution adoption is rejected, prior mappings remain historical/manual choices only, and published versions do not change;
- repair eligibility tests covering exact run/snapshot/audio/interval/overlap/timebase/context-manifest fingerprint/provider/model/profile/required-control/normalization/output/reconstruction-policy matches, corruption or deletion, and rejection of technical repair after transcription sealing;
- repair accounting and idempotency tests proving reused results retain original usage without new reservation, replacement requests receive a bounded repair-attempt reservation, every invocation intent is durable before the provider call, ambiguous outcomes are not silently duplicated, duplicate/late results cannot change selection, and a successor full-plan generation reserves its full exposure;
- selection-fencing tests covering stale compare-and-set, concurrent duplicate repair commands, multi-generation repair composed from several source attempts, immediate predecessor selection/job/outcome fencing, currentness checks before every dispatch/aggregate commit/emission, exact and conflicting duplicate callbacks, and late superseded results that reconcile usage without restoring state;
- plan-generation tests proving an incompatible pre-seal fallback atomically creates the successor plan/base attempt/selection revision/full reservation, supersedes the prior plan, preserves run snapshot/pinned-audio/pipeline-scope/output-contract invariants, rejects run-level changes as regeneration, and preserves old invocations only as origin accounting facts;
- result-set invalidation tests proving a claimed successor cannot leak prior aggregate transcript continuation, boundary alignment, timebase projections, overlap/reel evidence, attention states, Voice Groups, campaign-log results, or outcomes, while the later complete set rebuilds deterministically and unchanged exact-reel retry remains lineage-safe;
- seal/adoption tests proving Session Processing seals the current lineage before any transcript outcome, closes same-run transcription repair, keeps current Processing Generation Lineage separate from Input Transcript Lineage in campaign-log outcomes, and Campaign Record rejects missing, mismatched, superseded, or stale provenance;
- lifecycle tests covering crash before/after durable invocation intent and provider dispatch, crash after seal but before outcome emission with idempotent re-emission and no repair reopening, deletion or abandonment during repair, selection-lineage retention through reconstruction/reconciliation/seal, bounded deadline, atomic fence-before-cleanup, full-plan recovery after expiry, prevention of sensitive-state recreation by late work, and a strict ban on request-result reuse across regenerated runs;
- reel tests covering deterministic source-interval mapping, bounded attempts/duration, idempotent results, allowance/ceiling denial that degrades to review, provider failure, abandoned cleanup, private storage, usage/cost reconciliation, and redacted diagnostics;
- adapter contract tests proving Mistral labels remain request-local and Campaign Knowledge terms affect lexical recognition without becoming speaker identity evidence;
- a cost-capped real-provider benchmark using representative long French DnD audio, including a realistic six-hour path, boundary-absent speakers, similar voices, character voices, background noise, and overlapping speech;
- benchmark comparison of overlap-only review burden against overlap-plus-reel review burden, with an explicit acceptance threshold and fallback decision;
- authorized seekable playback tests for supported formats or private playback derivatives, including byte ranges or equivalent seeking, canonical-clock alignment, seek-drift tolerance at beginning/middle/end, deletion, non-member denial, and absence of stable public URLs;
- primary-flow browser evidence where an invited member opens a ready session, reviews only attention items, plays multiple timestamped excerpts on the same full player, resolves or leaves groups unknown, corrects a mixed group, and observes durable transcript-wide effects;
- mobile and desktop product-surface evidence for ready, no-attention, unresolved, conflicting, unavailable-audio, denied, loading, save-conflict, and success states;
- import-boundary tests proving Session Processing provider infrastructure and Campaign Record audio delivery remain behind their context-owned SPIs and public service APIs.
