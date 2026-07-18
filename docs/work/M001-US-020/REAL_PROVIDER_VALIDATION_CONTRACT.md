# US-020 Real-Provider Validation Contract

Status: accepted for `US020-T001`
Last updated: 2026-06-18

This contract defines the privacy, fixture, benchmark, budget, and redaction gates that must exist before any US-020 real-session download, Better Auth connector validation, Mistral/Voxtral call, campaign-log generation call, or real-provider fixture execution.

`US020-T001` does not download, inspect, transcribe, summarize, or call providers for the candidate recording. Later Tasks may execute only if they satisfy this contract and the executable gates implemented in `US020-T002`.

## Default Posture

- Default local development and CI remain fake/local and no-real-provider.
- The user-provided recording is a candidate fixture pointer only until explicit fixture gates pass.
- The presence of a secret such as `MISTRAL_API_KEY` must never enable real provider calls by itself.
- Real fixture use must fail closed unless target mode, consent, handling acknowledgement, provider flags, secrets, and cost caps are all explicit.
- Sensitive validation notes, local media files, temporary chunks, and manual benchmark notes belong under an ignored local path such as `test-results/us020-private/` until a later task adds a dedicated ignored runtime path.

## Fixture Handling

The candidate real-session fixture is the user-provided Google Drive pointer recorded in the US-020 story. Do not duplicate the private pointer in additional docs unless needed for task evidence.

### Consent And Access Gate

Before any download, transcription, diarization, summarization, or provider upload, the operator must record local uncommitted preflight evidence that:

- the user has access to the recording;
- the user confirms they have the authority and table consent needed to process the recording locally and through Mistral for this prototype validation;
- the allowed handling is limited to US-020 release-readiness validation;
- raw audio, transcript text, campaign-log content, prompts, provider responses, and private URLs will not be committed or logged in task evidence;
- every person running the validation understands the cost cap and cleanup rules.

### Pre-Authorization Workflow

Ask for fixture authorization once at the start of a real-fixture validation session instead of waiting until the first mechanical download, `ffmpeg`, or provider command. Record the response in a local uncommitted note under `test-results/us020-private/`, along with the scoped fixture id, allowed handling, provider scope, maximum audio minutes, maximum spend, and cleanup expectation.

The authorization request should be explicit and narrow, for example:

```text
Please confirm that you have access and authority/table consent for US-020 validation, and authorize local download/probing/chunking plus Mistral/Voxtral processing for bounded excerpts under the accepted EUR cap, with no raw audio, transcript, campaign-log content, prompts, provider payloads, private URLs, or secrets committed or logged.
```

After this scoped authorization is recorded, validation may proceed inside that envelope without asking again for each local download, probe, chunk, transcription, summarization, or private inspection step. Ask again before continuing if the work would expand the authorized scope, including a larger excerpt or full recording, a higher cost cap, a different provider, cloud upload, public sharing, committed content evidence, or any handling not already covered by the recorded note.

If this confirmation is missing or ambiguous, real-provider fixture execution remains blocked. Planning, fake/local validation, config gating, and synthetic safe audio tests may continue.

### Approved Fixture Forms

| Fixture form                            | Allowed use                                                                                                  | Acceptance impact                                                                                                                             |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Bounded real-session excerpt            | First provider sanity check, quality benchmark, and budget calibration. Preferred length: 10 to 20 minutes.  | Useful evidence, but not enough by itself to claim full long-session release readiness unless the story explicitly records the remaining gap. |
| Full user-provided recording            | Final local real-provider acceptance run when consent, access, duration, format, budget, and gates pass.     | Required if US-020 claims the provided long-session recording works end to end.                                                               |
| Additional representative owned samples | Extra French/English DnD vocabulary and diarization checks when consent or budget blocks the full recording. | Supporting evidence only unless the accepted story scope is updated.                                                                          |
| Synthetic or public-domain safe audio   | `ffmpeg`, chunking, reconstruction, queue, and redaction tests without private table content.                | Does not satisfy real-session provider quality acceptance.                                                                                    |

### Metadata That May Be Recorded

Committed docs may record only non-content metadata:

- fixture id, such as `us020-real-excerpt-001` or `us020-real-full-001`;
- whether the fixture is an excerpt, full recording, representative sample, or synthetic safe sample;
- duration in minutes;
- byte size;
- container and codec;
- sample rate and channel count;
- chunk count and processing attempt counts;
- provider/model names, status, failure class, timestamps, processed minutes, token counts where available, retry count, estimated cost, and redacted provider correlation id presence.

Committed docs must not record:

- original file names if they reveal campaign details;
- transcript excerpts;
- campaign-log excerpts;
- prompts;
- provider request or response payloads;
- raw audio hashes or storage keys unless a later security review explicitly accepts them;
- local filesystem paths containing user or campaign details;
- private download URLs or Drive access tokens.

## Budget And Cost Caps

The first accepted US-020 real-provider validation budget is intentionally small. If the estimate exceeds these caps, stop before provider execution and ask for an explicit cap change.

| Cap                                                  |                            Accepted value | Rule                                                                                                                                                          |
| ---------------------------------------------------- | ----------------------------------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Preflight excerpt provider spend                     |                          EUR 2.00 maximum | Applies to the first bounded excerpt run, including transcription, diarization, summary generation, and one retry only if required.                           |
| Full acceptance provider spend                       |                         EUR 10.00 maximum | Applies to the final full-recording run, including transcription, diarization, chunk retries, summary input/output, and provider fees known before execution. |
| Cumulative US-020 provider spend before new approval |                         EUR 12.00 maximum | Includes all real-provider preflight and final acceptance attempts.                                                                                           |
| Preflight audio minutes                              |                        30 minutes maximum | Keeps the first run cheap and easy to abort.                                                                                                                  |
| Full-recording audio minutes                         |                       360 minutes maximum | Matches the M001 six-hour upload limit; if the recording exceeds this, US-020 must pause for scope or cap review.                                             |
| Summary output                                       |                     12,000 tokens maximum | Prevents runaway generation. Lower model-specific caps may apply.                                                                                             |
| Provider retries                                     | 1 retry per failed provider step or chunk | Further retries require a new local approval note.                                                                                                            |

Before execution, the operator must verify current official provider pricing and model limits, estimate the worst-case cost for the selected fixture, and store only the redacted estimate in task evidence. If pricing cannot be verified or the model limit is unclear, the run is blocked.

## Required Execution Gates

`US020-T002` defines the first executable variable names, and later runtime work must preserve these semantics.

| Gate                            | Required condition before real execution                                                                                                                                                     |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Target mode                     | Explicit local real-provider mode, such as `APP_TARGET_MODE=local_real_provider`.                                                                                                            |
| Real fixture                    | Explicit fixture flag, consent confirmation, handling acknowledgement, fixture id, and ignored local fixture path.                                                                           |
| Mistral/Voxtral                 | Explicit Mistral provider flag, required secret, transcription audio-minute cap, provider spend cap, and no inferred execution from secret presence.                                         |
| Mistral campaign-log generation | Explicit summary provider flag, model id, input/output token caps, spend cap, and structured-output schema validation enabled.                                                               |
| Better Auth                     | Explicit real Better Auth flag, required local session secret, base URL, and `drizzle_postgres` database adapter when connector validation is in scope. Fake/local auth remains the default. |
| Queue and worker                | Explicit local worker execution mode and Postgres-backed queue mode before any real asynchronous processing acceptance run.                                                                  |
| Storage                         | Private local or S3-compatible storage selected through the object-storage SPI. Stable unauthenticated URLs are forbidden.                                                                   |
| Redaction                       | Content logging disabled or proven absent before provider calls.                                                                                                                             |

The executable implementation must reject mixed states, such as fake target mode with real provider flags, real provider mode without cost caps, real fixture mode without consent, or secrets present without explicit provider enablement.

### Concrete Runtime Variables

`US020-T002` defines the first executable server-side configuration boundary with these variables. The parser returns only booleans, selected modes, model names, caps, and sanitized metadata; it must not return secret values.

| Area                      | Variables                                                                                                                                                                                                                                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Target mode               | `APP_TARGET_MODE` with values `fake_local`, `local_real_provider`, or `hetzner`                                                                                                                                                                                                                                                 |
| Mistral Voxtral gate      | `ENABLE_REAL_MISTRAL_VOXTRAL`, `MISTRAL_API_KEY`, `MISTRAL_VOXTRAL_MODEL`, `MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP`, `MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR`, `MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR`                                                                                                                  |
| Mistral campaign-log gate | `ENABLE_REAL_MISTRAL_SUMMARY`, `MISTRAL_API_KEY`, `MISTRAL_SUMMARY_MODEL=mistral-small-2603`, `MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP`, `MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR`, `MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER`, `MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR`, `MISTRAL_SUMMARY_SPEND_CAP_EUR` |
| Better Auth gate          | `ENABLE_REAL_BETTER_AUTH`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BETTER_AUTH_DATABASE_ADAPTER=drizzle_postgres`                                                                                                                                                                                                             |
| Real fixture gate         | `ENABLE_REAL_SESSION_FIXTURE`, `US020_FIXTURE_CONSENT_CONFIRMED`, `US020_FIXTURE_HANDLING_ACKNOWLEDGED`, `US020_FIXTURE_ID`, `US020_FIXTURE_LOCAL_PATH`, `US020_FIXTURE_MAX_AUDIO_MINUTES`, `US020_FIXTURE_MAX_SPEND_EUR`                                                                                                       |
| Worker and queue gate     | `SESSION_PROCESSING_WORKER_ENABLED`, `SESSION_PROCESSING_QUEUE_ADAPTER` with values `fake_local` or `postgres`                                                                                                                                                                                                                  |
| Storage gate              | `CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER` with values `fake_local`, `private_local`, or `s3_compatible`                                                                                                                                                                                                                          |
| Redaction gate            | `US020_CONTENT_LOGGING_DISABLED`                                                                                                                                                                                                                                                                                                |

`fake_local` is the default when `APP_TARGET_MODE` is absent. Secret presence alone is ignored in `fake_local`; it does not enable real providers. `hetzner` is an explicit placeholder target mode until later deployment-readiness work implements it. Cloudflare is deferred to future deployment-target architecture work and is intentionally not an executable target mode in the current local-container-first path.

## Benchmark Thresholds

Later real-provider Tasks must record pass/fail evidence against these thresholds without committing private content.

| Area                          | Pass threshold                                                                                                                                                                                                                           |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Transcript structure          | 100% of emitted segments have valid global start/end timestamps, non-empty internal ids, source reference, and stable ordering.                                                                                                          |
| Chunk reconstruction          | Reconstructed transcript is globally ordered, deterministic across repeated reconstruction of the same chunk outputs, and has no duplicate overlap from core windows. Boundary gaps or duplicates greater than 2 seconds require review. |
| Transcription usefulness      | On at least 10 privately reviewed spans totaling at least 5 minutes, no high-impact scene, decision, NPC, location, reward, or quest fact is systematically lost. Record counts only.                                                    |
| French/English DnD vocabulary | At least 80% of sampled critical proper nouns, DnD terms, NPC names, location names, and quest terms are recognizable enough for member review, with uncertain items marked rather than invented.                                        |
| Diarization usefulness        | At least 70% of sampled speaker turns keep a stable named or placeholder speaker assignment, and no recurring speaker merge/split changes the meaning of a major decision.                                                               |
| Campaign-log schema           | Generated output validates against the core-owned `campaign_log.v1` contract and contains every accepted M001 section.                                                                                                                   |
| Campaign-log grounding        | In a private review of at least 20 non-empty generated claims, at least 18 are supported by transcript evidence and no high-impact unsupported claim is accepted silently.                                                               |
| Uncertainty handling          | Ambiguous names, unclear outcomes, and weakly supported events appear as uncertainties or unresolved questions instead of confident invented facts.                                                                                      |
| Member access                 | Existing invited-member workspace surfaces can read the draft transcript and campaign log, while unauthenticated and non-member paths reveal no private material or processing detail.                                                   |
| Operational records           | Records include provider, model, processed audio minutes, token counts where available, estimated cost, retry count, status, failure class, provider correlation id presence, and timestamps without private content.                    |
| Cost                          | Estimated and actual provider spend stay within the accepted caps.                                                                                                                                                                       |

If any threshold fails, US-020 remains blocked or failed until the failure is fixed, the benchmark is explicitly adjusted through the lifecycle, or the release-readiness gap is recorded.

## Redaction Rules

Allowed in committed task evidence:

- fixture id and non-content metadata;
- provider and model names;
- status, failure class, retry count, processed minutes, token counts, estimated cost, timestamps;
- aggregate benchmark counts, such as `18/20 grounded claims`;
- confirmation that provider correlation ids exist, without full values unless a later security review accepts their storage location.

Forbidden in committed task evidence, logs, test output, client responses, and product analytics:

- raw audio bytes or paths revealing private names;
- transcript text;
- campaign-log content;
- prompts and system instructions used for generation;
- provider request or response bodies;
- private URLs, access tokens, storage keys, signed URLs, or Drive tokens;
- secrets, API keys, auth cookies, session tokens, or Better Auth identifiers beyond redacted ids;
- content-derived summaries of the private recording.

Provider correlation ids may be stored in server-side operational records for diagnostics because US-020 AC6 requires them. Public task evidence should record their presence or a redacted suffix only.

## Evidence Format

Later Tasks should record evidence in this shape, using counts and metadata only:

```text
fixture_id: us020-real-full-001
fixture_form: full_recording
duration_minutes: <number>
format: <container>/<codec>
chunks_planned: <number>
provider_models: <transcription model>, <summary model>
processed_audio_minutes: <number>
summary_input_tokens: <number or unavailable>
summary_output_tokens: <number or unavailable>
estimated_cost_eur: <number>
actual_cost_eur: <number or unavailable>
transcription_quality_spans_reviewed: <count>
critical_terms_recognizable: <count>/<count>
diarization_turns_useful: <count>/<count>
grounded_campaign_log_claims: <count>/<count>
schema_valid: yes|no
member_access_checked: yes|no
non_member_redaction_checked: yes|no
```

Do not include content excerpts in this evidence.

## Stop Conditions

Stop before provider or fixture execution when any of these is true:

- fixture consent, access, or handling permission is missing;
- the fixture cannot be stored in an ignored private path;
- current provider pricing or limits cannot be verified;
- estimated cost exceeds the accepted cap;
- target mode or provider gates are inconsistent;
- redaction controls are missing or unproven;
- Better Auth cookie, origin URL, reverse-proxy, or optional social-provider callback requirements cannot be satisfied locally when that connector path is in scope;
- a validation run would require committing private content, private URLs, provider payloads, prompts, or secrets.

## T001 Verification

For `US020-T001`, validation is limited to document and privacy-gate evidence:

- this contract exists before any real fixture download or provider call;
- local sensitive artifacts use an ignored path, currently `test-results/us020-private/`, until a dedicated ignore rule is accepted;
- `git diff --check` passes;
- no real-provider code, fixture download, transcription, summarization, or Better Auth call is introduced.
