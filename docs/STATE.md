---
stage: Architecture Direction
depth: D4
recommended_next_skill: architecture-direction
discovery_ready: true
design_ready: true
milestone_ready: false
architecture_ready: false
tasks_ready: false
active_milestone: null
active_user_story: null
active_task: null
active_contexts:
  - campaign-record
  - campaign-knowledge
  - membership-and-access
  - session-processing
last_updated: 2026-07-28
---

# State

## Current Focus

M001 and M002 remain complete for their accepted local-only targets. No Task or formal Milestone is active.

The user accepted the product vision for M003 through M005 and explicitly deferred M006 campaign invitations and broader access evolution. [Product Direction](PRODUCT_DIRECTION.md) now records the three outcome horizons, Primary User Flows, Campaign Codex and character direction, session/audio/speaker trust direction, and campaign spell-policy direction.

Through M005, all invited table members share Codex curation and campaign spell-policy authority under the existing campaign membership model. M003–M005 do not introduce a special DM / curator role, DM-only entries, spoiler controls, or per-entry permissions.

The user accepted architecture Option A throughout the current sequence: [ADR-023](decisions/ADR-023-promote-campaign-knowledge-to-a-bounded-context.md) adds Campaign Knowledge, [ADR-024](decisions/ADR-024-capture-immutable-processing-context-per-run.md) captures one immutable context snapshot per Processing Run, [ADR-025](decisions/ADR-025-use-mistral-only-session-voice-reconciliation.md) keeps M003 audio AI Mistral-only with session voice reconciliation/playback/repair, [ADR-026](decisions/ADR-026-freeze-thin-historical-entity-references.md) freezes thin historical references, and [ADR-027](decisions/ADR-027-use-a-transactional-outbox-for-campaign-knowledge-collaboration.md) accepts synchronous validation plus durable asynchronous knowledge projection. Both blocking product/domain choices are resolved; focus moves to Spell Catalog architecture.

## Stable Facts

- M003 is the session-trust horizon: one continuous session experience, explicit speaker resolution, relevant table-visible continuity context, full authorized recording playback, and evidence timestamps that seek the same recording.
- M003 establishes a dedicated Campaign Codex foundation for manual typed entries, aliases, recognition hints, external references, `@` autocomplete, stable entity references, and derived processing vocabulary.
- All Campaign Codex knowledge is shared with invited members through M005 and may inform transcription and campaign-log generation. DM-only knowledge and spoiler visibility remain deferred with M006 access direction.
- M004 deepens the Codex with reviewed knowledge proposals, relationships, conflicts, backlinks, session appearances, evidence, and lightweight Player Character pages. Player Characters are referenced by character name; Table Participants remain supporting speaker/attendance identities without standalone Codex pages or general autocomplete presence.
- M005 provides an edition- and source-aware licensed spell catalog plus a campaign overlay. Spell origin (`licensed catalog` or `homebrew`) is separate from campaign policy (`allowed`, `restricted`, or `banned`).
- M006 campaign invitations, broader access evolution, and release posture have no accepted outcome and remain deferred.
- Campaign Knowledge owns the Campaign Codex lifecycle, stable entity identity, aliases, relationships, proposals, Table Participants, Player Characters, campaign spell policy, homebrew spell identity, and knowledge projections under [ADR-023](decisions/ADR-023-promote-campaign-knowledge-to-a-bounded-context.md).
- Campaign Record owns ADR-026's thin frozen Entity Reference Occurrences and ADR-027's Entity Reference Proposals, complete official/per-generated-slot source streams, stable source facets, integration checkpoints, and minimal outbox intents. Campaign Knowledge owns current resolution, Knowledge Proposals/facet mappings, appearances/backlinks, receipts, and shadows; fixed-basis reads reauthorize evidence, and retraction removes source content without undoing independently verified knowledge.
- Generated existing-entry mentions remain Campaign Record Entity Reference Proposals; evidence-backed generated aliases, relationships, and new entries become Campaign Knowledge Knowledge Proposals. Provider confidence only prioritizes review, and one invited member's explicit current-revision acceptance is sufficient through M005 without voting or a curator role.
- Campaign Record retains session/audio/transcript/evidence/publication ownership; Membership and Access retains campaign authorization; Session Processing captures one immutable, versioned Processing Context Snapshot per run without direct Campaign Knowledge or Campaign Record persistence access during execution.
- Technical retries reuse the same run snapshot, pinned audio, and pinned transcript continuation where applicable. `Regenerate With Latest Context` creates a new idempotent run, snapshot, and allowance decision; stale outcomes cannot silently overwrite newer human edits or official versions.
- Provider speaker labels are request-local. Session Processing reconciles them through deterministic overlap evidence and bounded temporary Voxtral Voice Reconciliation Reels, then emits provisional session-local Voice Groups with honest attention states under [ADR-025](decisions/ADR-025-use-mistral-only-session-voice-reconciliation.md). Detailed labels, evidence, and reel manifests remain sensitive session-derived material; no persistent voiceprints or cross-session acoustic identity are introduced.
- Base transcription reserves the configured maximum exposure of its complete provider-request plan before first dispatch. One Processing Attempt owns the reservation; Provider Requests are usage line items, and retries with new exposure receive new attempt reservations.
- Partial transcription repair reuses only exact-compatible terminal successful request results within the same unfinished run, preserves each result's original usage lineage, and reserves only the complete replacement-request exposure. Numbered plan generations and a run-scoped selection fence invalidate stale work immediately; durable operation-specific invocation intents protect crash recovery; a complete selected set rebuilds every aggregate; and Session Processing seals the lineage before outcome emission. Summary-only regeneration keeps its new Processing Generation Lineage separate from the older Input Transcript Lineage, and Provider Request Result reuse never crosses runs.
- Segment timestamps and diarization are required for the M003 transcription profile. Provider-incompatible optional controls are omitted with reduced-context provenance, and Session Processing maps derived timestamps to Campaign Record's Canonical Recording Clock through versioned Audio Timebase Mappings.
- Speaker review is session-level and attention-led. Review excerpts seek the authorized full recording by canonical timestamp; Campaign Record owns reviewed mappings, Speaker Resolution Revision concurrency, any private playback derivative and its drift-validated clock mapping, while Campaign Knowledge owns Table Participant identity.
- Product and visual direction: [PRODUCT_DIRECTION.md](PRODUCT_DIRECTION.md); [DESIGN.md](DESIGN.md).
- Technical direction: [ARCHITECTURE_DIRECTION.md](ARCHITECTURE_DIRECTION.md); [ADR-021](decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md); [ADR-022](decisions/ADR-022-adopt-paraglide-js-for-french-and-english-interface-localization.md); [ADR-023](decisions/ADR-023-promote-campaign-knowledge-to-a-bounded-context.md); [ADR-024](decisions/ADR-024-capture-immutable-processing-context-per-run.md); [ADR-025](decisions/ADR-025-use-mistral-only-session-voice-reconciliation.md); [ADR-026](decisions/ADR-026-freeze-thin-historical-entity-references.md); [ADR-027](decisions/ADR-027-use-a-transactional-outbox-for-campaign-knowledge-collaboration.md).
- Accepted plan and execution sequence: [M002](product/milestones/M002/M002.md); [M002 Tasks](work/M002/TASKS.md).
- Story design: [US-023](work/M002-US-023/DESIGN.md); [US-024](work/M002-US-024/DESIGN.md); [US-025](work/M002-US-025/DESIGN.md); [US-028](work/M002-US-028/DESIGN.md).
- M001 local MVP and product-surface evidence remain complete: [M001](product/milestones/M001/M001.md); [US-021 final readiness](work/M001-US-021/evidence/US021-T006-final-readiness.md); [US-022 final styling review](work/M001-US-022/evidence/US022-T016-ui-styling-foundation.md).
- The M001 claim remains local-only. It does not claim full-recording quality, cloud deployment, production backups/TLS/operations, or broad production readiness.
- M002 product policy is a rolling 30-day processed-audio allowance per authenticated user across campaigns, a separate deployment-wide monetary ceiling, and a separate request throttle. Accepted-upload count is historical only and must not decide processing access.
- Session Processing owns allowance usage, reservations, reconciliation, and the deployment ceiling. Campaign Record owns preflight composition, upload lifecycle, retained private audio, and multipart cleanup. Membership and Access owns durable global Operator Grants.
- A per-attempt operator override may bypass only the user's rolling allowance. It cannot bypass the hard deployment ceiling or grant campaign access.
- M002 uses Paraglide JS for complete app-owned French/English interface copy. French is the base/fallback locale; resolution is explicit cookie, supported browser preference, then base locale. Private URLs stay unprefixed, and interface locale never changes campaign-content language.
- M002's detailed implementation, validation, and product-surface evidence remain in [M002 Tasks](work/M002/TASKS.md), the [final M002 review](work/M002-US-027/evidence/US027-T003-final-M002-product-surface-and-release-review.md), and the [M002 retrospective](retrospectives/M002-retrospective.md). Default local/CI validation remains fake and no-cost; later paid execution requires new authorization and cap accounting.

## Recent Changes

- 2026-07-28: The user accepted proposal-only generated knowledge. Only adopted current-session evidence can create Entity Reference or Knowledge Proposal review work; confidence never verifies it, one invited member may accept at current revisions, and combined suggestions remain separate decisions.
- 2026-07-21: The user selected hybrid collaboration Option A after historical-reference Option A. Campaign Record freezes reviewed occurrences, atomically commits complete source revisions/checkpoints/outbox intents, and assigns generated-source facets; Campaign Knowledge applies idempotent projections/proposal sources. Reviews closed ordering, rebuild, deletion, read-basis, authorization, proposal-race, retention, and inert-content boundaries.
- 2026-07-21: The user selected transcription-repair Option A. A Repair Processing Attempt reuses eligible immutable successful request results within the same unfinished run, reserves only replacement exposure, fences predecessor work, selects one complete result set, and rebuilds all aggregate outcomes. Durable invocation intents, origin-based unknown/late accounting, bounded selection-lineage retention, seal-before-emission, dual summary provenance, and no cross-run request-result reuse close the reviewed concurrency, cost, privacy, and adoption races.
- 2026-07-20: The user selected speaker/audio Option A. M003 retains Mistral-only audio AI, reconciles request-local labels with overlap evidence and bounded temporary Voxtral reels, asks members only about uncertain session Voice Groups, and reuses one authorized Canonical Recording Clock for full-recording review and evidence. ADR-025 also fixes attempt-level cost reservation, provider-capability composition, retry invalidation, sensitive-artifact lifecycle, and playback-drift boundaries for later planning.
- 2026-07-20: The user selected processing-context Option A. One immutable, versioned snapshot now belongs to each Processing Run; technical retries reuse it, while deliberate regeneration captures current eligible context in a new run.
- 2026-07-20: The user selected architecture Option A. Campaign Knowledge is now a current bounded context in the modular monolith; a separate Rules / Spell Catalog context remains deferred pending later evidence.
- 2026-07-20: The user clarified that the DM must not be the only curator and asked not to add role clutter now. M003–M005 therefore retain the existing equal invited-member authority for Codex and spell policy; DM-only/spoiler permissions remain deferred to M006.
- 2026-07-20: The user accepted M003–M005 product direction and deferred M006. Product-direction review added Primary User Flows and corrected continuity provenance, immutable-history behavior, speaker-biometric ambiguity, M003/M004 scope, and spell origin/policy semantics.
- 2026-07-19: The [M002 retrospective](retrospectives/M002-retrospective.md) accepted safeguards for substitution fidelity, sanitized failure retention before cleanup, settled visual evidence, secret-safe configuration inspection, and concise handoff state. The dev-only credential risk is accepted without rotation.
- 2026-07-19: `US027-T003` passed the capped real-provider Better Auth browser flow and final M002 review. The Task evidence records conservative €0.06 authorization exposure, €0.02 observed successful usage, the diagnosed local media-duration seam, settled responsive screenshots, privacy, and full isolated cleanup.
- 2026-07-18: `US028-T006` closed US-028 with real Better Auth/PostgreSQL French/English SSR and browser proof. First-visit/fallback, twelve concurrent locale requests, explicit persistence, member domain invariance, operator safety, editor choices, and denied privacy pass. Fifteen US-028 plus reused owning-story artifacts pass final Editorial Ledger review; default E2E is read-only and passes 58 tests with six intentional gates. No paid provider ran.

## Validation Status

- Passed: independent architecture/reliability, security/privacy, and lifecycle reviews of ADR-027 and every propagated contract after all follow-ups; facet identity, checkpoint retention, shadow fencing, fixed-basis reads, confidential cursors, deletion, proposal races, inert content, and decision tracking have no remaining Critical, High, Medium, or Low findings.
- Passed: scoped Prettier, `git diff --check`, `npm run validate:cdlc`, direct local Markdown-link checks, stale ADR-027 pointer search, and the 120-line STATE limit; no implementation validation applies because this step changed architecture/domain/lifecycle documentation only.
- Passed: independent final architecture reviews of Option A and its propagated Session Processing, Campaign Record, and summary-lineage contracts found no Critical, High, Medium, or Low findings after all follow-ups.
- Passed: scoped Prettier, `git diff --check`, `npm run validate:cdlc`, and local Markdown-link existence checks for the accepted partial-repair direction; no implementation validation is applicable because this step changed architecture and lifecycle documentation only.
- Passed: independent architecture review of ADR-024 and affected canonical docs after all follow-ups; no blocking or material findings remain.
- Passed: Prettier, `git diff --check`, `npm run validate:cdlc`, and direct local-link existence checks after accepting ADR-024; no implementation validation is applicable.
- Passed: independent architecture review of ADR-023 and the affected canonical docs after follow-up corrections; no blocking or material findings remain.
- Passed: Prettier, `git diff --check`, `npm run validate:cdlc`, and direct local-link existence checks after accepting ADR-023; no implementation validation is applicable.
- Passed with one architecture follow-up: product-direction review found no product, privacy, authority, or ownership blocker in the reference-target and generated-proposal policies. `ARCHITECTURE_DIRECTION.md` and ADR-027 still label the now-resolved proposal threshold as open; `architecture-direction` owns that propagation before Milestone planning.
- Passed: M001/M002 implementation and product-surface validation remain recorded in the linked Milestone, work, evidence, and retrospective artifacts; no historical readiness claim is expanded by this product-direction update.

## Open Questions / Risks

- Blocking architecture question: licensed Spell Catalog source/edition, attribution, ingestion/versioning, runtime/fallback, and whether it remains a driven adapter or becomes a context.
- Mistral-only cross-request speaker reconciliation and the temporary-reel technique remain unproven on representative six-hour French DnD audio. Effective provider request limits and capability combinations, overlap/reel policy, quality thresholds, review-burden reduction, complete-plan reservation sizing, playback timebase drift across accepted formats, cost, retention, and cleanup require a capped real-provider benchmark before M003 quality can be claimed.
- M005 still needs a first supported rules-edition posture, default campaign spell-policy posture, licensed catalog sources, and clear bulk-policy precedence before Milestone planning.
- Exact allowance quantity, monetary ceiling, reservation tolerance, reconciliation timeout, and request-throttle thresholds remain validated operational configuration rather than hardcoded product rules.
- Existing provider history is incomplete: the local rehearsal conservatively preserves eight `missing_cost` ambiguities. Future repair must use reliable provenance and never estimate usage from upload count, file size, or duration.
- The bounded provider and browser pipelines pass. Voxtral omitted response correlation while returning complete usage; explicit absence plus internal attempt identity reconciled exactly once. Local Docker capacity remains finite, so future gates must retain image/resource cleanup and US-026 headroom stop conditions.
- The T003 gate uses host-verified duration through the accepted local fake media-validation seam. Production trusted-media probing and full-recording quality remain unproven and outside M002's claim.
- The aggregate component suite now passes; three unchanged non-failing Svelte `derived_inert` teardown warnings remain a Low test-infrastructure caveat outside locale behavior.
- The current dev-only Mistral credential rendered once in private local tool output, was not committed or externally messaged, and is explicitly accepted by the user without rotation. Future production credentials and secret-bearing configuration output remain outside that acceptance.

## Release-Readiness Gaps

- No M003, M004, or M005 release-readiness claim exists yet; these are accepted product horizons rather than formal Milestones/User Stories.
- ADR-023 is accepted direction only: the Campaign Knowledge module, independent persistence/contracts, legacy vocabulary migration, queued-input compatibility, and expanded import-boundary validation are not implemented and must be planned before M003 can claim the boundary is delivered.
- ADR-024 is accepted direction only: versioned run/snapshot identities, composition contracts, chronology selection, same-snapshot retry, explicit regeneration, separate processing-generation/input-transcript lineages, provider manifests, legacy input decoding, and guarded outcome adoption are not implemented.
- ADR-025's Mistral-only speaker/review and partial-repair direction is accepted but not implemented or proven. Numbered base request plans, durable invocation intents, immutable request results, replacement-only repair reservations, run-scoped selection fencing, aggregate rebuild, seal-before-emission, bounded lineage retention, request-local speaker modeling, overlap/reel reconciliation, capability-compatible request profiles, Audio Timebase Mappings, stable session-local Voice Groups, revision-guarded attention-led review, authorized drift-validated seekable playback, sensitive-artifact cleanup, and the representative six-hour quality gate all require later planning and evidence.
- ADR-026/ADR-027 are accepted direction only: thin frozen references, revision-aware authoring, source streams/facets/checkpoints/outbox, idempotent projections, fixed-basis reads, proposal split/review, reconciliation retention/fencing, deletion/privacy behavior, and legacy compatibility are not implemented.
- M006 campaign invitation, broader access, and release posture are explicitly deferred and must not be inferred from the M003–M005 direction.
- Full-recording quality remains unproven. The accepted provider gate proves bounded local processing only.
- Fast default E2E uses fake-local auth; the gated local real-provider path covers real Better Auth where required.
- Hetzner, Cloudflare, production backups, TLS, and production operations remain deferred and unassigned to any accepted M003–M005 horizon.
- Four moderate Drizzle Kit-chain audit findings remain accepted only for local MVP readiness and must be revisited before broader production sign-off.
- Developer-local provider credentials and private fixtures may exist. The current dev-credential risk is accepted; M002 standing authorization is closed, and any later paid call still requires new authorization and a cap.

## Next Action

1. Use `architecture-direction` to decide the licensed Spell Catalog boundary, sources/editions, attribution, ingestion/versioning, runtime, and fallback before formal M003–M005 Milestone planning.
