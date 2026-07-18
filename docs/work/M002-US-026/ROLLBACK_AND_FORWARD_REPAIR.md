# US-026 Rollback And Forward Repair

## Safe rollout order

1. Measure database-dump size, aggregate private-storage file count/bytes, and host/container-runtime free space. Reserve enough headroom for the dump, storage snapshot, image layers, and recovery operations; stop if the destination is critically low.
2. Stop new worker claims and take a PostgreSQL custom-format backup. Verify it with `pg_restore --list` before proceeding.
3. Snapshot private storage without exposing paths or filenames. Record only aggregate retained/multipart counts and bytes, and keep a private retained-object fingerprint for before/after comparison.
4. Apply forward migrations through `0027_us026_terminal_multipart_cleanup.sql` while the application and worker remain stopped.
5. Verify `campaign_record_accepted_upload_history` contains the former accepted-upload rows and `campaign_record_accepted_uploads` contains zero rows.
6. Run `npm run allowance:backfill` in bounded batches until `remainingSources` is zero. Review `ambiguitySummary`; do not convert ambiguous records manually by estimating from upload count, file size, or recording duration.
7. Run `npm run multipart:cleanup` in its default dry-run mode. Review aggregate eligibility, confirm cleanup markers and storage are unchanged, then set `MULTIPART_CLEANUP_EXECUTE=true` for the bounded execution.
8. Repeat migrations, backfill, and cleanup. They must apply/process/remove zero additional work. Confirm the retained-object fingerprint, file count, and byte count are unchanged.
9. Deploy the US-026 application and worker build. Verify the app returns a non-error HTTP response, the worker entrypoint is non-empty, the worker remains running, and provider gates retain their intended values.

The migration retains a write-compatible legacy table. A previous application version can insert into that table, but a trigger forwards the row to accepted-upload history and suppresses the legacy row. Its removed lifetime counter therefore continues to observe zero.

Any filesystem I/O error, failed backup verification, unexpected cleanup count, retained fingerprint mismatch, empty runtime artifact, or failed long-running process is a stop condition. Do not continue to migration or cleanup until the recovery point and runtime are healthy.

## Application rollback

Roll back the application and worker binaries only. Do not reverse migration `0026`, restore the former accepted-upload table from history, drop the forwarding trigger, or delete source markers. The previous binary remains write-compatible and cannot resurrect lifetime-quota enforcement while the compatibility table remains empty.

Verify after rollback:

```sql
SELECT count(*) FROM campaign_record_accepted_uploads;
SELECT count(*) FROM campaign_record_accepted_upload_history;
SELECT classification, ambiguity_reason, count(*)
FROM session_processing_reliable_usage_backfill_sources
GROUP BY classification, ambiguity_reason
ORDER BY classification, ambiguity_reason;
```

The first query must remain zero. The other queries return metadata-only counts; they must not be copied into public logs with person, campaign, session, provider-correlation, or private-material identifiers.

## Forward repair

1. Correct the application or worker defect without changing source markers or historical usage rows.
2. Reapply all forward migrations through `0026` using the migration ledger.
3. Deploy the corrected US-026 binaries.
4. Rerun `npm run allowance:backfill`. A repeated or interrupted run skips source-marked work and does not duplicate allowance usage.
5. Confirm the legacy table remains empty, `remainingSources` reaches zero, and every unresolved source appears only as a counted ambiguity reason.

If source facts were corrected after an ambiguity was recorded, do not edit the marker or ledger ad hoc. Preserve the original exception and implement a reviewed forward-repair migration with its own provenance.
