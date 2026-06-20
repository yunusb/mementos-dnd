# Release Evidence Contract

Use this reference when a Milestone, User Story, Task, review, or handoff touches provider, auth, queue, storage, deployment, worker runtime, cost, privacy, or other operational release-readiness evidence.

## Core Definitions

- `Story Evidence`: evidence that a User Story's observable behavior works for its actor. Seeded data, fake/local adapters, mocked providers, and in-process tests can be valid story evidence.
- `Release Evidence`: evidence that the accepted release path works in the target environment with the required real provider, integration, runtime, storage, auth, queue, deployment, or operational behavior.
- `Real-path Evidence`: the exact executable path that was or will be proven, including target environment, provider/integration, runtime, storage, auth, queue, access path, and validation command or manual gate.
- `Release-readiness Gap`: a promised Milestone capability or accepted architecture constraint that is still fake/local/seeded/mocked only, blocked, unvalidated, or intentionally deferred.
- `Validation Substitution`: seeded data, fake/local adapters, mocked providers, local-only runtime, sanitized UI data, or manual setup used in place of the real product path for story independence or safe validation.
- `Primary User Flow`: the actor's main workflow for a story or release claim, from start state through user actions to the promised terminal product state. Milestone/readiness docs may call this `Primary Product Flow`; treat that as an alias, not a separate concept.
- `Terminal Flow Evidence`: evidence that the primary flow reached its promised terminal UI/API state and produced the relevant durable side effects, such as stored bytes, persisted records, queued work, generated materials, publication snapshots, or denied access.
- `Technical Story / Enabler`: outcome/evidence-oriented work that proves architecture, integration, runtime, compliance, or product-surface capability needed by product User Stories. It is planned near the product story it enables and is not a technical Task list.
- `Product Surface Evidence`: durable screenshots or equivalent rendered-screen artifacts proving meaningful UI surfaces against product/design direction, stored under the relevant `docs/work/<story>/evidence/` folder and sanitized or redacted when private material is involved. It supports, but does not replace, the final review verdict.

## Evidence Status Values

Use one of these values when planning or recording a Task:

- `Story-proven`: closes User Story behavior only.
- `Release-advanced`: proves a lower-level release foundation but not the full accepted path.
- `Release-proven`: proves the exact accepted release path for this Task's scope.
- `Release-deferred`: intentionally leaves release evidence to a named later gate.
- `Not applicable`: the Task has no release-readiness relevance.

## Required Task Fields

Every active or newly planned Task should state:

- `Implementation Status`: `Planned`, `Active`, `Blocked`, `Done`/`Complete`, or `Deferred`.
- `Evidence Status`: one value from the list above.
- `Primary User Flow`: actor, start state, user action sequence, terminal product state, and durable side effects, or `Not applicable` with reason.
- `Story Evidence`: what acceptance behavior this Task proves, or `Not applicable`.
- `Release Evidence`: what real path this Task proves, advances, defers, or does not touch.
- `Remaining Release Gap`: `None`, or the exact named gap and later Task/gate.
- `Release-risk Review`: required when a release-relevant Task touches more than three major release axes.

When a Task uses a validation substitution, it must also state:

- `Substitution Used`: the fake/seeded/mock/local-only/sanitized stand-in.
- `Real-path Owner`: the same Task, another nearby Task or Technical Story / Enabler, or an explicit deferred gate.

Major release axes include provider, auth, durable database/persistence, queue, worker runtime, object/private storage, browser/API access-control path, deployment/container runtime, cost/usage records, observability/audit, migration/backups, and privacy/redaction.

## Planning Rules

1. Fake/local/seeded/mocked evidence may prove story behavior, contracts, policies, and lower-level foundations. It does not prove release readiness unless the Task explicitly scopes release evidence to that layer.
2. No validation substitution may be unowned. Name the real product path and the owner that proves or defers it.
3. Pull real-path proof forward. Prefer same-story real-path Tasks or nearby Technical Stories / Enablers over a late milestone-wide integration bucket.
4. A Task that says `Proves real path` or `Release-proven` must name the exact executable path. Generic `end-to-end`, `real provider`, or `local runtime` wording is not enough.
5. Product-surface evidence, adapter tests, screenshots, and route reachability support primary-flow evidence but cannot replace terminal flow evidence. A flow that stops at "handoff" or "screen reached" is incomplete unless that is the promised terminal product behavior.
6. If one Task touches more than three major release axes, split it or route to `review` with an explicit exception. Do not hide provider, auth, queue, storage, runtime, and access proof inside one late mega-task.
7. Final acceptance or evidence Tasks summarize evidence that earlier Tasks produced. They must not be the first proof of provider, auth, queue, storage, runtime, deployment, terminal primary-flow behavior, product-surface quality, or security-sensitive access behavior.
8. If the release target is local-only, name cloud targets as deferred and do not imply Hetzner, Cloudflare, production backup, TLS, or production operations readiness.
9. For private or paid-provider validation, evidence must be opt-in, cost-capped, redacted, and content-safe.
10. For meaningful UI work, product-surface evidence must include durable desktop/mobile screenshots or equivalent rendered-screen artifacts mapped to product/design direction. Store them under `docs/work/<story>/evidence/`. Use sanitized fixtures or redaction; do not substitute text assertions, no-overflow checks, or temporary screenshots for visual acceptance.
11. UI-facing final acceptance, milestone, MVP, or release-readiness Tasks must include a product-surface review verdict against `docs/DESIGN.md`, the relevant story design, and durable rendered evidence. Unresolved Critical or High findings block the readiness claim.

## Role Responsibilities

- `milestone-planner`: records same-story ownership, nearby Technical Stories / Enablers, or named later gates when success signals need a real path.
- `architecture-direction`: classifies release-critical technical paths as implemented, task-ready, needs decision, deferred, or not applicable.
- `task-breakdown`: owns applying this contract to Task shape, sequencing, fields, granularity, substitution ownership, and product-surface evidence.
- `review`: audits plans, implementation, validation, substitution ownership, and product-surface evidence against this contract.
- `handoff-writer`: preserves remaining release gaps and next gates in canonical state.
- `validate:cdlc`: checks required fields and common drift patterns mechanically.
