# US027-T001 Real-Provider Evidence

## Verdict

**Passed on 2026-07-19.** The explicitly authorized adapter-boundary gate called Voxtral Mini Transcribe and Mistral Small 4 with one private bounded fixture and one sanitized synthetic campaign-log input. Both returned the usage required for reconciliation within the €0.10 cumulative envelope. No content or private path was emitted or committed.

This is `Release-advanced` provider-boundary evidence. It does not prove the queue, worker, allowance ledger, storage, auth, or browser path owned by `US027-T002` and `US027-T003`.

## Authorization And Fixture

- Authorization reference: `user-2026-07-19-us027-t001-eur0.10`.
- Cumulative cap: €0.10; initial already-spent amount: €0.00.
- Fixture metadata: one private M4A file, 1,469,262 bytes, declared duration 120 seconds.
- Excluded inventory: two 18,201-second recordings and one invalid 4 KB WebM were not submitted.
- Content logging: disabled through both the ordinary runtime gate and the US027-specific gate.
- Provider credential and fixture path remained process-local and were not printed.

## First Authorized Run — Failed Evidence Assertion

The first call completed both provider operations, then failed the evidence assertion because Voxtral returned no recognized response correlation header or body ID. The failure output remained metadata-only and proved the Voxtral mapping itself:

- one completed `mistral_voxtral` attempt;
- 119 provider-reported audio seconds;
- 14 prompt tokens, 913 completion tokens, and 927 total tokens;
- one estimated EUR minor unit;
- no provider correlation value.

The adapter correctly refused to substitute its outbound client request ID. Because the summary operation had already run before the assertion, the entire first configured envelope (€0.07) was conservatively counted as spent even though its expected actual cost was lower.

Review classified the missing Voxtral correlation as provider-source unavailability, not an application failure: the provider API does not guarantee a response correlation field, the attempt has a deterministic internal ID, completed status, and complete usage, and worker accounting already treats completed provider work with complete usage as dispatched. The gate was corrected to require the internal attempt ID and accept only a non-empty provider correlation or explicit absence.

## Bounded Retry — Passed

The retry used:

- conservative already-spent amount: €0.07;
- transcription spend cap: €0.007;
- summary spend cap: €0.01;
- maximum new planned envelope: €0.017;
- predispatch conservative total: €0.087, below €0.10.

The retry passed in 6.42 seconds. The executable assertions proved:

- exactly one completed Voxtral attempt with provider-reported audio duration, total tokens, derived cost minor units, currency, and a deterministic internal attempt ID;
- honest Voxtral correlation status (`reported` or `provider_unavailable`) without client-ID substitution;
- exactly one completed Mistral Small attempt with provider-reported prompt, completion, and total tokens, derived cost minor units, EUR currency, and provider response correlation;
- observed retry cost plus the conservative €0.07 already-spent amount stayed at or below €0.10;
- attempt metadata contained no fixture path, API key, synthetic prompt text, transcript text, generated campaign-log content, or provider payload content.

## Validation And Cleanup

- Authorized command: `npm run test:real-provider:usage-mapping` with both affirmative execution gates and the cap/fixture variables described above — **Passed**, one test.
- Default command without affirmative gates — **Passed**, one intentional skip and zero provider calls.
- Live red→green regression: strict provider-correlation assertion failed; source-faithful optional provider correlation plus deterministic attempt identity passed.
- Typecheck and Prettier — **Passed** after the gate correction.
- No recent `test-results` artifact, validation container, server, worker, Vitest, Vite, or Playwright process remained after execution.

## Review Finding And Next Owner

No unresolved Critical, High, or Medium finding remains for `US027-T001`. One non-blocking provider constraint remains: Voxtral may omit response correlation. `US027-T002` must prove that the real worker path persists this absence honestly and reconciles completed, fully observed audio usage exactly once without inventing correlation.
