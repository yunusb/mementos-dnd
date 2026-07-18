# US026-T003 Local Migration And Cleanup Evidence

## Outcome

The accepted local PostgreSQL/private-storage path completed the `US026-T003` rollout sequence on 2026-07-18.

An isolated clone rehearsal passed before the developer-local stack was changed. After a verified database backup and private-storage recovery point, the same migrations, conservative usage backfill, dry-run-first multipart cleanup, and replay checks passed against the existing local data. Retained audio and accepted-upload history remained intact, the diagnosed terminal multipart artifact was removed, and the application, database, and worker returned healthy. No paid provider ran and no private content was inspected.

## Primary User Flow

- **Actor:** local operator maintaining the accepted container-first deployment.
- **Start state:** an existing PostgreSQL 17 database at migration `0019`, two retained private-audio objects, and one diagnosed multipart directory.
- **Actions:** measure capacity; rehearse on isolated database/storage clones; verify rollback/forward compatibility; stop application processing; create and verify database/storage recovery points; apply migrations `0020`–`0027`; backfill reliable usage while recording ambiguity; review a side-effect-free cleanup dry run; execute one bounded cleanup; replay migrations, backfill, and cleanup; then restart and health-check the stack.
- **Promised terminal product state:** lifetime upload count no longer gates processing, reliable historical usage is represented exactly once, ambiguous history remains explicit rather than guessed, terminal multipart material is removed, retained audio/history is unchanged, and the local stack is available.
- **Durable side effects:** eight migrations are present; the compatibility lifetime-count table remains empty; three accepted-upload history records remain; two reliable usage sources are backfilled once; eight sources remain explicitly classified `missing_cost`; one terminal cleanup source marker records removal; no multipart directory remains; two retained objects remain at 611,003,747 aggregate bytes.

## Isolated Rehearsal

- A custom-format database dump restored into an isolated PostgreSQL instance, and the private-storage volume was cloned without exposing paths or filenames.
- Eight forward migrations applied once and zero on replay; the migration ledger reached 27 entries.
- Backfill processed ten source records: two reliable records were written and eight incomplete records were recorded as `missing_cost` ambiguities. Replay processed zero records and created no duplicate usage.
- Cleanup scanned two bounded candidates. Dry-run reported one eligible removal and changed neither storage nor markers. Execute removed one artifact with zero failures; replay removed zero.
- The retained-object file count, aggregate byte count, and combined fingerprint matched before and after cleanup.
- A transaction-scoped compatibility probe inserted through the previous binary's legacy write shape. The forwarding trigger kept the compatibility table empty and added one history record inside the transaction; rollback restored the original history count.

## Existing Local Stack Execution

- The PostgreSQL custom-format backup passed `pg_restore --list`. A private-storage snapshot and retained-object fingerprint existed before any live migration or cleanup mutation.
- Eight migrations applied once; migration replay applied zero. The compatibility table remained empty and accepted-upload history remained at three records.
- Backfill reproduced the isolated result: two reliable records, eight `missing_cost` ambiguities, zero remaining sources, and zero additional records on replay.
- Cleanup dry-run reported one eligible artifact and no mutation. Execute removed exactly one artifact and recorded exactly one `removed` marker; the immediate replay removed zero.
- Multipart directories changed from one to zero. Retained storage stayed at two files and 611,003,747 bytes, and the private retained-object fingerprint matched the pre-cleanup value.
- Cleanup audit records contain zero prohibited private-content columns. Operational output used aggregate counts and classifications only.
- PostgreSQL is healthy, the app returns HTTP 200, and the rebuilt worker remains running with a non-empty 394,525-byte entrypoint. All real-provider gates remain disabled.

## Incident And Recovery

The first live maintenance attempt stopped on a Docker filesystem I/O error before backup completion or any live data mutation. Host free space had fallen to approximately 129 MiB after clone and image work. Only disposable cache and rehearsal resources were removed; the Docker runtime was restarted without resetting named volumes; and backup, migration, and cleanup resumed only after database/storage health and recovery points were verified.

The corrective controls are durable:

- [Disk-pressure incident retrospective](US026-T003-disk-pressure-retrospective.md)
- [Rollback and forward-repair procedure](../ROLLBACK_AND_FORWARD_REPAIR.md)
- The worker image now fails its Docker build when `build-worker/worker-entry.js` is absent or empty.

## Validation

- Full `npm run validate` passed: 325 unit/coverage tests; 304 integration tests with nine intentional environment/provider skips; typecheck with zero errors/warnings; lint; zero UI style/copy debt; the 867-message French/English catalog contract; dependency boundaries across 2,105 modules and 2,930 dependencies; migrations; application build; worker build; and CDLC checks.
- Full component validation passed 187 tests with four intentional evidence gates. Three existing non-failing Svelte `derived_inert` warnings remain outside this backend/operations slice.
- Full default fake Playwright passed 58 tests with four intentional real-runtime/provider gates across 62 discovered cases.
- The focused default-read-only localization regression passed five journeys and preserved all eleven committed US-028 screenshot hashes.
- The final worker image build executed the non-empty artifact assertion, contains the expected 394,525-byte worker entrypoint, and runs on the current stack.
- [Release-risk review](US026-T003-release-risk-review.md) passes without an unresolved Critical, High, or Medium finding.

## Scope Boundary

This evidence closes the accepted local PostgreSQL/private-filesystem migration and cleanup path for US-026. Cloud storage, production backup policy, paid-provider accounting, full-recording quality, and broader production operations remain outside this Task. `US027` owns freshly authorized real-provider allowance accounting.
