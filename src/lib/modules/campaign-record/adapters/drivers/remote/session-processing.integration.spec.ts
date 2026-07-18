import { describe, expect, it } from 'vitest';

import type {
	CampaignRecordRetainedAudioRecoveryApi,
	CampaignRecordServiceApi
} from '$lib/modules/campaign-record/core/api';
import type { RetryFailedProcessingStepCommand } from '$lib/modules/campaign-record/core/commands';
import type { RetryFailedProcessingStepResult } from '$lib/modules/campaign-record/core/results';
import { getAuthenticatedCallerFromEvent } from '$lib/server/auth/fake-local';

import {
	createCampaignRecordProcessingRemoteHandlers,
	createCampaignRecordRetainedAudioRecoveryRemoteHandlers
} from './session-processing.adapter';
import {
	retryFailedProcessingStep,
	retryRetainedAudioProcessing
} from './session-processing.remote';

describe('Campaign Record processing remote driver adapter', () => {
	it('exports a SvelteKit command remote function for US-008 retry', () => {
		expect.hasAssertions();

		expect(remoteTypeOf(retryFailedProcessingStep)).toBe('command');
	});

	it('exports a SvelteKit command and maps retained-audio allowance recovery safely', async () => {
		expect(remoteTypeOf(retryRetainedAudioProcessing)).toBe('command');
		const commands: unknown[] = [];
		const campaignRecord: CampaignRecordRetainedAudioRecoveryApi = {
			retryRetainedAudioProcessing: async (command) => {
				commands.push(command);
				return {
					ok: true,
					processing: {
						status: 'user_allowance_unavailable',
						remainingAudioSeconds: 300,
						nextAudioRenewalAt: '2026-08-16T12:00:00.000Z'
					}
				};
			}
		};
		const handlers = createCampaignRecordRetainedAudioRecoveryRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			handlers.retryRetainedAudioProcessing({
				campaignId: 'campaign-m001',
				sessionId: 'session-001'
			})
		).resolves.toStrictEqual({
			ok: true,
			processing: {
				status: 'user_allowance_unavailable',
				remainingAudioSeconds: 300,
				nextAudioRenewalAt: '2026-08-16T12:00:00.000Z'
			}
		});
		expect(commands).toStrictEqual([
			expect.objectContaining({
				person: { personId: 'person-member' },
				campaignId: 'campaign-m001',
				sessionId: 'session-001'
			})
		]);
		expect(JSON.stringify(await handlers.retryRetainedAudioProcessing({}))).not.toContain(
			'private/'
		);
	});

	it('maps retained-audio request throttling with only retry timing', async () => {
		const campaignRecord: CampaignRecordRetainedAudioRecoveryApi = {
			retryRetainedAudioProcessing: async () => ({
				ok: false,
				reason: 'request_throttled',
				retryAt: '2026-07-18T12:00:30.000Z'
			})
		};
		const handlers = createCampaignRecordRetainedAudioRecoveryRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			handlers.retryRetainedAudioProcessing({
				campaignId: 'campaign-m001',
				sessionId: 'session-001'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'REQUEST_THROTTLED',
			retryAt: '2026-07-18T12:00:30.000Z'
		});
	});

	it('rejects invalid retry transport input before extracting the caller', async () => {
		expect.hasAssertions();

		let callerExtractions = 0;
		const service = recordingRetryService({ ok: true, retriedStep: 'transcription' });
		const handlers = createCampaignRecordProcessingRemoteHandlers({
			campaignRecord: service,
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});

		await expect(
			handlers.retryFailedProcessingStep({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				failedStep: ''
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		expect(callerExtractions).toBe(0);
		expect(service.retryCommands).toHaveLength(0);
	});

	it('maps member retry success to a UI-safe remote result', async () => {
		expect.hasAssertions();

		const service = recordingRetryService({
			ok: true,
			retriedStep: 'campaign_log_generation'
		});
		const handlers = createCampaignRecordProcessingRemoteHandlers({
			campaignRecord: service,
			getCaller: async () =>
				getAuthenticatedCallerFromEvent({
					locals: {},
					request: new Request('http://local.test', {
						headers: { 'x-mementos-person-id': 'person-member' }
					})
				})
		});

		await expect(
			handlers.retryFailedProcessingStep({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				failedStep: 'campaign_log_generation'
			})
		).resolves.toStrictEqual({
			ok: true,
			retriedStep: 'campaign_log_generation'
		});
		expect(service.retryCommands).toStrictEqual([
			expect.objectContaining({
				person: { personId: 'person-member' },
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				failedStep: 'campaign_log_generation'
			})
		]);
		expectRedactedRetryResponse(service.retryCommands);
	});

	it('maps non-member denial without private retry material details', async () => {
		expect.hasAssertions();

		const service = recordingRetryService({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		const handlers = createCampaignRecordProcessingRemoteHandlers({
			campaignRecord: service,
			getCaller: async () => ({ personId: 'person-non-member' })
		});

		const result = await handlers.retryFailedProcessingStep({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			failedStep: 'transcription'
		});

		expect(result).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expectRedactedRetryResponse(result);
		expect(JSON.stringify(result)).not.toContain('transcription');
	});

	it.each([
		[
			'not found',
			{ ok: false, reason: 'not_found' } satisfies RetryFailedProcessingStepResult,
			{ ok: false, code: 'SESSION_NOT_FOUND' }
		],
		[
			'non-failed status',
			{
				ok: false,
				reason: 'not_retryable',
				notRetryableReason: 'processing_status_not_failed'
			} satisfies RetryFailedProcessingStepResult,
			{
				ok: false,
				code: 'NOT_RETRYABLE',
				notRetryableReason: 'processing_status_not_failed'
			}
		],
		[
			'missing retained raw audio',
			{
				ok: false,
				reason: 'not_retryable',
				notRetryableReason: 'missing_retained_raw_audio'
			} satisfies RetryFailedProcessingStepResult,
			{
				ok: false,
				code: 'NOT_RETRYABLE',
				notRetryableReason: 'missing_retained_raw_audio'
			}
		],
		[
			'missing draft transcript',
			{
				ok: false,
				reason: 'not_retryable',
				notRetryableReason: 'missing_draft_transcript'
			} satisfies RetryFailedProcessingStepResult,
			{
				ok: false,
				code: 'NOT_RETRYABLE',
				notRetryableReason: 'missing_draft_transcript'
			}
		],
		[
			'session processing rejected retry',
			{
				ok: false,
				reason: 'not_retryable',
				notRetryableReason: 'session_processing_rejected'
			} satisfies RetryFailedProcessingStepResult,
			{
				ok: false,
				code: 'NOT_RETRYABLE',
				notRetryableReason: 'session_processing_rejected'
			}
		],
		[
			'invalid core input',
			{ ok: false, reason: 'invalid_input' } satisfies RetryFailedProcessingStepResult,
			{ ok: false, code: 'INVALID_INPUT' }
		],
		[
			'request throttled',
			{
				ok: false,
				reason: 'request_throttled',
				retryAt: '2026-07-18T12:00:30.000Z'
			} satisfies RetryFailedProcessingStepResult,
			{
				ok: false,
				code: 'REQUEST_THROTTLED',
				retryAt: '2026-07-18T12:00:30.000Z'
			}
		]
	])('maps %s retry outcome to a UI-safe code', async (_label, coreResult, remoteResult) => {
		expect.hasAssertions();

		const handlers = createCampaignRecordProcessingRemoteHandlers({
			campaignRecord: recordingRetryService(coreResult),
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			handlers.retryFailedProcessingStep({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				failedStep: 'transcription'
			})
		).resolves.toStrictEqual(remoteResult);
	});
});

function recordingRetryService(
	result: RetryFailedProcessingStepResult
): CampaignRecordServiceApi & {
	retryCommands: RetryFailedProcessingStepCommand[];
} {
	const retryCommands: RetryFailedProcessingStepCommand[] = [];

	return {
		...unimplementedCorrectedPublicationMethods('processing remote tests'),
		retryCommands,
		retryFailedProcessingStep: async (command) => {
			retryCommands.push(command);
			return result;
		},
		openCampaignSession: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		listVisibleCampaignSessions: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		readLatestPublishedSessionRecord: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		readSessionPublicationReadiness: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		publishSessionRecord: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		readSessionCorrectionDraftReadiness: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		startSessionCorrectionDraft: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		readLatestCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		saveCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		initiateSessionAudioUpload: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		completeSessionAudioUpload: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		abortSessionAudioUpload: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		readSessionAudioUploadState: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		searchDraftTranscript: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		listCampaignVocabularyHints: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		addCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		editCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		removeCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		storeDraftTranscript: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		correctDraftTranscriptText: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		mapDraftTranscriptSpeakerLabels: async () => {
			throw new Error('Not implemented for processing remote tests');
		},
		storeDraftCampaignLog: async () => {
			throw new Error('Not implemented for processing remote tests');
		}
	};
}

function unimplementedCorrectedPublicationMethods(
	scope: string
): Pick<
	CampaignRecordServiceApi,
	| 'createCampaign'
	| 'createCampaignSession'
	| 'listVisibleCampaigns'
	| 'readSessionCorrectedPublicationReadiness'
	| 'publishCorrectedSessionRecord'
	| 'readSessionRecordVersionHistory'
	| 'readUnpublishedSessionDeletionReadiness'
	| 'deleteUnpublishedSessionDraft'
	| 'inspectSessionAudioUploadAvailability'
> {
	return {
		createCampaign: async () => {
			throw new Error(`Not implemented for ${scope}`);
		},
		createCampaignSession: async () => {
			throw new Error(`Not implemented for ${scope}`);
		},
		listVisibleCampaigns: async () => {
			throw new Error(`Not implemented for ${scope}`);
		},
		readSessionCorrectedPublicationReadiness: async () => {
			throw new Error(`Not implemented for ${scope}`);
		},
		publishCorrectedSessionRecord: async () => {
			throw new Error(`Not implemented for ${scope}`);
		},
		readSessionRecordVersionHistory: async () => {
			throw new Error(`Not implemented for ${scope}`);
		},
		readUnpublishedSessionDeletionReadiness: async () => {
			throw new Error(`Not implemented for ${scope}`);
		},
		deleteUnpublishedSessionDraft: async () => {
			throw new Error(`Not implemented for ${scope}`);
		},
		inspectSessionAudioUploadAvailability: async () => {
			throw new Error(`Not implemented for ${scope}`);
		}
	};
}

function expectRedactedRetryResponse(value: unknown) {
	const serialized = JSON.stringify(value);

	for (const forbidden of [
		'private/raw-audio',
		'storageKey',
		'upload-token',
		'A draft transcript for the table.',
		'The party crossed the old bridge before dawn.',
		'provider payload'
	]) {
		expect(serialized).not.toContain(forbidden);
	}
}

function remoteTypeOf(remoteFunction: unknown): string | undefined {
	return (remoteFunction as { __?: { type?: string } }).__?.type;
}
