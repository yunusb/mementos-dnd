# US-020 - Prove Local Real-Provider Session Processing

## Status

implemented

## Story Type

Technical Story / Enabler (release-readiness)

## Story

For `Invited Table Member` release readiness, an accepted long session recording should produce reviewable materials through the real local provider path, so that M001 release readiness is based on actual transcription and campaign-log generation instead of fake processors.

## Acceptance Criteria

- Given an invited table member has an accepted M001 recording in the local Docker/OCI real-provider environment, when processing is started, then the app and Session Processing worker move the session through processing without relying on fake transcription or fake campaign-log generation.
- Given the recording must be split for provider limits, when the worker processes the recording, then `ffmpeg` chunking or remuxing and transcript reconstruction produce globally ordered transcript segments with deterministic non-overlap behavior.
- Given real provider processing succeeds, when an invited table member opens the session, then the draft transcript and structured `campaign_log.v1` campaign log are available as reviewable draft materials through the existing member-gated campaign workspace.
- Given campaign-log generation succeeds, when the generated draft is inspected, then it contains the accepted MVP sections from [M001](../M001.md): recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- Given real-provider mode is enabled, when Better Auth and Mistral connector gates are inspected, then real connector execution is explicit, secrets are not committed, Mistral cost caps are enforced, and default local/CI validation still runs without paid providers or external secrets.
- Given processing completes, retries, or fails, when operational records are inspected, then they include provider, model, processed audio minutes, token counts where available, estimated cost, retry count, status, failure class, provider correlation ID, and timestamps without raw audio, transcript content, prompts, provider responses, campaign-log content, private URLs, or secrets.
- Given a non-member or unauthenticated caller attempts to access materials produced by the real-provider run, when they use normal navigation, direct links, or listing paths, then raw audio, transcript, campaign log, and processing details remain denied or absent.
- Given the local real-provider path is accepted, when M001 release-readiness evidence is recorded, then it clearly states the validated local container target and does not claim Hetzner or Cloudflare deployment readiness.

## Rules / Edge Cases

- US-020 is a release-readiness story, not a new member-facing workflow.
- Fake processors, seeded drafts, mocked provider payloads, or no-real-provider scans remain required for default validation but do not satisfy this story's release-readiness evidence.
- The local real-provider path follows ADR-018 and ADR-019: app container, Session Processing worker container with `ffmpeg`, Postgres-backed durable queue, private storage adapter, Better Auth connector where applicable, Mistral connector, explicit gates, and cost caps where paid providers are involved.
- Redis is not part of the baseline unless a later architecture decision justifies it.
- Google Speech-to-Text is not part of the M001 baseline.
- If provider quality or limits fail the accepted benchmark threshold, M001 release readiness remains blocked and the fallback or deferral must be recorded before task completion.

## Dependencies

- US-001 provides campaign membership and access control for campaign-scoped materials.
- US-002 provides accepted long-session upload and retained raw-audio references.
- US-003 and US-004 provide campaign vocabulary hints and processing context.
- US-005 through US-008 provide processing status, transcript/campaign-log draft outcomes, and retry behavior.
- US-013 through US-015 provide saved draft and publication behavior if the real-generated campaign log is taken through final M001 acceptance.
- ADR-018 defines the local container real-provider target and cloud-target deferrals.
- ADR-019 replaces WorkOS/AuthKit with Better Auth for authenticated identity.
- Candidate user-provided real-session fixture: a private Google Drive recording link supplied for explicit US-020 gated validation. Treat it as sensitive campaign material; do not record the stable private URL, download, transcribe, summarize, commit, or log its contents outside explicit US-020 gated validation.
- For validation setup, seeded campaign membership and representative audio fixtures are acceptable. Fake transcription, fake campaign-log generation, fake queue execution, and fake connector calls are not acceptable as US-020 acceptance evidence.

## Non-goals

- Production deployment to Hetzner.
- Production deployment to Cloudflare.
- Choosing between Hetzner and Cloudflare as the final cloud target.
- Adding Redis.
- Adding Google Speech-to-Text.
- New member-facing processing controls beyond existing upload, status, retry, review, and publication flows.
- Billing, payment, or account-level plan management.

## Open Questions / Follow-up Risks

- Resolved for accepted US-020 validation: access, consent/authority, private handling, local fixture path, Mistral provider gates, and cost caps were confirmed for the bounded local real-provider fixture used by `US020-T011`.
- Follow-up risk: full-recording quality remains unproven. The accepted US-020 evidence proves the local Docker/OCI bounded-fixture real-provider path, not the entire private recording or every long-session provider-output shape.
- Non-blocking for story planning: Should processing use latest vocabulary hints, a snapshot at processing start, or a snapshot at retry start?
- Non-blocking for story planning: Should Hetzner or Cloudflare be selected first after local real-provider evidence exists?

## Design Status

- Not UI-facing as a new product surface. Existing upload, processing status, draft transcript, draft campaign-log, retry, review, and publication surfaces are reused. If task breakdown introduces a new admin or operator surface, create or explicitly defer story-level design before frontend implementation.

## Task Breakdown Status

- Drafted on 2026-06-17 in [US-020 Tasks](../../../../work/M001-US-020/TASKS.md).
- Reviewed on 2026-06-17 with verdict pass.
- `US020-T001` completed and reviewed on 2026-06-17 with fixture, benchmark, privacy, provider-gate, and cost-cap contract evidence.
- `US020-T002` completed and reviewed on 2026-06-17 with fail-closed runtime target configuration evidence.
- `US020-T003` completed and reviewed on 2026-06-17 with local Docker/OCI app, worker, Postgres, private storage, and `ffmpeg` smoke evidence.
- `US020-T004` completed and reviewed on 2026-06-17 with Postgres-backed queue contracts, Drizzle/PGlite persistence, queue start port, worker orchestration, retry/idempotency/stale-claim validation, and an explicit follow-up risk that the standalone worker container still idles until later real-provider/runtime wiring.
- `US020-T005` completed and reviewed on 2026-06-18 with provider-limit-aware `ffmpeg` chunking/remuxing, deterministic transcript reconstruction, chunk attempt metadata, and generated safe-fixture validation.
- `US020-T006` completed and reviewed on 2026-06-18 with the real Mistral/Voxtral transcription adapter, cost-capped provider metadata persistence, generated-speech live benchmark, and bounded real Drive excerpt smoke evidence.
- `US020-T007` completed and reviewed on 2026-06-18 with the real Mistral Small 4 structured campaign-log adapter, token usage/cost attempt persistence, default fake/local regression, and bounded real Drive transcript summary smoke evidence.
- `US020-T008` completed and reviewed on 2026-06-18 with server-only Better Auth Drizzle schema/migration, real session-to-`personId` caller mapping, fake/local auth preservation, and fail-closed denial validation.
- `US020-T009` completed and reviewed on 2026-06-19 with local app/worker/Postgres/private-storage container runtime proof, Postgres queue polling, material-storage writes, and no paid-provider execution.
- `US020-T009A` completed and reviewed on 2026-06-19 with bounded local-container real-provider material production: `ffmpeg`, Voxtral, Mistral Small 4, Campaign Record draft material storage, and redacted cost/usage metadata against the approved excerpt.
- `US020-T009B` completed and reviewed on 2026-06-19 with Better Auth local container member-gated route/browser reads against real-provider-produced materials, non-member and unauthenticated direct/listing concealment, redaction scan, and full default validation.
- `US020-T010` completed and reviewed on 2026-06-19 with npm audit remediation from 11 findings to 4 moderate residual Drizzle Kit-chain findings, safe SvelteKit/cookie and `tsx`/esbuild lockfile changes, default/browser/container validation, and a residual-risk record for `US020-T011`.
- `US020-T011` completed and reviewed on 2026-06-19 with AC1-AC8 evidence mapping, default fake/local MVP E2E coverage, gated real-provider MVP E2E coverage through `npm run validate:mvp`, accepted residual Drizzle Kit-chain audit risk for local MVP release-readiness, redaction/runtime cleanup evidence, and explicit Hetzner/Cloudflare deferrals.
- Route next through `workflow-router` to choose the next lifecycle step.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
- Architecture: [Architecture Direction](../../../../ARCHITECTURE_DIRECTION.md)
- ADR: [ADR-018 - Adopt Container-First Local Real-Provider Path](../../../../decisions/ADR-018-adopt-container-first-local-real-provider-path.md)
- ADR: [ADR-019 - Adopt Better Auth for M001 Identity](../../../../decisions/ADR-019-adopt-better-auth-for-m001-identity.md)
