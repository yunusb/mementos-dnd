import type { OperatorAccessRemoteResult } from '$lib/modules/membership-and-access/adapters/drivers/remote/operator-access.adapter';
import type { ProcessingSafetyRemoteResult } from '$lib/modules/session-processing/adapters/drivers/remote/processing-safety.adapter';

export type ProcessingSafetyView = Extract<
	ProcessingSafetyRemoteResult,
	{ ok: true; policy: unknown }
>;
export type OperatorAccessView = Extract<OperatorAccessRemoteResult, { ok: true; grants: unknown }>;

export function processingSafetyFixture(
	state: ProcessingSafetyView['deployment']['state'] = 'near_ceiling'
): ProcessingSafetyView {
	const remaining = state === 'healthy' ? 3_400 : state === 'near_ceiling' ? 600 : 0;
	return {
		ok: true,
		policy: {
			currency: 'EUR',
			rollingWindowSeconds: 2_592_000,
			userAudioLimitSeconds: 43_200,
			deploymentCostLimitMinorUnits: 5_000,
			revision: 3,
			updatedAt: '2026-07-18T16:40:00.000Z'
		},
		deployment: {
			recordedCostMinorUnits: state === 'healthy' ? 1_200 : 3_900,
			reservedCostMinorUnits: state === 'healthy' ? 400 : state === 'near_ceiling' ? 500 : 1_100,
			remainingCostMinorUnits: remaining,
			state
		},
		pendingOverrides: [
			{
				personReference: 'usr_B7nKM3paW91QvT2c',
				jobReference: 'job_P2xmJ8eL4cVnW6qR',
				attemptReference: 'att_Q4sH9dK2mN7xV5bC',
				audioSeconds: 7_800,
				costMinorUnits: 320,
				currency: 'EUR',
				state: 'user_allowance_unavailable',
				updatedAt: '2026-07-18T16:35:00.000Z',
				overrideStatus: 'none'
			}
		],
		entries: [
			{
				kind: 'reservation',
				personReference: 'usr_F3kLm8sR2vN6qP1z',
				jobReference: 'job_J6pR2bN9sW4cM7xQ',
				attemptReference: 'att_H5vT8mK1qD3nP7sL',
				state: 'outcome_unknown',
				audioSeconds: 3_600,
				costMinorUnits: 180,
				currency: 'EUR',
				occurredAt: '2026-07-18T16:30:00.000Z'
			},
			{
				kind: 'usage',
				personReference: 'usr_K8mP2rV5nQ1sD7wL',
				jobReference: 'job_C9xN4qT1bM6pR2vH',
				attemptReference: 'att_S7dL3mW9kP2vN5qR',
				state: 'succeeded',
				audioSeconds: 4_200,
				costMinorUnits: 210,
				currency: 'EUR',
				occurredAt: '2026-07-18T15:45:00.000Z'
			}
		],
		audit: [
			{
				event: 'deployment_ceiling_changed',
				actorReference: 'usr_Z6wQ3nR8pK2mV7sT',
				reason: 'Quarterly deployment safety review.',
				occurredAt: '2026-07-18T14:10:00.000Z',
				previousCostLimitMinorUnits: 4_000,
				nextCostLimitMinorUnits: 5_000
			}
		]
	};
}

export function operatorAccessFixture(): OperatorAccessView {
	return {
		ok: true,
		currentActorReference: 'usr_Z6wQ3nR8pK2mV7sT',
		grants: [
			{
				personReference: 'usr_Z6wQ3nR8pK2mV7sT',
				status: 'active',
				grantedByReference: 'usr_Z6wQ3nR8pK2mV7sT',
				grantedAt: '2026-07-18T13:00:00.000Z',
				revision: 1
			},
			{
				personReference: 'usr_M4bT7xL2nP9qV5sD',
				status: 'revoked',
				grantedByReference: 'usr_Z6wQ3nR8pK2mV7sT',
				grantedAt: '2026-07-18T13:10:00.000Z',
				revokedByReference: 'usr_Z6wQ3nR8pK2mV7sT',
				revokedAt: '2026-07-18T13:20:00.000Z',
				revision: 2
			}
		],
		audit: [
			{
				event: 'operator_authority_revoked',
				personReference: 'usr_M4bT7xL2nP9qV5sD',
				actorReference: 'usr_Z6wQ3nR8pK2mV7sT',
				occurredAt: '2026-07-18T13:20:00.000Z',
				revision: 2
			}
		]
	};
}
