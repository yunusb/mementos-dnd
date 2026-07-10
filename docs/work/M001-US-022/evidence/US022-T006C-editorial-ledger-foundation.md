# US022-T006C Editorial Ledger Foundation Evidence

**Date:** 2026-07-11  
**Status:** Validated and reviewed  
**User Story:** US-022  
**Task:** US022-T006C

## Outcome

The production campaign entry surface now uses the accepted Editorial Ledger foundation:

- locally built Public Sans and Newsreader variable fonts, with no runtime Google Fonts request;
- the accepted cool canvas, surface, warm record, ink, forest, brass, moss, slate-blue, and oxblood roles in light and dark themes;
- a compact running head, unboxed campaign identity, modest control corners, visible focus, and hairline grouping;
- an authored first-run sequence with one creation action;
- continuous ruled campaign and session ledgers with numeric gutters, compact state language, and one next action;
- responsive desktop and `390 x 844` mobile composition without card stacks or horizontal overflow.

Campaign/session creation behavior, routes, authorization, persistence, providers, queues, and domain contracts are unchanged. The session ledger render is a regression smoke for the global typography and token changes; T006D owns the complete session-workspace recomposition.

## TDD Evidence

Pragmatic red-green coverage was used only where interaction behavior changed:

1. The authenticated identity-mode test failed because the mode controls did not expose `aria-pressed`, then passed after selected-mode semantics were added.
2. The populated archive test failed because the `New campaign` disclosure did not exist, then passed after the disclosure and predictable input focus were implemented.
3. The session-ledger test failed because `New session` did not move focus into the session-title field, then passed after the focused disclosure behavior was implemented.

The final focused component runs passed, followed by the full component suite. Font loading, color tokens, spacing, typography, and visual composition are not behavior suited to strict TDD; they were validated through computed browser checks and rendered evidence. A later assertion update for the intentionally simplified one-state ledger row was a regression check after visual refinement, not claimed as test-first work.

## Validation

| Check                                     | Result                                                               |
| ----------------------------------------- | -------------------------------------------------------------------- |
| `npm run check`                           | Passed; 0 Svelte errors and 0 warnings                               |
| `npm run lint`                            | Passed; Prettier and ESLint                                          |
| `npm run check:boundaries`                | Passed; 239 modules / 186 dependencies, 0 violations                 |
| `npm run test:unit`                       | Passed; 195/195                                                      |
| `npm run test:integration`                | Passed; 242 passed, 2 gated skips                                    |
| `npm run test:component`                  | Passed; 111/111                                                      |
| `npm run build`                           | Passed; SSR/client Node-adapter build and local font artifacts       |
| `npm run validate:cdlc`                   | Passed; active/planned and release-relevant Tasks validated          |
| `git diff --check`                        | Passed                                                               |
| Light focused dynamic Playwright evidence | Passed; 3/3, isolated Docker-backed stack cleaned up                 |
| Dark focused dynamic Playwright evidence  | Passed; 3/3, isolated Docker-backed stack cleaned up                 |
| Core/application coverage threshold       | Not applicable; no core or application behavior changed in this Task |

The browser run verified `document.fonts` loading for `Public Sans Variable` and `Newsreader Variable`, computed font roles, no `fonts.googleapis.com` or `fonts.gstatic.com` resources, first primary work within the viewport, disclosure focus, no page-level horizontal overflow, and a member-surface private-runtime leak scan.

Non-blocking build notices remain third-party/tooling concerns: Better Auth's optional OpenTelemetry import was externalized, and Zod/Kysely emitted circular-dependency notices. They did not affect the production build or this Task's surface.

## Product-Surface Evidence

Each theme folder contains the same six sanitized artifacts:

| Surface                 | Desktop                               | Mobile                               |
| ----------------------- | ------------------------------------- | ------------------------------------ |
| First-run campaign      | `campaign-first-run-desktop.png`      | `campaign-first-run-mobile.png`      |
| Campaign archive        | `campaign-archive-desktop.png`        | `campaign-archive-mobile.png`        |
| Campaign session ledger | `campaign-session-ledger-desktop.png` | `campaign-session-ledger-mobile.png` |

- [Light evidence folder](US022-T006C-editorial-ledger-foundation-light/)
- [Dark evidence folder](US022-T006C-editorial-ledger-foundation-dark/)

The final light and dark evidence was inspected against `docs/DESIGN.md`, the US-022 story design, and the canonical archive SVG. It shows a continuous ledger rhythm, authored Newsreader/Public Sans role separation, singular primary actions, status labels that do not rely on color alone, the primary work beginning in the first mobile viewport, and a cool-charcoal rather than muddy-brown dark canvas.

## Review Verdict

Mixed implementation, validation, and product-surface review against `docs/DESIGN.md`, the US-022 story design, the T006C Task contract, the current diff, fresh command output, and all 12 rendered artifacts: **Pass with follow-up**.

- Critical findings: none.
- High findings: none.
- Medium findings: none.
- Low follow-up: T006C does not add a dedicated rendered loading or unauthenticated-orientation artifact. Auth/identity behavior remains component-covered, existing access-denial journeys remain regression coverage, and T007 already owns the final actor-driven denied-state and privacy evidence. This does not block the foundation/archive handoff.

Traceability is complete for T006C's production fonts, tokens, shared shell, first run, campaign archive, session-ledger regression smoke, light/dark desktop/mobile rendering, and privacy scan. T006D remains the explicit owner for the session workspace, so legacy session enclosures visible outside this Task's archive smoke are not accepted as finished design work.

## Substitution And Privacy Record

The focused rendered flow used fake-local identity/provider behavior and sanitized campaign/session states. Existing US-021 evidence owns the accepted local Better Auth, Mistral, persistence, queue, and private-storage path. T006D owns session visual propagation; T007 owns terminal browser journeys and durable side effects; T008 owns the final story verdict.

No raw audio, transcript payload, private campaign-log payload, provider payload, secret, internal record/reference identifier, or stable private URL is recorded in this evidence.

## Handoff Update

**Source event:** implementation and review  
**Docs updated:** `docs/STATE.md`, `docs/product/milestones/M001/M001.md`, `docs/work/M001-US-022/TASKS.md`, this evidence report  
**Current state:** US022-T006C is complete; US022-T006D is active for the complete Editorial Ledger session-workspace recomposition.  
**Validation status:** Passed  
**Commit status:** Committed with this change set  
**Runtime cleanup status:** Done; both isolated Playwright Compose stacks removed their containers, networks, and volumes.  
**Open questions / risks:** T006C's missing dedicated loading/unauthenticated artifact is a Low follow-up owned by the final T007 denial/privacy matrix; T006D, T007, and T008 still block final US-022 readiness.  
**Next action:** Implement US022-T006D while preserving the accepted T006B interaction and privacy contracts.  
**Recommended next skill:** svelte-5
