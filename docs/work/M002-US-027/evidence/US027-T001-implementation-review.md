# US027-T001 Deterministic Implementation Review

## Scope And Verdict

This review covers the deterministic adapter, persistence, pricing configuration, migration, privacy, default-off behavior, and authorized real-provider execution for `US027-T001`.

**Pass for US027-T001.** No unresolved Critical, High, or Medium implementation or validation finding exists. The freshly authorized, cumulatively capped calls to Voxtral and Mistral Small passed after one live assertion correction that preserved provider-source fidelity.

## Findings

- No provider measurement is invented. Missing or invalid duration/tokens stay absent; worker accounting therefore cannot mistake a planned cap or token ceiling for observed billable usage.
- Partial usage is field-local. One malformed provider value does not erase independently valid duration/token facts.
- Invalid structured content, invalid choice/message shape, and JSON/semantic validation failures preserve content-safe usage and correlation when the provider reported them.
- Client request IDs remain outbound trace aids only. Durable provider correlation comes from response headers or response-body IDs.
- Audio cost uses provider-reported audio duration. Summary cost requires provider-reported prompt and completion tokens and discounts only the provider-reported cached subset.
- Cumulative minor-unit allocation removes systematic upward rounding across audio chunks, staged evidence, final reduction, and repair attempts without losing total request-local cost.
- Voxtral predispatch spend includes chunk overlap, closing the previous difference between source-duration and billed-request plans.
- Cached-token pricing is explicit runtime policy instead of an adapter constant. App, worker, Compose, direct gated tests, and the real-provider harness share the same validated multiplier.
- Additive migration `0028` and repository round trips retain total/cached token metadata without introducing content columns or cross-context imports.
- The default gate requires two affirmative switches and all cap/privacy prerequisites. Ordinary local validation and CI skip it.
- The live Voxtral response omitted provider correlation while reporting complete usage. The gate now records that source limitation honestly, requires the deterministic internal attempt ID, and still rejects empty or invented provider correlation. Mistral Small returned provider response correlation normally.

## TDD Evidence

- Red: new adapter tests exposed planned-duration fallback, output-token-ceiling fallback, client-request correlation masquerading as provider correlation, and paid invalid-response usage loss.
- Green: field-local mapping and content-safe failure metadata replaced those fallbacks.
- Red: chunked audio charged two cents for a one-cent aggregate; a six-request summary plan charged six cents for a one-cent aggregate; overlap was absent from Voxtral spend preflight.
- Green: request-local cumulative allocators and overlap-aware preflight corrected all three paths.
- Red: cached provider tokens were billed as normal input, a malformed usage sibling erased valid fields, and a malformed `choices` item escaped as an unclassified `TypeError` without paid metadata.
- Green: explicit cached pricing, field-local unknown-value parsing, and structural response validation preserved the valid metadata and redacted failure class.
- Red: runtime parsing neither required nor exposed cached-input pricing.
- Green: a required positive multiplier capped at 1.0 now flows through runtime configuration and wiring.

## Privacy And Cost Review

- Provider payload content never enters attempt records or gate evidence. Failure details use adapter-owned classes and field/schema labels only.
- The gate holds the private fixture path and API credential only in process memory. Its evidence projection contains provider/model, attempt counts, correlation presence, usage numbers, cap numbers, and the content-logging flag.
- Pricing and response fields were checked against current official Mistral documentation: the [audio transcription API](https://docs.mistral.ai/api/endpoint/audio/transcriptions), [chat API](https://docs.mistral.ai/api), [prompt-caching contract](https://docs.mistral.ai/studio-api/conversations/advanced/prompt-caching), [Mistral Small 4 model card](https://docs.mistral.ai/models/model-cards/mistral-small-4-0-26-03), and [provider pricing](https://mistral.ai/pricing/api/). Voxtral Mini Transcribe is listed at `0.003` per audio minute, Mistral Small 4 at `0.15` input and `0.6` output per million tokens, and cached prompt tokens at `0.1` of the input rate. These values remain explicit runtime inputs because provider pricing can change.
- The gate cannot dispatch if the maximum planned provider envelope would exceed the fresh cumulative authorization cap.

## Validation

- 325 unit/coverage tests pass; 311 integration tests pass with ten intentional skips across three gated suites.
- Focused adapter, persistence, runtime-config, and wiring checks pass.
- Typecheck, lint, Prettier, zero UI-style/copy debt, 867-message catalog compatibility, migration check, dependency boundaries, app/worker builds, CDLC validation, and `git diff --check` pass.
- Before authorization, the real-provider mapping command skipped by default and no paid request or private fixture inspection occurred.
- The authorized real-provider mapping gate passed within the accepted €0.10 cumulative envelope. The first run's failed correlation assertion and the bounded passing retry are recorded in the [real-provider evidence](US027-T001-real-provider-evidence.md).

## Remaining Release Gap

`US027-T001` is Complete for its adapter-boundary scope. `US027-T002` owns the isolated app-worker-Postgres-private-storage allowance path, including persistence of absent Voxtral provider correlation without invention. `US027-T003` owns the final Better Auth browser flow and M002 evidence aggregation.
