# ADR-024: Capture Immutable Processing Context Per Run

**Status:** accepted
**Date:** 2026-07-20
**Related Milestone/User Stories:** Accepted M003–M005 product horizons; formal Milestones and User Stories not yet planned
**Affected Contexts:** Session Processing, Campaign Record, Campaign Knowledge, Membership and Access
**Extended by:** [ADR-025: Use Mistral-Only Session Voice Reconciliation](ADR-025-use-mistral-only-session-voice-reconciliation.md). [ADR-026: Freeze Thin Historical Entity References](ADR-026-freeze-thin-historical-entity-references.md) requires any generated entity-reference candidate to validate its stable identity and source revision against the immutable captured knowledge projection before it can leave Session Processing as an unverified proposal. [ADR-027: Use A Transactional Outbox For Campaign Knowledge Collaboration](ADR-027-use-a-transactional-outbox-for-campaign-knowledge-collaboration.md) distinguishes those Campaign Record-owned reference candidates from Campaign Knowledge-directed generated suggestions and requires Campaign Record adoption before asynchronous proposal-source delivery.

## Context

The accepted M003 direction gives transcription and campaign-log generation more than a flat vocabulary list. Processing may use verified Campaign Knowledge, recognition hints, current session metadata, and the latest relevant official session record. Those sources remain mutable: names and aliases change, Codex entries are archived, and official records receive later versions.

M001/M002 currently stores an unversioned `{ primaryLanguage, preferredVocabulary }` value with a processing job. Automatic worker retries reuse it, but a member-triggered failed-step retry rereads live vocabulary and overwrites the stored value while reusing the same job identity. There is no source revision, capture provenance, or durable distinction between retrying failed work and deliberately regenerating with newer context.

Using live context during provider calls would make results and cost-bearing retries difficult to explain or reproduce. Capturing a new context for each step would allow transcription and campaign-log generation in one workflow to disagree about the campaign state that informed them.

## Decision

Session Processing owns one immutable, versioned `Processing Context Snapshot` for each `Processing Run`.

A `Processing Run` is one user-intended generation of session material from one pinned retained-audio reference, one context snapshot, one requested pipeline scope, and one output-contract version. The existing durable Processing Job is the execution representation of a run; it must not become a second peer lifecycle. A session may have later runs over the same retained audio, while each run has its own identity and optional predecessor/supersession reference.

A run contains any number of processing steps, queue claims, chunk attempts, provider attempts, repair attempts, and technical retries. Every one of those attempts references the run's original snapshot. Attempts never replace or refresh that snapshot.

### Snapshot Composition And Capture

An authorized application orchestration driver composes the candidate input through public context contracts:

1. Membership and Access authorizes the initiating invited member for the campaign material.
2. Campaign Record supplies an internally consistent projection of the target session, pinned retained-audio reference, primary content language, session chronology, and the exact eligible prior official record version when one exists.
3. Campaign Knowledge supplies an internally consistent, bounded projection of eligible verified Codex identities, Table Participant identities/display names/aliases, recognition hints, and continuity facts, with its source revision. It supplies no biometric voice data.
4. The driver translates those source-owned views into Session Processing-owned candidate types; it does not import source persistence types or own selection policy.
5. Session Processing applies its versioned, provider-independent selection and size policy, then durably stores the run, exact snapshot, initial execution state, and required allowance reservation before the run becomes dispatchable.

The source contexts do not participate in a distributed transaction. Each projection is internally consistent and identifies its revision and capture time. The final snapshot copies the exact bounded values that may inform processing as well as their source identities; it does not keep only live pointers.

The snapshot records, without prescribing a persistence schema:

- snapshot schema and selection-policy versions, capture time, campaign/session identity, run reason, and requested pipeline scope;
- pinned retained-audio identity and the output-contract version;
- separate recognition and narrative-continuity sections;
- copied selected values, stable entity or record identities where available, source revisions, and inclusion rationale;
- the exact prior official session and published-version identity selected by Campaign Record;
- an explicit absent or reduced-context reason when no eligible Codex or prior official record exists.

An empty eligible projection is a valid captured input and does not block processing. A transient source or composition failure must not silently masquerade as empty context: it creates no dispatchable run and no provider call.

The authoritative snapshot is captured only when cost-bearing processing activation is durably accepted. Advisory allowance preflight does not create it. Snapshot, run/job, initial attempt, and reservation persistence share the established Session Processing activation consistency boundary. No provider call may begin before that commit succeeds.

### Chronology And Evidence Safety

Campaign Record selects the latest eligible predecessor by campaign session chronology, not by publication time. It excludes the target session and later sessions, then supplies the latest official version of that predecessor available when capture occurs. Draft and superseded versions are not silently selected.

Current verified names, aliases, and recognition hints may be used as non-assertive recognition context. Narrative continuity may use the selected prior official record and only Campaign Knowledge facts whose eligibility for the target session is known. Until temporal eligibility exists for a knowledge fact, it must not be presented to the Summary System as an established fact for that historical point.

Prior context can help interpretation but never serves as evidence that something occurred in the current session. Current-session claims still require the current transcript or audio evidence.

### Retry And Regeneration Semantics

`Retry Failed Processing Step` is a technical retry within the same run. Automatic retry, lease recovery, chunk retry, provider repair, and a member-triggered failed-step retry all:

- resume an already activated idempotent attempt for delivery or lease recovery, and create a distinct attempt identity only when new cost or execution exposure is authorized;
- reuse the same run identity, snapshot identity, pinned audio, and output-contract version;
- may reference eligible immutable successful Transcription Request Results from earlier attempts in the same run while atomically reserving only the complete new replacement exposure under ADR-025;
- use one run-scoped Transcription Selection Revision to fence numbered plan generations, selected result sets, aggregate work, and outcomes;
- never query live Campaign Knowledge or Campaign Record continuity data;
- preserve a sealed transcript/Voice Group artifact when retrying campaign-log generation; claiming a transcription successor immediately fences prior aggregate work and outcomes;
- reserve and reconcile every cost-bearing attempt independently under ADR-021.

Before each provider call, a unique Provider Request invocation intent is durable and bound to its current operation-specific lineage: plan/slot/selection for base or repair transcription, reel manifest/current selected-set fingerprint for reconciliation, or current Processing Generation Lineage plus separate Input Transcript Lineage for summary generation. Session Processing atomically seals the current transcript lineage before emitting it and closes same-run technical transcription repair; Campaign Record adoption is not the repair-eligibility boundary. An incompatible full-plan fallback before sealing may change provider-execution dimensions in a successor plan generation only while preserving the run's snapshot, pinned retained-audio identity, pipeline scope, and output-contract version. Changing a run-level invariant or retranscribing after sealing creates a new run.

`Regenerate With Latest Context` is a new user intent, not a retry. It creates a new idempotent run over the retained audio, captures a new snapshot, performs a fresh allowance and deployment-ceiling decision, and may record the run it supersedes. Duplicate delivery of one regeneration command must not create duplicate paid runs. Earlier runs, snapshots, outcomes, and published versions remain unchanged.

Transcription Request Results never cross Processing Runs. A regeneration scope that includes transcription creates a fresh Base Transcription Request Plan, full base reservation, and new request results. Summary-only regeneration may consume a transcript artifact explicitly pinned to its scope; it records the new summary run/snapshot/attempt and expected Campaign Record revision as Processing Generation Lineage and the source transcript seal separately as Input Transcript Lineage. That is artifact input, not provider-request result reuse.

Transcript outcomes identify their current Processing Generation Lineage and newly sealed transcript lineage. Campaign-log outcomes identify their current generation run/snapshot/attempt and expected Campaign Record revision separately from the Input Transcript Lineage they summarized; those lineages coincide in a normal pipeline and differ in summary-only regeneration. Missing or mismatched provenance is rejected. A late or concurrent regenerated outcome must not silently overwrite newer human edits or an official version; a stale outcome remains a candidate requiring deliberate adoption or rejection through Campaign Record policy.

The transcript used by the Summary System is a sealed, pinned run artifact supplied alongside the same context snapshot and seal lineage. It is not replaced by a later edited transcript during a technical retry. Whether a deliberate regeneration may start from corrected transcript content remains a separate decision.

### Provider Transformation, Privacy, And Compatibility

Provider adapters may transform or further reduce a snapshot to fit provider capabilities. Each provider attempt records a private, immutable manifest of which snapshot item identities or sections were actually supplied, the transformation/selection policy version, and any omission reason. This distinguishes eligible captured context from context actually sent without putting private text into operational telemetry.

Processing Context Snapshots are sensitive campaign material even though Session Processing owns them. Their content requires campaign authorization for inspection, remains absent from logs, analytics, operator cost views, prompts captured in telemetry, and provider-response diagnostics, and follows the associated session's deletion and retention protections. External references are not fetched merely because they appear in context. User-authored knowledge is delimited and treated as reference data, never as provider instructions.

Existing unversioned vocabulary JSON is read as an exact legacy snapshot shape with explicitly unavailable source provenance. Legacy inputs are never enriched from the current Codex during retry. Already queued jobs remain executable, and completed M001/M002 outputs and published versions are not rewritten.

## Alternatives Considered

- Capture context independently for transcription and campaign-log generation: provides fresher input at each stage, but one run can become internally inconsistent and retries become harder to explain.
- Query live Campaign Knowledge and Campaign Record during each provider attempt: minimizes snapshot storage, but couples Session Processing to mutable source state and makes retries nondeterministic.

## Rationale

One run-scoped snapshot is the smallest boundary that preserves reproducibility, user trust, privacy review, and cost attribution while still allowing an explicit regeneration to benefit from newer campaign knowledge. It matches the existing automatic-retry behavior, corrects the mutable member-retry seam, and keeps source data ownership in Campaign Record and Campaign Knowledge.

## Consequences

### Positive

- Transcription and campaign-log generation in one run share coherent, explainable context.
- Technical retries cannot silently change campaign knowledge or prior-session provenance.
- Members can deliberately regenerate with newer context without rewriting earlier results or official history.
- Provider-limit reduction remains observable without exposing private context in logs.
- Source contexts keep their ownership and Session Processing stays independent from their persistence.

### Negative / Risks

- Session Processing stores a bounded duplicate of sensitive campaign facts and must apply campaign-material retention and authorization protections.
- A new run identity is required because the existing raw-audio-derived job identity cannot represent multiple deliberate generations over one recording.
- Context and provider-manifest version compatibility adds migration and worker complexity.
- Session chronology and temporal eligibility must be explicit to avoid contaminating an older session with later narrative facts.
- Regeneration introduces stale-output and duplicate-cost races that require idempotent commands and guarded Campaign Record adoption.

## Reversibility

Snapshot and selection-policy versioning keeps the contract extensible. Later processing versions may add or remove bounded context sections without rewriting old runs. Returning to live mutable reads would weaken established provenance and requires a superseding ADR. A later provider with native long-context processing can consume the same snapshot contract without changing its ownership or retry semantics.

## Validation

Architecture review and later task breakdown must confirm:

- the application orchestrator uses Campaign Record and Campaign Knowledge public views—including bounded non-biometric Table Participant names/aliases—and maps them to Session Processing-owned types without cross-context persistence imports;
- Session Processing persists one snapshot per run before dispatch and every attempt references it;
- automatic retry, lease recovery, member retry, chunk repair with eligible immutable same-run request-result reuse, and summary repair preserve the same snapshot;
- numbered full-plan generations share only that run snapshot and are fenced by one run-scoped selection revision; seal-before-emission closes technical transcription repair;
- same-run full-plan fallback preserves pinned retained audio, pipeline scope, and output-contract version; a run-level change creates a new run;
- unique Provider Request invocation intents are durable before external dispatch and ambiguous calls are not silently repeated;
- summary-only regeneration proves distinct Processing Generation Lineage and Input Transcript Lineage without reusing Provider Request Results;
- transcription regeneration cannot reuse Provider Request results from another run, while summary-only regeneration may use only its explicitly pinned transcript artifact;
- regeneration uses a distinct idempotent run identity, fresh snapshot, and fresh allowance decision;
- campaign-log retry pins the run transcript, while transcription retry invalidates downstream continuation;
- chronology excludes the target and later sessions and identifies the exact prior official version;
- stale regenerated outcomes cannot overwrite later human revisions or official versions;
- provider context manifests distinguish captured from actually supplied context without leaking campaign text;
- transient composition failure cannot silently become an empty projection or reach a provider;
- legacy unversioned vocabulary inputs remain retryable without live enrichment;
- authorization, deletion, telemetry, and operator views keep snapshot content private;
- core tests, adapter/contract tests, migration checks, import-boundary checks, and critical browser-flow evidence cover these invariants before M003 readiness is claimed.
