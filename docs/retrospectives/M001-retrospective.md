# M001 Interim Retrospective

Date: 2026-06-20

## Work Reviewed

M001: turn a long DnD session recording into a shared, reviewed, versioned campaign record for invited table members.

Sources:

- [STATE.md](../STATE.md)
- [M001 milestone](../product/milestones/M001/M001.md)
- [US-020 release-readiness story](../product/milestones/M001/user-stories/US-020-prove-local-real-provider-session-processing.md)
- [US-020 tasks and evidence](../work/M001-US-020/TASKS.md)

## Intended Outcome

M001 should let invited table members upload long session audio, produce draft transcript and campaign-log materials, review and correct them, publish official session record versions, and prove the MVP path with real providers before release-readiness is claimed.

## Actual Outcome

M001 is implemented through US-020 but remains open after the 2026-06-20 correction that the original M001 MVP promise should not be moved to M002. The accepted US-020 release-readiness claim is bounded to local Docker/OCI real-provider readiness using a 30-second representative fixture. Local MVP product readiness, durable product-surface evidence, longer-fixture quality confidence, Hetzner, Cloudflare, production operations, full-recording quality, and broader beta/production readiness remain unclaimed.

## What Worked

- The bounded-context split held: `Campaign Record`, `Membership and Access`, and `Session Processing` stayed separable enough to support access control, processing, draft materials, publication, correction, deletion, and release evidence.
- Hexagonal boundaries and default fake/local adapters made most User Stories independently testable without paid providers.
- The final US-020 split into narrower Technical Story / Enabler tasks made the release path clearer: local runtime, real-provider material production, and Better Auth member-gated reads were proven separately.
- `npm run validate:mvp` now runs the default validation, browser validation, and gated real-provider E2E for end-of-story MVP evidence.
- The CDLC was hardened after the failure mode became visible: no unowned validation substitutions, Technical Stories / Enablers as-you-go, durable UI evidence expectations, compact `STATE.md`, and removal of legacy lifecycle pointer docs.

## What Did Not Work

- Earlier story validation with fake/seeded data was too easy to read as milestone readiness. The real provider path was not owned early enough by nearby Technical Stories / Enablers.
- UI quality did not improve reliably just because `DESIGN.md` existed. Several product-surface checks used temporary screenshots or no-overflow evidence instead of durable reviewable artifacts.
- `docs/STATE.md` accumulated implementation chronology and made current risks harder to see.
- `validate:cdlc` previously sounded stronger than it was when no active work doc was selected.
- The milestone reached local bounded-fixture readiness, not full MVP product readiness, full-recording quality, or deployment readiness. M001 therefore remains open through US-021.

## Root Causes

- The lifecycle did not originally force every fake/mock/local-only validation substitute to name its real product path and owner.
- INVEST-style story independence was treated as a validation convenience without a strong parallel release-evidence ledger.
- Product-surface acceptance lacked a durable artifact convention, so visual evidence could disappear after review.
- Current-state documentation was allowed to grow into a log instead of staying a routing artifact.
- Mechanical validators enforced some structure but did not fully communicate what they checked.

## Lessons Learned

- Story evidence and release evidence must stay separate, both in planning language and in validators.
- Technical Stories / Enablers should be planned near the product behavior they de-risk, not collected into one late milestone integration task.
- UI-facing work needs durable rendered evidence under `docs/work/<story>/evidence/`; text assertions and temporary screenshots are not enough.
- `docs/STATE.md` should stay short enough to read before work begins. Durable detail belongs in milestone, work, decision, architecture, or retrospective docs.
- Validators must be honest in their output. Passing a structure check must not sound like passing release evidence.

## Follow-Up Actions

| Priority | Action | Owner Workflow | Blocks |
|---|---|---|---|
| P0 | Keep M001 open and add the local MVP product-readiness story/enabler instead of moving that work to M002. | `milestone-planner` | M001 completion |
| P0 | Keep cloud deployment planning deferred until M003 or later; do not turn M001 completion into a Hetzner/Cloudflare/TLS/backups milestone. | `architecture-direction`, then future `milestone-planner` | Any cloud deployment or production-readiness task breakdown |
| P0 | Define the full-recording or long-fixture quality gate before broader M001 MVP claims, including fixture approval, cost cap, benchmark criteria, redaction, and provider-failure handling. | `task-breakdown` | M001 local MVP completion |
| P1 | Create a durable M001 product-surface evidence baseline with sanitized or redacted desktop/mobile artifacts if M001 UI readiness will be reused as a release claim. | `product-direction`, `review`, then `task-breakdown` if implementation changes are needed | Product-surface readiness claim beyond existing historical evidence |
| P1 | Apply the new Validation Substitution Ledger and Technical Story / Enabler pattern to the next milestone from the start. | `milestone-planner` | Next milestone acceptance |
| P1 | Keep `validate:cdlc` cheap but consider a current-contract mode when new work docs need completed-task validation beyond the active story. | `task-breakdown` or implementation | Stronger lifecycle automation |
| P2 | Revisit non-blocking product questions: published-record deletion controls, public sharing, private DM notes, finer permissions, transcript correction regeneration, and vocabulary snapshot timing. | `product-direction` | Future product milestone planning |

## Recommended Next Skill

`workflow-router`

Continue from `docs/STATE.md`. At the time of the latest update, `US021-T001` through `US021-T003` are complete; the next active Task is `US021-T004A` to close the empty-local-stack campaign/session start-flow gap before `US021-T004`.
