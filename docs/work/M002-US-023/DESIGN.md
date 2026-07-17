# US-023 Design — See Processing Availability Before Uploading

## Source

- [US-023](../../product/milestones/M002/user-stories/US-023-see-processing-availability-before-uploading.md)
- [M002](../../product/milestones/M002/M002.md)
- [Product Direction](../../PRODUCT_DIRECTION.md#processing-allowance-direction)
- [Design](../../DESIGN.md)
- [ADR-021](../../decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md)

## Actor And Job

The actor is an authenticated `Invited Table Member` preparing to add a recording to a campaign session. They need to know whether the selected recording appears to fit their renewable processing allowance before the product transfers private audio.

The experience should prevent predictable waste without presenting advisory browser metadata as an authoritative promise. It must distinguish renewable processing capacity from temporary request throttling and from file validation.

## Primary User Flow

Start state: an invited member opens an upload-ready session Overview with no accepted recording and their cross-campaign rolling usage available.

Action sequence:

1. Read a compact processing-availability summary near the recording control.
2. Select one supported recording.
3. See its estimated duration compared with the member's remaining processing time.
4. Start upload when the estimate fits, or wait until the stated renewal boundary when it does not.
5. If initiation is temporarily throttled, keep the selection and retry after the stated delay.

Terminal product state: either private transfer begins only after an allowed start action, or the member remains on the upload-ready surface with a specific, recoverable reason and no multipart attempt or uploaded bytes.

Durable side effects: an allowed start may create the existing upload attempt; known allowance denial creates none. Throttle metadata may be recorded without private content. Seeded allowance states and a fake clock may support deterministic UI evidence; US-026 owns the local Postgres path and US-027 owns real-provider accounting.

## Surfaces

This story extends the existing session `Overview`; it does not add a separate allowance dashboard.

- `Availability line` — remaining processed-audio time and the next meaningful renewal boundary, placed next to capture guidance.
- `Selected recording comparison` — estimated duration, remaining time, and one resulting action.
- `Known insufficient state` — retained file selection, renewal timing, and no upload-start action until the estimate can fit.
- `Temporary throttle state` — retry timing and preserved selection, visually and verbally distinct from allowance denial.
- `Indeterminate estimate state` — explains that trusted validation will decide later and avoids claiming approval.

Operator totals, deployment spend, provider names, model names, prices, other users, and historical accepted-upload count never appear here.

## First-Screen Contract

Before transfer begins, the first mobile viewport and desktop capture region show:

- campaign/session identity and `Overview` mode;
- private-recording expectations and accepted file constraints;
- the member's remaining rolling processing time and renewal timing when known;
- the selected recording name and estimated duration after selection;
- exactly one primary next action: choose a recording, start upload, or wait and retry;
- a clear statement that no audio has been uploaded in a denied or throttled state.

Availability should be one operational row within capture, not a metric card, progress ring, pricing widget, or permanent banner.

## State Matrix

| State                               | User sees                                                                | User can do                                         | Intentionally hidden                          | Evidence expectation              |
| ----------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------- | --------------------------------------------- | --------------------------------- |
| Loading availability                | Stable capture surface with a short pending label                        | Select a file; wait before starting transfer        | Stale allowance values                        | Desktop interaction               |
| Available, no selection             | Remaining time and next renewal boundary                                 | Choose a recording                                  | Operator/deployment totals                    | Desktop and mobile                |
| Selection appears to fit            | Estimated recording time compared with remaining time                    | Start upload or replace selection                   | Authoritative approval claim                  | Desktop and mobile terminal start |
| Known insufficient                  | Remaining time, estimated need, renewal timing, no-transfer confirmation | Replace selection or return after renewal           | Multipart controls and provider detail        | Light/dark desktop/mobile         |
| Duration indeterminate              | Selection plus an honest validation caveat                               | Continue to trusted validation or replace selection | False fit promise                             | Mobile                            |
| Temporarily throttled               | Retry-after timing and preserved selection                               | Retry later or replace selection                    | Allowance-exhausted language                  | Desktop and mobile                |
| Availability dependency unavailable | Safe temporary-unavailable explanation                                   | Retry without losing selection                      | Raw system error                              | Mobile                            |
| Non-member or unauthenticated       | Generic access guidance                                                  | Sign in or return                                   | Campaign identity, allowance, and file detail | Direct-link denial                |

## Low-Fidelity Wireframes

### Desktop Capture

```text
+----------------------------------------------------------------------------+
| Campaign / Session 07 · Overview                         Ready for recording |
| Overview | Chronicle | Evidence | History                                   |
+----------------------------------------------------------------------------+
| RECORDING                                                                  |
| Private audio · supported formats · up to the accepted recording limit     |
| Processing availability     4h 20m remaining · next renewal 21 Jul          |
|                                                                            |
| [ Choose recording ]  echoes-at-dusk.m4a · estimated 3h 42m                 |
| The recording appears to fit.                           [ Start upload ]    |
+----------------------------------------------------------------------------+
```

### Mobile Known Insufficient

```text
+--------------------------------------+
| Session 07 · Overview                |
| Ready for recording                  |
+--------------------------------------+
| RECORDING                            |
| selected-session.m4a                 |
| Estimated             3h 42m         |
| Available              1h 10m         |
| More time renews       21 Jul, 18:30 |
|                                      |
| No audio has been uploaded.          |
| [ Choose another recording ]         |
+--------------------------------------+
```

## Interaction Notes

- Refresh availability when the surface opens, after file selection, and immediately before upload initiation.
- Preserve the chosen browser file while a temporary throttle or retriable availability failure is shown when browser behavior permits it.
- Keep allowance copy in time units familiar to the member. Do not expose cost units or provider accounting.
- Do not label advisory preflight as `approved`, `reserved`, or `guaranteed`.
- If the estimate appears to fit but trusted validation later finds otherwise, route to the recoverable US-024 state rather than blaming the member or asking for an immediate re-upload.
- Accepted-upload history must never appear as a counter or eligibility explanation.

## Responsive Notes

- Mobile keeps identity, availability, selected file, comparison, and one action in a single reading sequence.
- Values align as compact label/value rows instead of a horizontally scrolling table.
- Desktop may place file constraints and privacy support beside capture only when the primary action remains dominant; no empty secondary rail is reserved.
- Long filenames wrap or truncate accessibly without pushing the action off-screen.

## Accessibility Notes

- Announce availability results and throttle changes through a polite status region without moving focus unexpectedly.
- Link validation copy to the file control and keep the selected filename programmatically available.
- Status uses text and structure, not color alone.
- Renewal and retry timing use readable localized dates/times rather than raw machine timestamps.
- Keyboard focus reaches choose, replace, start, and retry actions in the visible order.

## Visual Notes

- Follow the `Editorial Ledger` operational treatment in [Design](../../DESIGN.md): flat digital surface, Public Sans, hairline rules, tabular time values, and one forest primary action.
- Available capacity is neutral information, not a celebratory green meter. Known insufficiency uses restrained brass attention unless an actual failure requires oxblood.
- Do not introduce nested cards, quota gauges, pricing-plan visuals, circular progress, routine pills, or fantasy ornament.
- Preserve the current compact running head and session-mode hierarchy.

## Validation Plan

- Store sanitized light/dark desktop/mobile evidence under `docs/work/M002-US-023/evidence/`.
- Render available, known-insufficient, throttled, indeterminate, dependency-unavailable, and denied states.
- Browser evidence must prove that known insufficiency and throttling create no multipart attempt or uploaded bytes, while an allowed action reaches the existing private upload boundary.
- Verify cross-campaign usage affects the same displayed allowance without revealing the other campaign.
- Verify accepted-upload count does not affect visibility or eligibility.
- Include keyboard, focus, status announcement, localized time, contrast, long-filename, and no-horizontal-overflow checks.
- Final product-surface review must map evidence to this document and [Design](../../DESIGN.md); unresolved Critical or High findings block story readiness.

## Open Questions

- Non-blocking: exact allowance and throttle values are operational configuration and must not change the hierarchy.
- Non-blocking: duration-estimation precision may vary by browser metadata; copy must remain explicitly approximate.

## Readiness

The story design is ready for Task breakdown. It changes capture-state composition without changing the accepted Editorial Ledger register or introducing billing UI.
