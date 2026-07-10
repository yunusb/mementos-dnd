# US022-T006B Living Campaign Chronicle Evidence

**Date:** 2026-07-10  
**Status:** Validated and reviewed  
**Implementation commit:** `b1fb5dd`  
**User Story:** US-022  
**Task:** US022-T006B

## Outcome

The campaign archive and session workspace now follow the accepted `Living Campaign Chronicle` direction. An invited table member sees a compact campaign ledger, opens a session into the mode appropriate to its state, and uses one selected workspace mode at a time:

- `Overview` for capture, retained audio, processing/recovery, and deletion state;
- `Chronicle` for the reading-first campaign log, focused editing, save, and publication;
- `Evidence` for transcript search, timestamped speaker evidence, mapping, and correction;
- `History` for stable official versions and correction start.

The implementation removes the persistent Dossier subtitle, graph-paper canvas, prop simulation, all-in-one mobile workflow, raw History timestamps, and unsafe dark warning treatment. Existing domain behavior, authorization, persistence, publication, correction, retry, deletion, and privacy boundaries remain unchanged.

## TDD Evidence

Pragmatic TDD was used for behavior changes:

1. Session-mode tests failed because Chronicle navigation/default behavior did not exist, then passed after state-driven mode separation.
2. The reading-first test failed because `Edit chronicle` did not exist and all editors were mounted, then passed after focused section disclosure and explicit edit activation.
3. The History test failed because correction start was absent and raw ISO publication time was rendered, then passed after History ownership and member-formatted dates.
4. The Evidence-row test failed because transcript ranges were absent, then passed with timestamped, member-safe source rows.

Pure token, density, and layout changes used rendered evidence rather than claiming strict TDD.

## Validation

| Check                                | Result                                                                 |
| ------------------------------------ | ---------------------------------------------------------------------- |
| `npm run check`                      | Passed; 0 Svelte errors and 0 warnings                                 |
| `npm run lint`                       | Passed                                                                 |
| `npm run check:boundaries`           | Passed; 239 modules, no dependency violations                          |
| `npm run test:unit`                  | Passed; 195/195                                                        |
| `npm run test:integration`           | Passed; 242 passed, 2 gated skips                                      |
| `npm run test:component`             | Passed; 109/109                                                        |
| `npm run validate:cdlc`              | Passed                                                                 |
| `git diff --check`                   | Passed                                                                 |
| Light focused dynamic Playwright run | Passed; 3/3, isolated Docker-backed stack cleaned up                   |
| Dark focused dynamic Playwright run  | Passed; 3/3, isolated Docker-backed stack cleaned up                   |
| Unit coverage threshold              | Not run; this UI task used focused component/browser behavior evidence |

The first broad integration run exposed three stale test expectations that still assumed a one-segment fake transcript after committed seed expansion. No production or seed code changed; the integration spec was aligned to the existing five-segment contract, after which the focused spec passed 46/46 and the full integration suite passed.

Every focused browser capture also asserted no page-level horizontal overflow and scanned for private runtime/storage/provider identifiers. Screenshot animations were disabled to keep selected-mode evidence deterministic.

## Product-Surface Evidence

Each theme folder contains the same 12 sanitized artifacts:

| Surface              | Desktop                         | Mobile                                    |
| -------------------- | ------------------------------- | ----------------------------------------- |
| Campaign archive     | `campaign-archive-desktop.png`  | `campaign-archive-mobile.png`             |
| Overview             | `session-overview-desktop.png`  | `session-overview-warning-mobile.png`     |
| Chronicle            | `session-chronicle-desktop.png` | `session-chronicle-mobile.png`            |
| Chronicle disclosure | —                               | `session-chronicle-key-events-mobile.png` |
| Evidence             | `session-evidence-desktop.png`  | `session-evidence-mobile.png`             |
| History              | `session-history-desktop.png`   | `session-history-mobile.png`              |
| Processing default   | —                               | `processing-overview-mobile.png`          |

- [Light evidence folder](US022-T006B-living-chronicle-light/)
- [Dark evidence folder](US022-T006B-living-chronicle-dark/)

## Review Verdict

Final skeptical product-surface review against `docs/DESIGN.md` and the US-022 story design: **Pass with follow-ups**.

- Critical findings: none.
- High findings: none.
- Prior Chronicle progressive-disclosure blocker: resolved.
- Prior History correction/date blocker: resolved.
- Prior responsive evidence gap: resolved for T006B.

Non-blocking follow-ups:

- Medium: move the published deletion guardrail into a more compact `Session controls` disclosure so a rare non-action competes less with retained audio and processing context.
- Low: consider a more clearly slate-blue processing surface in a later polish pass.

T007 still owns the terminal feature-flow, denial, conflict, deletion, retry/failure, privacy, and durable-side-effect evidence matrix. This task does not claim final US-022, cloud, production, or new provider readiness.

## Substitution And Privacy Record

The focused visual flow used fake-local auth/provider behavior and sanitized seeded campaign/session states. Existing US-021 evidence owns the accepted local Better Auth, Mistral, persistence, queue, private storage, and real-provider path. No raw audio, transcript payload, private campaign-log payload, secret, provider correlation identifier, or stable private URL is recorded in this evidence.

## Handoff Update

**Source event:** implementation and review  
**Docs updated:** `docs/STATE.md`, `docs/product/milestones/M001/M001.md`, `docs/work/M001-US-022/TASKS.md`, this evidence report  
**Current state:** US022-T006B is complete; US022-T007 owns final feature-flow E2E and the evidence ledger.  
**Validation status:** Passed  
**Commit status:** Committed (`b1fb5dd`)  
**Runtime cleanup status:** Done; both isolated Playwright Compose stacks removed their containers, networks, and volumes.  
**Open questions / risks:** compact deletion guardrail and processing-color polish remain non-blocking; T007/T008 still block final US-022 readiness.  
**Next action:** Execute US022-T007 terminal feature-flow and privacy evidence over the dynamic local stack.  
**Recommended next skill:** playwright-e2e
