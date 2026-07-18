# US024-T006 Final Implementation And Product-Surface Review

## Scope And Verdict

`US024-T006` proves the complete retained-recording recovery journey through an isolated local SvelteKit application, PostgreSQL 16, private filesystem storage, durable database queue, queue worker, browser, and deterministic fake processing providers. It closes the terminal browser, side-effect, privacy, deletion, responsive, and final product-surface evidence assigned to US-024.

**Pass for US-024.** No unresolved Critical or High implementation, privacy, accessibility, or product-surface finding exists. No paid provider was invoked. Provider-derived accounting with a freshly authorized paid provider remains explicitly owned by US-027.

## Primary User Flow

- **Actor:** authenticated invited table member.
- **Start state:** a new unpublished session accepts a private recording while the member still appears eligible at advisory preflight.
- **Actions:** the member transfers the recording; loses a real activation-boundary capacity race; sees that the recording is retained privately; waits for the configured rolling window to renew; switches the interface to French and dark theme; deliberately retries processing; leaves and reopens the session; reviews the generated Chronicle.
- **Promised terminal product state:** the session reaches `Ready for review` with its Chronicle available, without another upload. A separate active-processing journey proves deliberate deletion and an unavailable terminal workspace.
- **Durable side effects:** one retained private object survives denial and retry; multipart temporaries are absent; retry creates one queue job; transcription and Chronicle-generation allowance outcomes reconcile once; active deletion abandons queued work, releases its reservation, removes the retained reference, and records cleanup intent.

## Test Design And Runtime Boundary

The BDD-named Playwright journey uses the normal browser upload and remote-command path. It intercepts the real multipart-part request only long enough to persist a recent, reliable usage outcome for the same person. Upload finalization then executes the production allowance transaction against that competing usage. This deterministically creates the post-preflight capacity race without seeding the target session's activation result or bypassing its transaction boundary.

The isolated runner starts and cleans its own app, PostgreSQL volume, private-storage directory, queue worker, and network. An eight-second rolling window makes wall-clock renewal observable without altering production code. Fake transcription and Chronicle providers are the only provider substitution. They run through the real worker and persist provider-attempt usage with the runtime clock.

## Terminal Side-Effect Evidence

- The denied activation persists `user_allowance_unavailable`, 7,199 seconds remaining, and a future renewal boundary under the explicit 7,201-second policy.
- The accepted object persists 8,192 exact bytes, a 7,200-second validated duration, and the expected SHA-256 hash. Its multipart directory is gone and no queue job exists while denied.
- Automatic projection refresh enables one deliberate retry after renewal. The retained row, path, byte size, and hash stay unchanged; accepted-upload and upload-attempt counts remain one.
- The worker completes one queue job with one job attempt. The target session has two reconciled usage facts: 7,200 audio seconds / one minor unit for transcription and zero audio seconds / one minor unit for Chronicle generation. Both use current runtime timestamps.
- A fresh document load exposes the ready French Chronicle, proving durable terminal state rather than an in-memory transition.
- With only the isolated worker paused before dispatch, active deletion persists activation `deleted`, queue `abandoned`, reservation `released` with `abandoned_before_provider_dispatch`, zero retained references, and one cleanup intent. The worker is resumed in `finally`, and the isolated runner removes all runtime resources.

## Privacy And Authorization Evidence

Fresh non-member and unauthenticated browser contexts open the private session URL and receive only the generic unavailable surface. Assertions exclude campaign and session titles, filename, allowance/retry vocabulary, storage keys and paths, provider correlation identifiers, credentials, and raw-audio links. Authorized member surfaces likewise expose no provider, queue, monetary-ceiling, or other-campaign facts.

## Regression Evidence

The terminal journey exposed two genuine stale-projection defects:

1. **Red:** the retained-audio retry remained disabled after the persisted renewal boundary because the remote session query stayed cached. **Green:** a Svelte effect schedules one refresh at the renewal boundary; its focused component regression passes.
2. **Red:** deletion readiness remained based on the pre-upload session even after durable processing started. **Green:** the deletion organism now refreshes when processing or activation identity changes; its focused component regression passes and the browser shows the active-processing guardrail.

The worker also supplied fake-provider usage timestamps from an obsolete fixed date. Runtime composition now injects its current clock into both fake providers, and the terminal database assertions reject stale timestamps. This runtime correction was discovered before the final browser pass and therefore is regression evidence, not a claim of strict test-first implementation.

## Product-Surface Evidence

- [English light desktop — retained recording waiting](US024-T006-desktop-en-light-retained-waiting.png)
- [French dark mobile — renewed and retryable](US024-T006-mobile-fr-dark-renewed.png)
- [French dark desktop — ready Chronicle](US024-T006-desktop-fr-dark-ready-for-review.png)
- [English light mobile — active deletion confirmation](US024-T006-mobile-en-light-deletion-confirmation.png)

All four artifacts were inspected against [global Design](../../../DESIGN.md) and [US-024 Design](../DESIGN.md).

- The waiting and renewed surfaces preserve the cool operational ledger: flat hierarchy, hairline rules, indexed five-step rail, restrained iconography, semantic token colors, and no nested card stack or decorative fantasy progress treatment.
- Waiting uses brass, active processing uses slate, readiness uses moss, and destructive consequences use oxblood with explicit text rather than color alone.
- The mobile renewed state keeps identity, state, retained-recording assurance, renewal context, five processing steps, and the single retry action legible without horizontal overflow.
- The ready surface uses the Chronicle folio treatment only for generated editorial material. French interface controls and dates coexist with unchanged English generated campaign prose, preserving the product rule that locale never rewrites private content.
- The mobile active-deletion surface names the current step, durable consequences, ignored late results, cleanup separation, and cancellation path before the destructive action.
- Every captured desktop/mobile surface passes a document-width overflow assertion. Existing component coverage supplies ordered semantics, `aria-current`, explicit state labels, status/alert announcements, disabled duplicate actions, and focus-visible standard controls.
- Normal campaign/session titles and generated Chronicle prose are intentionally private data values, not app-owned catalog copy. Evidence values are synthetic and sanitized.

## Validation Evidence

- Isolated terminal Playwright journey: one test passed in 34.1 seconds using fake providers; the worker completed one real durable queue job and the runner cleaned the container, volume, and network.
- Focused Svelte regressions: renewal refresh and deletion-readiness refresh each pass after observed red failures.
- Full framework-free unit coverage, integration, check, lint, boundary, CDLC, application build, and worker build gates were rerun for this Task. Both Task-owned component regressions pass in isolation. Lint includes zero hardcoded UI-style debt, zero hardcoded app-copy debt, and the compatible 733-message French/English catalog contract.
- The full default fake Playwright suite passes 58 tests in 33.9 seconds with the two intentionally gated real-runtime/provider specs skipped. It runs one worker by default because its workers share one isolated mutable database; `PLAYWRIGHT_WORKERS` remains available for independently isolated stacks.
- No paid provider, credential, or private real recording was used.

## Findings And Remaining Gate

- **Low — shared component-browser duration:** the aggregate component command was stopped after four minutes waiting on the existing shared Chromium process; all T006-owned focused cases pass. This is a harness-duration caveat already observed in T005, not a product regression or a reason to weaken task-owned coverage.
- **Deferred by accepted scope:** US-026 owns legacy quota removal, backfill, retained-object cleanup execution, and migration compatibility. US-027 owns freshly authorized and cumulatively capped paid-provider accounting and final provider-path evidence.

No finding blocks US-024 readiness. The story now has terminal browser proof, exact durable side effects, denied-access privacy, and reviewed desktop/mobile evidence in both locales and themes.
