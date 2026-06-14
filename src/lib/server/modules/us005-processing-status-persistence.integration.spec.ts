import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { drizzle } from 'drizzle-orm/pglite';

import { createSessionProcessingServiceApi } from '$lib/modules/session-processing/core/service';
import type {
	ProcessingStatusLookup,
	ProcessingStatusRepository
} from '$lib/modules/session-processing/core/spi';
import {
	campaignId,
	campaignSessionId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import * as schema from '$lib/server/db/schema';
import { FakeProcessingStatusRepository } from '$lib/server/modules/session-processing/infra/fake-processing-status-repository';
import { DrizzleProcessingStatusRepository } from '$lib/server/modules/session-processing/infra/repo-processing-status-drizzle';

describe('US-005 processing status persistence adapters', () => {
	it('applies US-005 migration with explicit Session Processing owned tables', async () => {
		expect.hasAssertions();

		const { client } = await createMigratedDatabase();

		const tables = await client.query<{ table_name: string }>(
			`
				select table_name
				from information_schema.tables
				where table_schema = 'public'
				order by table_name
			`
		);

		expect(tables.rows.map((row) => row.table_name)).toEqual(
			expect.arrayContaining(['session_processing_jobs', 'session_processing_operational_records'])
		);

		const jobColumns = await client.query<{ column_name: string }>(
			`
				select column_name
				from information_schema.columns
				where table_schema = 'public'
					and table_name = 'session_processing_jobs'
				order by ordinal_position
			`
		);
		expect(jobColumns.rows.map((row) => row.column_name)).toStrictEqual([
			'id',
			'campaign_id',
			'session_id',
			'status',
			'current_step',
			'failed_step',
			'failure_class',
			'failure_reason',
			'created_at',
			'updated_at',
			'abandoned_step',
			'abandoned_at',
			'abandoned_by'
		]);

		const operationalColumns = await client.query<{ column_name: string }>(
			`
				select column_name
				from information_schema.columns
				where table_schema = 'public'
					and table_name = 'session_processing_operational_records'
				order by ordinal_position
			`
		);
		expect(operationalColumns.rows.map((row) => row.column_name)).toStrictEqual([
			'id',
			'campaign_id',
			'session_id',
			'job_id',
			'status',
			'step',
			'attempt_id',
			'duration_millis',
			'failure_class',
			'failure_reason',
			'created_at',
			'abandoned_step',
			'abandoned_at',
			'abandoned_by'
		]);
	});

	it.each(repositoryFactories)(
		'%s repository persists latest status and redacted operational records',
		async (_, createRepository) => {
			expect.hasAssertions();

			const { repository, freshRepository, readOperationalRecords } = await createRepository();
			const service = createSessionProcessingServiceApi({
				statuses: repository,
				clock: sequenceClock([
					'2026-06-12T12:00:00.000Z',
					'2026-06-12T12:01:00.000Z',
					'2026-06-12T12:02:00.000Z',
					'2026-06-12T12:03:00.000Z',
					'2026-06-12T12:04:00.000Z'
				])
			});

			await service.startProcessingJob(jobReference());

			const reopenedService = createSessionProcessingServiceApi({
				statuses: freshRepository(),
				clock: sequenceClock([
					'2026-06-12T12:05:00.000Z',
					'2026-06-12T12:06:00.000Z',
					'2026-06-12T12:07:00.000Z',
					'2026-06-12T12:08:00.000Z'
				])
			});

			await expect(reopenedService.inspectProcessingStatus(sessionLookup())).resolves.toMatchObject(
				{
					ok: true,
					status: {
						...jobReference(),
						status: 'transcribing',
						updatedAt: '2026-06-12T12:00:00.000Z'
					}
				}
			);

			await reopenedService.markTranscriptionSucceeded(jobReference());
			await reopenedService.markCampaignLogGenerationStarted(jobReference());
			await reopenedService.markCampaignLogGenerationSucceeded(jobReference());

			await expect(reopenedService.inspectProcessingStatus(sessionLookup())).resolves.toMatchObject(
				{
					ok: true,
					status: {
						...jobReference(),
						status: 'ready_for_review',
						updatedAt: '2026-06-12T12:06:00.000Z'
					}
				}
			);

			await reopenedService.startProcessingJob(replacementJobReference());

			await expect(reopenedService.inspectProcessingStatus(sessionLookup())).resolves.toMatchObject(
				{
					ok: true,
					status: {
						...replacementJobReference(),
						status: 'transcribing',
						updatedAt: '2026-06-12T12:07:00.000Z'
					}
				}
			);

			await reopenedService.startProcessingJob(failedJobReference());
			await reopenedService.recordProcessingStepFailure({
				...failedJobReference(),
				failedStep: 'transcription',
				failureClass: 'provider_unavailable',
				failureReason: 'transcription provider timed out'
			});

			await expect(
				reopenedService.inspectProcessingStatus({
					campaignId: failedJobReference().campaignId,
					sessionId: failedJobReference().sessionId
				})
			).resolves.toMatchObject({
				ok: true,
				status: {
					...failedJobReference(),
					status: 'failed',
					failedStep: 'transcription',
					failureClass: 'provider_unavailable',
					failureReason: 'transcription provider timed out'
				}
			});

			const operationalRecords = await readOperationalRecords();
			expect(operationalRecords).toEqual(
				expect.arrayContaining([
					expect.objectContaining({
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						jobId: 'processing-job-001',
						status: 'transcribing',
						step: 'transcription',
						failureClass: null,
						failureReason: null
					}),
					expect.objectContaining({
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						jobId: 'processing-job-001',
						status: 'generating_campaign_log',
						step: 'campaign_log_generation'
					}),
					expect.objectContaining({
						campaignId: 'campaign-m001',
						sessionId: 'session-002',
						jobId: 'processing-job-failed',
						status: 'failed',
						step: 'transcription',
						failureClass: 'provider_unavailable',
						failureReason: 'transcription provider timed out'
					})
				])
			);

			const serializedRecords = JSON.stringify(operationalRecords);
			expect(serializedRecords).not.toContain('private/raw-audio');
			expect(serializedRecords).not.toContain('downloadUrl');
			expect(serializedRecords).not.toContain('raw audio bytes');
			expect(serializedRecords).not.toContain('Strahd');
			expect(serializedRecords).not.toContain('campaign log content');
			expect(serializedRecords).not.toContain('transcript content');
		}
	);

	it.each(repositoryFactories)(
		'%s repository persists abandoned status and redacted abandonment operational facts',
		async (_, createRepository) => {
			expect.hasAssertions();

			const { repository, freshRepository, readOperationalRecords } = await createRepository();
			const service = createSessionProcessingServiceApi({
				statuses: repository,
				clock: sequenceClock(['2026-06-12T12:00:00.000Z', '2026-06-12T12:01:00.000Z'])
			});

			await service.startProcessingJob(jobReference());
			await service.abandonProcessingJob({
				...jobReference(),
				activeStep: 'transcription',
				abandonedBy: 'person-member'
			});

			const reopenedService = createSessionProcessingServiceApi({
				statuses: freshRepository(),
				clock: sequenceClock(['2026-06-12T12:02:00.000Z'])
			});

			await expect(reopenedService.inspectProcessingStatus(sessionLookup())).resolves.toStrictEqual(
				{
					ok: true,
					status: {
						...jobReference(),
						status: 'abandoned',
						abandonedStep: 'transcription',
						abandonedAt: '2026-06-12T12:01:00.000Z',
						abandonedBy: 'person-member',
						updatedAt: '2026-06-12T12:01:00.000Z'
					}
				}
			);

			const operationalRecords = await readOperationalRecords();
			expect(operationalRecords).toEqual(
				expect.arrayContaining([
					expect.objectContaining({
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						jobId: 'processing-job-001',
						status: 'abandoned',
						step: 'transcription',
						abandonedStep: 'transcription',
						abandonedAt: '2026-06-12T12:01:00.000Z',
						abandonedBy: 'person-member',
						failureClass: null,
						failureReason: null
					})
				])
			);
			expect(JSON.stringify(operationalRecords)).not.toContain('private/raw-audio');
			expect(JSON.stringify(operationalRecords)).not.toContain('transcript content');
			expect(JSON.stringify(operationalRecords)).not.toContain('campaign log content');
		}
	);
});

type OperationalRecordView = {
	campaignId: string;
	sessionId: string;
	jobId: string;
	status: string;
	step: string | null;
	attemptId: string | null;
	durationMillis: number | null;
	failureClass: string | null;
	failureReason: string | null;
	abandonedStep: string | null;
	abandonedAt: string | null;
	abandonedBy: string | null;
	createdAt: string;
};

const repositoryFactories: [
	string,
	() => Promise<{
		repository: ProcessingStatusRepository;
		freshRepository: () => ProcessingStatusRepository;
		readOperationalRecords: () => Promise<OperationalRecordView[]>;
	}>
][] = [
	[
		'Drizzle',
		async () => {
			const { db } = await createMigratedDatabase();
			const options = deterministicOptions();

			return {
				repository: new DrizzleProcessingStatusRepository(db, options),
				freshRepository: () => new DrizzleProcessingStatusRepository(db, options),
				readOperationalRecords: async () =>
					db
						.select({
							campaignId: schema.sessionProcessingOperationalRecords.campaignId,
							sessionId: schema.sessionProcessingOperationalRecords.sessionId,
							jobId: schema.sessionProcessingOperationalRecords.jobId,
							status: schema.sessionProcessingOperationalRecords.status,
							step: schema.sessionProcessingOperationalRecords.step,
							attemptId: schema.sessionProcessingOperationalRecords.attemptId,
							durationMillis: schema.sessionProcessingOperationalRecords.durationMillis,
							failureClass: schema.sessionProcessingOperationalRecords.failureClass,
							failureReason: schema.sessionProcessingOperationalRecords.failureReason,
							abandonedStep: schema.sessionProcessingOperationalRecords.abandonedStep,
							abandonedAt: schema.sessionProcessingOperationalRecords.abandonedAt,
							abandonedBy: schema.sessionProcessingOperationalRecords.abandonedBy,
							createdAt: schema.sessionProcessingOperationalRecords.createdAt
						})
						.from(schema.sessionProcessingOperationalRecords)
			};
		}
	],
	[
		'Fake',
		async () => {
			const repository = new FakeProcessingStatusRepository(deterministicOptions());

			return {
				repository,
				freshRepository: () => repository,
				readOperationalRecords: async () => repository.operationalRecords()
			};
		}
	]
];

async function createMigratedDatabase() {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationFiles = [
		'../db/migrations/0001_us001_access_materials.sql',
		'../db/migrations/0002_campaign_record_access_denial_events.sql',
		'../db/migrations/0003_us002_uploads.sql',
		'../db/migrations/0004_us003_vocabulary_hints.sql',
		'../db/migrations/0005_us005_processing_status.sql',
		'../db/migrations/0006_us006_draft_transcripts.sql',
		'../db/migrations/0007_us007_draft_campaign_logs.sql',
		'../db/migrations/0008_us013_campaign_log_draft_revisions.sql',
		'../db/migrations/0009_us015_publication_snapshots.sql',
		'../db/migrations/0010_us016_correction_drafts.sql',
		'../db/migrations/0011_us017_corrected_publications.sql',
		'../db/migrations/0012_us018_unpublished_session_deletions.sql',
		'../db/migrations/0013_us019_abandoned_processing_state.sql',
		'../db/migrations/0014_us019_abandoned_processing_columns.sql'
	];

	for (const migrationFile of migrationFiles) {
		const migrationSql = await readFile(
			fileURLToPath(new URL(migrationFile, import.meta.url)),
			'utf8'
		);
		await client.exec(migrationSql);
	}

	return { client, db };
}

function deterministicOptions() {
	let nextRecord = 1;

	return {
		createOperationalRecordId: () => `processing-op-${nextRecord++}`,
		now: () => '2026-06-12T13:00:00.000Z'
	};
}

function sequenceClock(values: string[]) {
	let next = 0;

	return {
		now: () => values[next++] ?? values.at(-1) ?? '2026-06-12T12:00:00.000Z'
	};
}

function sessionLookup(): ProcessingStatusLookup {
	return {
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}

function jobReference() {
	return {
		jobId: processingJobId('processing-job-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}

function replacementJobReference() {
	return {
		...jobReference(),
		jobId: processingJobId('processing-job-002')
	};
}

function failedJobReference() {
	return {
		jobId: processingJobId('processing-job-failed'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-002')
	};
}
