# US-024 Design — Process Retained Audio Within Rolling Allowance

## Source

- [US-024](../../product/milestones/M002/user-stories/US-024-process-retained-audio-within-rolling-allowance.md)
- [M002](../../product/milestones/M002/M002.md)
- [Product Direction](../../PRODUCT_DIRECTION.md#processing-allowance-direction)
- [Design](../../DESIGN.md)
- [ADR-021](../../decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md)

## Actor And Job

The actor is an `Invited Table Member` whose private recording has passed trusted validation. They need processing to begin when capacity is available and, when it is not, to understand that their accepted recording is safe and can resume without another upload.

The product must make the difference between retained audio, reserved processing, active provider work, and allowance-unavailable recovery understandable without revealing queue, transaction, provider, or monetary-ceiling internals.

## Primary User Flow

Start state: a member has completed a private validated upload, or returns to a session whose retained audio could not reserve processing capacity.

Action sequence:

1. See whether the session is reserving capacity, actively processing, or waiting for allowance.
2. When waiting, confirm that the recording is retained privately and multipart transfer is complete.
3. Read remaining time and renewal timing when user allowance is the reason.
4. Return after renewal or use an operator-authorized one-attempt override, then select `Retry processing`.
5. Leave and revisit while processing continues durably.

Terminal product state: the session reaches active processing and later ready for review, or remains in an explicit recoverable allowance-unavailable state with retained private audio and a safe next action that does not request re-upload.

Durable side effects: retained-audio state, allowance reservation/release/reconciliation, processing job/attempt state, retry outcome, and deletion outcome persist. Fake usage outcomes and clocks support deterministic evidence; US-026 owns Postgres/storage migration evidence and US-027 owns real-provider reconciliation.

## Surfaces

This story extends session `Overview` and the session ledger row state. It does not add allowance controls to `Chronicle`, `Evidence`, or `History`.

- `Processing state rail` — compact sequence for recording retained, capacity reserved, transcription, Chronicle generation, and ready for review.
- `Allowance unavailable` — a first-class session state showing private retention, reason category, renewal timing when relevant, and retry.
- `Retry pending` — protects against duplicate activation while reservation is evaluated.
- `Temporary deployment pause` — member-safe wait state without monetary figures or operator controls.
- `Reconciliation attention` — honest durable status when a provider outcome is unknown; member copy stays product-level.
- `Retained recording detail` — filename-safe metadata and privacy/retention status behind compact disclosure.

## First-Screen Contract

The first mobile viewport and desktop Overview region show:

- campaign/session identity and current session state;
- whether the recording is retained privately;
- whether processing is active, awaiting renewable user capacity, or temporarily unavailable at deployment level;
- remaining time and next renewal boundary only when relevant to the member's own allowance;
- one primary action: leave safely, retry processing, or review the ready Chronicle;
- no re-upload action when usable retained audio exists.

Cleanup and reservation mechanics remain hidden unless an operator needs redacted operational detail.

## State Matrix

| State                      | User sees                                               | User can do                                         | Intentionally hidden                             | Evidence expectation             |
| -------------------------- | ------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------ | -------------------------------- |
| Validated, reserving       | Retained confirmation and short capacity check          | Leave safely; avoid duplicate action                | Transaction/lock detail                          | Mobile transition                |
| Active processing          | Current product step and durable leave/return guidance  | Leave, revisit, inspect retained detail             | Provider names and fake percentages              | Desktop/mobile                   |
| User allowance unavailable | Retained confirmation, remaining time, renewal timing   | Retry when eligible; return to campaign             | Other usage/campaign identities                  | Light/dark desktop/mobile        |
| Deployment pause           | Recording-safe temporary pause                          | Return later                                        | Monetary total, ceiling value, operator identity | Mobile                           |
| Retry pending              | One pending action and stable current state             | Wait or leave                                       | Duplicate retry                                  | Interaction evidence             |
| Renewed and retryable      | Capacity-available copy and one retry action            | Retry from retained audio                           | Re-upload prompt                                 | Desktop/mobile terminal recovery |
| Unknown provider outcome   | Durable reconciliation message and last update          | Leave; contact operator through normal support path | Raw response and cost detail                     | Focused rare state               |
| Ready for review           | Chronicle-ready state and primary review action         | Open Chronicle                                      | Allowance accounting detail                      | Terminal browser flow            |
| Retained audio missing     | Specific unavailable reason and safe re-upload guidance | Choose a replacement only if product rules allow    | Storage path                                     | Mobile                           |
| Deleted/unavailable        | Generic terminal explanation                            | Return when allowed                                 | Private session/audio facts                      | Direct-link evidence             |
| Non-member/unauthenticated | Generic access guidance                                 | Sign in or return                                   | All private session and allowance facts          | Direct-link evidence             |

## Low-Fidelity Wireframes

### Desktop Allowance Unavailable

```text
+----------------------------------------------------------------------------+
| Campaign / Session 07 · Overview                   Waiting for processing   |
| Overview | Chronicle | Evidence | History                                   |
+----------------------------------------------------------------------------+
| PROCESSING                                                                 |
| 01 Recording retained privately                                      done  |
| 02 Processing capacity                                      waiting        |
| 03 Transcript                                                   —           |
| 04 Chronicle                                                    —           |
|                                                                            |
| Your recording is safe. 1h 10m is available; more renews 21 Jul, 18:30.   |
| No re-upload is needed.                              [ Retry when available ]|
+----------------------------------------------------------------------------+
| Retained recording                                            [ Details ]  |
+----------------------------------------------------------------------------+
```

### Mobile Renewed Recovery

```text
+--------------------------------------+
| Session 07 · Overview                |
| Ready to continue processing         |
+--------------------------------------+
| Recording retained privately    done |
| Processing capacity             ready|
|                                      |
| Enough time is now available.        |
| Continue from the retained recording.|
|                                      |
| [ Retry processing ]                 |
| Safe to leave and return.            |
+--------------------------------------+
```

## Interaction Notes

- Move from upload completion to reserving without presenting the advisory preflight as authoritative.
- A duplicate retry action must not create visible duplicate work. Disable or replace the action with a single pending state while evaluation occurs.
- When renewal makes work eligible, keep retry deliberate; do not silently incur paid provider work merely because the page was opened.
- If deployment capacity blocks processing, avoid giving the member a false personal renewal time. Use a temporary availability message and safe return guidance.
- When an operator override is attached to one attempt, member copy may say `Processing approved for this retry`; it must not imply permanent exemption.
- Deletion remains deliberate and subordinate. If invoked in an eligible state, the consequence includes retained audio and pending work.

## Responsive Notes

- The state rail is a compact vertical sequence on mobile and may become a horizontal or two-column sequence on wide screens only if labels remain readable.
- Retained recording detail and destructive controls use closed disclosures by default.
- Avoid sticky retry bars when no immediate action is possible; renewal timing must remain visible with the state.
- Session ledger rows use the same `Waiting for processing`, `Processing`, and `Ready for review` vocabulary as Overview.

## Accessibility Notes

- State changes announce the new product step without repeatedly announcing unchanged details.
- The step sequence uses ordered semantics and explicit current/completed/waiting text, not color alone.
- Retry focus remains on the pending result or resulting state and duplicate activation is prevented.
- Dates and durations are localized and understandable without hover.
- Disclosures expose expanded state and retain visible focus.

## Visual Notes

- Use the cool operational ledger and state-rail treatment from [Design](../../DESIGN.md); retained private audio does not receive Chronicle folio styling.
- Waiting/renewal uses brass attention, active processing uses slate blue, success uses moss, and actual failure uses oxblood. Every state also has a text label.
- Keep one compact status summary and one action. Do not repeat state across a hero banner, cards, pills, and timeline.
- No cost meter, provider logo, queue terminology, decorative fantasy progress illustration, or nested card stack.

## Validation Plan

- Store sanitized light/dark desktop/mobile evidence under `docs/work/M002-US-024/evidence/`.
- Render reserving, active, user-allowance unavailable, deployment pause, renewed/retryable, retry pending, unknown outcome, ready-for-review, missing-audio, deletion, and denied states.
- Browser evidence must prove the post-validation allowance race retains accepted private audio, leaves no multipart temporaries, and later retries without transferring bytes again.
- Terminal flow evidence must assert one durable reservation/job boundary, concurrency safety, exact-once reconciliation/release, and ready-for-review or explicit recoverable state.
- Verify member surfaces never expose monetary totals, provider detail, other campaign usage, raw identifiers, or stable private URLs.
- Include keyboard, focus, status announcement, contrast, reduced-motion, localized timing, and no-horizontal-overflow checks.
- Final product-surface review must map evidence to this document and [Design](../../DESIGN.md); unresolved Critical or High findings block story readiness.

## Open Questions

- Non-blocking: the reconciliation timeout for unknown outcomes is operational configuration; the member state should remain durable and honest at any configured duration.
- Non-blocking: automatic background refresh may supplement, but must not replace, an explicit and accessible state update.

## Readiness

The story design is ready for Task breakdown. The UI reuses the existing Overview and session ledger hierarchy while making renewable recovery a first-class state.
