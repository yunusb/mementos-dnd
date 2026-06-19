# Release Evidence Contract

Use this reference when a Milestone, User Story, Task, review, or handoff touches provider, auth, queue, storage, deployment, worker runtime, cost, privacy, or other operational release-readiness evidence.

## Core Definitions

- `Story Evidence`: evidence that a User Story's observable behavior works for its actor. Seeded data, fake/local adapters, mocked providers, and in-process tests can be valid story evidence.
- `Release Evidence`: evidence that the accepted release path works in the target environment with the required real provider, integration, runtime, storage, auth, queue, deployment, or operational behavior.
- `Real-path Evidence`: the exact executable path that was or will be proven, including target environment, provider/integration, runtime, storage, auth, queue, access path, and validation command or manual gate.
- `Release-readiness Gap`: a promised Milestone capability or accepted architecture constraint that is still fake/local/seeded/mocked only, blocked, unvalidated, or intentionally deferred.

## Evidence Status Values

Use one of these values when planning or recording a Task:

- `Story-proven`: closes User Story behavior only.
- `Release-advanced`: proves a lower-level release foundation but not the full accepted path.
- `Release-proven`: proves the exact accepted release path for this Task's scope.
- `Release-deferred`: intentionally leaves release evidence to a named later gate.
- `Not applicable`: the Task has no release-readiness relevance.

## Required Task Fields

Every active or newly planned Task should state:

- `Implementation Status`: `Planned`, `Active`, `Blocked`, `Done`, or `Deferred`.
- `Evidence Status`: one value from the list above.
- `Story Evidence`: what acceptance behavior this Task proves, or `Not applicable`.
- `Release Evidence`: what real path this Task proves, advances, defers, or does not touch.
- `Remaining Release Gap`: `None`, or the exact named gap and later Task/gate.
- `Release-risk Review`: required when a release-relevant Task touches more than three major release axes.

Major release axes include provider, auth, durable database/persistence, queue, worker runtime, object/private storage, browser/API access-control path, deployment/container runtime, cost/usage records, observability/audit, migration/backups, and privacy/redaction.

## Planning Rules

1. Fake/local/seeded/mocked evidence may prove story behavior, contracts, policies, and lower-level foundations. It does not prove release readiness unless the Task explicitly scopes release evidence to that layer.
2. A Task that says `Proves real path` or `Release-proven` must name the exact executable path. Generic `end-to-end`, `real provider`, or `local runtime` wording is not enough.
3. If one Task touches more than three major release axes, split it or route to `review` with an explicit exception. Do not hide provider, auth, queue, storage, runtime, and access proof inside one late mega-task.
4. Final acceptance or evidence Tasks summarize evidence that earlier Tasks produced. They must not be the first proof of provider, auth, queue, storage, runtime, deployment, or security-sensitive access behavior.
5. If the release target is local-only, name cloud targets as deferred and do not imply Hetzner, Cloudflare, production backup, TLS, or production operations readiness.
6. For private or paid-provider validation, evidence must be opt-in, cost-capped, redacted, and content-safe.

## Role Responsibilities

- `milestone-planner`: records a release-readiness story or named later gate when success signals need a real path.
- `architecture-direction`: classifies release-critical technical paths as implemented, task-ready, needs decision, deferred, or not applicable.
- `task-breakdown`: owns applying this contract to Task shape, sequencing, fields, and granularity.
- `review`: audits plans, implementation, and validation against this contract.
- `handoff-writer`: preserves remaining release gaps and next gates in canonical state.
- `validate:cdlc`: checks required fields and common drift patterns mechanically.
