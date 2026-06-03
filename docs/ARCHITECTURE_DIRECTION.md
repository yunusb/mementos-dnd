# Architecture Direction

## Current Direction

M001 uses separate `Campaign Record`, `Membership and Access`, and `Session Processing` bounded contexts inside one deployable application. Campaign Record owns session memory and publication lifecycle. Membership and Access owns campaign membership and authorization decisions for campaign-scoped materials. Session Processing owns asynchronous jobs, provider orchestration, retries, progress, and failure state.

The accepted technical baseline is Cloudflare-first SvelteKit: SvelteKit full-stack TypeScript on Cloudflare Workers/Pages, Cloudflare R2 for private audio storage, Cloudflare Queues for processing orchestration, external managed Postgres, WorkOS AuthKit, and Mistral-only AI processing for M001 with Voxtral transcription and Mistral summary generation.

Each bounded-context module follows hexagonal architecture. Context cores expose a service API/use-case interface for driver adapters and define SPI interfaces for driven infrastructure adapters. `API` here means core service API, not HTTP API.

## Product / Domain Forces

- Raw audio, draft transcripts, draft campaign logs, and published session records are sensitive table materials.
- US-001 makes campaign membership the production prerequisite for all other M001 stories.
- US-002 needs real long-session upload support without turning M001 into a broad media-ingestion platform.
- Long audio processing has its own lifecycle around jobs, chunks, providers, retries, failures, and observability that campaign users should not need to understand directly.
- Sequential draft editing must prevent silent overwrites without introducing real-time collaboration, locks, branches, or merge workflows in M001.
- Future public links, guest access, private DM notes, roles, and billing could make access rules grow independently from session-record rules.
- The current product outcome still needs a fast MVP path without prematurely splitting every candidate context.

## Bounded Contexts and Ownership

| Context | Owns | Exposes | Depends on |
|---|---|---|---|
| Campaign Record | Campaigns, sessions, raw audio references, transcript drafts, campaign log drafts, publication lifecycle, published versions, vocabulary hints. | Commands and queries for session record workflows, guarded by membership access decisions. Processing requests and outcome handlers. | Membership and Access, Session Processing. |
| Membership and Access | Campaign membership, invited table member access policy, access decisions for campaign materials. | Authorization decisions for authenticated person + campaign + material/action; visible campaign/session filters. | External authentication subject identity. |
| Session Processing | Processing jobs, provider orchestration, normalization/chunking, retries, progress/failure state, processing telemetry. | Start processing, inspect status, retry failed step, and emit processing outcomes. | Campaign Record, Transcription System, Summary System. |

## Architectural Constraints

- Every command or query that exposes or changes campaign-scoped materials must first establish the authenticated person and ask Membership and Access for an allow/deny decision.
- For M001, `Campaign Record` and `Membership and Access` are implemented as separate modules in one deployable application, not as separate network services.
- Cross-context calls use explicit in-process interfaces. Do not bypass the Membership and Access public contract with ad hoc membership queries from Campaign Record code.
- Campaign Record must not duplicate role or permission rules beyond storing references needed for campaign/session ownership and auditability.
- Non-members must be denied through normal navigation, direct session links, and discovery/listing paths.
- Raw audio and generated artifacts must not be exposed through stable unauthenticated object URLs.
- M001 accepts one compressed audio file per session upload: `mp3`, `m4a/mp4 audio`, `webm`, or `ogg/opus`; `wav` and other large uncompressed exports are out of scope.
- M001 upload limits are 6 hours maximum duration and 1 GB maximum source file size.
- Long audio upload uses multipart/resumable direct upload practices to private object storage. A session enters `Uploaded` only after multipart completion, validation, and durable raw-audio retention.
- Session Processing owns asynchronous processing jobs, provider calls, normalization/chunking, retries, progress, and failure state.
- Campaign Record owns retained raw audio references and persists successful transcript/campaign-log outcomes as draft campaign materials.
- Processing outcomes must be idempotent so worker retries or duplicate provider callbacks cannot create duplicate drafts.
- Deleting an unpublished session during active processing immediately removes product-accessible campaign materials, abandons the processing job, stops local work, attempts provider cancellation only when supported, and ignores late provider callbacks idempotently.
- Campaign log draft saves use optimistic concurrency. A save must name the base draft revision it was edited from; if that base is not the latest saved draft revision, Campaign Record rejects the save as stale and preserves the latest saved draft unchanged.
- Stale save rejection must not discard the editor's unsaved text on the client. M001 does not auto-merge, lock editing, branch drafts, or provide compare/restore UX.
- Publishing creates an immutable published version that snapshots the latest saved campaign log draft revision and a stable supporting transcript snapshot/reference from publication time. Raw audio remains session-level retained material and is not part of the published version snapshot.
- M001 does not include public links, guest access, private DM notes, spoiler visibility, fine-grained roles, or invitation-management workflows unless later product planning adds them.
- M001 uses a Cloudflare-first deployment baseline, but domain and application modules should remain portable behind infrastructure adapters.
- M001 uses external managed Postgres rather than Cloudflare D1 or self-hosted Postgres.
- M001 uses WorkOS AuthKit for authenticated identity; Membership and Access owns campaign membership and authorization policy.
- M001 treats Mistral Voxtral Mini Transcribe as the transcription/diarization baseline candidate, not as an irreversible provider lock.
- M001 uses Mistral for structured campaign-log generation; the exact Mistral text model and schema remain to be decided.
- Google Speech-to-Text is not part of the M001 baseline.
- Non-admin users may create at most 3 accepted uploads per user per campaign before billing/admin controls exist. Admin users are exempt.
- Admin cost visibility is required for provider usage and estimated cost inspection without exposing private campaign content.
- Each context core must expose a service API/use-case interface and define outbound SPI interfaces.
- SvelteKit remote functions, queue consumers, cron handlers, and admin surfaces are driver adapters.
- SvelteKit remote functions live outside `$lib/server`; they may import server-only wiring as adapters.
- Drizzle/Postgres, WorkOS, R2, Cloudflare Queues, Mistral, clocks, IDs, and observability sinks are driven adapters.
- Domain/application code must not import SvelteKit, Cloudflare bindings, Drizzle query builders, provider SDKs, or concrete infrastructure adapters.
- Core API and SPI interfaces must use core-owned request/result types or domain types, not SvelteKit events, HTTP request/response objects, database rows, or provider payloads.
- M001 uses Drizzle-style TypeScript-native Postgres schema/migrations, local Postgres for development, and managed Postgres, preferably Neon, for preview/production.
- M001 uses automated import-boundary enforcement: ESLint `no-restricted-imports` for package-level core bans, dependency-cruiser for path/layer rules, and SvelteKit server-only module conventions for server-only infrastructure.

## Integration Direction

The logical dependency is `Campaign Record -> Membership and Access` for authorization. Campaign Record also calls Session Processing to start or retry processing for accepted raw audio. Session Processing calls Transcription System and Summary System providers and emits outcomes back to Campaign Record.

When an unpublished active-processing session is deleted, Campaign Record removes product-accessible materials and asks Session Processing to abandon the job. Session Processing stops local work, records the abandoned state, attempts provider cancellation only if the provider supports it, and treats late provider callbacks as no-ops.

The physical deployment shape for M001 is a modular monolith: separated bounded-context modules in one deployable application, using in-process calls rather than service-to-service networking.

The runtime baseline is Cloudflare-first SvelteKit. The app coordinates request/response workflows through SvelteKit server code, stores raw audio in R2, queues processing work through Cloudflare Queues, and persists application state in external managed Postgres.

For raw audio, Campaign Record coordinates private object storage through an infrastructure adapter. The application should create a bounded upload attempt, issue multipart upload instructions, complete/abort the upload, validate the stored object, and only then create or transition the session to `Uploaded`.

Session Processing should call transcription, diarization, and summary providers through explicit provider adapters. Provider callbacks, polling, retries, and duplicate responses must be idempotent.

For M001, the Transcription System and Summary System provider family is Mistral. If Voxtral's confirmed single-request limit is lower than the accepted 6-hour session limit, Session Processing owns chunking, sequencing, retrying, and reconstruction behind the provider adapter.

Hexagonal dependency direction is inward. Driver adapters call the context service API. Context application/domain policy calls SPIs. Driven adapters implement those SPIs. Cross-context collaboration uses explicit interfaces owned by the target context.

Default implementation layout separates framework-importable driver adapters from server-only wiring: core modules live under `$lib/modules/<module>/core`, remote functions under `$lib/modules/<module>/adapters/drivers/remote/*.remote.ts`, and concrete infrastructure plus composition roots under `$lib/server/modules/<module>/`.

Import-boundary checks must enforce that core depends only inward/on framework-free contracts, remote functions are driver adapters, concrete infrastructure stays under server-only wiring, and cross-context access goes through the target context's service API or explicit interface.

## Data and Consistency Direction

Membership and Access owns membership records and access-policy decisions. Campaign Record owns session materials and publication state. User-facing access checks require current membership information; default behavior is deny when membership cannot be proven. A shared database is acceptable for M001 only if table ownership remains explicit and cross-context writes go through the owning module.

Incomplete, abandoned, oversized, unsupported, or invalid multipart uploads must not create a usable session record. Raw audio retention starts only after an accepted multipart upload is complete, validated, and durably stored.

Session Processing owns processing job records, attempts, provider IDs, progress, and failure state. Campaign Record owns transcript drafts and campaign log drafts created from successful processing outcomes. A shared database is acceptable only if table ownership remains explicit and writes go through the owning module.

Deletion during active processing is eventually consistent across storage/provider boundaries, but strongly consistent for the product surface: after deletion completes, Campaign Record must not expose or recreate the deleted draft, raw audio, transcript, or campaign log.

Physical raw-audio object cleanup should be requested after product deletion and retried by infrastructure cleanup if needed, but it must not block removal from the product-accessible campaign workspace.

Campaign Record owns draft revision history. Saving a campaign log draft appends a new draft revision and advances the latest draft pointer in one atomic operation only when the submitted base revision matches the current latest draft revision. Publication snapshots the latest saved draft revision; stale editor saves after another save or publication must be rejected rather than mutating the published version or overwriting the latest draft.

Campaign Record owns published version history. A published version stores its version number, publication metadata, immutable campaign-log content, source campaign-log draft revision, and stable supporting transcript snapshot/reference. Later draft edits, transcript corrections, or speaker-label changes must not mutate older published versions.

## Operational Direction

Denied access to campaign materials should be observable enough to investigate security and routing mistakes without logging raw audio, transcript, or private campaign-log content.

Upload attempts should be observable by status and failure reason without logging sensitive audio content. Abandoned multipart uploads need cleanup/expiry behavior.

Processing jobs should be observable by job ID, session ID, step, attempt, provider correlation ID, duration, and failure reason without logging raw transcript, raw audio content, or private campaign-log content.

Active-processing deletion should be observable by session ID, processing job ID, deletion actor, abandoned state, local stop outcome, provider cancellation attempt/result, and ignored late callback count without logging private content.

Stale save conflicts should be observable by session ID, editor actor, submitted base draft revision, and latest draft revision without logging campaign-log content.

Publication should be observable by session ID, publishing actor, published version number, source campaign-log draft revision, and supporting transcript snapshot/reference ID without logging private content.

Provider usage should be observable by campaign/session/job, provider, minutes processed, model, request ID, retry count, and estimated cost without logging private content.

Admin cost visibility should expose enough usage metadata to inspect provider spend and guardrail usage without revealing raw transcript, raw audio, or campaign-log content.

## Related Decisions

- [ADR-001: Split Membership and Access From Campaign Record](decisions/ADR-001-split-membership-and-access-from-campaign-record.md)
- [ADR-002: Implement Contexts as Modules in One Deployable Application](decisions/ADR-002-implement-contexts-as-modules-in-one-deployable-application.md)
- [ADR-003: Constrain Long Session Audio Uploads](decisions/ADR-003-constrain-long-session-audio-uploads.md)
- [ADR-004: Split Session Processing From Campaign Record](decisions/ADR-004-split-session-processing-from-campaign-record.md)
- [ADR-005: Delete Unpublished Sessions During Active Processing](decisions/ADR-005-delete-unpublished-sessions-during-active-processing.md)
- [ADR-006: Use Optimistic Concurrency for Campaign Log Draft Saves](decisions/ADR-006-use-optimistic-concurrency-for-campaign-log-draft-saves.md)
- [ADR-007: Snapshot Campaign Log and Transcript on Publication](decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md)
- [ADR-008: Adopt Cloudflare-First SvelteKit Stack for M001](decisions/ADR-008-adopt-cloudflare-first-sveltekit-stack-for-m001.md)
- [ADR-009: Use Mistral Processing and MVP Cost Guardrails](decisions/ADR-009-use-mistral-processing-and-mvp-cost-guardrails.md)
- [ADR-010: Use Hexagonal Modules With Drizzle Postgres](decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md)
- [ADR-011: Enforce Hexagonal Import Boundaries](decisions/ADR-011-enforce-hexagonal-import-boundaries.md)

## Open Questions

- Blocking before task breakdown: decide the exact Voxtral chunking/reconstruction policy once provider limits are confirmed.
- Blocking before task breakdown: decide the Mistral summary-generation model and structured output contract.
- Blocking before task breakdown: define remaining testing/CI expectations and observability requirements for the accepted stack.
- Non-blocking: Should saved transcript corrections trigger or inform campaign-log regeneration in M001?
- Non-blocking: Should processing use latest vocabulary hints, a snapshot at processing start, or a snapshot at retry start?
