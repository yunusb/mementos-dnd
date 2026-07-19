# US-024 - Process Retained Audio Within Rolling Allowance

## Status

implemented

## Story Type

Product User Story

## Story

As an `Invited Table Member`, I want accepted session audio to process within a renewable allowance, so that legitimate sessions can continue over time and recover without re-upload when capacity becomes available.

## Primary User Flow

An invited member completes a private validated upload while rolling capacity is available. Session Processing reserves capacity with durable processing work, processes the recording, reconciles actual metadata-only usage, and the session reaches ready for review. If capacity becomes unavailable after validation, the recording remains private and retained, multipart temporaries are removed, and the session reaches an explicit allowance-unavailable terminal state. After rolling usage expires or a permitted override is applied, the member retries processing from the retained recording and reaches active processing without re-upload. Fake providers and clocks support deterministic behavior; US-026 owns the Postgres migration/cleanup path and US-027 owns final real-provider accounting.

## Acceptance Criteria

- Given validated retained audio and sufficient user/deployment capacity, when processing starts, then one allowance reservation and one durable processing job/attempt are created and the member sees active processing.
- Given concurrent processing starts where only one fits, when both are evaluated, then at most one reserves capacity and the other reaches allowance unavailable without oversubscribing user allowance or the deployment ceiling.
- Given capacity becomes unavailable only after trusted media validation, when processing cannot reserve, then retained audio remains private, multipart temporary artifacts are absent, and the member sees remaining time, renewal timing, and a retry action that does not request re-upload.
- Given rolling audio usage expires from the 30-day window, when the member retries from allowance unavailable, then processing can reserve the renewed capacity and continue from retained audio.
- Given an audio-bearing provider attempt fails after dispatch or is retried, when usage is reconciled, then actual processed-audio usage is counted exactly once for each paid attempt.
- Given a non-audio cost-bearing attempt, when usage is reconciled, then it contributes to the deployment monetary ceiling but does not consume processed-audio minutes.
- Given work is abandoned before provider dispatch, when the attempt is closed, then its reservation is released; given provider outcome is unknown, then the reservation remains visible for reconciliation rather than being silently released.
- Given accepted-upload history of any count, when processing allowance is evaluated, then that history does not influence the decision.
- Given deletion occurs while work is allowance unavailable or reserved but not dispatched, when deletion completes, then retained product materials follow existing deletion rules and unused reservation is released idempotently.
- Sanitized light/dark desktop/mobile evidence covers allowance unavailable, renewal/retry, active processing, and recovery without exposing provider or private-content details.

## Rules / Edge Cases

- Reservation and durable processing job/attempt creation are one consistency boundary.
- Idempotency is scoped to job, step, and attempt so queue retries or duplicate delivery cannot double-reserve or double-charge.
- The hard deployment monetary ceiling cannot be bypassed by a per-attempt operator override.

## Dependencies

- US-023 provides the normal preflight experience, but US-024 behavior can be validated independently from seeded retained audio.
- For deterministic validation, use fake usage adapters, fake provider outcomes, and a fake clock.
- US-026 owns migration/cleanup and US-027 owns final real-provider accounting; both block M002 completion.

## Non-goals

- Billing, purchased allowance, pricing UI, or per-campaign budgets.
- Operator grant administration or operator dashboard behavior.
- Cloud deployment readiness.

## Open Questions

- Blocking: None.
- Non-blocking: The operational reconciliation timeout for unknown provider outcomes is set during Task planning/configuration.

## Source

- Milestone: [M002](../M002.md)
- Product direction: [Processing Allowance Direction](../../../../PRODUCT_DIRECTION.md#processing-allowance-direction)
- Decision: [ADR-021](../../../../decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md)
