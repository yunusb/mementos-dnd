# M002 Retrospective

Date: 2026-07-19

## Retrospective Report

**Work reviewed:** M002 — transparent rolling processing allowances, retained-audio recovery, operator cost safety, migration/cleanup, bounded real-provider accounting, and complete French/English app-owned interface localization.

**Intended outcome:** Invited table members should continue processing legitimate recordings without a lifetime upload lockout, understand and recover around rolling capacity, and use the complete interface in French or English. Operators should control provider spend through redacted, durable authority without gaining campaign access. M002 should finish with one capped local Better Auth/private-storage/Postgres/worker/Voxtral/Mistral browser flow rather than fake-only release evidence.

**Actual outcome:** M002 reached that accepted local-only outcome. US-023 through US-028 are implemented; the normal member upload reached `ready_for_review` through real providers with exactly reconciled metadata, operator-only access stayed redacted, unauthorized campaign access stayed denied, and final desktop/mobile Editorial Ledger evidence passed. Default validation remains fake and no-cost. Full-recording quality, production media probing, cloud deployment, TLS, backups, dependency-audit remediation, and production operations remain explicitly deferred.

Sources:

- [Current lifecycle state](../STATE.md)
- [M002 Milestone](../product/milestones/M002/M002.md)
- [M002 Task ledger](../work/M002/TASKS.md)
- [US027-T003 primary-flow evidence](../work/M002-US-027/evidence/US027-T003-real-provider-primary-flow-evidence.md)
- [Final M002 product-surface and release review](../work/M002-US-027/evidence/US027-T003-final-M002-product-surface-and-release-review.md)
- [US026 disk-pressure incident retrospective](../work/M002-US-026/evidence/US026-T003-disk-pressure-retrospective.md)

## What Worked

- The accepted-upload quota was replaced at the correct domain boundary. Session Processing now owns a rolling 30-day allowance, reservations, reconciliation, and the deployment ceiling; request throttling remains distinct; accepted-upload history no longer decides access.
- Localization foundations preceded new M002 presentation copy. Paraglide request isolation, catalogs, copy guards, formatting, and the shared language control were established before allowance/operator surfaces, avoiding a second migration pass.
- The three-step US-027 sequence worked: adapter mapping, isolated worker proof, then the combined browser/auth/access flow. The final Task aggregated previously proven axes instead of becoming the first proof of every subsystem.
- Default-off paid gates, cumulative minor-unit caps, metadata-only evidence, and project-isolated cleanup contained cost and privacy risk. The successful T003 run observed €0.02 while preserving the more conservative €0.06 authorization accounting across attempts.
- Terminal primary-flow requirements caught defects that component, adapter, and seeded-state tests could not: the browser selected a file, stored exact bytes, queued work, reached review, persisted usage, and proved access denial.
- Final rendered review against `DESIGN.md` prevented a false UI fix. The dark-theme tokens were correct; the screenshot had captured a transition frame. Computed-style regression checks and paint settling fixed the evidence mechanism rather than distorting the design system.
- Atomic Design ownership, semantic Tailwind tokens, zero style/copy debt, bilingual catalogs, and durable responsive artifacts kept the large UI change reviewable.
- Failure-closed migration and disk-pressure handling protected the live local database and private storage. Cleanup was verified across containers, volumes, networks, images, and stale E2E resources.

## What Did Not Work

- The first paid browser attempt cleaned up before preserving sanitized failure facts. Its outcome could not be diagnosed and the full envelope had to remain conservatively counted.
- The combined browser path inherited the fake media-validator's two-hour default while the approved fixture was 120 seconds. Earlier provider and worker Tasks seeded or knew duration directly, so they did not expose this boundary mismatch.
- The first mobile dark screenshot was captured after the theme class changed but before foreground-color transitions settled, making correct controls appear blank or too muted.
- `docker compose config` implicitly loaded `.env` and rendered the dev Mistral credential in private tool output. It was not committed or externally messaged. The user explicitly accepts the current dev-only credential and declines rotation; this is not a production-credential precedent.
- M002's breadth produced substantial lifecycle chronology and repeated validation reporting. `docs/STATE.md` repeatedly approached its size limit even though durable evidence already existed elsewhere.
- Three non-failing Svelte `derived_inert` teardown warnings remain in the component suite. They did not affect assertions or rendered behavior, but they add noise that could hide a future warning.

## Root Causes And Lessons Learned

- **Substitution fidelity must be checked at the boundary where it matters.** Naming a fake/local seam is necessary but insufficient when a paid primary flow consumes a fact produced by that seam. A deterministic rehearsal must assert the exact stored media duration, bytes, policy decision, and provider cap before a paid call is enabled.
- **Diagnostics and cleanup are ordered responsibilities, not competing goals.** An isolated harness should first retain a fixed, metadata-only failure bundle, then unconditionally remove private/runtime resources. Cleanup must not erase the only safe explanation for cost-bearing failure.
- **DOM state is not always rendered evidence.** Theme, motion, font, and asynchronous layout captures should wait for the final visual contract—preferably stable computed tokens or disabled transitions—not merely a changed attribute.
- **Configuration inspection can be a secret-reading operation.** Vendor commands that merge environment files must be treated like credential-bearing output. Use a purpose-built sanitized projection or explicitly secret-free environment; never print the full merged configuration in evidence-oriented work.
- **Final browser aggregation remains essential even after strong constituent tests.** T001/T002 were correctly green, yet T003 still found composition defects. The final flow should stay small and bounded, but it cannot be replaced by adapter or seeded pipeline evidence.
- **State is a router, not a history log.** Milestone detail belongs in Task ledgers, evidence, reviews, and retrospectives. `STATE.md` should retain current decisions, open risks, and the next route only.
- **Design-system tests should protect roles, not screenshots alone.** The successful response to the dark capture was to test semantic foreground roles and settle rendering, not introduce one-off CSS.

## Follow-Up Actions

| Priority | Action                                                                                                                                                                                                                                          | Owner workflow                                  | Target                                     | Blocks                                       |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------ | -------------------------------------------- |
| P0       | Before any future paid browser gate, run a deterministic rehearsal through the same upload/media-validation boundary and assert stored duration, retained bytes, policy inputs, and provider-limit compatibility before enabling network calls. | `task-breakdown`, then `playwright-e2e`         | Future real-provider Task contract         | Any future paid browser gate                 |
| P0       | Preserve a bounded sanitized failure bundle before teardown, then perform unconditional project-scoped container/volume/network/image/private-copy cleanup.                                                                                     | `playwright-e2e`                                | Future real-provider harnesses             | Any future paid browser gate                 |
| P0       | Treat trusted production media probing as an explicit architecture/release gap; do not generalize M002's externally verified local fake-validation seam into a production claim.                                                                | `architecture-direction`                        | Future deployment/full-recording direction | Production or full-recording readiness claim |
| P1       | Add a secret-safe configuration-inspection path before the next deployment/provider Task. The accepted dev credential may remain, but full merged configuration output must not be used as evidence.                                            | `architecture-direction`, then `task-breakdown` | Runtime/operations validation              | Next deployment/provider Task                |
| P1       | Standardize screenshot readiness around settled theme/font/motion/layout state and computed semantic roles for final UI evidence.                                                                                                               | `playwright-e2e`                                | Browser evidence guidance                  | Next meaningful UI readiness claim           |
| P1       | Keep milestone chronology out of `STATE.md`; link this retrospective and durable evidence instead.                                                                                                                                              | `handoff-writer`                                | `docs/STATE.md`                            | Future handoff clarity                       |
| P2       | Remove or intentionally suppress the three understood component teardown warnings only after reproducing and owning their cause.                                                                                                                | `tdd` or component implementation               | Svelte component test harness              | No current work                              |

## Docs To Update

- Add this retrospective to `docs/STATE.md` and record the user's acceptance of the dev-only credential risk.
- Replace the credential-rotation next action with the next lifecycle route; retain the rule that future paid work requires new authorization and a cap.
- Do not rewrite the final T003 review: it correctly records the recommendation made before the user accepted the local-dev risk.

## Recommended Next Skill

`handoff-writer` should preserve the accepted retrospective outcomes and route the repository to `product-direction` for the next requested product outcome. No M003 outcome should be assumed from deferred technical gaps alone.
