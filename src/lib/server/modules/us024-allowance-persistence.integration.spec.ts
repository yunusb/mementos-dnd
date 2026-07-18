import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import {
	allowancePersonId,
	createProcessingAllowanceServiceApi,
	moneyMinorUnits,
	processedAudioSeconds,
	processingAllowanceIdempotencyKey,
	processingAllowancePolicy,
	processingAllowanceReservationId,
	processingUsageId,
	type ProcessingAllowancePolicy,
	type ReserveProcessingAllowanceCommand
} from '$lib/modules/session-processing/core/api';
import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import * as schema from '$lib/server/db/schema';
import { applyPostgresMigrations, createPostgresDrizzleConnection } from '$lib/server/db/postgres';
import { DrizzleProcessingAllowanceRepository } from '$lib/server/modules/session-processing/infra/repo-allowance-drizzle';
import { createDrizzleProcessingAllowanceRuntime } from '$lib/server/modules/session-processing/wiring';

const now = '2026-07-18T12:00:00.000Z';

describe('US024-T002 allowance persistence', () => {
	it('applies additive Session Processing allowance tables with integer and privacy constraints', async () => {
		const { client } = await createMigratedDatabase();

		const tables = await client.query<{ table_name: string }>(`
			select table_name
			from information_schema.tables
			where table_schema = 'public'
				and table_name like 'session_processing_allowance_%'
			order by table_name
		`);
		expect(tables.rows.map((row) => row.table_name)).toStrictEqual([
			'session_processing_allowance_attempts',
			'session_processing_allowance_deployment_scopes',
			'session_processing_allowance_policies',
			'session_processing_allowance_reservations',
			'session_processing_allowance_usage',
			'session_processing_allowance_user_scopes'
		]);

		const columns = await client.query<{
			table_name: string;
			column_name: string;
			data_type: string;
		}>(`
			select table_name, column_name, data_type
			from information_schema.columns
			where table_schema = 'public'
				and table_name like 'session_processing_allowance_%'
			order by table_name, ordinal_position
		`);
		const serializedColumns = JSON.stringify(columns.rows);
		expect(serializedColumns).not.toContain('raw_audio');
		expect(serializedColumns).not.toContain('transcript');
		expect(serializedColumns).not.toContain('campaign_log');
		expect(serializedColumns).not.toContain('accepted_upload');
		const integerUnitColumns = columns.rows.filter((column) =>
			[
				'rolling_window_seconds',
				'user_audio_limit_seconds',
				'deployment_cost_limit_minor_units',
				'requested_audio_seconds',
				'requested_cost_minor_units',
				'processed_audio_seconds',
				'cost_minor_units'
			].includes(column.column_name)
		);
		expect(integerUnitColumns).toHaveLength(7);
		expect(new Set(integerUnitColumns.map((column) => column.data_type))).toStrictEqual(
			new Set(['integer'])
		);
	});

	it('round-trips explicit operational policy without hardcoded allowance quantities', async () => {
		const { db } = await createMigratedDatabase();
		const policy = allowancePolicy({
			userAudioLimitSeconds: processedAudioSeconds(7_201),
			deploymentCostLimitMinorUnits: moneyMinorUnits(12_345)
		});
		const { ledger: repository, service } = createDrizzleProcessingAllowanceRuntime({
			db,
			policy,
			clock: { now: () => now }
		});

		await repository.saveProcessingAllowancePolicy(policy, now);

		await expect(repository.getProcessingAllowancePolicy('eur')).resolves.toStrictEqual(policy);
		await expect(
			service.inspectProcessingAllowance({
				personId: allowancePersonId('person-member'),
				requestedAudioSeconds: processedAudioSeconds(0),
				requestedCostMinorUnits: moneyMinorUnits(0),
				currency: 'EUR'
			})
		).resolves.toMatchObject({ status: 'available' });
	});

	it('serializes concurrent reservations and commits durable attempt work with the winner', async () => {
		const { db } = await createMigratedDatabase();
		const policy = allowancePolicy();
		const repository = new DrizzleProcessingAllowanceRepository(db);
		const service = allowanceService(repository, policy);
		const first = reserveCommand({ requestedAudioSeconds: processedAudioSeconds(2_400) });
		const second = reserveCommand({
			jobId: processingJobId('processing-job-002'),
			attemptId: processingAttemptId('attempt-002'),
			reservationId: processingAllowanceReservationId('reservation-002'),
			requestedAudioSeconds: processedAudioSeconds(2_400)
		});

		const results = await Promise.all([
			service.reserveProcessingAllowance(first),
			service.reserveProcessingAllowance(second)
		]);

		expect(results.map((result) => result.status).toSorted()).toStrictEqual([
			'reserved',
			'user_allowance_unavailable'
		]);
		const reservations = await db.select().from(schema.sessionProcessingAllowanceReservations);
		const attempts = await db.select().from(schema.sessionProcessingAllowanceAttempts);
		expect(reservations).toHaveLength(1);
		expect(attempts).toStrictEqual([
			expect.objectContaining({
				reservationId: reservations[0]?.id,
				jobId: reservations[0]?.jobId,
				attemptId: reservations[0]?.attemptId,
				state: 'active'
			})
		]);
	});

	it('serializes deployment reservations across different authenticated users', async () => {
		const { db } = await createMigratedDatabase();
		const policy = allowancePolicy({
			userAudioLimitSeconds: processedAudioSeconds(10_000),
			deploymentCostLimitMinorUnits: moneyMinorUnits(500)
		});
		const firstService = allowanceService(new DrizzleProcessingAllowanceRepository(db), policy);
		const secondService = allowanceService(new DrizzleProcessingAllowanceRepository(db), policy);
		const first = reserveCommand({
			requestedAudioSeconds: processedAudioSeconds(0),
			requestedCostMinorUnits: moneyMinorUnits(300)
		});
		const second = reserveCommand({
			personId: allowancePersonId('person-other-member'),
			jobId: processingJobId('processing-job-002'),
			attemptId: processingAttemptId('attempt-002'),
			reservationId: processingAllowanceReservationId('reservation-002'),
			requestedAudioSeconds: processedAudioSeconds(0),
			requestedCostMinorUnits: moneyMinorUnits(300)
		});

		const results = await Promise.all([
			firstService.reserveProcessingAllowance(first),
			secondService.reserveProcessingAllowance(second)
		]);

		expect(results.map((result) => result.status).toSorted()).toStrictEqual([
			'deployment_ceiling_reached',
			'reserved'
		]);
		expect(await db.select().from(schema.sessionProcessingAllowanceReservations)).toHaveLength(1);
	});

	it('replays reserve and reconciliation after repository restart without duplicate usage', async () => {
		const { db } = await createMigratedDatabase();
		const policy = allowancePolicy();
		const command = reserveCommand();
		const firstService = allowanceService(new DrizzleProcessingAllowanceRepository(db), policy);
		await firstService.reserveProcessingAllowance(command);

		const restartedService = allowanceService(new DrizzleProcessingAllowanceRepository(db), policy);
		await expect(restartedService.reserveProcessingAllowance(command)).resolves.toMatchObject({
			status: 'reserved',
			idempotentReplay: true
		});
		const reconciliation = {
			personId: command.personId,
			idempotencyKey: command.idempotencyKey,
			usageId: processingUsageId('usage-001'),
			outcome: 'failed' as const,
			processedAudioSeconds: processedAudioSeconds(900),
			costMinorUnits: moneyMinorUnits(250),
			currency: 'EUR',
			occurredAt: now
		};
		await expect(
			restartedService.reconcileProcessingAllowance(reconciliation)
		).resolves.toMatchObject({ status: 'reconciled', idempotentReplay: false });

		const secondRestart = allowanceService(new DrizzleProcessingAllowanceRepository(db), policy);
		await expect(secondRestart.reconcileProcessingAllowance(reconciliation)).resolves.toMatchObject(
			{ status: 'reconciled', idempotentReplay: true }
		);
		expect(await db.select().from(schema.sessionProcessingAllowanceUsage)).toHaveLength(1);
		expect(await db.select().from(schema.sessionProcessingAllowanceAttempts)).toStrictEqual([
			expect.objectContaining({ state: 'reconciled' })
		]);
	});

	it('persists unknown outcomes across restart and releases known non-execution idempotently', async () => {
		const { db } = await createMigratedDatabase();
		const policy = allowancePolicy();
		const unknownCommand = reserveCommand();
		const firstService = allowanceService(new DrizzleProcessingAllowanceRepository(db), policy);
		await firstService.reserveProcessingAllowance(unknownCommand);
		await firstService.markProcessingAllowanceOutcomeUnknown({
			personId: unknownCommand.personId,
			idempotencyKey: unknownCommand.idempotencyKey,
			markedAt: now
		});
		await expect(
			db.select().from(schema.sessionProcessingAllowanceReservations)
		).resolves.toStrictEqual([
			expect.objectContaining({
				id: unknownCommand.reservationId,
				status: 'outcome_unknown',
				unknownMarkedAt: now
			})
		]);
		await expect(
			db.select().from(schema.sessionProcessingAllowanceAttempts)
		).resolves.toStrictEqual([
			expect.objectContaining({
				attemptId: unknownCommand.attemptId,
				state: 'outcome_unknown'
			})
		]);

		const restartedService = allowanceService(new DrizzleProcessingAllowanceRepository(db), policy);
		await expect(
			restartedService.releaseProcessingAllowance({
				personId: unknownCommand.personId,
				idempotencyKey: unknownCommand.idempotencyKey,
				reason: 'known_provider_non_execution',
				releasedAt: now
			})
		).resolves.toStrictEqual({ status: 'outcome_unknown_must_reconcile' });

		const releaseCommand = reserveCommand({
			jobId: processingJobId('processing-job-release'),
			attemptId: processingAttemptId('attempt-release'),
			reservationId: processingAllowanceReservationId('reservation-release')
		});
		await restartedService.reserveProcessingAllowance(releaseCommand);
		const release = {
			personId: releaseCommand.personId,
			idempotencyKey: releaseCommand.idempotencyKey,
			reason: 'abandoned_before_provider_dispatch' as const,
			releasedAt: now
		};
		await expect(restartedService.releaseProcessingAllowance(release)).resolves.toStrictEqual({
			status: 'released',
			idempotentReplay: false
		});
		await expect(
			allowanceService(
				new DrizzleProcessingAllowanceRepository(db),
				policy
			).releaseProcessingAllowance(release)
		).resolves.toStrictEqual({ status: 'released', idempotentReplay: true });
	});

	it('rolls back reservation when durable attempt creation cannot commit', async () => {
		const { db } = await createMigratedDatabase();
		const policy = allowancePolicy();
		const service = allowanceService(new DrizzleProcessingAllowanceRepository(db), policy);
		const first = reserveCommand();
		await service.reserveProcessingAllowance(first);
		const conflictingAttempt = reserveCommand({
			reservationId: processingAllowanceReservationId('reservation-conflict'),
			idempotencyKey: processingAllowanceIdempotencyKey({
				jobId: processingJobId('processing-job-conflict'),
				step: 'transcription',
				attemptId: first.attemptId
			}),
			jobId: processingJobId('processing-job-conflict'),
			attemptId: first.attemptId
		});

		await expect(service.reserveProcessingAllowance(conflictingAttempt)).rejects.toThrow();
		const reservations = await db.select().from(schema.sessionProcessingAllowanceReservations);
		expect(reservations.map((reservation) => reservation.id)).toStrictEqual(['reservation-001']);
	});
});

const realPostgresUrl = process.env.US024_POSTGRES_TEST_URL;

describe.skipIf(realPostgresUrl === undefined)('US024-T002 real Postgres concurrency', () => {
	it('prevents two database connections from oversubscribing the same user and deployment scopes', async () => {
		if (realPostgresUrl === undefined) {
			throw new Error('US024_POSTGRES_TEST_URL is required');
		}
		const firstConnection = createPostgresDrizzleConnection(realPostgresUrl);
		const secondConnection = createPostgresDrizzleConnection(realPostgresUrl);
		try {
			await applyPostgresMigrations({
				pool: firstConnection.pool,
				migrationsDirectory: fileURLToPath(new URL('../db/migrations', import.meta.url))
			});
			await firstConnection.pool.query(`
				TRUNCATE
					session_processing_allowance_usage,
					session_processing_allowance_attempts,
					session_processing_allowance_reservations,
					session_processing_allowance_user_scopes,
					session_processing_allowance_deployment_scopes,
					session_processing_allowance_policies
				CASCADE
			`);
			const policy = allowancePolicy();
			const firstService = allowanceService(
				new DrizzleProcessingAllowanceRepository(firstConnection.db),
				policy
			);
			const secondService = allowanceService(
				new DrizzleProcessingAllowanceRepository(secondConnection.db),
				policy
			);
			const first = reserveCommand({ requestedAudioSeconds: processedAudioSeconds(2_400) });
			const second = reserveCommand({
				jobId: processingJobId('processing-job-002'),
				attemptId: processingAttemptId('attempt-002'),
				reservationId: processingAllowanceReservationId('reservation-002'),
				requestedAudioSeconds: processedAudioSeconds(2_400)
			});

			const results = await Promise.all([
				firstService.reserveProcessingAllowance(first),
				secondService.reserveProcessingAllowance(second)
			]);

			expect(results.map((result) => result.status).toSorted()).toStrictEqual([
				'reserved',
				'user_allowance_unavailable'
			]);
			const reservations = await firstConnection.db
				.select()
				.from(schema.sessionProcessingAllowanceReservations);
			expect(reservations).toHaveLength(1);

			await firstConnection.pool.query(`
				TRUNCATE
					session_processing_allowance_usage,
					session_processing_allowance_attempts,
					session_processing_allowance_reservations,
					session_processing_allowance_user_scopes,
					session_processing_allowance_deployment_scopes
				CASCADE
			`);
			const deploymentPolicy = allowancePolicy({
				userAudioLimitSeconds: processedAudioSeconds(10_000),
				deploymentCostLimitMinorUnits: moneyMinorUnits(500)
			});
			const firstDeploymentService = allowanceService(
				new DrizzleProcessingAllowanceRepository(firstConnection.db),
				deploymentPolicy
			);
			const secondDeploymentService = allowanceService(
				new DrizzleProcessingAllowanceRepository(secondConnection.db),
				deploymentPolicy
			);
			const firstDeployment = reserveCommand({
				requestedAudioSeconds: processedAudioSeconds(0),
				requestedCostMinorUnits: moneyMinorUnits(300)
			});
			const secondDeployment = reserveCommand({
				personId: allowancePersonId('person-other-member'),
				jobId: processingJobId('processing-job-002'),
				attemptId: processingAttemptId('attempt-002'),
				reservationId: processingAllowanceReservationId('reservation-002'),
				requestedAudioSeconds: processedAudioSeconds(0),
				requestedCostMinorUnits: moneyMinorUnits(300)
			});
			const deploymentResults = await Promise.all([
				firstDeploymentService.reserveProcessingAllowance(firstDeployment),
				secondDeploymentService.reserveProcessingAllowance(secondDeployment)
			]);

			expect(deploymentResults.map((result) => result.status).toSorted()).toStrictEqual([
				'deployment_ceiling_reached',
				'reserved'
			]);
			expect(
				await firstConnection.db.select().from(schema.sessionProcessingAllowanceReservations)
			).toHaveLength(1);
		} finally {
			await Promise.all([firstConnection.close(), secondConnection.close()]);
		}
	});
});

function allowanceService(
	repository: DrizzleProcessingAllowanceRepository,
	policy: ProcessingAllowancePolicy
) {
	return createProcessingAllowanceServiceApi({
		ledger: repository,
		policy,
		clock: { now: () => now }
	});
}

function allowancePolicy(
	overrides: Partial<ProcessingAllowancePolicy> = {}
): ProcessingAllowancePolicy {
	return processingAllowancePolicy({
		rollingWindowSeconds: 30 * 24 * 60 * 60,
		userAudioLimitSeconds: processedAudioSeconds(3_600),
		deploymentCostLimitMinorUnits: moneyMinorUnits(10_000),
		currency: 'EUR',
		...overrides
	});
}

function reserveCommand(
	overrides: Partial<ReserveProcessingAllowanceCommand> = {}
): ReserveProcessingAllowanceCommand {
	const reference = {
		personId: allowancePersonId('person-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		jobId: processingJobId('processing-job-001'),
		attemptId: processingAttemptId('attempt-001'),
		step: 'transcription' as const,
		reservationId: processingAllowanceReservationId('reservation-001'),
		requestedAudioSeconds: processedAudioSeconds(1_200),
		requestedCostMinorUnits: moneyMinorUnits(300),
		currency: 'EUR',
		...overrides
	};
	return {
		...reference,
		idempotencyKey:
			overrides.idempotencyKey ??
			processingAllowanceIdempotencyKey({
				jobId: reference.jobId,
				step: reference.step,
				attemptId: reference.attemptId
			})
	};
}

async function createMigratedDatabase() {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationFiles = [
		'0001_us001_access_materials.sql',
		'0002_campaign_record_access_denial_events.sql',
		'0003_us002_uploads.sql',
		'0004_us003_vocabulary_hints.sql',
		'0005_us005_processing_status.sql',
		'0006_us006_draft_transcripts.sql',
		'0007_us007_draft_campaign_logs.sql',
		'0008_us013_campaign_log_draft_revisions.sql',
		'0009_us015_publication_snapshots.sql',
		'0010_us016_correction_drafts.sql',
		'0011_us017_corrected_publications.sql',
		'0012_us018_unpublished_session_deletions.sql',
		'0013_us019_abandoned_processing_state.sql',
		'0014_us019_abandoned_processing_columns.sql',
		'0015_us020_processing_queue.sql',
		'0016_us020_audio_chunks.sql',
		'0017_us020_audio_chunk_provider_metadata.sql',
		'0018_us020_campaign_log_generation_attempts.sql',
		'0019_us020_better_auth_identity.sql',
		'0020_us024_processing_allowance.sql',
		'0021_us024_retained_audio_activation.sql',
		'0022_us024_worker_attempt_accounting.sql',
		'0024_us025_processing_safety.sql'
	];

	for (const migrationFile of migrationFiles) {
		const migrationSql = await readFile(
			fileURLToPath(new URL(`../db/migrations/${migrationFile}`, import.meta.url)),
			'utf8'
		);
		await client.exec(migrationSql);
	}

	return { client, db };
}
