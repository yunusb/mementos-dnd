import { describe, expect, it } from 'vitest';

import { createCampaignRecordServiceApi } from './service';
import {
	authenticatedPerson,
	draftTranscriptMaterial,
	type CampaignSessionMaterials,
	type CampaignSessionSummary
} from './domain/entities';
import { authenticatedPersonId, campaignId, campaignSessionId } from './domain/value-objects';
import type {
	CampaignMaterialReadAuthorization,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignSessionReadAuthorization,
	DraftTranscriptProcessingReference,
	DraftTranscriptProcessingReferenceReader,
	RetainedRawAudioLookup,
	RetainedRawAudioReader,
	SessionMaterialReader,
	SessionMaterialsLookup,
	SessionProcessingRetryPort,
	SessionProcessingRetryRequest,
	SessionProcessingStatusLookup,
	SessionProcessingStatusReader,
	SessionProcessingStatusSnapshot,
	VisibleCampaignSessionsAuthorization
} from './spi';
import type { RetryFailedProcessingStepCommand } from './commands';

class FakeCampaignRecordAccessPort implements CampaignRecordAccessPort {
	readonly sessionChecks: CampaignSessionReadAuthorization[] = [];
	readonly materialChecks: CampaignMaterialReadAuthorization[] = [];

	constructor(
		private readonly decision: CampaignRecordAccessDecision = {
			allowed: true,
			reason: 'campaign_member'
		}
	) {}

	async authorizeSessionRead(
		query: CampaignSessionReadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.sessionChecks.push(query);
		return this.decision;
	}

	async authorizeMaterialRead(
		query: CampaignMaterialReadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.materialChecks.push(query);
		return this.decision;
	}

	async filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }> {
		return {
			visibleSessions: this.decision.allowed ? [...query.sessions] : []
		};
	}
}

class FakeSessionMaterialReader implements SessionMaterialReader {
	getSessionMaterialsCalls = 0;

	constructor(private readonly session: CampaignSessionMaterials | null) {}

	async getSessionMaterials(
		lookup: SessionMaterialsLookup
	): Promise<CampaignSessionMaterials | null> {
		this.getSessionMaterialsCalls += 1;
		if (
			this.session === null ||
			this.session.campaignId !== lookup.campaignId ||
			this.session.sessionId !== lookup.sessionId
		) {
			return null;
		}

		return this.session;
	}

	async listCampaignSessions(): Promise<CampaignSessionSummary[]> {
		return this.session === null
			? []
			: [
					{
						campaignId: this.session.campaignId,
						sessionId: this.session.sessionId,
						title: this.session.title
					}
				];
	}
}

class FakeSessionProcessingStatusReader implements SessionProcessingStatusReader {
	readonly lookups: SessionProcessingStatusLookup[] = [];

	constructor(private readonly status: SessionProcessingStatusSnapshot | null) {}

	async getLatestProcessingStatus(
		lookup: SessionProcessingStatusLookup
	): Promise<SessionProcessingStatusSnapshot | null> {
		this.lookups.push(lookup);
		return this.status;
	}
}

class FakeRetainedRawAudioReader implements RetainedRawAudioReader {
	readonly lookups: RetainedRawAudioLookup[] = [];

	constructor(
		private readonly rawAudio: Awaited<ReturnType<RetainedRawAudioReader['getRetainedRawAudio']>>
	) {}

	async getRetainedRawAudio(lookup: RetainedRawAudioLookup) {
		this.lookups.push(lookup);
		return this.rawAudio;
	}
}

class FakeDraftTranscriptProcessingReferenceReader implements DraftTranscriptProcessingReferenceReader {
	readonly lookups: SessionMaterialsLookup[] = [];

	constructor(private readonly reference: DraftTranscriptProcessingReference | null) {}

	async getDraftTranscriptProcessingReference(
		lookup: SessionMaterialsLookup
	): Promise<DraftTranscriptProcessingReference | null> {
		this.lookups.push(lookup);
		return this.reference;
	}
}

class FakeSessionProcessingRetryPort implements SessionProcessingRetryPort {
	readonly requests: SessionProcessingRetryRequest[] = [];

	async retryFailedProcessingStep(request: SessionProcessingRetryRequest) {
		this.requests.push(request);
		return { ok: true } as const;
	}
}

describe('Campaign Record retry failed processing command core', () => {
	it('lets a member retry failed transcription with retained raw audio and no re-upload', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const retry = new FakeSessionProcessingRetryPort();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: new FakeSessionMaterialReader(sessionWithMaterials()),
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			processingStatuses: new FakeSessionProcessingStatusReader(
				processingStatus('failed', 'transcription')
			),
			retainedRawAudio: new FakeRetainedRawAudioReader(retainedRawAudio()),
			sessionProcessingRetry: retry
		});

		await expect(
			service.retryFailedProcessingStep({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				failedStep: 'transcription'
			})
		).resolves.toStrictEqual({
			ok: true,
			retriedStep: 'transcription'
		});
		expect(retry.requests).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				failedStep: 'transcription',
				rawAudio: retainedRawAudio(),
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: []
				}
			}
		]);
		expect(JSON.stringify(retry.requests[0])).not.toContain('upload-token');
	});

	it('lets a member retry failed campaign-log generation with the existing transcript reference', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const retry = new FakeSessionProcessingRetryPort();
		const transcriptReference = {
			transcriptReferenceId: 'transcript-draft-session-001',
			language: 'fr'
		};
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: new FakeSessionMaterialReader(sessionWithMaterials()),
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			processingStatuses: new FakeSessionProcessingStatusReader(
				processingStatus('failed', 'campaign_log_generation')
			),
			draftTranscriptProcessingReferences: new FakeDraftTranscriptProcessingReferenceReader(
				transcriptReference
			),
			sessionProcessingRetry: retry
		});

		await expect(
			service.retryFailedProcessingStep({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				failedStep: 'campaign_log_generation'
			})
		).resolves.toStrictEqual({
			ok: true,
			retriedStep: 'campaign_log_generation'
		});
		expect(retry.requests).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				failedStep: 'campaign_log_generation',
				transcript: transcriptReference,
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: []
				}
			}
		]);
		expect(JSON.stringify(retry.requests[0])).not.toContain('The transcript content');
	});

	it('denies non-members without looking up private retry prerequisites', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const sessionMaterials = new FakeSessionMaterialReader(sessionWithMaterials());
		const retry = new FakeSessionProcessingRetryPort();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort({
				allowed: false,
				reason: 'not_campaign_member',
				denialBehavior: 'conceal_resource'
			}),
			sessionMaterials,
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			processingStatuses: new FakeSessionProcessingStatusReader(
				processingStatus('failed', 'transcription')
			),
			retainedRawAudio: new FakeRetainedRawAudioReader(retainedRawAudio()),
			sessionProcessingRetry: retry
		});

		const result = await service.retryFailedProcessingStep({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			failedStep: 'transcription'
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(sessionMaterials.getSessionMaterialsCalls).toBe(0);
		expect(retry.requests).toStrictEqual([]);
		expect(JSON.stringify(result)).not.toContain('raw-audio-session-001');
	});

	it('returns not found when the campaign session is unavailable', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const retry = new FakeSessionProcessingRetryPort();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: new FakeSessionMaterialReader(null),
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			processingStatuses: new FakeSessionProcessingStatusReader(
				processingStatus('failed', 'transcription')
			),
			sessionProcessingRetry: retry
		});

		await expect(
			service.retryFailedProcessingStep({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				failedStep: 'transcription'
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'not_found'
		});
		expect(retry.requests).toStrictEqual([]);
	});

	it('rejects an invalid failed-step input without looking up private retry prerequisites', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const access = new FakeCampaignRecordAccessPort();
		const sessionMaterials = new FakeSessionMaterialReader(sessionWithMaterials());
		const retry = new FakeSessionProcessingRetryPort();
		const service = createCampaignRecordServiceApi({
			access,
			sessionMaterials,
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			processingStatuses: new FakeSessionProcessingStatusReader(
				processingStatus('failed', 'transcription')
			),
			retainedRawAudio: new FakeRetainedRawAudioReader(retainedRawAudio()),
			sessionProcessingRetry: retry
		});

		const command = {
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			failedStep: 'provider_debug'
		} as unknown as RetryFailedProcessingStepCommand;

		await expect(service.retryFailedProcessingStep(command)).resolves.toStrictEqual({
			ok: false,
			reason: 'invalid_input'
		});
		expect(access.sessionChecks).toStrictEqual([]);
		expect(sessionMaterials.getSessionMaterialsCalls).toBe(0);
		expect(retry.requests).toStrictEqual([]);
	});

	it.each([
		[
			'missing retained raw audio',
			sessionWithoutRawAudio(),
			processingStatus('failed', 'transcription'),
			'transcription',
			'missing_retained_raw_audio'
		],
		[
			'missing draft transcript',
			sessionWithoutTranscript(),
			processingStatus('failed', 'campaign_log_generation'),
			'campaign_log_generation',
			'missing_draft_transcript'
		],
		[
			'non-failed status',
			sessionWithMaterials(),
			processingStatus('transcribing'),
			'transcription',
			'processing_status_not_failed'
		],
		[
			'mismatched failed step',
			sessionWithMaterials(),
			processingStatus('failed', 'campaign_log_generation'),
			'transcription',
			'failed_step_mismatch'
		]
	] as const)(
		'does not retry when the session is %s',
		async (_caseName, session, status, failedStep, notRetryableReason) => {
			expect.hasAssertions();

			const ids = testIds();
			const retry = new FakeSessionProcessingRetryPort();
			const result = await createCampaignRecordServiceApi({
				access: new FakeCampaignRecordAccessPort(),
				sessionMaterials: new FakeSessionMaterialReader(session),
				publishedRecords: { getLatestPublishedSessionRecord: async () => null },
				processingStatuses: new FakeSessionProcessingStatusReader(status),
				retainedRawAudio: new FakeRetainedRawAudioReader(null),
				draftTranscriptProcessingReferences: new FakeDraftTranscriptProcessingReferenceReader(null),
				sessionProcessingRetry: retry
			}).retryFailedProcessingStep({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				failedStep
			});

			expect(result).toStrictEqual({
				ok: false,
				reason: 'not_retryable',
				notRetryableReason
			});
			expect(retry.requests).toStrictEqual([]);
			expect(JSON.stringify(result)).not.toContain('private/campaign-m001');
			expect(JSON.stringify(result)).not.toContain('The transcript content');
		}
	);
});

describe('Campaign Record retained-audio recovery command core', () => {
	it('lets a member retry allowance activation from retained audio without another upload', async () => {
		const ids = testIds();
		const activationRequests: unknown[] = [];
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: new FakeSessionMaterialReader(sessionWithMaterials()),
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			retainedRawAudio: new FakeRetainedRawAudioReader(retainedRawAudio()),
			sessionProcessing: {
				startProcessing: async () => ({
					status: 'processing_temporarily_unavailable' as const
				}),
				retryRetainedAudioProcessing: async (request: unknown) => {
					activationRequests.push(request);
					return { status: 'processing_started' as const, idempotentReplay: false };
				}
			}
		});

		await expect(
			(
				service as typeof service & {
					retryRetainedAudioProcessing(command: unknown): Promise<unknown>;
				}
			).retryRetainedAudioProcessing({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			})
		).resolves.toStrictEqual({
			ok: true,
			processing: { status: 'processing_started', idempotentReplay: false }
		});
		expect(activationRequests).toStrictEqual([
			{
				personId: ids.memberId,
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				rawAudio: retainedRawAudio(),
				vocabularyContext: { primaryLanguage: 'fr', preferredVocabulary: [] }
			}
		]);
	});

	it('returns a recoverable state when the retry boundary is temporarily unavailable', async () => {
		const ids = testIds();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: new FakeSessionMaterialReader(sessionWithMaterials()),
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			retainedRawAudio: new FakeRetainedRawAudioReader(retainedRawAudio()),
			sessionProcessing: {
				startProcessing: async () => ({ status: 'processing_temporarily_unavailable' }),
				retryRetainedAudioProcessing: async () => {
					throw new Error('simulated retry outage');
				}
			}
		});

		await expect(
			service.retryRetainedAudioProcessing({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			})
		).resolves.toStrictEqual({
			ok: true,
			processing: { status: 'processing_temporarily_unavailable' }
		});
	});
});

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member'),
		nonMemberId: authenticatedPersonId('person-non-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}

function sessionWithMaterials(): CampaignSessionMaterials {
	const ids = testIds();

	return {
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		title: 'Session 1',
		materials: [
			{
				materialType: 'raw_audio',
				rawAudio: {
					referenceId: 'raw-audio-session-001',
					storageKey: 'private/campaign-m001/session-001/audio.webm',
					fileName: 'session-001.webm',
					contentType: 'audio/webm',
					sizeBytes: 128_000_000,
					durationSeconds: 7200
				}
			},
			{
				materialType: 'draft_transcript',
				transcript: draftTranscriptMaterial({
					language: 'fr',
					sourceRawAudioReferenceId: 'raw-audio-session-001',
					updatedAt: '2026-06-12T15:00:00.000Z',
					segments: [
						{
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
							text: 'The transcript content should stay out of retry results.'
						}
					]
				}).transcript
			}
		]
	};
}

function sessionWithoutRawAudio(): CampaignSessionMaterials {
	return {
		...sessionWithMaterials(),
		materials: sessionWithMaterials().materials.filter(
			(material) => material.materialType !== 'raw_audio'
		)
	};
}

function sessionWithoutTranscript(): CampaignSessionMaterials {
	return {
		...sessionWithMaterials(),
		materials: sessionWithMaterials().materials.filter(
			(material) => material.materialType !== 'draft_transcript'
		)
	};
}

function retainedRawAudio() {
	return {
		referenceId: 'raw-audio-session-001',
		storageKey: 'private/campaign-m001/session-001/audio.webm',
		fileName: 'session-001.webm',
		contentType: 'audio/webm',
		sizeBytes: 128_000_000,
		durationSeconds: 7200
	};
}

function processingStatus(
	status: SessionProcessingStatusSnapshot['status'],
	failedStep?: SessionProcessingStatusSnapshot['failedStep']
): SessionProcessingStatusSnapshot {
	return {
		campaignId: testIds().campaignId,
		sessionId: testIds().sessionId,
		status,
		failedStep,
		updatedAt: '2026-06-13T13:00:00.000Z'
	};
}
