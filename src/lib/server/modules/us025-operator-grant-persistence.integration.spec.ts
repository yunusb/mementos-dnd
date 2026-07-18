import { execFile } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import {
	authenticatedPerson,
	campaignMaterial
} from '$lib/modules/membership-and-access/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId
} from '$lib/modules/membership-and-access/core/domain/value-objects';
import { createMembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/service';
import * as schema from '$lib/server/db/schema';
import { applyPostgresMigrations, createPostgresDrizzleConnection } from '$lib/server/db/postgres';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { DrizzleCampaignMembershipReader } from '$lib/server/modules/membership-and-access/infra/repo-drizzle';
import { DrizzleOperatorGrantRepository } from '$lib/server/modules/membership-and-access/infra/repo-operator-grants-drizzle';
import { runOperatorGrantAdminCommand } from '$lib/server/modules/membership-and-access/operator-grant-admin';

const bootstrapAt = '2026-07-18T14:00:00.000Z';
const changedAt = '2026-07-18T14:05:00.000Z';
const execFileAsync = promisify(execFile);

describe('US025-T002 Operator Grant persistence', () => {
	it('applies additive provider-independent grant and audit tables with identity and privacy constraints', async () => {
		expect.hasAssertions();

		const { client } = await createMigratedDatabase();
		const tables = await client.query<{ table_name: string }>(`
			select table_name
			from information_schema.tables
			where table_schema = 'public'
				and table_name like 'membership_operator_%'
			order by table_name
		`);
		expect(tables.rows.map((row) => row.table_name)).toStrictEqual([
			'membership_operator_administration_scope',
			'membership_operator_authority_audit',
			'membership_operator_grants'
		]);

		const columns = await client.query<{ table_name: string; column_name: string }>(`
			select table_name, column_name
			from information_schema.columns
			where table_schema = 'public'
				and table_name like 'membership_operator_%'
			order by table_name, ordinal_position
		`);
		const serialized = JSON.stringify(columns.rows);
		expect(serialized).not.toMatch(/campaign|session|audio|transcript|chronicle|provider|prompt/i);
		expect(columns.rows).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					table_name: 'membership_operator_grants',
					column_name: 'person_id'
				}),
				expect.objectContaining({
					table_name: 'membership_operator_authority_audit',
					column_name: 'actor_person_id'
				})
			])
		);
	});

	it('bootstraps an existing Better Auth subject once and resolves authority after restart', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		await seedBetterAuthUsers(db, ['person-local-admin']);
		const repository = new DrizzleOperatorGrantRepository(db);

		await expect(
			repository.bootstrapOperatorAuthority({
				actorPersonId: authenticatedPersonId('person-local-admin'),
				personId: authenticatedPersonId('person-local-admin'),
				occurredAt: bootstrapAt,
				mode: 'bootstrap'
			})
		).resolves.toMatchObject({
			ok: true,
			outcome: 'bootstrapped',
			grant: {
				personId: authenticatedPersonId('person-local-admin'),
				status: 'active',
				revision: 1,
				grantedAt: bootstrapAt,
				grantedBy: authenticatedPersonId('person-local-admin')
			},
			auditFact: {
				eventType: 'operator_authority_bootstrapped',
				revision: 1,
				occurredAt: bootstrapAt
			}
		});

		await expect(
			repository.bootstrapOperatorAuthority({
				actorPersonId: authenticatedPersonId('person-local-admin'),
				personId: authenticatedPersonId('person-local-admin'),
				occurredAt: changedAt,
				mode: 'bootstrap'
			})
		).resolves.toStrictEqual({ ok: false, reason: 'operator_grants_already_initialized' });

		const restartedRepository = new DrizzleOperatorGrantRepository(db);
		const restartedService = createMembershipAndAccessServiceApi({
			campaignMemberships: new DrizzleCampaignMembershipReader(db),
			operatorGrants: restartedRepository,
			operatorGrantChanges: restartedRepository
		});
		await expect(
			restartedService.resolveOperatorAuthority({
				person: authenticatedPerson(authenticatedPersonId('person-local-admin')),
				action: 'manage_operator_grants'
			})
		).resolves.toMatchObject({
			allowed: true,
			reason: 'current_operator_grant',
			authority: { grantRevision: 1 }
		});
		expect(await db.select().from(schema.membershipOperatorGrants)).toHaveLength(1);
		expect(await db.select().from(schema.membershipOperatorAuthorityAudit)).toHaveLength(1);
	});

	it('serializes concurrent first-operator bootstrap attempts through the global scope', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		await seedBetterAuthUsers(db, ['person-first-admin', 'person-second-admin']);
		const repository = new DrizzleOperatorGrantRepository(db);

		const outcomes = await Promise.all([
			repository.bootstrapOperatorAuthority({
				actorPersonId: authenticatedPersonId('person-first-admin'),
				personId: authenticatedPersonId('person-first-admin'),
				occurredAt: bootstrapAt,
				mode: 'bootstrap'
			}),
			repository.bootstrapOperatorAuthority({
				actorPersonId: authenticatedPersonId('person-second-admin'),
				personId: authenticatedPersonId('person-second-admin'),
				occurredAt: bootstrapAt,
				mode: 'bootstrap'
			})
		]);

		expect(
			outcomes.map((result) => (result.ok ? result.outcome : result.reason)).toSorted()
		).toStrictEqual(['bootstrapped', 'operator_grants_already_initialized']);
		expect(await db.select().from(schema.membershipOperatorGrants)).toHaveLength(1);
		expect(await db.select().from(schema.membershipOperatorAuthorityAudit)).toHaveLength(1);
	});

	it('persists attributed grant and revocation atomically while campaign access stays denied', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		await seedBetterAuthUsers(db, ['person-local-admin', 'person-operator']);
		const repository = new DrizzleOperatorGrantRepository(db);
		await repository.bootstrapOperatorAuthority({
			actorPersonId: authenticatedPersonId('person-local-admin'),
			personId: authenticatedPersonId('person-local-admin'),
			occurredAt: bootstrapAt,
			mode: 'bootstrap'
		});
		const service = createMembershipAndAccessServiceApi({
			campaignMemberships: new DrizzleCampaignMembershipReader(db),
			operatorGrants: repository,
			operatorGrantChanges: repository,
			clock: { now: () => changedAt }
		});

		await expect(
			service.grantOperatorAuthority({
				actor: authenticatedPerson(authenticatedPersonId('person-local-admin')),
				personId: authenticatedPersonId('person-operator')
			})
		).resolves.toMatchObject({ ok: true, outcome: 'granted', grant: { revision: 1 } });

		const operator = authenticatedPerson(authenticatedPersonId('person-operator'));
		await expect(
			service.authorizeCampaignMaterialAccess({
				person: operator,
				material: campaignMaterial({
					campaignId: campaignId('campaign-private'),
					sessionId: campaignSessionId('session-private'),
					materialType: 'draft_transcript'
				}),
				action: 'read'
			})
		).resolves.toMatchObject({ allowed: false, reason: 'not_campaign_member' });

		await expect(
			service.revokeOperatorAuthority({
				actor: authenticatedPerson(authenticatedPersonId('person-local-admin')),
				personId: authenticatedPersonId('person-operator')
			})
		).resolves.toMatchObject({ ok: true, outcome: 'revoked', grant: { revision: 2 } });

		const restarted = createMembershipAndAccessServiceApi({
			campaignMemberships: new DrizzleCampaignMembershipReader(db),
			operatorGrants: new DrizzleOperatorGrantRepository(db)
		});
		await expect(
			restarted.resolveOperatorAuthority({
				person: operator,
				action: 'inspect_processing_safety'
			})
		).resolves.toMatchObject({ allowed: false, reason: 'operator_authority_required' });

		const audit = await db
			.select()
			.from(schema.membershipOperatorAuthorityAudit)
			.orderBy(
				schema.membershipOperatorAuthorityAudit.personId,
				schema.membershipOperatorAuthorityAudit.revision
			);
		expect(audit).toHaveLength(3);
		expect(audit.map((fact) => fact.eventType)).toStrictEqual([
			'operator_authority_bootstrapped',
			'operator_authority_granted',
			'operator_authority_revoked'
		]);
		expect(audit.every((fact) => fact.actorPersonId === 'person-local-admin')).toBe(true);
	});

	it('rejects unknown authenticated subjects without partial grants or audit facts', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		await seedBetterAuthUsers(db, ['person-local-admin']);
		const repository = new DrizzleOperatorGrantRepository(db);
		await repository.bootstrapOperatorAuthority({
			actorPersonId: authenticatedPersonId('person-local-admin'),
			personId: authenticatedPersonId('person-local-admin'),
			occurredAt: bootstrapAt,
			mode: 'bootstrap'
		});
		const service = createMembershipAndAccessServiceApi({
			campaignMemberships: new DrizzleCampaignMembershipReader(db),
			operatorGrants: repository,
			operatorGrantChanges: repository,
			clock: { now: () => changedAt }
		});

		await expect(
			service.grantOperatorAuthority({
				actor: authenticatedPerson(authenticatedPersonId('person-local-admin')),
				personId: authenticatedPersonId('person-missing')
			})
		).resolves.toStrictEqual({ ok: false, reason: 'operator_subject_not_found' });
		expect(await db.select().from(schema.membershipOperatorGrants)).toHaveLength(1);
		expect(await db.select().from(schema.membershipOperatorAuthorityAudit)).toHaveLength(1);
	});

	it('serializes concurrent duplicate grants into one target revision and one audit fact', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		await seedBetterAuthUsers(db, ['person-local-admin', 'person-operator']);
		const repository = new DrizzleOperatorGrantRepository(db);
		await repository.bootstrapOperatorAuthority({
			actorPersonId: authenticatedPersonId('person-local-admin'),
			personId: authenticatedPersonId('person-local-admin'),
			occurredAt: bootstrapAt,
			mode: 'bootstrap'
		});
		const service = createMembershipAndAccessServiceApi({
			campaignMemberships: new DrizzleCampaignMembershipReader(db),
			operatorGrants: repository,
			operatorGrantChanges: repository,
			clock: { now: () => changedAt }
		});
		const command = {
			actor: authenticatedPerson(authenticatedPersonId('person-local-admin')),
			personId: authenticatedPersonId('person-operator')
		};

		const outcomes = await Promise.all([
			service.grantOperatorAuthority(command),
			service.grantOperatorAuthority(command)
		]);
		expect(
			outcomes.map((result) => (result.ok ? result.outcome : result.reason)).toSorted()
		).toStrictEqual(['already_granted', 'granted']);
		expect(
			(await db.select().from(schema.membershipOperatorGrants)).filter(
				(grant) => grant.personId === 'person-operator'
			)
		).toStrictEqual([expect.objectContaining({ status: 'active', revision: 1 })]);
		expect(
			(await db.select().from(schema.membershipOperatorAuthorityAudit)).filter(
				(fact) => fact.personId === 'person-operator'
			)
		).toHaveLength(1);
	});

	it('recovers only when no current operator exists and records a distinct audit fact', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		await seedBetterAuthUsers(db, ['person-local-admin']);
		const repository = new DrizzleOperatorGrantRepository(db);
		await repository.bootstrapOperatorAuthority({
			actorPersonId: authenticatedPersonId('person-local-admin'),
			personId: authenticatedPersonId('person-local-admin'),
			occurredAt: bootstrapAt,
			mode: 'bootstrap'
		});

		await expect(
			repository.bootstrapOperatorAuthority({
				actorPersonId: authenticatedPersonId('person-local-admin'),
				personId: authenticatedPersonId('person-local-admin'),
				occurredAt: changedAt,
				mode: 'recover'
			})
		).resolves.toStrictEqual({ ok: false, reason: 'active_operator_exists' });

		const service = createMembershipAndAccessServiceApi({
			campaignMemberships: new DrizzleCampaignMembershipReader(db),
			operatorGrants: repository,
			operatorGrantChanges: repository,
			clock: { now: () => changedAt }
		});
		await service.revokeOperatorAuthority({
			actor: authenticatedPerson(authenticatedPersonId('person-local-admin')),
			personId: authenticatedPersonId('person-local-admin')
		});

		await expect(
			repository.bootstrapOperatorAuthority({
				actorPersonId: authenticatedPersonId('person-local-admin'),
				personId: authenticatedPersonId('person-local-admin'),
				occurredAt: '2026-07-18T14:10:00.000Z',
				mode: 'recover'
			})
		).resolves.toMatchObject({
			ok: true,
			outcome: 'recovered',
			grant: { status: 'active', revision: 3 },
			auditFact: { eventType: 'operator_authority_recovered', revision: 3 }
		});
	});

	it('returns masked metadata-only administrative command output', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		await seedBetterAuthUsers(db, ['person-secret-local-admin']);

		const output = await runOperatorGrantAdminCommand({
			db,
			action: 'bootstrap',
			actorPersonId: 'person-secret-local-admin',
			personId: 'person-secret-local-admin',
			now: bootstrapAt
		});

		expect(output).toMatchObject({
			ok: true,
			action: 'bootstrap',
			outcome: 'bootstrapped',
			personReference: '[redacted]',
			actorReference: '[redacted]',
			revision: 1
		});
		const serialized = JSON.stringify(output);
		expect(serialized).not.toContain('person-secret-local-admin');
		expect(serialized).not.toMatch(/database|token|secret|campaign|session/i);
	});
});

const realPostgresUrl = process.env.US025_POSTGRES_TEST_URL;

describe.skipIf(realPostgresUrl === undefined)(
	'US025-T002 real PostgreSQL administrative command',
	() => {
		it('applies migrations and bootstraps through the masked executable driver', async () => {
			expect.hasAssertions();
			if (realPostgresUrl === undefined) throw new Error('US025_POSTGRES_TEST_URL is required.');

			const connection = createPostgresDrizzleConnection(realPostgresUrl);
			const syntheticPersonId = 'person-us025-command-smoke';
			try {
				await applyPostgresMigrations({
					pool: connection.pool,
					migrationsDirectory: fileURLToPath(new URL('../db/migrations', import.meta.url))
				});
				await expect(
					applyPostgresMigrations({
						pool: connection.pool,
						migrationsDirectory: fileURLToPath(new URL('../db/migrations', import.meta.url))
					})
				).resolves.toStrictEqual([]);
				await connection.pool.query('TRUNCATE TABLE "user" CASCADE');
				await seedBetterAuthUsers(connection.db, [syntheticPersonId]);

				const executable = fileURLToPath(
					new URL('../../../../node_modules/.bin/tsx', import.meta.url)
				);
				const entry = fileURLToPath(
					new URL('./membership-and-access/operator-grant-admin-entry.ts', import.meta.url)
				);
				const { stdout, stderr } = await execFileAsync(executable, [entry], {
					cwd: process.cwd(),
					env: {
						...process.env,
						DATABASE_URL: realPostgresUrl,
						OPERATOR_GRANT_ACTION: 'bootstrap',
						OPERATOR_GRANT_ACTOR_PERSON_ID: syntheticPersonId,
						OPERATOR_GRANT_PERSON_ID: syntheticPersonId
					}
				});
				const output = JSON.parse(stdout.trim()) as Record<string, unknown>;

				expect(output).toMatchObject({
					ok: true,
					action: 'bootstrap',
					outcome: 'bootstrapped',
					personReference: '[redacted]',
					actorReference: '[redacted]',
					revision: 1
				});
				expect(`${stdout}\n${stderr}`).not.toContain(syntheticPersonId);
				expect(`${stdout}\n${stderr}`).not.toContain(realPostgresUrl);
				expect(await connection.db.select().from(schema.membershipOperatorGrants)).toStrictEqual([
					expect.objectContaining({ personId: syntheticPersonId, status: 'active', revision: 1 })
				]);
				expect(
					await connection.db.select().from(schema.membershipOperatorAuthorityAudit)
				).toStrictEqual([
					expect.objectContaining({
						personId: syntheticPersonId,
						eventType: 'operator_authority_bootstrapped',
						revision: 1
					})
				]);
			} finally {
				await connection.close();
			}
		});
	}
);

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
			email: `synthetic-${index + 1}@example.invalid`,
			emailVerified: true,
			createdAt: new Date(bootstrapAt),
			updatedAt: new Date(bootstrapAt)
		});
	}
}
