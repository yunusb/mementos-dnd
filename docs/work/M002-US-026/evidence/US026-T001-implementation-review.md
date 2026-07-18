# US026-T001 Implementation Review

## Scope And Verdict

`US026-T001` removes the lifetime accepted-upload eligibility rule, preserves accepted uploads as historical facts, and adds a conservative, source-marked migration for reliable pre-allowance provider usage.

**Pass.** No unresolved Critical, High, or Medium finding exists. Multipart cleanup and the existing-environment rehearsal remain assigned to `US026-T002` and `US026-T003`. This backend-only task makes no product-surface claim, inspects no private content, and ran no paid provider.

## Migration And Rollback Safety

- Migration `0026_us026_reliable_usage_backfill.sql` renames the former counter table to `campaign_record_accepted_upload_history`; current upload completion writes history directly.
- A same-shaped legacy compatibility table remains empty. Its `BEFORE INSERT` trigger forwards writes from a rolled-back pre-US026 binary into history and suppresses the legacy row, so an old counter continues to observe zero rather than resurrecting lifetime denial.
- Existing rejected upload rows with `upload_limit_exceeded` remain readable through a storage-only compatibility type. The current core, SPI, remote result, UI mapping, bilingual catalogs, and runtime wiring contain no executable lifetime-quota path or copy.
- The [rollback and forward-repair guide](../ROLLBACK_AND_FORWARD_REPAIR.md) requires backup, migration-before-binary rollout, zero legacy rows, bounded backfill, marker preservation, and forward repair instead of destructive migration reversal.

## Reliable Usage And Privacy Review

- The classifier accepts only terminal Mistral Voxtral or Mistral campaign-log records with resolved user/source identity, provider model and correlation, complete non-negative usage/cost facts, matching currency, and valid completion timestamps.
- Transcription duration is summed in milliseconds and rounded up once. Campaign-log generation records zero audio seconds. Any failed provider record makes the source outcome failed while preserving observed cost.
- Missing/conflicting identity, orphan attempts, missing provider records, unexpected providers, unproven dispatch, incomplete usage, currency mismatch, non-terminal outcomes, and malformed numeric/time facts are source-marked with stable reason codes and are never estimated from upload count, file size, or private recording content.
- One serialized transaction, deterministic ledger identities, the existing provider-attempt uniqueness boundary, and one source marker per attempt/step make repeated, interrupted, and concurrent runs exact-once.
- The executable reports only aggregate processed/backfilled/accounted/ambiguous/remaining counts and ambiguity reason counts. It does not print person, campaign, session, provider correlation, storage, transcript, Chronicle, prompt, or private-material identifiers.
- Low operational caveat: each bounded run limits mutations to at most 1,000 sources but currently materializes historical metadata before selecting the batch. This is acceptable for the accepted local prototype target; a larger production dataset would require cursor-based scanning before broader production sign-off.

## TDD And Validation

- Red: the fourth accepted upload initially failed because the lifetime completion guard still returned denial. The backfill classifier and Drizzle backfill tests initially failed because their modules did not exist.
- Green/refactor: the fourth upload now succeeds in an isolated campaign; 14 classifier cases cover reliable aggregation and every ambiguity branch; default PGlite integration covers reliable, ambiguous, replay, bounded resume, already-accounted, and compatibility-table behavior.
- The explicitly gated PostgreSQL 17 run passed four cases twice, including migration replay and two independent concurrent backfill runners producing one usage row and one source marker. Disposable containers were removed.
- Full unit coverage passed 317 tests across 37 files at 86.20% statements, 76.66% branches, 88.42% functions, and 86.37% lines. The classifier reached 97.91% statement coverage.
- Full integration passed 301 tests across 47 files with nine intentional environment/provider skips. Full component validation passed 187 tests with four evidence-only skips and three existing non-failing Svelte `derived_inert` warnings.
- The complete fake-provider session workspace passed all 32 browser journeys, including the isolated fourth upload and stale correction-source protection. The run exposed and fixed a fake generated-record ID collision without weakening the production concurrency contract.
- `npm run check`, `npm run lint`, zero UI-style/copy debt, the 867-message French/English catalog contract, dependency boundaries, app/worker builds, `git diff --check`, and schema/migration checks pass.

## Remaining Gate

`US026-T002` must implement bounded, idempotent, audited terminal multipart cleanup while preserving accepted recordings. `US026-T003` must rehearse migration, backfill, dry-run/execute cleanup, repetition, retained-audio integrity, and forward repair against an existing-shaped local database and private-storage tree. Paid-provider accounting remains gated to `US027` and requires fresh authorization.
