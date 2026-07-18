# US027-T002 Deterministic Worker-Pipeline Readiness

## Status

**Historical implementation-readiness checkpoint; subsequently closed by the [paid worker-pipeline evidence](US027-T002-real-worker-pipeline-evidence.md).** At this checkpoint, the isolated app/worker/PostgreSQL/private-storage harness, exact-once allowance activation, terminal evidence assertions, default-off gate, container build, ffmpeg check, and deterministic fake-provider regression passed while `US027-T002` remained Planned pending the real-provider run.

No T002 provider call or private fixture inspection ran during this preparation.

## Primary User Flow Covered

- Actor: a seeded Better Auth identity with active campaign membership.
- Start state: an isolated migrated PostgreSQL database and empty private-storage volume contain one seeded campaign/session and one approved retained-audio object.
- Action: allowance activation atomically creates the initial transcription reservation, activation state, processing job, and PostgreSQL queue work; one container worker claims the job and invokes transcription then campaign-log generation.
- Promised terminal state: the processing job is `ready_for_review`, the queue job and its sole queue attempt are completed, draft transcript/campaign-log metadata exists, and the worker is idle on replay.
- Durable side effects: exactly one reconciled reservation and usage row per processing step, provider-attempt usage/cost metadata, redacted operational records, and unchanged retained-audio byte count.

Browser upload/authentication remains intentionally substituted by seeded setup and is owned by `US027-T003`.

## Implemented Gate

`npm run test:real-provider:worker-pipeline` exits successfully before fixture access, Docker startup, or provider dispatch unless both `US027_RUN_REAL_PROVIDER_WORKER_PIPELINE=true` and `US027_PROVIDER_EXECUTION_AUTHORIZED=true` are present.

An authorized run additionally requires:

- a fresh `US027_PROVIDER_AUTHORIZATION_ID`;
- `APP_TARGET_MODE=local_real_provider` and both Mistral provider switches;
- `US027_PROVIDER_CUMULATIVE_CAP_EUR` and `US027_PROVIDER_ALREADY_SPENT_EUR`;
- explicit per-provider spend caps;
- private local fixture path, declared duration, consent, and handling acknowledgement;
- `US027_CONTENT_LOGGING_DISABLED=true` and a process-local Mistral credential.

Predispatch accounting rounds each provider envelope up to a persisted EUR minor unit before comparing it with the cumulative authorization. The proposed €0.007 transcription cap plus €0.01 summary cap therefore requires a €0.02 remaining authorization, preventing fractional estimates from understating ledger exposure.

The host and container independently verify fixture duration. The container uses one maximum queue attempt, 60-second chunks, five-second overlap, single-request concurrency, the accepted models/prices, a 4,000-token summary cap, and the caller-approved provider spend caps.

## Isolation And Privacy

- Default ports are `56103` and `56132`, separate from the normal `56003`/`56032` stack; only `US027_WORKER_PIPELINE_*` overrides are honored.
- The Compose project includes the process ID, so containers, network, PostgreSQL data, and private storage are isolated from the running developer project.
- The app gets an ephemeral Better Auth secret; the provider key is forwarded by environment name and is never placed in evidence.
- Evidence contains counts, states, durations, tokens, cost, correlation presence/status, and cleanup state only. It excludes fixture path, storage key, credential, transcript, generated campaign-log content, and provider bodies.
- `finally` runs `compose down --volumes --remove-orphans --rmi local`; labeled containers, volumes, networks, and project-scoped images must be absent afterward.

## Source-Faithful Accounting Assertions

The gate proves:

- one identity, active membership, campaign session, activation, job, queue job, and queue attempt;
- exactly two reconciled allowance reservations and exactly two successful usage rows, one per step;
- transcription processed seconds and cost equal the sum of persisted audio attempts, including chunk overlap;
- campaign-log cost equals persisted generation attempts and audio usage remains zero for that step;
- completed real audio has one attempt per chunk and may honestly report `provider_unavailable` correlation;
- Mistral Small has complete input/cached/output/total-token metadata and provider correlation;
- observed persisted minor-unit cost plus the authorized already-spent amount stays within the cumulative cap;
- draft transcript segments, all nine `campaign_log.v1` sections, redacted operational records, ready/completed terminal states, retained audio, and idle replay exist.

## TDD Evidence

- Red: the focused gate and worker-pipeline contracts failed because their modules did not exist.
- Green: three gate cases and the migrated deterministic worker flow passed after the minimal gate, atomic seed, runtime assertions, and worker entry were added.
- Refactor: allowance policy parsing was shared with normal worker wiring; cumulative planning was corrected to minor-unit ceilings; runtime assertions were strengthened for step uniqueness, absent Voxtral correlation, operational records, material completeness, and cleanup-safe evidence.
- Regression: the existing worker-accounting suite now records completed audio without provider correlation and still reconciles observed usage exactly once.

## Fresh Validation

- Focused unit contract: 3 passed.
- Focused worker/runtime integration plus related accounting/wiring: 16 passed and 1 intentional gate skipped; the final absent-correlation regression subset passed 9 with 1 intentional skip.
- Full unit coverage: 328 passed at 86.46% statements, 77.02% branches, 88.57% functions, and 86.61% lines.
- Full integration: 312 passed with 10 intentional/environment-gated skips.
- Typecheck and lint: passed with zero Svelte diagnostics, zero UI style/copy debt, and 867 compatible i18n messages.
- Production worker build and app/worker Docker build: passed.
- Worker image ffmpeg and sanitized entry smoke: passed with ffmpeg 5.1.9; no provider enabled.
- Compose configuration: passed; the running `mementos-dnd` developer app, worker, and PostgreSQL containers remained up and untouched.
- Default paid command: passed by skipping before Docker/provider work.

## Proposed Paid Envelope

The next paid action requires a new user response authorizing **US027-T002 only** with:

- cumulative cap: **€0.02**;
- already spent in this new envelope: **€0.00**;
- Voxtral spend cap: **€0.007**;
- Mistral Small spend cap: **€0.01**;
- permission to inspect metadata and use the existing private 120-second M4A fixture;
- one isolated success job, no paid failure injection, and mandatory metadata-only evidence/cleanup.

No amount or fixture permission from `US027-T001` is carried forward automatically.
