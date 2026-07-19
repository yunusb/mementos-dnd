# US-025 - Control Processing Spend Without Campaign Access

## Status

implemented

## Story Type

Product User Story

## Story

As an `Admin / Operator`, I want to inspect and control processing allowance through redacted operational facts, so that I can prevent surprise spend without gaining access to private campaign material.

## Primary User Flow

An authenticated operator with a durable Operator Grant opens redacted processing-allowance visibility, inspects rolling usage, active reservations, reconciliation state, and deployment-ceiling headroom, then applies a reasoned one-attempt user-allowance override when appropriate. The override is audited and processing can proceed only if the hard deployment ceiling still allows it. The operator cannot open the campaign record solely because of operator authority. Grant/revoke/override/audit facts persist; seeded usage may support independent UI evidence, while same-story integration proves durable grant behavior and US-027 proves final provider accounting.

## Acceptance Criteria

- Given an authenticated person without an Operator Grant, when they request operator allowance visibility or override, then access is denied without revealing usage or campaign identifiers beyond safe denial behavior.
- Given an operator grant is created or revoked through an authorized administrative action, then the authority change is durable, timestamped, attributed, and auditable.
- Given a current Operator Grant, when the operator inspects processing safety, then they can see redacted user/job identifiers, rolling usage, active reservations, reconciliation state, estimated/recorded cost in minor units, deployment-ceiling headroom, failures, and timestamps without audio, transcript, campaign-log, prompt, or provider-response content.
- Given operator authority without campaign membership, when the operator opens or directly requests campaign materials, then the normal membership denial remains unchanged.
- Given a user's rolling allowance is exhausted but hard deployment capacity remains, when the operator applies a one-attempt override with a reason, then that attempt may reserve and the override actor/reason is recorded.
- Given the hard deployment monetary ceiling is exhausted, when an operator applies a per-attempt override, then processing remains blocked; changing the hard ceiling requires a separate audited policy action.
- Given an Operator Grant is revoked, when the person next requests an operator action, then the action is denied without relying on stale Better Auth role data.
- Sanitized light/dark desktop/mobile evidence covers operator overview, user-allowance override confirmation/result, hard-ceiling denial, and non-operator denial.

## Rules / Edge Cases

- Operator Grant is global operational authority, not a campaign role or billing entitlement.
- Better Auth supplies identity only and is not the source of operator authority.
- Overrides are scoped to one attempted reservation and never weaken campaign membership checks.

## Dependencies

- US-024 provides the allowance/reservation behavior consumed by override.
- For independent UI validation, use seeded sanitized usage/reservation facts.
- Same-story integration must prove durable grant/revoke/authority behavior; US-027 owns final provider-accounting proof.

## Non-goals

- Public operator self-registration, campaign membership management, or private-content support tooling.
- Billing, purchased allowances, invoices, or pricing.
- Per-attempt bypass of the hard deployment monetary ceiling.

## Open Questions

- Blocking: None.
- Non-blocking: The initial local operator bootstrap command and recovery procedure are technical Task concerns constrained by ADR-021.

## Source

- Milestone: [M002](../M002.md)
- Product direction: [Processing Allowance Direction](../../../../PRODUCT_DIRECTION.md#processing-allowance-direction)
- Decision: [ADR-021](../../../../decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md)
