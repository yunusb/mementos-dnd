# ADR-016: Use Mistral Small 4 for Campaign Log Generation

**Status:** accepted
**Date:** 2026-06-04
**Related Milestone/User Stories:** M001, US-004, US-007, US-012, US-015
**Affected Contexts:** Session Processing, Campaign Record

**Extended by:** [ADR-024: Capture Immutable Processing Context Per Run](ADR-024-capture-immutable-processing-context-per-run.md). A bounded provider-output repair is a technical retry inside the same Processing Run; `Regenerate With Latest Context` is reserved for the distinct user-intended new-run behavior. [ADR-025: Use Mistral-Only Session Voice Reconciliation](ADR-025-use-mistral-only-session-voice-reconciliation.md) requires summary requests and outcomes to carry the sealed transcript/Voice Group lineage. [ADR-026: Freeze Thin Historical Entity References](ADR-026-freeze-thin-historical-entity-references.md) keeps any provider-suggested entity identity non-authoritative until snapshot validation, current Campaign Knowledge validation, and invited-member review.

## Context

M001 needs Mistral to convert a reconstructed transcript plus campaign vocabulary hints into a structured draft campaign log. The generated output is sensitive campaign material and remains non-canonical until reviewed and published.

The accepted MVP sections are:

- recap;
- key events;
- NPCs encountered;
- locations visited;
- quest updates;
- loot/rewards;
- character moments;
- unresolved questions;
- next-session hooks.

Current official Mistral documentation says custom structured outputs allow callers to supply a schema to enforce a specific JSON format, and Mistral recommends custom structured outputs over plain JSON mode when a clearer format is desired.

As of 2026-06-04, current official Mistral model cards show:

| Model              | Model ID             | Context | Structured outputs |      Input price |     Output price | Fit                                                                                         |
| ------------------ | -------------------- | ------: | ------------------ | ---------------: | ---------------: | ------------------------------------------------------------------------------------------- |
| Mistral Small 4    | `mistral-small-2603` |    256k | Yes                | $0.15 / M tokens | $0.60 / M tokens | Lowest-cost default with enough context for M001 draft generation.                          |
| Mistral Large 3    | `mistral-large-2512` |    256k | Yes                | $0.50 / M tokens | $1.50 / M tokens | Quality fallback if benchmark evidence shows Small 4 is not good enough.                    |
| Mistral Medium 3.5 | `mistral-medium-3-5` |    256k | Yes                | $1.50 / M tokens | $7.50 / M tokens | Not the default for M001 because the added cost is not justified before benchmark evidence. |

Sources:

- [Mistral structured outputs](https://docs.mistral.ai/studio-api/conversations/structured-output)
- [Mistral custom structured outputs](https://docs.mistral.ai/studio-api/conversations/structured-output/custom)
- [Mistral Small 4 model card](https://docs.mistral.ai/models/model-cards/mistral-small-4-0-26-03)
- [Mistral Large 3 model card](https://docs.mistral.ai/models/model-cards/mistral-large-3-25-12)
- [Mistral Medium 3.5 model card](https://docs.mistral.ai/models/model-cards/mistral-medium-3-5-26-04)

## Decision

M001 will use `mistral-small-2603` as the default campaign-log generation model.

The model ID is configuration, not core policy. The Summary System adapter reads the configured model ID, records the actual model used in provider usage records, and maps provider output into Campaign Record-owned draft campaign-log types.

M001 will use Mistral custom structured outputs with a JSON Schema contract named `campaign_log.v1`. Plain JSON mode is not the baseline for campaign-log generation.

The `campaign_log.v1` contract must require these top-level fields:

- `schemaVersion`: exactly `campaign_log.v1`;
- `language`: primary output language, normally French for M001;
- `recap`: a concise narrative recap object;
- `keyEvents`: ordered event items;
- `npcsEncountered`: NPC items;
- `locationsVisited`: location items;
- `questUpdates`: quest update items;
- `lootRewards`: loot/reward items;
- `characterMoments`: player-character moment items;
- `unresolvedQuestions`: unresolved question items;
- `nextSessionHooks`: hook items for the next session;
- `uncertainties`: explicit low-confidence or missing-context notes.

Each section item must support:

- human-readable title/name where applicable;
- concise description;
- optional involved session-local Voice Group references, reviewed Campaign Record Speaker Labels, or character names; request-local provider labels are never campaign-log identity references;
- source transcript segment IDs or time ranges when available;
- confidence using a small worded scale: `low`, `medium`, or `high`.

Contract rules:

- All MVP sections are required. Empty sections must be represented as empty arrays or an explicit empty recap field, not omitted.
- The model must not invent campaign facts. If evidence is weak, it must use `uncertainties` and low confidence rather than present the item as fact.
- Output must be valid against `campaign_log.v1` before Campaign Record stores it as a draft campaign log.
- Raw provider prompts, raw provider responses, transcript content, and campaign-log content must not be logged to operational logs or PostHog telemetry.
- Campaign-log generation starts only after the reconstructed transcript/Voice Group lineage is durably sealed by Session Processing.
- A summary request and campaign-log outcome carry the current Processing Generation Lineage separately from the sealed Input Transcript Lineage. The two run identities coincide in a normal pipeline and differ for summary-only regeneration; the current generation lineage owns the expected Campaign Record revision guard.
- If a reconstructed transcript exceeds the configured context budget, Session Processing must use a deterministic staged summary strategy with schema fragments and a final `campaign_log.v1` merge step. Partial staged outputs are processing artifacts, not campaign materials.

Retry and failure policy:

- Schema validation failure is a retryable campaign-log generation failure.
- The Summary System adapter may run a bounded provider-output repair attempt within the same Processing Run, but invalid output after the retry limit leaves the processing step failed and technically retryable by the user under ADR-024.
- Summary Provider Request intents carry both current generation and input-transcript lineages. Duplicate or stale provider callbacks and retry results must be idempotent, must verify both before emission, and must not create duplicate or mismatched campaign-log drafts.

Benchmark policy:

- Default local tests and CI use fake summary adapters.
- Real-provider benchmark tests are opt-in, environment-gated, and cost-capped.
- Benchmark `mistral-small-2603` on representative French DnD transcripts with mixed English DnD terms before production reliance.
- If Small 4 fails schema fidelity, grounding, or section-quality expectations, switch the configured model to `mistral-large-2512` and record the reason in a later decision or implementation note.

## Alternatives Considered

- `mistral-small-2603` as default: accepted because it has 256k context, structured-output support, and the best current cost posture for editable draft generation.
- `mistral-large-2512` as default: likely stronger quality, but costs more and should be reserved as the benchmark-driven fallback.
- `mistral-medium-3-5` as default: current official card positions it for agentic/coding use cases and lists materially higher prices; not justified for M001 draft summaries before evidence.
- Plain JSON mode: simpler, but less reliable than custom structured outputs for an accepted campaign-log schema.
- Free-form Markdown generation: easier to read, but too weak for section validation, editing UI, publication snapshots, and future migration toward richer campaign knowledge.

## Rationale

M001 optimizes for low fixed cost and controlled variable AI cost. The campaign log is a draft that table members review and edit before publication, so the best default is a low-cost structured model with enough context and an upgrade path.

The explicit schema gives Campaign Record stable section data and lets Session Processing validate provider output before it becomes a draft campaign material. Keeping model ID and schema handling in adapters preserves the hexagonal boundary: provider model names and response shapes do not become domain types.

## Consequences

### Positive

- Summary generation has a concrete default model and a concrete schema contract.
- Draft campaign logs are easier to validate, edit, version, and publish.
- Provider usage/cost records can attribute spend to the exact model used.
- Future fallback to Large 3 is a configuration change if benchmark evidence requires it.

### Negative / Risks

- Small 4 may produce lower-quality campaign logs than Large 3 for noisy long-session transcripts.
- A strict schema may require repair/retry handling for occasional provider formatting failures.
- A 6-hour transcript may approach context budget depending on transcript verbosity and prompt shape.
- Pricing, model availability, and model IDs are provider-controlled and must be rechecked before production reliance.

## Reversibility

The default model can change through configuration if benchmarks show poor quality or if Mistral pricing/model availability changes. The schema can evolve through versioned contracts such as `campaign_log.v2`; older draft and published records must keep their schema version.

## Validation

Task breakdown and implementation must include:

- a core-owned `campaign_log.v1` output contract or equivalent TypeScript schema;
- adapter-level validation of Mistral custom structured output;
- fake summary adapters for deterministic local/CI tests;
- tests for missing sections, invalid schema, hallucination/uncertainty behavior, retries, idempotent duplicate outcomes, and source-reference preservation;
- provider usage records that capture model ID, input/output token counts when available, estimated cost, retry count, and failure class;
- opt-in real-provider benchmark tests for representative French DnD transcripts;
- redaction tests proving prompts, raw responses, transcript content, and campaign-log content are not logged or sent to PostHog telemetry.
