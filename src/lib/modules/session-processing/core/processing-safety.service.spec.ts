import { describe, expect, it } from 'vitest';

import { allowancePersonId, moneyMinorUnits, processedAudioSeconds } from './allowance';
import {
	createProcessingSafetyServiceApi,
	type ProcessingSafetyServiceDependencies
} from './processing-safety.service';
import type {
	ProcessingSafetyAuthorityPort,
	ProcessingSafetyReferenceRedactorPort,
	ProcessingSafetyRepositoryPort
} from './processing-safety.spi';
import type {
	AuthorizeOneAttemptOverridePersistenceCommand,
	AuthorizeOneAttemptOverridePersistenceResult,
	ChangeDeploymentCeilingPersistenceCommand,
	ChangeDeploymentCeilingPersistenceResult,
	ProcessingSafetySnapshot
} from './processing-safety';

const now = '2026-07-18T10:00:00.000Z';
const actorPersonId = allowancePersonId('person-operator');
const targetPersonId = allowancePersonId('person-member');

class FakeAuthority implements ProcessingSafetyAuthorityPort {
	readonly actions: string[] = [];
	private decisions: boolean[];

	constructor(...decisions: boolean[]) {
		this.decisions = decisions;
	}

	async resolveCurrentOperatorAuthority(query: {
		personId: ReturnType<typeof allowancePersonId> | null;
		action: 'inspect_processing_safety' | 'override_user_allowance' | 'change_deployment_ceiling';
	}) {
		this.actions.push(query.action);
		const allowed = this.decisions.shift() ?? false;
		return allowed && query.personId !== null
			? { allowed: true as const, actorPersonId: query.personId, grantRevision: 4 }
			: { allowed: false as const };
	}
}

class FakeRedactor implements ProcessingSafetyReferenceRedactorPort {
	redact(kind: 'person' | 'job' | 'attempt', value: string): string {
		return `${kind}-ref:${value}`;
	}
}

class FakeSafetyRepository implements ProcessingSafetyRepositoryPort {
	readonly overrideCommands: AuthorizeOneAttemptOverridePersistenceCommand[] = [];
	readonly ceilingCommands: ChangeDeploymentCeilingPersistenceCommand[] = [];
	overrideResult: AuthorizeOneAttemptOverridePersistenceResult = { status: 'authorized' };
	ceilingResult: ChangeDeploymentCeilingPersistenceResult = { status: 'changed', revision: 3 };

	constructor(readonly snapshot: ProcessingSafetySnapshot = safetySnapshot()) {}

	async inspectProcessingSafety(): Promise<ProcessingSafetySnapshot> {
		return structuredClone(this.snapshot);
	}

	async authorizeOneAttemptOverride(command: AuthorizeOneAttemptOverridePersistenceCommand) {
		this.overrideCommands.push(command);
		return this.overrideResult;
	}

	async changeDeploymentCeiling(command: ChangeDeploymentCeilingPersistenceCommand) {
		this.ceilingCommands.push(command);
		return this.ceilingResult;
	}
}

describe('processing safety operator service', () => {
	it('conceals all operational facts from unauthenticated and unauthorized callers', async () => {
		for (const caller of [null, allowancePersonId('person-member')]) {
			const repository = new FakeSafetyRepository();
			const service = createService(new FakeAuthority(false), repository);

			await expect(
				service.inspectProcessingSafety({ actorPersonId: caller, currency: 'EUR' })
			).resolves.toStrictEqual({
				ok: false,
				reason: 'operator_authority_required',
				denialBehavior: 'conceal_operational_facts'
			});
			expect(repository.overrideCommands).toHaveLength(0);
		}
	});

	it('returns only stable redacted references and operational amounts', async () => {
		const service = createService(new FakeAuthority(true), new FakeSafetyRepository());

		const result = await service.inspectProcessingSafety({ actorPersonId, currency: 'eur' });

		expect(result).toStrictEqual({
			ok: true,
			policy: {
				currency: 'EUR',
				rollingWindowSeconds: 2_592_000,
				userAudioLimitSeconds: 3_600,
				deploymentCostLimitMinorUnits: 1_000,
				revision: 2,
				updatedAt: '2026-07-18T09:00:00.000Z'
			},
			deployment: {
				recordedCostMinorUnits: 600,
				reservedCostMinorUnits: 200,
				remainingCostMinorUnits: 200,
				state: 'near_ceiling'
			},
			entries: [
				{
					kind: 'usage',
					personReference: 'person-ref:person-member',
					jobReference: 'job-ref:job-used',
					attemptReference: 'attempt-ref:attempt-used',
					state: 'succeeded',
					audioSeconds: 120,
					costMinorUnits: 600,
					currency: 'EUR',
					occurredAt: '2026-07-18T08:00:00.000Z'
				},
				{
					kind: 'reservation',
					personReference: 'person-ref:person-member',
					jobReference: 'job-ref:job-active',
					attemptReference: 'attempt-ref:attempt-active',
					state: 'active',
					audioSeconds: 60,
					costMinorUnits: 200,
					currency: 'EUR',
					occurredAt: '2026-07-18T08:30:00.000Z'
				}
			],
			pendingOverrides: [
				{
					personReference: 'person-ref:person-member',
					jobReference: 'job-ref:job-denied',
					attemptReference: 'attempt-ref:attempt-denied',
					audioSeconds: 300,
					costMinorUnits: 150,
					currency: 'EUR',
					state: 'user_allowance_unavailable',
					updatedAt: '2026-07-18T08:45:00.000Z',
					overrideStatus: 'none'
				}
			],
			audit: []
		});
		expect(JSON.stringify(result)).not.toMatch(/campaign|session|jobId|raw-audio/i);
	});

	it('requires a reason and current authority twice before authorizing one attempt', async () => {
		const authority = new FakeAuthority(true, true);
		const repository = new FakeSafetyRepository();
		const service = createService(authority, repository);

		await expect(
			service.authorizeOneAttemptOverride({
				actorPersonId,
				attemptReference: 'attempt-ref:attempt-denied',
				reason: '  One recovery after a corrected estimate.  ',
				currency: 'eur'
			})
		).resolves.toStrictEqual({ ok: true, outcome: 'authorized' });
		expect(authority.actions).toStrictEqual(['override_user_allowance', 'override_user_allowance']);
		expect(repository.overrideCommands).toStrictEqual([
			{
				actorPersonId,
				expectedActorGrantRevision: 4,
				personId: targetPersonId,
				attemptId: 'attempt-denied',
				idempotencyKey: 'allowance-key-denied',
				reason: 'One recovery after a corrected estimate.',
				currency: 'EUR',
				authorizedAt: now
			}
		]);

		await expect(
			createService(new FakeAuthority(true), repository).authorizeOneAttemptOverride({
				actorPersonId,
				attemptReference: 'attempt-ref:attempt-denied',
				reason: '   ',
				currency: 'EUR'
			})
		).resolves.toStrictEqual({ ok: false, reason: 'invalid_input' });
	});

	it('denies a revoked actor on the action-time recheck without persisting', async () => {
		const repository = new FakeSafetyRepository();
		const service = createService(new FakeAuthority(true, false), repository);

		await expect(
			service.authorizeOneAttemptOverride({
				actorPersonId,
				attemptReference: 'attempt-ref:attempt-denied',
				reason: 'Approved incident recovery.',
				currency: 'EUR'
			})
		).resolves.toMatchObject({ ok: false, reason: 'operator_authority_required' });
		expect(repository.overrideCommands).toHaveLength(0);
	});

	it('keeps the hard ceiling authoritative when an override is requested', async () => {
		const repository = new FakeSafetyRepository();
		repository.overrideResult = { status: 'deployment_ceiling_reached' };
		const service = createService(new FakeAuthority(true, true), repository);

		await expect(
			service.authorizeOneAttemptOverride({
				actorPersonId,
				attemptReference: 'attempt-ref:attempt-denied',
				reason: 'Approved incident recovery.',
				currency: 'EUR'
			})
		).resolves.toStrictEqual({ ok: false, reason: 'deployment_ceiling_reached' });
	});

	it('changes the deployment ceiling only through a separate revisioned command', async () => {
		const authority = new FakeAuthority(true, true);
		const repository = new FakeSafetyRepository();
		const service = createService(authority, repository);

		await expect(
			service.changeDeploymentCeiling({
				actorPersonId,
				currency: 'eur',
				expectedRevision: 2,
				deploymentCostLimitMinorUnits: 1_500,
				reason: 'Approved monthly ceiling adjustment.'
			})
		).resolves.toStrictEqual({ ok: true, outcome: 'changed', revision: 3 });
		expect(authority.actions).toStrictEqual([
			'change_deployment_ceiling',
			'change_deployment_ceiling'
		]);
		expect(repository.ceilingCommands).toStrictEqual([
			{
				actorPersonId,
				expectedActorGrantRevision: 4,
				currency: 'EUR',
				expectedRevision: 2,
				deploymentCostLimitMinorUnits: 1_500,
				reason: 'Approved monthly ceiling adjustment.',
				changedAt: now
			}
		]);
	});
});

function createService(authority: ProcessingSafetyAuthorityPort, repository: FakeSafetyRepository) {
	const dependencies: ProcessingSafetyServiceDependencies = {
		authority,
		repository,
		redactor: new FakeRedactor(),
		clock: { now: () => now }
	};
	return createProcessingSafetyServiceApi(dependencies);
}

function safetySnapshot(): ProcessingSafetySnapshot {
	return {
		policy: {
			currency: 'EUR',
			rollingWindowSeconds: 2_592_000,
			userAudioLimitSeconds: processedAudioSeconds(3_600),
			deploymentCostLimitMinorUnits: moneyMinorUnits(1_000),
			revision: 2,
			updatedAt: '2026-07-18T09:00:00.000Z'
		},
		deploymentCostMinorUnits: moneyMinorUnits(600),
		activeDeploymentReservedCostMinorUnits: moneyMinorUnits(200),
		entries: [
			{
				kind: 'usage',
				personId: targetPersonId,
				jobId: 'job-used',
				attemptId: 'attempt-used',
				state: 'succeeded',
				audioSeconds: processedAudioSeconds(120),
				costMinorUnits: moneyMinorUnits(600),
				currency: 'EUR',
				occurredAt: '2026-07-18T08:00:00.000Z'
			},
			{
				kind: 'reservation',
				personId: targetPersonId,
				jobId: 'job-active',
				attemptId: 'attempt-active',
				state: 'active',
				audioSeconds: processedAudioSeconds(60),
				costMinorUnits: moneyMinorUnits(200),
				currency: 'EUR',
				occurredAt: '2026-07-18T08:30:00.000Z'
			}
		],
		pendingOverrides: [
			{
				personId: targetPersonId,
				jobId: 'job-denied',
				attemptId: 'attempt-denied',
				idempotencyKey: 'allowance-key-denied',
				audioSeconds: processedAudioSeconds(300),
				costMinorUnits: moneyMinorUnits(150),
				currency: 'EUR',
				state: 'user_allowance_unavailable',
				updatedAt: '2026-07-18T08:45:00.000Z',
				overrideStatus: 'none'
			}
		],
		audit: []
	};
}
