import { describe, expect, it } from 'vitest';

import {
	allowancePersonId,
	createProcessingAllowanceServiceApi,
	moneyMinorUnits,
	processedAudioSeconds,
	processingAllowanceIdempotencyKey,
	processingAllowancePolicy,
	processingAllowanceReservationId,
	type ActivateRetainedAudioProcessingCommand
} from './api';
import type {
	ProcessingAllowanceLedgerMutation,
	ProcessingAllowanceLedgerSnapshot,
	ProcessingAllowanceScope
} from './allowance';
import type { ProcessingAllowanceLedgerPort } from './allowance.spi';
import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId
} from './domain/value-objects';

const now = '2026-07-18T12:00:00.000Z';

describe('Session Processing retained-audio activation', () => {
	it('reads a member-safe renewable activation state without internal identities', async () => {
		const ledger = new RecordingAllowanceLedger(emptySnapshot());
		const service = createProcessingAllowanceServiceApi({
			ledger,
			activationReader: {
				getRetainedAudioProcessingActivation: async () => ({
					...activationCommand(),
					rawAudioReferenceId: 'raw-audio-001',
					state: 'user_allowance_unavailable' as const,
					remainingAudioSeconds: processedAudioSeconds(300),
					nextAudioRenewalAt: '2026-07-19T12:00:00.000Z',
					requestedAudioSeconds: processedAudioSeconds(600),
					requestedCostMinorUnits: moneyMinorUnits(100),
					currency: 'EUR',
					updatedAt: now
				})
			},
			clock: { now: () => now },
			policy: processingAllowancePolicy({
				rollingWindowSeconds: 30 * 24 * 60 * 60,
				userAudioLimitSeconds: processedAudioSeconds(3_600),
				deploymentCostLimitMinorUnits: moneyMinorUnits(10_000),
				currency: 'EUR'
			})
		});

		const result = await service.inspectRetainedAudioProcessingActivation({
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001')
		});

		expect(result).toStrictEqual({
			status: 'user_allowance_unavailable',
			remainingAudioSeconds: 300,
			nextAudioRenewalAt: '2026-07-19T12:00:00.000Z',
			retryAvailable: false,
			updatedAt: now
		});
		expect(JSON.stringify(result)).not.toMatch(
			/personId|jobId|attemptId|idempotencyKey|rawAudioReferenceId|storageKey/i
		);
	});

	it('reserves allowance with durable queue work and a member-safe active state', async () => {
		const ledger = new RecordingAllowanceLedger(emptySnapshot());
		const service = activationService(ledger);

		const result = await service.activateRetainedAudioProcessing(activationCommand());

		expect(result).toMatchObject({
			status: 'processing_started',
			jobId: processingJobId('processing-job-001'),
			idempotentReplay: false
		});
		expect(ledger.mutations).toStrictEqual([
			expect.objectContaining({
				kind: 'save_reservation',
				activation: expect.objectContaining({
					state: 'processing_started',
					rawAudioReferenceId: 'raw-audio-001'
				}),
				durableWork: expect.objectContaining({
					kind: 'retained_audio_transcription',
					rawAudio: expect.objectContaining({ referenceId: 'raw-audio-001' }),
					maxAttempts: 3
				})
			})
		]);
		expect(JSON.stringify(result)).not.toContain('storageKey');
		expect(JSON.stringify(result)).not.toContain('fileName');
	});

	it('persists a renewable denial without reserving or queueing work', async () => {
		const ledger = new RecordingAllowanceLedger({
			...emptySnapshot(),
			userAudioUsage: [
				{
					processedAudioSeconds: processedAudioSeconds(3_300),
					occurredAt: '2026-07-17T12:00:00.000Z'
				}
			]
		});
		const service = activationService(ledger);

		const result = await service.activateRetainedAudioProcessing(
			activationCommand({
				rawAudio: {
					...activationCommand().rawAudio,
					durationSeconds: 600
				}
			})
		);

		expect(result).toMatchObject({
			status: 'user_allowance_unavailable',
			remainingAudioSeconds: 300,
			nextAudioRenewalAt: '2026-08-16T12:00:00.000Z'
		});
		expect(ledger.mutations).toStrictEqual([
			expect.objectContaining({
				kind: 'save_activation_outcome',
				activation: expect.objectContaining({
					state: 'user_allowance_unavailable',
					remainingAudioSeconds: 300,
					nextAudioRenewalAt: '2026-08-16T12:00:00.000Z'
				})
			})
		]);
		expect(JSON.stringify(ledger.mutations[0])).not.toContain('storageKey');
		expect(JSON.stringify(ledger.mutations[0])).not.toContain('preferredVocabulary');
	});
});

function activationService(ledger: ProcessingAllowanceLedgerPort) {
	return createProcessingAllowanceServiceApi({
		ledger,
		clock: { now: () => now },
		policy: processingAllowancePolicy({
			rollingWindowSeconds: 30 * 24 * 60 * 60,
			userAudioLimitSeconds: processedAudioSeconds(3_600),
			deploymentCostLimitMinorUnits: moneyMinorUnits(10_000),
			currency: 'EUR'
		})
	});
}

function activationCommand(
	overrides: Partial<ActivateRetainedAudioProcessingCommand> = {}
): ActivateRetainedAudioProcessingCommand {
	const jobId = overrides.jobId ?? processingJobId('processing-job-001');
	const attemptId = overrides.attemptId ?? processingAttemptId('processing-attempt-001');
	return {
		personId: allowancePersonId('person-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		jobId,
		attemptId,
		reservationId: processingAllowanceReservationId('reservation-001'),
		idempotencyKey: processingAllowanceIdempotencyKey({
			jobId,
			step: 'transcription',
			attemptId
		}),
		rawAudio: {
			referenceId: 'raw-audio-001',
			storageKey: 'private/raw-audio/campaign-m001/session-001/audio.webm',
			fileName: 'audio.webm',
			contentType: 'audio/webm',
			sizeBytes: 1_000,
			durationSeconds: 1_200
		},
		vocabularyContext: { primaryLanguage: 'fr', preferredVocabulary: [{ text: 'Barovie' }] },
		requestedCostMinorUnits: moneyMinorUnits(300),
		currency: 'EUR',
		queuedAt: now,
		maxAttempts: 3,
		...overrides
	};
}

function emptySnapshot(): ProcessingAllowanceLedgerSnapshot {
	return {
		userAudioUsage: [],
		activeUserReservedAudioSeconds: processedAudioSeconds(0),
		deploymentCostMinorUnits: moneyMinorUnits(0),
		activeDeploymentReservedCostMinorUnits: moneyMinorUnits(0),
		existingReservation: null,
		existingUsage: null
	};
}

class RecordingAllowanceLedger implements ProcessingAllowanceLedgerPort {
	readonly mutations: ProcessingAllowanceLedgerMutation[] = [];

	constructor(private readonly snapshot: ProcessingAllowanceLedgerSnapshot) {}

	async inspectProcessingAllowance(): Promise<ProcessingAllowanceLedgerSnapshot> {
		return this.snapshot;
	}

	async transactProcessingAllowance(
		_scope: ProcessingAllowanceScope,
		decide: (snapshot: ProcessingAllowanceLedgerSnapshot) => ProcessingAllowanceLedgerMutation
	) {
		const mutation = decide(this.snapshot);
		this.mutations.push(mutation);
		return mutation.result;
	}
}
