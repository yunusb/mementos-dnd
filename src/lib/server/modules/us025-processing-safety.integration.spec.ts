import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import { authenticatedPerson } from '$lib/modules/membership-and-access/core/domain/entities';
import { authenticatedPersonId } from '$lib/modules/membership-and-access/core/domain/value-objects';
import { createMembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/service';
import { createOperatorAccessRemoteHandlers } from '$lib/modules/membership-and-access/adapters/drivers/remote/operator-access.adapter';
import { createProcessingSafetyRemoteHandlers } from '$lib/modules/session-processing/adapters/drivers/remote/processing-safety.adapter';
import {
	allowancePersonId,
	allowanceIdempotencyKey,
	createProcessingAllowanceServiceApi,
	moneyMinorUnits,
	processedAudioSeconds,
	processingAllowanceIdempotencyKey,
	processingAllowancePolicy,
	processingAllowanceReservationId
} from '$lib/modules/session-processing/core/api';
import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import * as schema from '$lib/server/db/schema';
import { applyPostgresMigrations, createPostgresDrizzleConnection } from '$lib/server/db/postgres';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { DrizzleCampaignMembershipReader } from '$lib/server/modules/membership-and-access/infra/repo-drizzle';
import { DrizzleOperatorGrantRepository } from '$lib/server/modules/membership-and-access/infra/repo-operator-grants-drizzle';
import { DrizzleProcessingAllowanceRepository } from '$lib/server/modules/session-processing/infra/repo-allowance-drizzle';
import { createDrizzleProcessingSafetyServiceApi } from '$lib/server/modules/session-processing/processing-safety-wiring';
import { HmacOperationalReferenceRedactor } from '$lib/server/security/hmac-operational-reference';

const bootstrappedAt = '2026-07-18T15:00:00.000Z';
const deniedAt = '2026-07-18T15:05:00.000Z';
const actedAt = '2026-07-18T15:10:00.000Z';
const referenceSecret = 'us025-processing-safety-reference-secret-0001';

describe('US025-T003 processing safety persistence and remote boundary', () => {
	it('keeps the operator tables content-free and constrained to operational references', async () => {
		const { client } = await createMigratedDatabase();
		const columns = await client.query<{ table_name: string; column_name: string }>(`
			select table_name, column_name
			from information_schema.columns
			where table_schema = 'public'
				and table_name in (
					'session_processing_one_attempt_overrides',
					'session_processing_safety_audit'
				)
			order by table_name, ordinal_position
		`);
		const serializedColumns = JSON.stringify(columns.rows.map((row) => row.column_name));
		expect(serializedColumns).not.toMatch(
			/campaign|session|audio_reference|transcript|chronicle|prompt|storage/i
		);
		expect(columns.rows).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ column_name: 'actor_person_id' }),
				expect.objectContaining({ column_name: 'target_attempt_id' })
			])
		);
	});

	it('authorizes through the authenticated remote boundary and consumes exactly one override on retry', async () => {
		const { db } = await createMigratedDatabase();
		await seedBetterAuthUsers(db, ['person-operator', 'person-member']);
		const membership = await bootstrapOperator(db);
		const allowance = await createAllowance(db, {
			userAudioLimitSeconds: 0,
			deploymentCostLimitMinorUnits: 1_000,
			now: deniedAt
		});
		const activationCommand = retainedAudioActivation('member-denied', 300, 150);
		await expect(
			allowance.service.activateRetainedAudioProcessing(activationCommand)
		).resolves.toMatchObject({
			status: 'user_allowance_unavailable'
		});

		const processingSafety = createDrizzleProcessingSafetyServiceApi({
			db,
			membershipAndAccess: membership,
			referenceSecret,
			clock: { now: () => actedAt }
		});
		const handlers = createProcessingSafetyRemoteHandlers({
			getProcessingSafety: () => processingSafety,
			getCaller: () => ({ personId: 'person-operator' })
		});
		const inspection = await handlers.inspectProcessingSafety({ currency: 'EUR' });
		expect(inspection).toMatchObject({
			ok: true,
			pendingOverrides: [
				expect.objectContaining({
					state: 'user_allowance_unavailable',
					overrideStatus: 'none',
					audioSeconds: 300,
					costMinorUnits: 150
				})
			]
		});
		if (!inspection.ok || !('pendingOverrides' in inspection)) {
			throw new Error('Expected an authorized processing safety view.');
		}
		const attemptReference = inspection.pendingOverrides[0]?.attemptReference;
		expect(attemptReference).toMatch(/^att_[A-Za-z0-9_-]{16}$/);
		expect(JSON.stringify(inspection)).not.toContain('person-member');
		expect(JSON.stringify(inspection)).not.toContain('member-denied');

		await expect(
			handlers.authorizeOneAttemptOverride({
				currency: 'EUR',
				attemptReference,
				reason: 'One retry after validating the corrected duration.'
			})
		).resolves.toStrictEqual({ ok: true, outcome: 'authorized' });
		await expect(
			allowance.service.activateRetainedAudioProcessing(activationCommand)
		).resolves.toMatchObject({
			status: 'processing_started',
			idempotentReplay: false
		});
		await expect(
			allowance.service.activateRetainedAudioProcessing(activationCommand)
		).resolves.toMatchObject({
			status: 'processing_started',
			idempotentReplay: true
		});

		const [override] = await db.select().from(schema.sessionProcessingOneAttemptOverrides);
		expect(override).toMatchObject({
			status: 'consumed',
			actorPersonId: 'person-operator',
			personId: 'person-member',
			reason: 'One retry after validating the corrected duration.',
			consumedAt: actedAt
		});
		const [reservation] = await db.select().from(schema.sessionProcessingAllowanceReservations);
		expect(reservation).toMatchObject({
			overrideActorId: 'person-operator',
			overrideReason: 'One retry after validating the corrected duration.',
			status: 'active'
		});
		expect(
			(await db.select().from(schema.sessionProcessingSafetyAudit)).map((row) => row.event)
		).toStrictEqual(['one_attempt_override_authorized', 'one_attempt_override_consumed']);
	});

	it('cannot authorize past current deployment headroom and audits the denied action', async () => {
		const { db } = await createMigratedDatabase();
		await seedBetterAuthUsers(db, ['person-operator', 'person-member']);
		const membership = await bootstrapOperator(db);
		const allowance = await createAllowance(db, {
			userAudioLimitSeconds: 0,
			deploymentCostLimitMinorUnits: 100,
			now: deniedAt
		});
		await allowance.service.activateRetainedAudioProcessing(
			retainedAudioActivation('ceiling', 60, 80)
		);
		await db.insert(schema.sessionProcessingAllowanceReservations).values({
			id: 'reservation-concurrent-headroom',
			idempotencyKey: 'allowance-concurrent-headroom',
			personId: 'person-concurrent',
			campaignId: 'campaign-concurrent',
			sessionId: 'session-concurrent',
			jobId: 'job-concurrent',
			attemptId: 'attempt-concurrent',
			step: 'campaign_log_generation',
			requestedAudioSeconds: 0,
			requestedCostMinorUnits: 30,
			currency: 'EUR',
			status: 'active',
			overrideActorId: null,
			overrideReason: null,
			releaseReason: null,
			releasedAt: null,
			unknownMarkedAt: null,
			createdAt: deniedAt,
			updatedAt: deniedAt
		});
		const safety = createDrizzleProcessingSafetyServiceApi({
			db,
			membershipAndAccess: membership,
			referenceSecret,
			clock: { now: () => actedAt }
		});
		const inspection = await safety.inspectProcessingSafety({
			actorPersonId: allowancePersonId('person-operator'),
			currency: 'EUR'
		});
		if (!inspection.ok) throw new Error('Expected operator access.');

		await expect(
			safety.authorizeOneAttemptOverride({
				actorPersonId: allowancePersonId('person-operator'),
				currency: 'EUR',
				attemptReference: inspection.pendingOverrides[0]!.attemptReference,
				reason: 'Incident retry cannot bypass the deployment ceiling.'
			})
		).resolves.toStrictEqual({ ok: false, reason: 'deployment_ceiling_reached' });
		expect(await db.select().from(schema.sessionProcessingOneAttemptOverrides)).toHaveLength(0);
		expect(await db.select().from(schema.sessionProcessingSafetyAudit)).toStrictEqual([
			expect.objectContaining({ event: 'one_attempt_override_ceiling_denied' })
		]);
	});

	it('serializes ceiling revisions and denies a revoked caller on the next remote action', async () => {
		const { db } = await createMigratedDatabase();
		await seedBetterAuthUsers(db, ['person-operator']);
		const membership = await bootstrapOperator(db);
		const allowance = await createAllowance(db, {
			userAudioLimitSeconds: 300,
			deploymentCostLimitMinorUnits: 1_000,
			now: deniedAt
		});
		const safety = createDrizzleProcessingSafetyServiceApi({
			db,
			membershipAndAccess: membership,
			referenceSecret,
			clock: { now: () => actedAt }
		});
		const command = {
			actorPersonId: allowancePersonId('person-operator'),
			currency: 'EUR',
			expectedRevision: 1,
			deploymentCostLimitMinorUnits: 1_500,
			reason: 'Approved safety ceiling update.'
		};
		const outcomes = await Promise.all([
			safety.changeDeploymentCeiling(command),
			safety.changeDeploymentCeiling(command)
		]);
		expect(outcomes).toEqual(
			expect.arrayContaining([
				{ ok: true, outcome: 'changed', revision: 2 },
				{ ok: false, reason: 'policy_conflict', revision: 2 }
			])
		);
		await expect(
			allowance.service.reserveProcessingAllowance({
				personId: allowancePersonId('person-operator'),
				campaignId: campaignId('campaign-dynamic-policy'),
				sessionId: campaignSessionId('session-dynamic-policy'),
				jobId: processingJobId('job-dynamic-policy'),
				attemptId: processingAttemptId('attempt-dynamic-policy'),
				step: 'campaign_log_generation',
				reservationId: processingAllowanceReservationId('reservation-dynamic-policy'),
				idempotencyKey: allowanceIdempotencyKey('allowance-dynamic-policy'),
				requestedAudioSeconds: processedAudioSeconds(0),
				requestedCostMinorUnits: moneyMinorUnits(1_200),
				currency: 'EUR'
			})
		).resolves.toMatchObject({ status: 'reserved' });

		await membership.revokeOperatorAuthority({
			actor: authenticatedPerson(authenticatedPersonId('person-operator')),
			personId: authenticatedPersonId('person-operator')
		});
		await expect(
			safety.inspectProcessingSafety({
				actorPersonId: allowancePersonId('person-operator'),
				currency: 'EUR'
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'operator_authority_required',
			denialBehavior: 'conceal_operational_facts'
		});
		expect(await db.select().from(schema.sessionProcessingSafetyAudit)).toStrictEqual([
			expect.objectContaining({
				event: 'deployment_ceiling_changed',
				previousCostLimitMinorUnits: 1_000,
				nextCostLimitMinorUnits: 1_500
			})
		]);
	});

	it('keeps the access ledger redacted and applies durable grant, revoke, and immediate self-revocation', async () => {
		const { db } = await createMigratedDatabase();
		await seedBetterAuthUsers(db, ['person-operator', 'person-target', 'person-outsider']);
		const membership = await bootstrapOperator(db);
		await expect(
			membership.grantOperatorAuthority({
				actor: authenticatedPerson(authenticatedPersonId('person-operator')),
				personId: authenticatedPersonId('person-target')
			})
		).resolves.toMatchObject({ ok: true, outcome: 'granted' });
		const redactor = new HmacOperationalReferenceRedactor(referenceSecret);
		const referencePort = {
			redactPerson: (personId: string) => redactor.redact('person', personId, 'usr')
		};
		const outsider = createOperatorAccessRemoteHandlers({
			getMembershipAndAccess: () => membership,
			redactor: referencePort,
			getCaller: () => ({ personId: 'person-outsider' })
		});
		await expect(outsider.inspectOperatorAccess()).resolves.toStrictEqual({
			ok: false,
			reason: 'operator_authority_required',
			denialBehavior: 'conceal_operational_facts'
		});

		const operator = createOperatorAccessRemoteHandlers({
			getMembershipAndAccess: () => membership,
			redactor: referencePort,
			getCaller: () => ({ personId: 'person-operator' })
		});
		const firstView = await operator.inspectOperatorAccess();
		expect(firstView).toMatchObject({
			ok: true,
			grants: [
				expect.objectContaining({ status: 'active' }),
				expect.objectContaining({ status: 'active' })
			]
		});
		expect(JSON.stringify(firstView)).not.toMatch(/person-operator|person-target|person-outsider/);
		if (!firstView.ok || !('grants' in firstView)) {
			throw new Error('Expected a redacted operator access view.');
		}
		const targetReference = firstView.grants.find(
			(grant) => grant.personReference !== firstView.currentActorReference
		)?.personReference;
		expect(targetReference).toMatch(/^usr_[A-Za-z0-9_-]{16}$/);

		await expect(
			operator.changeOperatorAccess({ personReference: targetReference, action: 'revoke' })
		).resolves.toStrictEqual({ ok: true, outcome: 'revoked' });
		await expect(
			operator.changeOperatorAccess({ personReference: targetReference, action: 'grant' })
		).resolves.toStrictEqual({ ok: true, outcome: 'granted' });
		const targetRows = await db
			.select()
			.from(schema.membershipOperatorAuthorityAudit)
			.where(eq(schema.membershipOperatorAuthorityAudit.personId, 'person-target'));
		expect(targetRows.map((row) => row.eventType)).toStrictEqual([
			'operator_authority_granted',
			'operator_authority_revoked',
			'operator_authority_granted'
		]);

		await expect(
			operator.changeOperatorAccess({
				personReference: firstView.currentActorReference,
				action: 'revoke'
			})
		).resolves.toStrictEqual({ ok: true, outcome: 'revoked' });
		await expect(operator.inspectOperatorAccess()).resolves.toStrictEqual({
			ok: false,
			reason: 'operator_authority_required',
			denialBehavior: 'conceal_operational_facts'
		});
	});
});

const realPostgresUrl = process.env.US025_POSTGRES_TEST_URL;

describe.skipIf(realPostgresUrl === undefined)(
	'US025-T003 real PostgreSQL processing safety',
	() => {
		it('persists and consumes a redacted one-attempt override on PostgreSQL', async () => {
			if (realPostgresUrl === undefined) throw new Error('US025_POSTGRES_TEST_URL is required.');
			const connection = createPostgresDrizzleConnection(realPostgresUrl);
			try {
				await applyPostgresMigrations({
					pool: connection.pool,
					migrationsDirectory: fileURLToPath(new URL('../db/migrations', import.meta.url))
				});
				await connection.pool.query('TRUNCATE TABLE "user" CASCADE');
				await seedBetterAuthUsers(connection.db, ['person-operator', 'person-member']);
				const membership = await bootstrapOperator(connection.db);
				const allowance = await createAllowance(connection.db, {
					userAudioLimitSeconds: 0,
					deploymentCostLimitMinorUnits: 1_000,
					now: deniedAt
				});
				const activation = retainedAudioActivation('postgres-real-path', 60, 40);
				await allowance.service.activateRetainedAudioProcessing(activation);
				const safety = createDrizzleProcessingSafetyServiceApi({
					db: connection.db,
					membershipAndAccess: membership,
					referenceSecret,
					clock: { now: () => actedAt }
				});
				const view = await safety.inspectProcessingSafety({
					actorPersonId: allowancePersonId('person-operator'),
					currency: 'EUR'
				});
				if (!view.ok) throw new Error('Expected operator access.');
				await expect(
					safety.authorizeOneAttemptOverride({
						actorPersonId: allowancePersonId('person-operator'),
						currency: 'EUR',
						attemptReference: view.pendingOverrides[0]!.attemptReference,
						reason: 'PostgreSQL real-path recovery authorization.'
					})
				).resolves.toStrictEqual({ ok: true, outcome: 'authorized' });
				await expect(
					allowance.service.activateRetainedAudioProcessing(activation)
				).resolves.toMatchObject({
					status: 'processing_started'
				});
				expect(
					await connection.db.select().from(schema.sessionProcessingOneAttemptOverrides)
				).toStrictEqual([expect.objectContaining({ status: 'consumed' })]);
			} finally {
				await connection.close();
			}
		});
	}
);

async function createAllowance(
	db: Us001DrizzleDatabase,
	input: { userAudioLimitSeconds: number; deploymentCostLimitMinorUnits: number; now: string }
) {
	const policy = processingAllowancePolicy({
		rollingWindowSeconds: 2_592_000,
		userAudioLimitSeconds: processedAudioSeconds(input.userAudioLimitSeconds),
		deploymentCostLimitMinorUnits: moneyMinorUnits(input.deploymentCostLimitMinorUnits),
		currency: 'EUR'
	});
	const ledger = new DrizzleProcessingAllowanceRepository(db);
	await ledger.saveProcessingAllowancePolicy(policy, input.now);
	return {
		ledger,
		service: createProcessingAllowanceServiceApi({
			ledger,
			activationReader: ledger,
			retainedAudioLifecycle: ledger,
			clock: { now: () => actedAt },
			policy
		})
	};
}

function retainedAudioActivation(reference: string, audioSeconds: number, costMinorUnits: number) {
	const jobId = processingJobId(`job-${reference}`);
	const attemptId = processingAttemptId(`attempt-${reference}`);
	return {
		personId: allowancePersonId('person-member'),
		campaignId: campaignId(`campaign-${reference}`),
		sessionId: campaignSessionId(`session-${reference}`),
		jobId,
		attemptId,
		reservationId: processingAllowanceReservationId(`reservation-${reference}`),
		idempotencyKey: processingAllowanceIdempotencyKey({
			jobId,
			step: 'transcription' as const,
			attemptId
		}),
		rawAudio: {
			referenceId: `raw-${reference}`,
			storageKey: `private/${reference}`,
			fileName: 'private-audio.ogg',
			contentType: 'audio/ogg',
			sizeBytes: 1_024,
			durationSeconds: audioSeconds
		},
		vocabularyContext: { primaryLanguage: 'fr', preferredVocabulary: [] },
		requestedCostMinorUnits: moneyMinorUnits(costMinorUnits),
		currency: 'EUR',
		queuedAt: actedAt,
		maxAttempts: 3
	};
}

async function bootstrapOperator(db: Us001DrizzleDatabase) {
	const repository = new DrizzleOperatorGrantRepository(db);
	await repository.bootstrapOperatorAuthority({
		actorPersonId: authenticatedPersonId('person-operator'),
		personId: authenticatedPersonId('person-operator'),
		occurredAt: bootstrappedAt,
		mode: 'bootstrap'
	});
	return createMembershipAndAccessServiceApi({
		campaignMemberships: new DrizzleCampaignMembershipReader(db),
		operatorGrants: repository,
		operatorGrantChanges: repository,
		operatorGrantLedger: repository,
		clock: { now: () => actedAt }
	});
}

async function createMigratedDatabase() {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationsDirectory = fileURLToPath(new URL('../db/migrations', import.meta.url));
	for (const fileName of (await readdir(migrationsDirectory)).toSorted()) {
		if (!fileName.endsWith('.sql')) continue;
		await client.exec(await readFile(`${migrationsDirectory}/${fileName}`, 'utf8'));
	}
	return { client, db };
}

async function seedBetterAuthUsers(db: Us001DrizzleDatabase, personIds: readonly string[]) {
	for (const [index, personId] of personIds.entries()) {
		await db.insert(schema.betterAuthUser).values({
			id: personId,
			name: `Synthetic person ${index + 1}`,
			email: `safety-${index + 1}@example.invalid`,
			emailVerified: true,
			createdAt: new Date(bootstrappedAt),
			updatedAt: new Date(bootstrappedAt)
		});
	}
}
