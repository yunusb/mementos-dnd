# US027-T002 Real Worker-Pipeline Evidence

## Verdict

**Pass.** On 2026-07-19 one explicitly gated local worker job used real Voxtral and Mistral Small providers, reached `ready_for_review`, reconciled each allowance step exactly once, preserved the retained private audio, stayed within the €0.02 cumulative envelope, emitted metadata only, and left no isolated runtime resource or image.

## Authorization And Envelope

- Authorization reference: `m002-standing-2026-07-19`.
- The user granted paid-provider authorization through the end of M002. Every execution remains default-off and must define its own least-cost cumulative and per-provider ceilings.
- This T002 execution authorized one success job only, with €0.00 already spent in its T002 envelope, €0.007 maximum Voxtral exposure, €0.01 maximum Mistral Small exposure, and €0.02 maximum cumulative minor-unit exposure.
- The approved private fixture was verified locally as a non-empty 120-second M4A before dispatch and re-probed inside the worker container. Its path and content are not evidence.
- No paid failure injection or automatic second queue attempt was enabled.
- The provider credential was loaded by environment name and was not printed, passed as a command-line value, or written to evidence.

## Primary Flow And Durable Outcome

1. A per-process Compose project built the exact app and worker images and started isolated PostgreSQL, app, and private-storage resources on ports separate from the developer stack.
2. The worker applied all 28 migrations through `0028_us027_provider_usage_metadata.sql`.
3. The harness seeded one authenticated identity, invited member, campaign session, and retained private-audio object, then used the accepted atomic allowance activation boundary to create one processing job and queue item.
4. The worker used ffmpeg chunking, real Voxtral transcription, and real Mistral Small campaign-log generation.
5. The queue attempt completed once, the job reached `ready_for_review`, and a second worker claim was idle.

| Evidence fact | Sanitized result |
| --- | ---: |
| Authenticated members / memberships / sessions | 1 / 1 / 1 |
| Queue attempts | 1 completed |
| Operational records | 2 |
| Allowance reservations / usage rows | 2 / 2 |
| Reconciled steps | transcription, campaign-log generation |
| Audio chunks / provider chunk attempts | 3 / 3 |
| Processed audio including overlap | 129 seconds |
| Voxtral response correlation | unavailable and preserved as absent |
| Campaign-log attempts | 1 |
| Mistral correlation | present |
| Summary input / cached / output / total tokens | 4,257 / 0 / 2,844 / 7,101 |
| Transcript segments / campaign-log sections | 44 / 9 |
| Retained private-audio bytes after processing | 1,469,262 |
| Transcription / campaign-log persisted cost | €0.01 / €0.01 |
| Observed cumulative minor-unit cost | €0.02 of €0.02 |

Provider correlation was not invented when Voxtral omitted it. The internal attempt identity, completed source status, duration, cost, chunks, and exact-once allowance usage remain sufficient for reconciliation.

## Privacy And Isolation

- Worker runtime reported real provider modes, private-local storage, content logging disabled, and no ignored secret-bearing configuration.
- Evidence contains no transcript text, generated campaign-log prose, prompt, provider payload, credential, private fixture path, storage key, stable private URL, person identifier, campaign identifier, or session identifier.
- The retained object byte count was unchanged after processing.
- The normal developer app, worker, and healthy PostgreSQL containers were not stopped or mutated.

## Cleanup Correction And Proof

The paid run removed its containers, volumes, and network, but post-run review found its two project-scoped images still tagged. They were removed immediately. A red regression then required cleanup to include `--rmi local` and assert both image names were absent; the focused test passed after the minimal implementation. A separate fake-only throwaway Compose build/down exercise proved both app and worker images are removed by the exact command. Final inventories contain no T002 paid-run or cleanup-contract containers, volumes, networks, or images.

## Validation

- Paid isolated worker-pipeline gate: passed, exit 0.
- Focused cleanup contract: 4 tests passed after the expected red failure.
- Exact Docker image-removal exercise: passed without a provider call.
- Earlier deterministic readiness remains valid: 328 unit/coverage tests, 312 integration tests with ten intentional skips, typecheck, lint, dependency boundaries, CDLC, app/worker builds, ffmpeg smoke, Compose configuration, privacy scan, and default paid-gate skip.

## Remaining Boundary

T002 proves the accepted local worker pipeline, not the normal browser upload/auth/access flow, full-recording quality, cloud deployment, TLS, backups, or production operations. The combined Better Auth member upload, operator-safe metadata, access denial, terminal UI, and final M002 product/release review remain owned by `US027-T003`.
