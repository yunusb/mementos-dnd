# US027-T003 Real-Provider Primary-Flow Evidence

## Verdict

Passed on 2026-07-19 for M002's accepted local-only target. One explicitly gated Better Auth browser journey accepted a bounded private recording, processed it through the local Postgres queue/worker with Voxtral and Mistral Small 4, reached `ready_for_review`, reconciled actual provider usage exactly once per step, preserved the retained object, enforced campaign membership, and removed the isolated validation runtime. No private content, provider payload, credential, or stable private URL is recorded here.

## Authorization And Cost Boundary

- Standing authorization reference: `m002-standing-2026-07-19`.
- The gate remained disabled by default and required both explicit paid-provider switches, the approved fixture contract, an attempt budget, and cumulative prior-spend input.
- Conservative cumulative authorization exposure for T003 was €0.06 across three €0.02 envelopes. This is a stop-accounting bound, not a claim that €0.06 was billed.
- The first envelope ended without retained diagnostics, so its full €0.02 remains conservatively counted and its billing outcome is not inferred.
- The second envelope diagnosed `audio_minute_cap_exceeded` inside transcription preflight. It created no provider-attempt, usage, or campaign-log-attempt record; its full €0.02 nevertheless remains conservatively counted.
- The corrected successful envelope persisted €0.01 for transcription and €0.01 for campaign-log generation: €0.02 observed total.
- No later paid provider run was needed or performed.

## Primary User Flow

- **Actor:** authenticated invited table member; separate non-member, unauthenticated, and operator-only callers validate access boundaries.
- **Start state:** isolated production Node app and worker, migrated PostgreSQL, empty private storage, Better Auth enabled, one approved bounded 120-second M4A available only to the gate, allowance and deployment headroom available.
- **Actions:** sign in through Better Auth; create a campaign and session through the UI; select and upload the private recording; wait through processing; open the terminal review state; inspect redacted operator accounting separately; attempt direct access from non-member, unauthenticated, and operator-only contexts.
- **Promised terminal state:** the invited member sees `Ready for review`; the draft transcript and nine-section campaign log are durable; operator accounting exposes metadata only; every caller without campaign membership receives a generic denial.
- **Durable side effects:** one accepted 1,469,262-byte private object, one completed queue attempt, provider attempts, two finalized reservations, two reconciled usage rows, private draft materials, and redacted operational accounting. The isolated copies and runtime resources are removed after assertion.

## Successful Paid Run

| Evidence                | Sanitized result                                 |
| ----------------------- | ------------------------------------------------ |
| Terminal session status | `ready_for_review`                               |
| Queue attempts          | 1 completed attempt                              |
| Allowance reservations  | 2 finalized reservations                         |
| Usage rows              | 2 reconciled rows, one per processing step       |
| Voxtral work            | 3 chunks; 129 overlap-inclusive audio seconds    |
| Mistral Small work      | 1 campaign-log attempt                           |
| Generated structure     | 43 transcript segments; 9 campaign-log sections  |
| Rolling processed audio | 129 seconds                                      |
| Persisted observed cost | €0.02 total                                      |
| Retained private object | 1,469,262 bytes; byte count and digest unchanged |
| Content logging         | disabled                                         |

Accepted-upload count was not an allowance input. The browser flow used the same core reservation and campaign-access policies as normal local operation; it did not seed or bypass the terminal state.

## Diagnosed Fixture-Duration Seam

The first diagnosable flow exposed an inherited local-baseline substitution: accepted uploads used the configured fake media-validation adapter's two-hour default duration, while the approved fixture was 120 seconds. The worker correctly refused the apparent two-hour transcription at its provider minute cap.

The correction did not raise the provider cap or fake a provider response. The gate now verifies the fixture duration with host `ffprobe`, passes that positive integer through an explicit local media-validation setting, and asserts the retained duration is exactly 120 seconds before both deterministic and paid execution. A focused red-then-green runtime-configuration test protects this behavior. This remains the accepted local fake media-validation seam; it does not prove a production trusted-media probe and does not expand M002 beyond its local target.

## Access, Privacy, And Default-Off Evidence

- Invited member: terminal review state and private generated materials are available.
- Non-member: campaign/session direct access is denied without exposing identity, title, transcript, campaign log, or raw-audio facts.
- Unauthenticated caller: the same private-safe denial boundary holds.
- Operator-only caller: redacted usage and reconciliation metadata are available, but campaign membership is not created and the private session remains denied.
- Committed screenshots use sanitized deterministic records with the same terminal/operator presentation shapes. They intentionally do not preserve paid generated content.
- Logs and evidence were checked for raw audio, transcript/campaign-log prose, prompts, provider payloads, secrets, and stable private URLs; only identifiers, counts, durations, states, and integer cost were retained.
- The ordinary command exits with `skipped; paid providers were not enabled`. The complete fake stack remains the normal CI/local regression path.

## Cleanup

The isolated paid project removed its app/worker/Postgres containers, private-storage and database volumes, network, ports, fixture copies, and project-built images. The deterministic screenshot project also removed its temporary container, volume, and network. Final inventory found no `mementos-us027-t003-*` or current `mementos-e2e-*` resource. The normal `mementos-dnd` app, worker, and healthy Postgres containers remained running and unchanged.

## Scope Boundary

This proves bounded real-provider allowance accounting, privacy, and terminal product behavior on the accepted local Docker/OCI path. It does not prove multi-hour recording quality, cloud deployment, TLS, backups, billing, or production operations.
