# US-025 Design — Control Processing Spend Without Campaign Access

## Source

- [US-025](../../product/milestones/M002/user-stories/US-025-control-processing-spend-without-campaign-access.md)
- [M002](../../product/milestones/M002/M002.md)
- [Product Direction](../../PRODUCT_DIRECTION.md#processing-allowance-direction)
- [Design](../../DESIGN.md)
- [ADR-021](../../decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md)

## Actor And Job

The actor is an authenticated `Admin / Operator` with a current global Operator Grant. They need to prevent surprise processing spend, resolve allowance exceptions, and audit operational actions without gaining campaign membership or access to private table material.

This surface is an operational safety ledger, not a business-analytics dashboard. It prioritizes deployment safety, unresolved reservations, user-level allowance exceptions, and audited action history.

## Primary User Flow

Start state: a granted operator enters the processing-safety workspace with redacted usage and deployment-ceiling data available.

Action sequence:

1. Confirm current operator identity, deployment safety state, and remaining monetary headroom.
2. Inspect active reservations and reconciliation exceptions in a flat operational ledger.
3. Open an exhausted user's redacted allowance row.
4. Enter a required reason and confirm a one-attempt user-allowance override.
5. See whether the override was recorded and whether the attempt can proceed under the hard deployment ceiling.
6. Inspect the audit entry or revoke an Operator Grant through the dedicated access ledger when authorized.

Terminal product state: the requested override, grant, or revocation is durably recorded and visibly attributed, or the action is safely denied with no campaign content revealed. A hard-ceiling denial remains blocked until a separate audited policy change.

Durable side effects: Operator Grants, revocations, one-attempt overrides, separate ceiling-policy changes, reservation outcomes, and audit facts persist. Seeded redacted usage may support UI evidence; same-story integration owns durable grant/authority behavior and US-027 owns real-provider usage reconciliation.

## Surfaces

- `Processing safety running head` — operator identity, last updated time, deployment safety state, and one contextual action.
- `Deployment ceiling summary` — used/committed/headroom in monetary minor units rendered as localized currency or configured operational units, with active and unknown reservations called out separately.
- `Usage and reservation ledger` — redacted user/job references, rolling audio use, reservation state, recorded/estimated cost, timestamps, and exception state.
- `Override detail` — one user's redacted allowance facts and one-attempt override action.
- `Override confirmation` — required reason, scope, consequence, and explicit statement that the hard ceiling and campaign access remain unchanged.
- `Operator access ledger` — granted/revoked status and audit attribution; initial bootstrap remains an explicit administrative procedure, not public registration.
- `Audit ledger` — immutable-looking sequence of grant, revoke, override, and ceiling-policy actions with safe identifiers and timestamps.

No operator view contains recording names, campaign/session titles, audio, transcript text, Chronicle content, prompts, source references, provider payloads, or direct private-material links.

## First-Screen Contract

The first mobile viewport and top desktop region show:

- product identity and an explicit `Processing safety` context;
- current signed-in operator identity and authority state;
- hard deployment state: within ceiling, near ceiling, or blocked;
- used/committed/headroom values with last update time;
- unresolved reservation/reconciliation count;
- one primary next action, normally `Review exceptions` when exceptions exist;
- a persistent privacy statement that operator authority does not grant campaign access.

Do not lead with vanity metrics, charts, provider branding, or a grid of interchangeable KPI cards.

## State Matrix

| State                                       | User sees                                                            | User can do                                 | Intentionally hidden                      | Evidence expectation         |
| ------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------- | ----------------------------------------- | ---------------------------- |
| Loading                                     | Stable running head and ledger skeletons                             | Wait or leave                               | Stale operational totals                  | Desktop interaction          |
| Healthy/empty                               | Ceiling headroom and no unresolved exceptions                        | Inspect usage/access/audit ledgers          | Campaign content                          | Desktop/mobile               |
| Near ceiling                                | Brass attention, committed/unknown amounts, safe next action         | Review reservations and policy history      | Provider payloads                         | Light/dark desktop/mobile    |
| Hard ceiling reached                        | Explicit blocked state and separate-policy guidance                  | Inspect; use authorized ceiling-policy path | Per-attempt bypass action                 | Desktop/mobile               |
| User allowance exhausted, override eligible | Redacted usage history, attempt scope, remaining deployment headroom | Start override confirmation                 | Other users and campaign names            | Desktop/mobile               |
| Override confirmation invalid               | Preserved reason input and specific validation                       | Correct and confirm or cancel               | Internal validation detail                | Keyboard/mobile              |
| Override recorded                           | Actor, reason, attempt scope, timestamp, resulting eligibility       | View audit entry                            | Campaign content                          | Terminal interaction         |
| Override denied by ceiling                  | Recorded/unchanged override outcome and hard block                   | Return to safety overview                   | Bypass mechanism                          | Mobile                       |
| Non-operator                                | Generic authority denial                                             | Return to product                           | All operational and campaign facts        | Direct-link denial           |
| Grant revoked during use                    | Authority-ended explanation                                          | Return; reauthenticate if appropriate       | Previously loaded totals after revocation | Focused security evidence    |
| Dependency unavailable                      | Safe operational-unavailable state                                   | Retry later                                 | Raw database/provider error               | Mobile                       |
| Grant/revoke success                        | Updated access row and attributed audit fact                         | Continue or inspect audit                   | Authentication secrets                    | Integration plus UI evidence |

## Low-Fidelity Wireframes

### Desktop Processing Safety

```text
+--------------------------------------------------------------------------------+
| Mementos · Processing safety        Operator · Updated 14:42          [Account] |
+--------------------------------------------------------------------------------+
| DEPLOYMENT CEILING                                                             |
| Used  €18.40       Committed  €3.20       Headroom  €8.40       Within ceiling |
| 2 reservations need reconciliation                         [Review exceptions] |
+--------------------------------------------------------------------------------+
| USAGE / RESERVATIONS                                                           |
| USER       AUDIO 30D   RESERVED   COST       STATE                ACTION        |
| …8F2A      11h 20m     2h 10m     €4.22      allowance reached    [Review]      |
| …17C9       2h 05m       —        €0.88      reconciled            —            |
+--------------------------------------------------------------------------------+
| Operator access | Audit                                                        |
| Operator authority never grants access to campaign materials.                  |
+--------------------------------------------------------------------------------+
```

### Mobile Override Confirmation

```text
+--------------------------------------+
| Processing safety                    |
| User …8F2A · one attempt             |
+--------------------------------------+
| Rolling audio use       11h 20m      |
| Attempt estimate         2h 10m      |
| Deployment headroom       €8.40      |
|                                      |
| Reason *                             |
| [_______________________________]    |
|                                      |
| This does not bypass the deployment  |
| ceiling or grant campaign access.    |
|                                      |
| [ Confirm one-attempt override ]     |
| [ Cancel ]                           |
+--------------------------------------+
```

## Interaction Notes

- Default ordering places blocked/unknown reservations before healthy reconciled history.
- Redacted references remain stable enough for incident correlation but are not reversible campaign or person identifiers in normal copy.
- An override confirmation names one attempt, requires a reason, and cannot be reused. No bulk or permanent allowance-exempt action is offered.
- If deployment headroom changes before confirmation, show the current hard-ceiling result and do not imply the override succeeded in starting work.
- Changing the hard ceiling is visually and verbally separate from user override. It requires its own context, reason, and audit event.
- Revocation takes effect on the next authority check; stale open screens must stop exposing operational data.
- Campaign direct links continue to use ordinary membership authorization and denial surfaces.

## Responsive Notes

- Desktop uses a compact summary followed by one flat ledger; it may keep a narrow exception detail beside the ledger only while selected.
- Mobile converts ledger rows into ruled label/value/action bands without rounded cards or horizontal scrolling.
- Charts are not required. Exact values, states, and timestamps take precedence over visualization.
- Confirmation occupies a focused dialog or page region that fits above mobile browser controls and preserves the reason field when validation fails.

## Accessibility Notes

- Summary values have visible labels and do not rely on spatial grouping alone.
- Ledger headers/rows or equivalent structured relationships remain programmatic after mobile reflow.
- Confirmation identifies scope and consequence, focuses its heading, traps focus only when modal, and returns focus to the triggering row.
- Hard-ceiling, override, and authority states use text in addition to color.
- Currency/operational units, dates, and durations are localized and screen-reader understandable.
- Revocation and stale-authority transitions remove sensitive content from the accessibility tree as well as visually.

## Visual Notes

- Extend the `Editorial Ledger` operational language from [Design](../../DESIGN.md): Public Sans, tabular numerals, compact running head, flat ruled rows, cool surfaces, and restrained semantic color.
- This operator surface stays plainly digital. It must not reuse the warm Chronicle folio, campaign emblems, fantasy terminology, or official-record seal.
- Use brass for near-ceiling attention, oxblood for a hard block or failed action, slate blue for pending/unknown reconciliation, and moss only for stable success.
- Avoid generic admin-dashboard patterns: KPI card grids, decorative charts, oversized stat typography, routine pills, nested cards, or full-width warning banners repeated above the ledger.

## Validation Plan

- Store sanitized light/dark desktop/mobile evidence under `docs/work/M002-US-025/evidence/`.
- Render healthy/empty, near-ceiling, hard-ceiling, override-eligible, confirmation validation, override recorded, ceiling-denied, non-operator, revoked, dependency-unavailable, and grant/revoke states.
- Browser/integration evidence must prove durable grant/revoke authority, required override reason, one-attempt scope, hard-ceiling non-bypass, audit attribution, and immediate denial after revocation.
- Access evidence must prove operator authority alone cannot list or open private campaign materials and denied responses reveal no campaign content.
- Privacy scans cover screenshots, logs, browser output, and committed evidence for private content, provider payloads, secrets, and stable private URLs.
- Include keyboard, focus return, status announcement, responsive structured relationships, localized units, contrast, and no-horizontal-overflow checks.
- Final product-surface review must map evidence to this document and [Design](../../DESIGN.md); unresolved Critical or High findings block story readiness.

## Open Questions

- Non-blocking: the exact currency/operational-unit presentation follows deployment configuration and must remain comprehensible when no currency conversion is available.
- Non-blocking: initial operator bootstrap is an administrative procedure; the product surface begins only after a current Operator Grant exists.

## Readiness

The story design is ready for Task breakdown. It provides cost safety and audited exception handling while keeping campaign membership and private materials outside operator authority.
