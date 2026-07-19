# US-027 - Prove Real-Provider Allowance Accounting

## Status

implemented

## Story Type

Technical Story / Enabler

## Story

As the product operator, I want the accepted local real-provider path to reconcile rolling allowance and spend, so that M002 completion relies on actual provider accounting rather than fake-only evidence.

## Primary User Flow

The operator starts an explicitly gated, authorized, cost-capped local container flow as an authenticated invited member with allowance. Better Auth identity reaches the app, private audio is accepted, Session Processing reserves allowance and uses the Postgres queue/worker with Voxtral and Mistral Small 4, the session reaches ready for review, and actual metadata-only usage reconciles the reservation. The operator inspects durable usage/reconciliation records and confirms content-safe evidence and isolated-resource cleanup. Durable side effects are the accepted private upload, processing job/attempts, generated private draft materials, finalized usage/reconciliation records, and cleanup of isolated validation resources. There is no substitution for this local provider path; cloud targets remain deferred.

## Acceptance Criteria

- Given an explicitly authorized and cumulatively cost-capped local real-provider execution, when a session is processed, then the browser flow reaches ready for review and actual metadata-only audio/token/cost usage reconciles the corresponding reservation exactly once.
- Given the accepted real path, then it uses Better Auth identity, private storage, Postgres queue/persistence, the worker/`ffmpeg` path, Voxtral transcription, and Mistral Small 4 generation without bypassing core allowance or campaign access policy.
- Given real provider usage completes, then user rolling usage and deployment monetary usage reflect the appropriate audio-bearing and non-audio attempts without accepted-upload-count input.
- Given a paid real-provider failure or retry is exercised only when explicitly authorized within its cap, then usage reconciles exactly once per provider attempt; otherwise deterministic fake-provider evidence remains required and the omitted paid branch is recorded without weakening the successful real-path claim.
- Given ordinary local validation or CI, when the suite runs, then no real provider is called and allowance behavior remains deterministic through fake clocks/providers.
- Given member, non-member, unauthenticated, and operator-only access checks around the retained real-provider materials, then private campaign content remains available only through campaign membership; operator authority alone does not reveal it.
- Given provider/runtime logs, browser output, screenshots, and committed evidence, then they contain metadata only and no raw audio, transcript text, campaign-log content, prompts, provider payloads, secrets, or stable private URLs.
- Given the isolated real-provider run finishes, then its temporary containers, volumes, network, ports, and private fixture copies are removed while the normal developer stack remains unaffected.

## Rules / Edge Cases

- Real-provider execution is disabled by default and requires explicit gates, user authorization, and cumulative cost accounting.
- Task breakdown must split the real path into bounded release-advanced Tasks and a final evidence aggregation Task; the final Task cannot be the first proof of auth, storage, queue/worker, provider, cost, or privacy behavior.
- A successful bounded fixture proves allowance accounting on the accepted local path, not full-recording content quality or cloud/production readiness.

## Dependencies

- US-023 through US-025 define the member/operator behaviors exercised by the path.
- US-026 supplies the migrated Postgres/private-storage baseline.
- Requires the accepted local Docker/OCI app, worker, Postgres, private storage, Better Auth, Voxtral, and Mistral Small 4 path from M001.

## Non-goals

- Full-recording content-quality sign-off, production operations, billing, or cloud deployment.
- Committing private fixtures or generated campaign content as evidence.
- Requiring paid failure injection when the explicitly authorized cost envelope does not allow it.

## Open Questions

- Blocking: None.
- Non-blocking: Paid failure/retry execution remains optional under the authorized envelope; deterministic fake coverage is mandatory.

## Source

- Milestone: [M002](../M002.md)
- Product direction: [Processing Allowance Direction](../../../../PRODUCT_DIRECTION.md#processing-allowance-direction)
- Decision: [ADR-021](../../../../decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md)
