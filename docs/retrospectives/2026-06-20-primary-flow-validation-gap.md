# Primary Flow Validation Gap Retrospective

Date: 2026-06-20

## Work Reviewed

M001 / US-021 local MVP readiness work after live testing showed the main campaign-record workflow could create a campaign/session but the browser-selected audio upload did not actually progress when Start upload was clicked.

Sources:

- [STATE.md](../STATE.md)
- [M001-US-021 Tasks](../work/M001-US-021/TASKS.md)
- [Release Evidence Contract](../../.agents/skills/task-breakdown/references/release-evidence-contract.md)

## Intended Outcome

The CDLC should make the main actor flow visible and validated before M001 readiness is claimed: authenticated member creates or selects a campaign, creates a session, uploads audio, upload bytes are stored privately, processing starts, generated or failed material state is visible, and access is denied to non-members.

## Actual Outcome

The lifecycle required story evidence, release evidence, substitution ownership, and product-surface screenshots, but it did not require a named terminal primary flow. Evidence proved pieces separately: campaign/session creation, upload surface reachability, storage adapter behavior, and rendered screenshots. The missing browser-file-to-upload-completion step survived until manual live testing.

## Root Cause

The CDLC optimized for evidence fragments instead of terminal flow evidence. It allowed "reached upload handoff" and lower-level storage tests to look close enough to "upload works" even though no Playwright or live-smoke gate followed the selected file through completion and checked durable side effects.

## What Worked

- Decomposed tests made the later upload fix focused and low-risk.
- Release evidence and substitution ownership exposed which paths were fake/local or real-provider gated.
- Live testing with the running dev stack caught the real user-visible failure before M001 was declared complete.

## What Failed

- Task breakdown did not require a `Primary User Flow` field.
- Product-surface evidence was allowed to stand near functional evidence without proving terminal behavior.
- Review gates checked screenshots, validation commands, substitutions, and release axes, but not whether the actor flow reached its promised outcome.
- `validate:cdlc` mechanically checked existing fields but could not fail a task that stopped at a handoff screen.

## Process Changes Accepted

- Add `Primary User Flow` to release/UI-relevant task contracts.
- Require terminal flow evidence: actor actions, terminal state, and durable side effects.
- Treat screenshots, handoff screens, component tests, adapter tests, and seeded state as supporting evidence only.
- Update Playwright guidance so feature-flow specs assert terminal states and side effects, not just route reachability.
- Extend `validate:cdlc` to fail active/planned work that omits the primary flow or describes only a surface/handoff without terminal evidence.

## Follow-Up Actions

| Priority | Action                                                                                                                                                                                                     | Owner Workflow          | Blocks              |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------- |
| P0       | Re-run the US-021 primary local MVP flow evidence after the upload fix and record terminal state plus side effects.                                                                                        | implementation / review | M001 completion     |
| P0       | Keep US021-T006 from marking M001 complete unless campaign creation, session creation, accepted upload, storage/queue side effects, material state, and access denial are evidenced or explicitly blocked. | review / handoff-writer | M001 readiness      |
| P1       | Use feature-flow Playwright naming and assertions for future main workflows rather than User Story-numbered smoke tests.                                                                                   | playwright-e2e          | Future UI readiness |

## Recommended Next Skill

`review`
