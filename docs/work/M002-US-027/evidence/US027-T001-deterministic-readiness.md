# US027-T001 Deterministic Provider-Mapping Readiness

## Final Status

The deterministic implementation and explicitly authorized paid-provider gate for `US027-T001` are **Complete**. The [real-provider evidence](US027-T001-real-provider-evidence.md) records the bounded execution, one source-faithful correlation correction, the passing retry, cumulative cap accounting, privacy review, and cleanup.

No private content, developer credential, transcript, campaign log, prompt, provider payload, generated content, or private path was logged or committed.

## Implemented Boundary

- Voxtral preserves independently valid provider-reported audio duration, prompt tokens, completion tokens, and total tokens. It never substitutes planned chunk duration when usage is absent.
- Mistral Small preserves independently valid prompt, cached prompt, completion, and total token fields. A malformed sibling field cannot erase valid reported metadata.
- Cost is derived only when the required provider measurement exists. Cumulative request-local allocation prevents per-chunk, staged-evidence, final-generation, or repair rounding from charging one cent per subrequest.
- Voxtral spend preflight includes billable overlap across the actual chunk plan while the audio-minute policy remains based on source duration.
- Cached prompt tokens use the explicitly configured `MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER`; the accepted current value is `0.1`, and runtime parsing rejects missing, non-positive, or greater-than-one values.
- Provider correlation is accepted only from provider response headers or a provider response-body ID. The client-generated request ID is never stored as provider correlation.
- Valid usage and correlation survive paid semantic/parser failures; absent or invalid provider measurements remain absent and force later worker accounting to fail closed as an unknown outcome.
- Migration `0028_us027_provider_usage_metadata.sql` persists audio total tokens plus campaign-log cached and total tokens through the existing Session Processing repositories.

## Default-Off Gate

`npm run test:real-provider:usage-mapping` skips unless both `US027_RUN_REAL_PROVIDER_USAGE_MAPPING=true` and `US027_PROVIDER_EXECUTION_AUTHORIZED=true` are present. The authorized run additionally requires:

- `APP_TARGET_MODE=local_real_provider`
- both real Mistral provider gates enabled;
- `US027_CONTENT_LOGGING_DISABLED=true`;
- a fresh `US027_PROVIDER_AUTHORIZATION_ID`;
- `US027_PROVIDER_CUMULATIVE_CAP_EUR` and `US027_PROVIDER_ALREADY_SPENT_EUR`;
- a private bounded `US027_FIXTURE_LOCAL_PATH` and accurate `US027_FIXTURE_DURATION_SECONDS`;
- the normal explicit model, pricing, cached-input multiplier, individual spend-cap, and API credential variables.

Before dispatch, the gate rejects an absent prerequisite, a non-file/empty fixture, an invalid duration, or an authorization envelope where already-spent cost plus both individual provider spend caps exceeds the cumulative cap. The adapters then enforce their own duration/token/request-plan caps. After execution, the gate asserts one bounded Voxtral request, one Mistral Small request, provider correlation, provider-reported usage, derived minor-unit cost, cumulative-cap compliance, and metadata-only output.

## Authorized Command Shape

Supply values through the private runtime environment; do not paste the API key into committed evidence or shell history.

```sh
US027_RUN_REAL_PROVIDER_USAGE_MAPPING=true \
US027_PROVIDER_EXECUTION_AUTHORIZED=true \
US027_PROVIDER_AUTHORIZATION_ID='<fresh authorization reference>' \
US027_PROVIDER_CUMULATIVE_CAP_EUR='<approved total cap>' \
US027_PROVIDER_ALREADY_SPENT_EUR='<already spent in this authorization envelope>' \
US027_FIXTURE_LOCAL_PATH='<approved private local fixture>' \
US027_FIXTURE_DURATION_SECONDS='<accurate duration>' \
US027_CONTENT_LOGGING_DISABLED=true \
npm run test:real-provider:usage-mapping
```

The command ran only after the user explicitly authorized this exact gate and cumulative cap. The privacy scan, review, handoff, and cleanup confirmation passed before `US027-T001` became Complete.

## Fresh Deterministic Validation

- Focused Mistral Small adapter contract: 21 tests passed.
- Full unit coverage: 38 files and 325 tests passed at 86.46% statements, 77.02% branches, 88.57% functions, and 86.61% lines.
- Full integration: 48 files passed and three intentional suites skipped; 311 tests passed and ten intentional tests skipped.
- Migration check: six tests passed.
- Typecheck, lint, zero UI-style/copy debt, the 867-message Paraglide contract, dependency boundaries, app build, worker build, CDLC validation, and diff hygiene passed.
- Default paid-provider gate: one test skipped and no provider request was dispatched.
