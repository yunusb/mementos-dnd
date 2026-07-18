# US027-T001 Deterministic Implementation Review

## Scope And Verdict

This review covers the deterministic adapter, persistence, pricing-configuration, migration, privacy, and default-off gate preparation for `US027-T001`.

**Conditional pass for deterministic readiness.** No unresolved Critical, High, or Medium implementation finding exists in the reviewed scope. The Task is not Complete and has no real-path verdict because the required freshly authorized, cumulatively capped calls to Voxtral and Mistral Small have not run.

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
- The real-provider mapping command skips by default. No paid request or private fixture inspection occurred.

## Blocking Completion Gate

The exact paid gate and prerequisites are recorded in [US027-T001 deterministic readiness](US027-T001-deterministic-readiness.md). `US027-T001` may become Complete only after both real provider families return reconcilable metadata within the approved cumulative cap, the metadata-only evidence passes privacy review, and the isolated run leaves no validation artifact. `US027-T002` remains dependency-blocked until then.
