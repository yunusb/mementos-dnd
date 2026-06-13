# Technical Direction Question Bank

Use this reference before declaring architecture ready for task breakdown. Ask only the questions needed for the current risk. Do not interrogate every section if the answer is already accepted, intentionally deferred, or not applicable.

Mark each material area as:

- `accepted`: decision is stable enough for task breakdown;
- `deferred`: intentionally postponed and safe to implement around;
- `blocking`: task breakdown would cause likely rework;
- `n/a`: not relevant to the current Milestone or decision.

## Contents

- Stack and Runtime
- Deployment and Cloud
- Cost
- Auth, Identity, and Access
- Persistence
- Object Storage and Files
- Queues, Workers, and Scheduling
- External Integrations
- Architecture Boundaries
- Security and Privacy
- Observability and Operations
- Testing and CI/CD
- Release and Migration Safety

## Stack and Runtime

- What app/runtime shape is accepted: monolith, modular monolith, services, serverless, edge, worker, desktop, mobile?
- What languages/frameworks are accepted?
- Are background jobs, cron jobs, long-running workers, or streaming needed?
- Are runtime limits known: CPU, memory, duration, request size, filesystem, network, sockets?
- What is the local development equivalent of the runtime?

## Deployment and Cloud

- Where does the app run: PaaS, cloud provider, serverless, VPS, Kubernetes, static host, hybrid?
- What environments exist: local, preview, staging, production?
- How are releases, rollbacks, migrations, secrets, and config handled?
- Is the deployment model cost-sensitive, ops-sensitive, compliance-sensitive, or latency-sensitive?
- What provider-specific coupling is accepted?

## Cost

- What fixed monthly baseline is acceptable before usage?
- What variable cost dominates: compute, storage, AI, bandwidth, database, queues, third-party APIs?
- What cost per unit matters: user, tenant, upload, request, minute, job, GB, token?
- What guardrails prevent runaway usage?
- Who needs cost visibility and at what granularity?

## Auth, Identity, and Access

- Who owns authentication versus authorization?
- Is the identity model user-only, organization/team, tenant, service account, or mixed?
- Are roles, permissions, invitations, public links, guest access, or admin paths in scope?
- Does future billing, enterprise SSO, SCIM, or audit affect the auth choice?
- What is the test/local auth strategy?

## Persistence

- What database engine is accepted?
- Who owns each table/collection/schema in a bounded-context sense?
- What are the transaction, consistency, concurrency, and idempotency requirements?
- What migration tool is accepted?
- What backup, restore, retention, and data export expectations exist?
- What is the local database strategy?

## Object Storage and Files

- Is object storage needed?
- Are uploads direct, multipart, resumable, proxied, or provider-managed?
- Are signed URLs, private buckets, lifecycle cleanup, retention, virus scanning, or content validation needed?
- What happens to incomplete, abandoned, invalid, deleted, or expired objects?
- What is the local object-storage equivalent?

## Queues, Workers, and Scheduling

- What work must be asynchronous?
- What queue or worker system is accepted?
- What retry, backoff, timeout, dead-letter, idempotency, and cancellation semantics are needed?
- How are scheduled cleanup or reconciliation jobs triggered?
- How can operators inspect failed or stuck jobs?

## External Integrations

- Which providers are in scope?
- What provider data retention, security, rate limit, timeout, and callback behavior matters?
- What fake adapters are required for tests?
- What fallback or migration path exists if the provider fails validation?
- What contract maps provider payloads into domain-owned types?

## Architecture Boundaries

- What are the accepted bounded contexts/modules?
- What owns domain rules, data, lifecycle state, public commands/queries, and events?
- Are service API and SPI boundaries needed?
- Are import-boundary or dependency-direction checks required?
- What framework, transport, persistence, or provider types must not leak into core policy?

## Security and Privacy

- What sensitive data exists?
- What must never be logged, exposed, cached, indexed, or sent to a provider?
- What audit events are required?
- What tenant isolation, authorization, encryption, secret handling, or retention rules apply?
- What threat model or security review is needed before implementation?

## Observability and Operations

- What logs, metrics, traces, audit records, job states, and provider correlation IDs are required?
- What redaction rules apply?
- What failure states should be inspectable without private content?
- What admin/operator views are required?
- What alerts or health checks are needed for M001?

## Testing and CI/CD

- What tests are required: domain/unit, application, adapter, integration, contract, E2E, migration?
- What fake providers or local emulators are needed?
- Which checks block merge: typecheck, lint, boundary checks, tests, build, migrations?
- Are real-provider tests disabled by default and gated by env flags/cost caps?
- What validation evidence is required before claiming completion?

## Release and Migration Safety

- Can deployments be rolled back independently from migrations?
- Are backward-compatible migrations required?
- Is data backfill or repair needed?
- What recovery plan exists for failed jobs, failed migrations, bad provider output, or partial uploads?
