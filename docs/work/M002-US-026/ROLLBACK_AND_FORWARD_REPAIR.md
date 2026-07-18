# US-026 Rollback And Forward Repair

## Safe rollout order

1. Stop new worker claims and take a verified PostgreSQL backup.
2. Apply migration `0026_us026_reliable_usage_backfill.sql` while the previous application version may still be running.
3. Verify `campaign_record_accepted_upload_history` contains the former accepted-upload rows and `campaign_record_accepted_uploads` contains zero rows.
4. Deploy the US-026 application and worker build.
5. Run `npm run allowance:backfill` in bounded batches until `remainingSources` is zero. Review `ambiguitySummary`; do not convert ambiguous records manually by estimating from upload count, file size, or recording duration.

The migration retains a write-compatible legacy table. A previous application version can insert into that table, but a trigger forwards the row to accepted-upload history and suppresses the legacy row. Its removed lifetime counter therefore continues to observe zero.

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
