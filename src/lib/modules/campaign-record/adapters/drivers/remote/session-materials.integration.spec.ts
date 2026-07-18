import { describe, expect, it } from 'vitest';

import { getAuthenticatedCallerFromEvent } from '$lib/server/auth/fake-local';
import { createFakeUs001CampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';
import { createFakeUs001MembershipAndAccessServiceApi } from '$lib/server/modules/membership-and-access/wiring';
import { createCampaignRecordServiceApi } from '$lib/modules/campaign-record/core/service';
import { FakeCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/fake-session-material-repository';
import { MembershipAndAccessCampaignRecordAccessPort } from '$lib/server/modules/campaign-record/infra/membership-access-port';
import type {
	SessionProcessingStatusLookup,
	SessionProcessingActivationReader,
	SessionProcessingActivationSnapshot,
	SessionProcessingStatusReader,
	SessionProcessingStatusSnapshot
} from '$lib/modules/campaign-record/core/spi';
import type { CampaignRecordServiceApi } from '$lib/modules/campaign-record/core/api';
import type {
	DeleteUnpublishedSessionDraftCommand,
	CorrectDraftTranscriptTextCommand,
	MapDraftTranscriptSpeakerLabelsCommand,
	PublishCorrectedSessionRecordCommand,
	PublishSessionRecordCommand,
	SaveCampaignLogDraftRevisionCommand,
	StartSessionCorrectionDraftCommand
} from '$lib/modules/campaign-record/core/commands';
import type {
	ReadUnpublishedSessionDeletionReadinessQuery,
	ReadSessionCorrectedPublicationReadinessQuery,
	ReadSessionCorrectionDraftReadinessQuery,
	ReadSessionRecordVersionHistoryQuery,
	ReadSessionPublicationReadinessQuery
} from '$lib/modules/campaign-record/core/queries';
import type {
	DeleteUnpublishedSessionDraftResult,
	CorrectDraftTranscriptTextResult,
	MapDraftTranscriptSpeakerLabelsResult,
	PublishCorrectedSessionRecordResult,
	PublishSessionRecordResult,
	ReadSessionCorrectedPublicationReadinessResult,
	ReadSessionCorrectionDraftReadinessResult,
	ReadSessionRecordVersionHistoryResult,
	ReadSessionPublicationReadinessResult,
	ReadUnpublishedSessionDeletionReadinessResult,
	SaveCampaignLogDraftRevisionResult,
	SearchDraftTranscriptResult,
	StartSessionCorrectionDraftResult
} from '$lib/modules/campaign-record/core/results';
import {
	draftCampaignLogMaterial,
	draftTranscriptMaterial,
	type CampaignSessionMaterials
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignLogDraftRevisionId,
	campaignRecordVersionNumber,
	campaignSessionId,
	publishedSessionRecordId
} from '$lib/modules/campaign-record/core/domain/value-objects';

import {
	createCampaignRecordRemoteHandlers,
	type RemoteCampaignSessionMaterial
} from './session-materials.adapter';
import {
	createCampaign,
	createCampaignSession,
	listVisibleCampaigns,
	listVisibleCampaignSessions,
	openCampaignSession,
	readLatestPublishedSessionRecord,
	readSessionPublicationReadiness,
	readSessionCorrectedPublicationReadiness,
	readSessionCorrectionDraftReadiness,
	readSessionRecordVersionHistory,
	startSessionCorrectionDraft,
	publishCorrectedSessionRecord,
	publishSessionRecord,
	readUnpublishedSessionDeletionReadiness,
	deleteUnpublishedSessionDraft,
	searchDraftTranscript,
	correctDraftTranscriptText,
	mapDraftTranscriptSpeakerLabels,
	readLatestCampaignLogDraftRevision,
	saveCampaignLogDraftRevision
} from './session-materials.remote';

describe('Campaign Record remote driver adapter', () => {
	it('exports SvelteKit remote functions for session material reads, search, and correction', () => {
		expect.hasAssertions();

		expect(remoteTypeOf(openCampaignSession)).toBe('query');
		expect(remoteTypeOf(listVisibleCampaigns)).toBe('query');
		expect(remoteTypeOf(listVisibleCampaignSessions)).toBe('query');
		expect(remoteTypeOf(createCampaign)).toBe('command');
		expect(remoteTypeOf(createCampaignSession)).toBe('command');
		expect(remoteTypeOf(readLatestPublishedSessionRecord)).toBe('query');
		expect(remoteTypeOf(searchDraftTranscript)).toBe('query');
		expect(remoteTypeOf(readSessionPublicationReadiness)).toBe('query');
		expect(remoteTypeOf(readSessionCorrectedPublicationReadiness)).toBe('query');
		expect(remoteTypeOf(publishSessionRecord)).toBe('command');
		expect(remoteTypeOf(publishCorrectedSessionRecord)).toBe('command');
		expect(remoteTypeOf(readUnpublishedSessionDeletionReadiness)).toBe('query');
		expect(remoteTypeOf(deleteUnpublishedSessionDraft)).toBe('command');
		expect(remoteTypeOf(readSessionRecordVersionHistory)).toBe('query');
		expect(remoteTypeOf(correctDraftTranscriptText)).toBe('command');
		expect(remoteTypeOf(mapDraftTranscriptSpeakerLabels)).toBe('command');
		expect(remoteTypeOf(readLatestCampaignLogDraftRevision)).toBe('query');
		expect(remoteTypeOf(saveCampaignLogDraftRevision)).toBe('command');
		expect(remoteTypeOf(readSessionCorrectionDraftReadiness)).toBe('query');
		expect(remoteTypeOf(startSessionCorrectionDraft)).toBe('command');
	});

	it('rejects invalid transport input before extracting the caller', async () => {
		expect.hasAssertions();

		let callerExtractions = 0;
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});

		await expect(
			handlers.openCampaignSession({ campaignId: 'campaign-m001', sessionId: '' })
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		await expect(handlers.createCampaign({ title: '   ' })).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		await expect(
			handlers.createCampaignSession({ campaignId: 'campaign-m001', title: '   ' })
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		await expect(
			handlers.readUnpublishedSessionDeletionReadiness({
				campaignId: 'campaign-m001',
				sessionId: ''
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		await expect(
			handlers.deleteUnpublishedSessionDraft({
				campaignId: 'campaign-m001',
				sessionId: ''
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		expect(callerExtractions).toBe(0);
	});

	it('creates a campaign, grants creator visibility, creates a session, and opens the upload handoff', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi({
				nextCampaignId: () => campaignId('campaign-start-flow'),
				nextCampaignSessionId: () => campaignSessionId('session-start-flow')
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(handlers.createCampaign({ title: '  Ashen Coast  ' })).resolves.toStrictEqual({
			ok: true,
			campaign: {
				campaignId: 'campaign-start-flow',
				title: 'Ashen Coast'
			}
		});

		await expect(handlers.listVisibleCampaigns({})).resolves.toMatchObject({
			ok: true,
			campaigns: expect.arrayContaining([
				{
					campaignId: 'campaign-start-flow',
					title: 'Ashen Coast'
				}
			])
		});

		await expect(
			handlers.createCampaignSession({
				campaignId: 'campaign-start-flow',
				title: '  Session zero  '
			})
		).resolves.toStrictEqual({
			ok: true,
			session: {
				campaignId: 'campaign-start-flow',
				sessionId: 'session-start-flow',
				title: 'Session zero'
			}
		});

		await expect(
			handlers.openCampaignSession({
				campaignId: 'campaign-start-flow',
				sessionId: 'session-start-flow'
			})
		).resolves.toStrictEqual({
			ok: true,
			session: {
				campaignId: 'campaign-start-flow',
				sessionId: 'session-start-flow',
				title: 'Session zero',
				materials: [],
				processingStatus: null,
				processingActivation: null
			}
		});
	});

	it('maps allowance recovery and unknown outcomes without operational details', async () => {
		const activation: SessionProcessingActivationSnapshot = {
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001'),
			status: 'user_allowance_unavailable',
			remainingAudioSeconds: 300,
			nextAudioRenewalAt: '2026-07-19T12:00:00.000Z',
			retryAvailable: false,
			updatedAt: '2026-07-18T12:00:00.000Z'
		};
		const processingActivations: SessionProcessingActivationReader = {
			getRetainedAudioProcessingActivation: async () => activation
		};
		const processingStatuses: SessionProcessingStatusReader = {
			getLatestProcessingStatus: async () => ({
				campaignId: activation.campaignId,
				sessionId: activation.sessionId,
				status: 'failed',
				failedStep: 'transcription',
				failureClass: 'provider_outcome_unknown',
				updatedAt: activation.updatedAt
			})
		};
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi({
				processingActivations,
				processingStatuses
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});

		const result = await handlers.openCampaignSession({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});

		expect(result).toMatchObject({
			ok: true,
			session: {
				processingActivation: {
					status: 'user_allowance_unavailable',
					remainingAudioSeconds: 300,
					nextAudioRenewalAt: '2026-07-19T12:00:00.000Z',
					retryAvailable: false
				},
				processingStatus: { status: 'failed', attention: 'reconciliation' }
			}
		});
		expect(JSON.stringify(result)).not.toContain('provider_outcome_unknown');
	});

	it('rejects blank publication source input before extracting the caller', async () => {
		expect.hasAssertions();

		let callerExtractions = 0;
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});

		await expect(
			handlers.publishSessionRecord({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				sourceDraftRevisionId: '   '
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		expect(callerExtractions).toBe(0);
	});

	it('rejects blank correction source input before extracting the caller', async () => {
		expect.hasAssertions();

		let callerExtractions = 0;
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});

		await expect(
			handlers.startSessionCorrectionDraft({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				sourcePublishedRecordId: '   '
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		expect(callerExtractions).toBe(0);
	});

	it('rejects blank corrected publication source input before extracting the caller', async () => {
		expect.hasAssertions();

		let callerExtractions = 0;
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});

		await expect(
			handlers.publishCorrectedSessionRecord({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				sourceCorrectionDraftRevisionId: '   ',
				sourcePublishedRecordId: 'published-session-record-002'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		expect(callerExtractions).toBe(0);
	});

	it('rejects blank transcript search input before extracting the caller', async () => {
		expect.hasAssertions();

		let callerExtractions = 0;
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});

		await expect(
			handlers.searchDraftTranscript({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				term: '   '
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		expect(callerExtractions).toBe(0);
	});

	it('rejects invalid transcript correction input before extracting the caller', async () => {
		expect.hasAssertions();

		let callerExtractions = 0;
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});

		await expect(
			handlers.correctDraftTranscriptText({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				correctedSegments: [{ text: '   ' }]
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		expect(callerExtractions).toBe(0);
	});

	it('rejects invalid speaker-label mapping input before extracting the caller', async () => {
		expect.hasAssertions();

		let callerExtractions = 0;
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});

		await expect(
			handlers.mapDraftTranscriptSpeakerLabels({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				mappings: [
					{
						currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
						mappedLabel: '   '
					}
				]
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		expect(callerExtractions).toBe(0);
	});

	it('rejects invalid campaign-log draft revision save input before extracting the caller', async () => {
		expect.hasAssertions();

		let callerExtractions = 0;
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});

		const validCampaignLog = campaignLogPayload('Valid submitted text.');
		await expect(
			handlers.saveCampaignLogDraftRevision({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				baseRevisionId: 'draft-campaign-log-revision-001',
				campaignLog: {
					...validCampaignLog,
					sections: {
						...validCampaignLog.sections,
						recap: { description: '   ' }
					}
				}
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		expect(callerExtractions).toBe(0);
	});

	it('rejects blank campaign-log draft base revision input before extracting the caller', async () => {
		expect.hasAssertions();

		let callerExtractions = 0;
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});

		await expect(
			handlers.saveCampaignLogDraftRevision({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				baseRevisionId: '   ',
				campaignLog: campaignLogPayload('Valid submitted text.')
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		expect(callerExtractions).toBe(0);
	});

	it('extracts a fake local caller and opens every member-visible session material', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () =>
				getAuthenticatedCallerFromEvent({
					locals: {},
					request: new Request('http://local.test', {
						headers: { 'x-mementos-person-id': 'person-member' }
					})
				})
		});

		const result = await handlers.openCampaignSession({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});

		expect(result.ok).toBe(true);
		if (!result.ok) {
			return;
		}
		expect(result.session.materials.map((material) => material.materialType)).toStrictEqual([
			'raw_audio',
			'draft_transcript',
			'draft_campaign_log',
			'published_session_record'
		]);
		expect(result.session.materials[0]).toMatchObject({
			materialType: 'raw_audio',
			rawAudio: {
				referenceId: 'raw-audio-session-001',
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				durationSeconds: 7200
			}
		});
		expect('downloadUrl' in result.session.materials[0]).toBe(false);
		const transcriptMaterial = result.session.materials.find(
			(material) => material.materialType === 'draft_transcript'
		);
		expect(transcriptMaterial).toMatchObject({
			materialType: 'draft_transcript',
			transcript: {
				content: 'A draft transcript for the table.',
				language: 'fr',
				updatedAt: '2026-06-06T18:30:00.000Z',
				sourceRawAudioReferenceId: 'raw-audio-session-001',
				speakerLabelState: 'best_effort',
				segments: seededDefaultTranscriptSegments()
			}
		});
		const campaignLogMaterial = result.session.materials.find(
			(material) => material.materialType === 'draft_campaign_log'
		);
		expectStructuredDraftCampaignLogMaterial(campaignLogMaterial);
	});

	it('maps non-member direct session access to a typed denial without material content', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-non-member' })
		});

		await expect(
			handlers.openCampaignSession({
				campaignId: 'campaign-m001',
				sessionId: 'session-001'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
	});

	it('maps member transcript search matches to UI-safe remote results', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-member' })
		});

		const result = await handlers.searchDraftTranscript({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			term: 'DRAFT TRANSCRIPT'
		});

		expect(result).toStrictEqual({
			ok: true,
			search: {
				term: 'DRAFT TRANSCRIPT',
				matchCount: 1,
				language: 'fr',
				updatedAt: '2026-06-06T18:30:00.000Z',
				speakerLabelState: 'best_effort',
				matches: [
					{
						segmentIndex: 0,
						text: 'A draft transcript for the table.',
						startOffsetSeconds: 0,
						endOffsetSeconds: 4,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 1' }
					}
				]
			}
		});
		expectTranscriptSearchResponseRedacted(result);
	});

	it('maps member transcript search no-match results explicitly', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-member' })
		});

		const result = await handlers.searchDraftTranscript({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			term: 'silver key'
		});

		expect(result).toStrictEqual({
			ok: true,
			search: {
				term: 'silver key',
				matchCount: 0,
				language: 'fr',
				updatedAt: '2026-06-06T18:30:00.000Z',
				speakerLabelState: 'best_effort',
				matches: []
			}
		});
		expectTranscriptSearchResponseRedacted(result);
	});

	it('maps member transcript correction success and persists through fake local wiring', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-member' })
		});
		const correctedTranscriptSegments = seededDefaultTranscriptSegments().map(
			(segment, segmentIndex) => ({
				...segment,
				text: segmentIndex === 0 ? 'Corrected draft transcript for the table.' : segment.text
			})
		);

		const result = await handlers.correctDraftTranscriptText({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			correctedSegments: correctedTranscriptSegments.map((segment) => ({ text: segment.text }))
		});

		expect(result).toStrictEqual({
			ok: true,
			transcript: {
				content: correctedTranscriptSegments.map((segment) => segment.text).join('\n'),
				language: 'fr',
				updatedAt: expect.any(String),
				sourceRawAudioReferenceId: 'raw-audio-session-001',
				speakerLabelState: 'best_effort',
				segments: correctedTranscriptSegments
			}
		});

		await expect(
			handlers.searchDraftTranscript({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				term: 'Corrected'
			})
		).resolves.toMatchObject({
			ok: true,
			search: {
				matchCount: 1,
				matches: [
					{
						text: 'Corrected draft transcript for the table.'
					}
				]
			}
		});
		await expect(
			handlers.searchDraftTranscript({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				term: 'A draft transcript'
			})
		).resolves.toMatchObject({
			ok: true,
			search: {
				matchCount: 0,
				matches: []
			}
		});
		expectTranscriptCorrectionResponseRedacted(result);
	});

	it('maps member speaker-label mapping success and persists through fake local wiring', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-member' })
		});
		const mappedTranscriptSegments = seededDefaultTranscriptSegments().map((segment) =>
			segment.speakerLabel.label === 'Speaker 1'
				? {
						...segment,
						speakerLabel: { kind: 'named' as const, label: 'Ysolde' }
					}
				: segment
		);

		const result = await handlers.mapDraftTranscriptSpeakerLabels({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			mappings: [
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
					mappedLabel: 'Ysolde'
				}
			]
		});

		expect(result).toStrictEqual({
			ok: true,
			transcript: {
				content: 'A draft transcript for the table.',
				language: 'fr',
				updatedAt: expect.any(String),
				sourceRawAudioReferenceId: 'raw-audio-session-001',
				speakerLabelState: 'best_effort',
				segments: mappedTranscriptSegments
			}
		});

		await expect(
			handlers.searchDraftTranscript({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				term: 'draft transcript'
			})
		).resolves.toMatchObject({
			ok: true,
			search: {
				matchCount: 1,
				matches: [
					{
						speakerLabel: { kind: 'named', label: 'Ysolde' },
						text: 'A draft transcript for the table.'
					}
				]
			}
		});
		expectSpeakerLabelMappingResponseRedacted(result);
	});

	it('maps member campaign-log draft revision read and save through fake local wiring', async () => {
		expect.hasAssertions();

		const campaignRecord = createFakeUs001CampaignRecordServiceApi();
		const memberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-member' })
		});
		const otherMemberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-guardrail' })
		});

		const initialRead = await memberHandlers.readLatestCampaignLogDraftRevision({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});

		expect(initialRead).toMatchObject({
			ok: true,
			draftRevision: {
				revisionId: 'draft-campaign-log-revision-generated-campaign-m001-session-001',
				origin: 'generated',
				campaignLog: {
					schemaVersion: 'campaign_log.v1',
					sections: {
						recap: {
							description: 'The party crossed the old bridge.'
						}
					}
				}
			},
			revisionHistory: [
				{
					revisionId: 'draft-campaign-log-revision-generated-campaign-m001-session-001',
					origin: 'generated'
				}
			]
		});

		if (!initialRead.ok) {
			return;
		}

		const saveResult = await memberHandlers.saveCampaignLogDraftRevision({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			baseRevisionId: initialRead.draftRevision.revisionId,
			campaignLog: campaignLogPayload('Corrected remote campaign log draft.')
		});

		expect(saveResult).toMatchObject({
			ok: true,
			draftRevision: {
				revisionId: 'draft-campaign-log-revision-001',
				origin: 'member_saved',
				createdBy: 'person-member',
				campaignLog: {
					sections: {
						recap: {
							description: 'Corrected remote campaign log draft.'
						}
					}
				}
			},
			revisionHistory: [
				{
					revisionId: 'draft-campaign-log-revision-001',
					origin: 'member_saved',
					createdBy: 'person-member'
				},
				{
					revisionId: 'draft-campaign-log-revision-generated-campaign-m001-session-001',
					origin: 'generated'
				}
			]
		});
		expectCampaignLogDraftRevisionResponseRedacted(saveResult);

		await expect(
			otherMemberHandlers.readLatestCampaignLogDraftRevision({
				campaignId: 'campaign-m001',
				sessionId: 'session-001'
			})
		).resolves.toMatchObject({
			ok: true,
			draftRevision: {
				revisionId: 'draft-campaign-log-revision-001',
				campaignLog: {
					sections: {
						recap: {
							description: 'Corrected remote campaign log draft.'
						}
					}
				}
			}
		});
	});

	it('maps member publication readiness and publish success through fake local wiring', async () => {
		expect.hasAssertions();

		const campaignRecord = createFakeUs001CampaignRecordServiceApi({
			nextPublishedSessionRecordId: () => publishedSessionRecordId('published-session-record-003')
		});
		const memberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-member' })
		});
		const otherMemberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-guardrail' })
		});
		const initialRead = await memberHandlers.readLatestCampaignLogDraftRevision({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		if (!initialRead.ok) {
			throw new Error('Expected seeded latest draft revision');
		}
		const saveResult = await memberHandlers.saveCampaignLogDraftRevision({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			baseRevisionId: initialRead.draftRevision.revisionId,
			campaignLog: campaignLogPayload('Remote publication draft.')
		});
		if (!saveResult.ok) {
			throw new Error('Expected saved publication draft');
		}

		const readiness = await memberHandlers.readSessionPublicationReadiness({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		const publication = await otherMemberHandlers.publishSessionRecord({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourceDraftRevisionId: saveResult.draftRevision.revisionId
		});
		const latestPublished = await memberHandlers.readLatestPublishedSessionRecord({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});

		expect(readiness).toStrictEqual({
			ok: true,
			readiness: {
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				latestDraftRevision: {
					campaignId: 'campaign-m001',
					sessionId: 'session-001',
					revisionId: saveResult.draftRevision.revisionId,
					origin: 'member_saved',
					createdBy: 'person-member',
					createdAt: expect.any(String)
				},
				latestOfficialRecord: {
					recordId: 'published-session-record-002',
					campaignId: 'campaign-m001',
					sessionId: 'session-001',
					versionNumber: 2,
					title: 'The ambush at dawn',
					publishedAt: '2026-06-06T19:30:00.000Z',
					isOfficial: true
				},
				nextVersionNumber: 3,
				supportingTranscriptSnapshotReferenceId:
					'draft-transcript-snapshot-campaign-m001-session-001-2026-06-06T18:30:00.000Z'
			}
		});
		expect(publication).toStrictEqual({
			ok: true,
			record: {
				recordId: 'published-session-record-003',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				versionNumber: 3,
				title: 'The bridge',
				body: expect.stringContaining('Remote publication draft.'),
				publishedAt: expect.any(String),
				publishedBy: 'person-guardrail',
				sourceDraftRevisionId: saveResult.draftRevision.revisionId,
				supportingTranscriptSnapshotReferenceId:
					'draft-transcript-snapshot-campaign-m001-session-001-2026-06-06T18:30:00.000Z',
				isOfficial: true
			}
		});
		expect(latestPublished).toMatchObject({
			ok: true,
			record: {
				recordId: 'published-session-record-003',
				versionNumber: 3,
				isOfficial: true
			}
		});
		expectPublicationResponseRedacted(readiness);
		expectPublicationResponseRedacted(publication);
	});

	it('maps member unpublished deletion readiness and delete success through fake local wiring', async () => {
		expect.hasAssertions();

		const campaignRecord = createUnpublishedDeletionCampaignRecordServiceApi();
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-member' })
		});

		const readiness = await handlers.readUnpublishedSessionDeletionReadiness({
			campaignId: 'campaign-m001',
			sessionId: 'session-unpublished'
		});
		const deletion = await handlers.deleteUnpublishedSessionDraft({
			campaignId: 'campaign-m001',
			sessionId: 'session-unpublished'
		});
		const reopen = await handlers.openCampaignSession({
			campaignId: 'campaign-m001',
			sessionId: 'session-unpublished'
		});
		const list = await handlers.listVisibleCampaignSessions({
			campaignId: 'campaign-m001'
		});
		const repeatedDeletion = await handlers.deleteUnpublishedSessionDraft({
			campaignId: 'campaign-m001',
			sessionId: 'session-unpublished'
		});

		expect(readiness).toStrictEqual({
			ok: true,
			readiness: {
				campaignId: 'campaign-m001',
				sessionId: 'session-unpublished',
				title: 'Unpublished cleanup target',
				productAccessibleMaterials: ['raw_audio', 'draft_transcript', 'draft_campaign_log']
			}
		});
		expect(deletion).toStrictEqual({
			ok: true,
			deletion: {
				campaignId: 'campaign-m001',
				sessionId: 'session-unpublished',
				deletedAt: '2026-06-14T20:00:00.000Z',
				deletedBy: 'person-member'
			}
		});
		expect(reopen).toStrictEqual({
			ok: false,
			code: 'SESSION_NOT_FOUND'
		});
		expect(list).toStrictEqual({
			ok: true,
			sessions: []
		});
		expect(repeatedDeletion).toStrictEqual({
			ok: false,
			code: 'SESSION_ALREADY_DELETED'
		});
		expectUnpublishedDeletionResponseRedacted(readiness);
		expectUnpublishedDeletionResponseRedacted(deletion);
		expectUnpublishedDeletionResponseRedacted(reopen);
		expectUnpublishedDeletionResponseRedacted(list);
		expectUnpublishedDeletionResponseRedacted(repeatedDeletion);
	});

	it.each([
		['transcribing', 'transcription'],
		['generating_campaign_log', 'campaign_log_generation']
	] as const)(
		'maps member active %s deletion readiness and delete success with UI-safe active step',
		async (status, activeStep) => {
			expect.hasAssertions();

			const handlers = createCampaignRecordRemoteHandlers({
				campaignRecord: createUnpublishedDeletionCampaignRecordServiceApi({
					processingStatuses: new FakeSessionProcessingStatusReader([
						{
							campaignId: campaignId('campaign-m001'),
							sessionId: campaignSessionId('session-unpublished'),
							jobId: 'processing-job-private-001',
							status,
							updatedAt: '2026-06-14T19:50:00.000Z'
						}
					])
				}),
				getCaller: async () => ({ personId: 'person-member' })
			});

			const readiness = await handlers.readUnpublishedSessionDeletionReadiness({
				campaignId: 'campaign-m001',
				sessionId: 'session-unpublished'
			});
			const deletion = await handlers.deleteUnpublishedSessionDraft({
				campaignId: 'campaign-m001',
				sessionId: 'session-unpublished'
			});
			const reopen = await handlers.openCampaignSession({
				campaignId: 'campaign-m001',
				sessionId: 'session-unpublished'
			});
			const list = await handlers.listVisibleCampaignSessions({
				campaignId: 'campaign-m001'
			});

			expect(readiness).toStrictEqual({
				ok: true,
				readiness: {
					campaignId: 'campaign-m001',
					sessionId: 'session-unpublished',
					title: 'Unpublished cleanup target',
					productAccessibleMaterials: ['raw_audio', 'draft_transcript', 'draft_campaign_log'],
					activeProcessing: { activeStep }
				}
			});
			expect(deletion).toStrictEqual({
				ok: true,
				deletion: {
					campaignId: 'campaign-m001',
					sessionId: 'session-unpublished',
					deletedAt: '2026-06-14T20:00:00.000Z',
					deletedBy: 'person-member',
					abandonedProcessing: { activeStep }
				}
			});
			expect(reopen).toStrictEqual({
				ok: false,
				code: 'SESSION_NOT_FOUND'
			});
			expect(list).toStrictEqual({
				ok: true,
				sessions: []
			});
			expectUnpublishedDeletionResponseRedacted(readiness);
			expectUnpublishedDeletionResponseRedacted(deletion);
			expect(JSON.stringify(readiness)).not.toContain('processing-job-private-001');
			expect(JSON.stringify(deletion)).not.toContain('processing-job-private-001');
		}
	);

	it('keeps late material writes hidden from remote session and list reads after active deletion', async () => {
		expect.hasAssertions();

		const fixture = createUnpublishedDeletionCampaignRecordFixture({
			processingStatuses: new FakeSessionProcessingStatusReader([
				{
					campaignId: campaignId('campaign-m001'),
					sessionId: campaignSessionId('session-unpublished'),
					jobId: 'processing-job-private-001',
					status: 'transcribing',
					updatedAt: '2026-06-14T19:50:00.000Z'
				}
			])
		});
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: fixture.campaignRecord,
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			handlers.deleteUnpublishedSessionDraft({
				campaignId: 'campaign-m001',
				sessionId: 'session-unpublished'
			})
		).resolves.toMatchObject({
			ok: true,
			deletion: {
				abandonedProcessing: { activeStep: 'transcription' }
			}
		});

		await fixture.materials.saveDraftTranscriptMaterial({
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-unpublished'),
			transcript: draftTranscriptMaterial({
				language: 'fr',
				updatedAt: '2026-06-14T20:10:00.000Z',
				sourceRawAudioReferenceId: 'raw-audio-unpublished-001',
				segments: [
					{
						startOffsetSeconds: 1,
						endOffsetSeconds: 4,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
						text: 'Late private transcript content.'
					}
				]
			}).transcript
		});
		await fixture.materials.saveDraftCampaignLogMaterial({
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-unpublished'),
			campaignLog: draftCampaignLogMaterial({
				schemaVersion: 'campaign_log.v1',
				language: 'fr',
				updatedAt: '2026-06-14T20:11:00.000Z',
				sourceTranscriptReferenceId: 'draft-transcript-late-001',
				sections: {
					recap: {
						description: 'Late private campaign log content.'
					},
					keyEvents: [],
					npcsEncountered: [],
					locationsVisited: [],
					questUpdates: [],
					lootRewards: [],
					characterMoments: [],
					unresolvedQuestions: [],
					nextSessionHooks: []
				},
				uncertainties: []
			}).campaignLog
		});

		const reopen = await handlers.openCampaignSession({
			campaignId: 'campaign-m001',
			sessionId: 'session-unpublished'
		});
		const list = await handlers.listVisibleCampaignSessions({
			campaignId: 'campaign-m001'
		});

		expect(reopen).toStrictEqual({
			ok: false,
			code: 'SESSION_NOT_FOUND'
		});
		expect(list).toStrictEqual({
			ok: true,
			sessions: []
		});
		expect(JSON.stringify({ reopen, list })).not.toContain('Late private transcript content.');
		expect(JSON.stringify({ reopen, list })).not.toContain('Late private campaign log content.');
	});

	it('maps published, active-processing, missing, and unavailable deletion outcomes to UI-safe codes', async () => {
		expect.hasAssertions();

		const publishedHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-member' })
		});
		const activeHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createUnpublishedDeletionCampaignRecordServiceApi({
				processingStatuses: new FakeSessionProcessingStatusReader([
					{
						campaignId: campaignId('campaign-m001'),
						sessionId: campaignSessionId('session-unpublished'),
						status: 'transcribing',
						updatedAt: '2026-06-14T19:50:00.000Z'
					}
				])
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});
		const unavailableHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createUnpublishedDeletionOnlyCampaignRecordServiceApi({
				readinessResult: {
					ok: false,
					reason: 'unpublished_session_deletion_unavailable'
				},
				deleteResult: {
					ok: false,
					reason: 'unpublished_session_deletion_unavailable'
				}
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			publishedHandlers.readUnpublishedSessionDeletionReadiness({
				campaignId: 'campaign-m001',
				sessionId: 'session-001'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'PUBLISHED_RECORD_DELETION_DEFERRED'
		});
		await expect(
			publishedHandlers.deleteUnpublishedSessionDraft({
				campaignId: 'campaign-m001',
				sessionId: 'session-001'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'PUBLISHED_RECORD_DELETION_DEFERRED'
		});
		await expect(
			activeHandlers.readUnpublishedSessionDeletionReadiness({
				campaignId: 'campaign-m001',
				sessionId: 'session-unpublished'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'ACTIVE_PROCESSING_DELETION_UNAVAILABLE'
		});
		await expect(
			activeHandlers.deleteUnpublishedSessionDraft({
				campaignId: 'campaign-m001',
				sessionId: 'session-unpublished'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'ACTIVE_PROCESSING_DELETION_UNAVAILABLE'
		});
		await expect(
			activeHandlers.deleteUnpublishedSessionDraft({
				campaignId: 'campaign-m001',
				sessionId: 'missing-session'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'SESSION_NOT_FOUND'
		});
		await expect(
			unavailableHandlers.readUnpublishedSessionDeletionReadiness({
				campaignId: 'campaign-m001',
				sessionId: 'session-unpublished'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'UNPUBLISHED_SESSION_DELETION_UNAVAILABLE'
		});
		await expect(
			unavailableHandlers.deleteUnpublishedSessionDraft({
				campaignId: 'campaign-m001',
				sessionId: 'session-unpublished'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'UNPUBLISHED_SESSION_DELETION_UNAVAILABLE'
		});
	});

	it('maps non-member and unauthenticated unpublished deletion denial without private material detail', async () => {
		expect.hasAssertions();

		const nonMemberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createUnpublishedDeletionCampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-non-member' })
		});
		const unauthenticatedHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createUnpublishedDeletionCampaignRecordServiceApi(),
			getCaller: async () => null
		});

		const nonMemberReadiness = await nonMemberHandlers.readUnpublishedSessionDeletionReadiness({
			campaignId: 'campaign-m001',
			sessionId: 'session-unpublished'
		});
		const nonMemberDeletion = await nonMemberHandlers.deleteUnpublishedSessionDraft({
			campaignId: 'campaign-m001',
			sessionId: 'session-unpublished'
		});
		const unauthenticatedReadiness =
			await unauthenticatedHandlers.readUnpublishedSessionDeletionReadiness({
				campaignId: 'campaign-m001',
				sessionId: 'session-unpublished'
			});
		const unauthenticatedDeletion = await unauthenticatedHandlers.deleteUnpublishedSessionDraft({
			campaignId: 'campaign-m001',
			sessionId: 'session-unpublished'
		});

		expect(nonMemberReadiness).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(nonMemberDeletion).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(unauthenticatedReadiness).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
		expect(unauthenticatedDeletion).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
		expectUnpublishedDeletionResponseRedacted(nonMemberReadiness);
		expectUnpublishedDeletionResponseRedacted(nonMemberDeletion);
		expectUnpublishedDeletionResponseRedacted(unauthenticatedReadiness);
		expectUnpublishedDeletionResponseRedacted(unauthenticatedDeletion);
	});

	it('maps member correction draft readiness, start, and active state through fake local wiring', async () => {
		expect.hasAssertions();

		const campaignRecord = createFakeUs001CampaignRecordServiceApi({
			nextCampaignLogDraftRevisionId: () =>
				campaignLogDraftRevisionId('draft-campaign-log-revision-correction-001')
		});
		const memberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-member' })
		});
		const otherMemberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-guardrail' })
		});

		const readiness = await memberHandlers.readSessionCorrectionDraftReadiness({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		if (!readiness.ok) {
			throw new Error('Expected seeded correction readiness');
		}

		const started = await memberHandlers.startSessionCorrectionDraft({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourcePublishedRecordId: readiness.readiness.latestOfficialRecord.recordId
		});
		const activeReadiness = await otherMemberHandlers.readSessionCorrectionDraftReadiness({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		const duplicateStart = await otherMemberHandlers.startSessionCorrectionDraft({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourcePublishedRecordId: readiness.readiness.latestOfficialRecord.recordId
		});

		expect(readiness).toStrictEqual({
			ok: true,
			readiness: {
				status: 'ready_to_start',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				latestOfficialRecord: {
					recordId: 'published-session-record-002',
					campaignId: 'campaign-m001',
					sessionId: 'session-001',
					versionNumber: 2,
					title: 'The ambush at dawn',
					body: 'Latest official account.',
					publishedAt: '2026-06-06T19:30:00.000Z',
					publishedBy: 'person-member',
					sourceDraftRevisionId: 'draft-campaign-log-revision-generated-campaign-m001-session-001',
					supportingTranscriptSnapshotReferenceId:
						'draft-transcript-snapshot-campaign-m001-session-001-2026-06-06T18:30:00.000Z',
					isOfficial: true
				},
				supportingTranscriptSnapshotReferenceId:
					'draft-transcript-snapshot-campaign-m001-session-001-2026-06-06T18:30:00.000Z'
			}
		});
		expect(started).toMatchObject({
			ok: true,
			status: 'started',
			correctionDraft: {
				status: 'started',
				sourceOfficialRecord: {
					recordId: 'published-session-record-002',
					versionNumber: 2,
					body: 'Latest official account.',
					isOfficial: true
				},
				supportingTranscriptSnapshotReferenceId:
					'draft-transcript-snapshot-campaign-m001-session-001-2026-06-06T18:30:00.000Z',
				draftRevision: {
					revisionId: 'draft-campaign-log-revision-correction-001',
					origin: 'correction_started',
					createdBy: 'person-member',
					campaignLog: {
						content: 'Latest official account.',
						sections: {
							recap: {
								description: 'Latest official account.'
							}
						}
					}
				}
			}
		});
		expect(activeReadiness).toMatchObject({
			ok: true,
			readiness: {
				status: 'active',
				correctionDraft: {
					status: 'active',
					draftRevision: {
						revisionId: 'draft-campaign-log-revision-correction-001'
					}
				}
			}
		});
		expect(duplicateStart).toMatchObject({
			ok: true,
			status: 'active',
			correctionDraft: {
				draftRevision: {
					revisionId: 'draft-campaign-log-revision-correction-001'
				}
			}
		});
		expectCorrectionDraftResponseRedacted(readiness);
		expectCorrectionDraftResponseRedacted(started);
		expectCorrectionDraftResponseRedacted(activeReadiness);
		expectCorrectionDraftResponseRedacted(duplicateStart);
	});

	it('maps corrected publication readiness, publish, and version history through fake local wiring', async () => {
		expect.hasAssertions();

		const nextDraftRevisionIds = [
			campaignLogDraftRevisionId('draft-campaign-log-revision-correction-001'),
			campaignLogDraftRevisionId('draft-campaign-log-revision-correction-002')
		];
		const campaignRecord = createFakeUs001CampaignRecordServiceApi({
			nextCampaignLogDraftRevisionId: () =>
				nextDraftRevisionIds.shift() ?? nextDraftRevisionIds[0]!,
			nextPublishedSessionRecordId: () => publishedSessionRecordId('published-session-record-003')
		});
		const memberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-member' })
		});
		const otherMemberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-guardrail' })
		});

		const correctionReadiness = await memberHandlers.readSessionCorrectionDraftReadiness({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		if (!correctionReadiness.ok) {
			throw new Error('Expected seeded correction readiness');
		}
		const started = await memberHandlers.startSessionCorrectionDraft({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourcePublishedRecordId: correctionReadiness.readiness.latestOfficialRecord.recordId
		});
		if (!started.ok) {
			throw new Error('Expected started correction draft');
		}
		const savedCorrection = await memberHandlers.saveCampaignLogDraftRevision({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			baseRevisionId: started.correctionDraft.draftRevision.revisionId,
			campaignLog: campaignLogPayload('Remote corrected official recap.')
		});
		if (!savedCorrection.ok) {
			throw new Error('Expected saved correction draft');
		}

		const readiness = await memberHandlers.readSessionCorrectedPublicationReadiness({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		const publication = await otherMemberHandlers.publishCorrectedSessionRecord({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourceCorrectionDraftRevisionId: savedCorrection.draftRevision.revisionId,
			sourcePublishedRecordId: correctionReadiness.readiness.latestOfficialRecord.recordId
		});
		const history = await memberHandlers.readSessionRecordVersionHistory({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		const closedReadiness = await memberHandlers.readSessionCorrectedPublicationReadiness({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});

		expect(readiness).toMatchObject({
			ok: true,
			readiness: {
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				nextVersionNumber: 3,
				latestOfficialRecord: {
					recordId: 'published-session-record-002',
					versionNumber: 2,
					body: 'Latest official account.',
					isOfficial: true
				},
				correctionDraft: {
					status: 'active',
					sourceOfficialRecord: {
						recordId: 'published-session-record-002',
						versionNumber: 2,
						body: 'Latest official account.',
						isOfficial: true
					},
					draftRevision: {
						revisionId: savedCorrection.draftRevision.revisionId,
						origin: 'member_saved',
						createdBy: 'person-member',
						campaignLog: {
							sections: {
								recap: {
									description: 'Remote corrected official recap.'
								}
							}
						}
					}
				},
				supportingTranscriptSnapshotReferenceId:
					'draft-transcript-snapshot-campaign-m001-session-001-2026-06-06T18:30:00.000Z'
			}
		});
		expect(publication).toStrictEqual({
			ok: true,
			record: {
				recordId: 'published-session-record-003',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				versionNumber: 3,
				title: 'The bridge',
				body: expect.stringContaining('Remote corrected official recap.'),
				publishedAt: expect.any(String),
				publishedBy: 'person-guardrail',
				sourceDraftRevisionId: savedCorrection.draftRevision.revisionId,
				supportingTranscriptSnapshotReferenceId:
					'draft-transcript-snapshot-campaign-m001-session-001-2026-06-06T18:30:00.000Z',
				isOfficial: true,
				correctionSource: {
					correctionDraftRevisionId: savedCorrection.draftRevision.revisionId,
					sourceOfficialRecord: {
						recordId: 'published-session-record-002',
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						versionNumber: 2,
						title: 'The ambush at dawn',
						publishedAt: '2026-06-06T19:30:00.000Z',
						isOfficial: true
					}
				}
			}
		});
		expect(history).toMatchObject({
			ok: true,
			history: {
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				versions: [
					{
						recordId: 'published-session-record-003',
						versionNumber: 3,
						body: expect.stringContaining('Remote corrected official recap.'),
						current: true,
						correctionSource: {
							correctionDraftRevisionId: savedCorrection.draftRevision.revisionId,
							sourceOfficialRecord: {
								recordId: 'published-session-record-002',
								versionNumber: 2,
								isOfficial: true
							}
						}
					},
					{
						recordId: 'published-session-record-002',
						versionNumber: 2,
						body: 'Latest official account.',
						current: false
					}
				]
			}
		});
		expect(closedReadiness).toStrictEqual({
			ok: false,
			code: 'NO_ACTIVE_CORRECTION_DRAFT'
		});
		expectCorrectedPublicationResponseRedacted(readiness);
		expectCorrectedPublicationResponseRedacted(publication);
		expectCorrectedPublicationResponseRedacted(history);
		expectCorrectedPublicationResponseRedacted(closedReadiness);
	});

	it('maps non-member publication readiness and publish denial without private material detail', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-non-member' })
		});

		const readiness = await handlers.readSessionPublicationReadiness({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		const publication = await handlers.publishSessionRecord({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourceDraftRevisionId: 'draft-campaign-log-revision-secret'
		});

		expect(readiness).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(publication).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(JSON.stringify(readiness)).not.toContain('The party crossed the old bridge.');
		expect(JSON.stringify(publication)).not.toContain('draft-campaign-log-revision-secret');
		expectPublicationResponseRedacted(readiness);
		expectPublicationResponseRedacted(publication);
	});

	it('maps non-member correction readiness and start denial without private material detail', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-non-member' })
		});

		const readiness = await handlers.readSessionCorrectionDraftReadiness({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		const start = await handlers.startSessionCorrectionDraft({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourcePublishedRecordId: 'published-session-record-002'
		});

		expect(readiness).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(start).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(JSON.stringify(readiness)).not.toContain('Latest official account.');
		expect(JSON.stringify(start)).not.toContain('published-session-record-002');
		expectCorrectionDraftResponseRedacted(readiness);
		expectCorrectionDraftResponseRedacted(start);
	});

	it('maps non-member corrected publication and version-history denial without private material detail', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-non-member' })
		});

		const readiness = await handlers.readSessionCorrectedPublicationReadiness({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		const publication = await handlers.publishCorrectedSessionRecord({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourceCorrectionDraftRevisionId: 'draft-campaign-log-revision-secret',
			sourcePublishedRecordId: 'published-session-record-secret'
		});
		const history = await handlers.readSessionRecordVersionHistory({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});

		expect(readiness).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(publication).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(history).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(JSON.stringify(readiness)).not.toContain('Latest official account.');
		expect(JSON.stringify(publication)).not.toContain('draft-campaign-log-revision-secret');
		expect(JSON.stringify(publication)).not.toContain('published-session-record-secret');
		expect(JSON.stringify(history)).not.toContain('Latest official account.');
		expectCorrectedPublicationResponseRedacted(readiness);
		expectCorrectedPublicationResponseRedacted(publication);
		expectCorrectedPublicationResponseRedacted(history);
	});

	it('maps correction source conflicts and unavailable states to UI-safe remote codes', async () => {
		expect.hasAssertions();

		const sourceChangedHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createCorrectionDraftOnlyCampaignRecordServiceApi({
				startResult: {
					ok: false,
					reason: 'source_published_record_changed',
					latestOfficialRecord: {
						recordId: publishedSessionRecordId('published-session-record-003'),
						campaignId: campaignId('campaign-m001'),
						sessionId: campaignSessionId('session-001'),
						versionNumber: campaignRecordVersionNumber(3),
						title: 'Newer official record',
						publishedAt: '2026-06-14T18:40:00.000Z',
						isOfficial: true
					}
				}
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});
		const unavailableHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createCorrectionDraftOnlyCampaignRecordServiceApi({
				readinessResult: {
					ok: false,
					reason: 'source_snapshot_unavailable'
				},
				startResult: {
					ok: false,
					reason: 'no_published_session_record'
				}
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			sourceChangedHandlers.startSessionCorrectionDraft({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				sourcePublishedRecordId: 'published-session-record-002'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'SOURCE_PUBLISHED_RECORD_CHANGED',
			latestOfficialRecord: {
				recordId: 'published-session-record-003',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				versionNumber: 3,
				title: 'Newer official record',
				publishedAt: '2026-06-14T18:40:00.000Z',
				isOfficial: true
			}
		});
		await expect(
			unavailableHandlers.readSessionCorrectionDraftReadiness({
				campaignId: 'campaign-m001',
				sessionId: 'session-001'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'SOURCE_SNAPSHOT_UNAVAILABLE'
		});
		await expect(
			unavailableHandlers.startSessionCorrectionDraft({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				sourcePublishedRecordId: 'published-session-record-002'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'NO_PUBLISHED_SESSION_RECORD'
		});
	});

	it('maps corrected publication conflicts and unavailable states to UI-safe remote codes', async () => {
		expect.hasAssertions();

		const sourceChangedHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createCorrectedPublicationOnlyCampaignRecordServiceApi({
				publishResult: {
					ok: false,
					reason: 'source_published_record_changed',
					latestOfficialRecord: {
						recordId: publishedSessionRecordId('published-session-record-003'),
						campaignId: campaignId('campaign-m001'),
						sessionId: campaignSessionId('session-001'),
						versionNumber: campaignRecordVersionNumber(3),
						title: 'Newer official record',
						publishedAt: '2026-06-14T18:40:00.000Z',
						isOfficial: true
					}
				}
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});
		const correctionChangedHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createCorrectedPublicationOnlyCampaignRecordServiceApi({
				publishResult: {
					ok: false,
					reason: 'source_correction_draft_changed',
					latestCorrectionDraftRevision: {
						campaignId: campaignId('campaign-m001'),
						sessionId: campaignSessionId('session-001'),
						revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-003'),
						origin: 'member_saved',
						createdBy: authenticatedPersonId('person-guardrail'),
						createdAt: '2026-06-14T18:45:00.000Z'
					}
				}
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});
		const unavailableHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createCorrectedPublicationOnlyCampaignRecordServiceApi({
				readinessResult: {
					ok: false,
					reason: 'source_snapshot_unavailable'
				},
				publishResult: {
					ok: false,
					reason: 'no_active_correction_draft'
				},
				historyResult: {
					ok: false,
					reason: 'not_found'
				}
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			sourceChangedHandlers.publishCorrectedSessionRecord({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				sourceCorrectionDraftRevisionId: 'draft-campaign-log-revision-002',
				sourcePublishedRecordId: 'published-session-record-002'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'SOURCE_PUBLISHED_RECORD_CHANGED',
			latestOfficialRecord: {
				recordId: 'published-session-record-003',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				versionNumber: 3,
				title: 'Newer official record',
				publishedAt: '2026-06-14T18:40:00.000Z',
				isOfficial: true
			}
		});
		await expect(
			correctionChangedHandlers.publishCorrectedSessionRecord({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				sourceCorrectionDraftRevisionId: 'draft-campaign-log-revision-002',
				sourcePublishedRecordId: 'published-session-record-002'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'SOURCE_CORRECTION_DRAFT_CHANGED',
			latestCorrectionDraftRevision: {
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				revisionId: 'draft-campaign-log-revision-003',
				origin: 'member_saved',
				createdBy: 'person-guardrail',
				createdAt: '2026-06-14T18:45:00.000Z'
			}
		});
		await expect(
			unavailableHandlers.readSessionCorrectedPublicationReadiness({
				campaignId: 'campaign-m001',
				sessionId: 'session-001'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'SOURCE_SNAPSHOT_UNAVAILABLE'
		});
		await expect(
			unavailableHandlers.publishCorrectedSessionRecord({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				sourceCorrectionDraftRevisionId: 'draft-campaign-log-revision-002',
				sourcePublishedRecordId: 'published-session-record-002'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'NO_ACTIVE_CORRECTION_DRAFT'
		});
		await expect(
			unavailableHandlers.readSessionRecordVersionHistory({
				campaignId: 'campaign-m001',
				sessionId: 'missing-session'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'SESSION_NOT_FOUND'
		});
	});

	it('maps unauthenticated publication readiness and publish denial without private material detail', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => null
		});

		const readiness = await handlers.readSessionPublicationReadiness({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		const publication = await handlers.publishSessionRecord({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourceDraftRevisionId: 'draft-campaign-log-revision-secret'
		});

		expect(readiness).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
		expect(publication).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
		expect(JSON.stringify(readiness)).not.toContain('The party crossed the old bridge.');
		expect(JSON.stringify(publication)).not.toContain('draft-campaign-log-revision-secret');
		expectPublicationResponseRedacted(readiness);
		expectPublicationResponseRedacted(publication);
	});

	it('maps changed publication source without echoing draft content', async () => {
		expect.hasAssertions();

		const campaignRecord = createFakeUs001CampaignRecordServiceApi();
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-member' })
		});
		const initialRead = await handlers.readLatestCampaignLogDraftRevision({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		if (!initialRead.ok) {
			throw new Error('Expected seeded latest draft revision');
		}
		const firstSave = await handlers.saveCampaignLogDraftRevision({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			baseRevisionId: initialRead.draftRevision.revisionId,
			campaignLog: campaignLogPayload('First saved draft for confirmation.')
		});
		if (!firstSave.ok) {
			throw new Error('Expected first saved draft');
		}
		const secondSave = await handlers.saveCampaignLogDraftRevision({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			baseRevisionId: firstSave.draftRevision.revisionId,
			campaignLog: campaignLogPayload('Newer saved draft that requires reconfirmation.')
		});
		if (!secondSave.ok) {
			throw new Error('Expected second saved draft');
		}

		const result = await handlers.publishSessionRecord({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourceDraftRevisionId: firstSave.draftRevision.revisionId
		});

		expect(result).toStrictEqual({
			ok: false,
			code: 'SOURCE_DRAFT_CHANGED',
			latestDraftRevision: {
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				revisionId: secondSave.draftRevision.revisionId,
				origin: 'member_saved',
				createdBy: 'person-member',
				createdAt: expect.any(String)
			}
		});
		expect(JSON.stringify(result)).not.toContain('First saved draft');
		expect(JSON.stringify(result)).not.toContain('Newer saved draft');
		expectPublicationResponseRedacted(result);
	});

	it('maps unavailable publication prerequisites to UI-safe remote codes', async () => {
		expect.hasAssertions();

		const readinessHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createPublicationOnlyCampaignRecordServiceApi({
				readinessResult: {
					ok: false,
					reason: 'supporting_transcript_unavailable'
				}
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});
		const publishHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createPublicationOnlyCampaignRecordServiceApi({
				publishResult: {
					ok: false,
					reason: 'draft_campaign_log_unavailable'
				}
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			readinessHandlers.readSessionPublicationReadiness({
				campaignId: 'campaign-m001',
				sessionId: 'session-001'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'SUPPORTING_TRANSCRIPT_UNAVAILABLE'
		});
		await expect(
			publishHandlers.publishSessionRecord({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				sourceDraftRevisionId: 'draft-campaign-log-revision-001'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE'
		});
	});

	it('maps non-member transcript search denial without transcript or match detail', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-non-member' })
		});

		const result = await handlers.searchDraftTranscript({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			term: 'draft transcript'
		});

		expect(result).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(JSON.stringify(result)).not.toContain('draft transcript');
		expect(JSON.stringify(result)).not.toContain('A draft transcript for the table.');
		expect(JSON.stringify(result)).not.toContain('matchCount');
		expectTranscriptSearchResponseRedacted(result);
	});

	it('maps non-member transcript correction denial without corrected text or transcript detail', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-non-member' })
		});

		const result = await handlers.correctDraftTranscriptText({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			correctedSegments: [{ text: 'Secret corrected transcript text.' }]
		});

		expect(result).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(JSON.stringify(result)).not.toContain('Secret corrected');
		expect(JSON.stringify(result)).not.toContain('A draft transcript for the table.');
		expectTranscriptCorrectionResponseRedacted(result);
	});

	it('maps non-member speaker-label mapping denial without submitted labels or transcript detail', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-non-member' })
		});

		const result = await handlers.mapDraftTranscriptSpeakerLabels({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			mappings: [
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
					mappedLabel: 'Secret label'
				}
			]
		});

		expect(result).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(JSON.stringify(result)).not.toContain('Secret label');
		expect(JSON.stringify(result)).not.toContain('Speaker 1');
		expect(JSON.stringify(result)).not.toContain('A draft transcript for the table.');
		expectSpeakerLabelMappingResponseRedacted(result);
	});

	it('maps non-member campaign-log draft revision save denial without submitted campaign-log detail', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-non-member' })
		});

		const result = await handlers.saveCampaignLogDraftRevision({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			baseRevisionId: 'draft-campaign-log-revision-generated-campaign-m001-session-001',
			campaignLog: campaignLogPayload('Secret submitted campaign-log edit.')
		});

		expect(result).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(JSON.stringify(result)).not.toContain('Secret submitted');
		expect(JSON.stringify(result)).not.toContain('The party crossed the old bridge.');
		expectCampaignLogDraftRevisionResponseRedacted(result);
	});

	it('maps stale campaign-log draft revision save without echoing submitted content', async () => {
		expect.hasAssertions();

		const staleService = createCampaignLogDraftRevisionOnlyServiceApi({
			saveResult: {
				ok: false,
				reason: 'stale_draft_revision',
				latestRevision: {
					campaignId: campaignId('campaign-m001'),
					sessionId: campaignSessionId('session-001'),
					revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
					origin: 'member_saved',
					createdBy: authenticatedPersonId('person-member-002'),
					createdAt: '2026-06-14T14:00:00.000Z'
				}
			}
		});
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: staleService,
			getCaller: async () => ({ personId: 'person-member' })
		});

		const result = await handlers.saveCampaignLogDraftRevision({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			baseRevisionId: 'draft-campaign-log-revision-001',
			campaignLog: campaignLogPayload('Secret stale campaign-log edit.')
		});

		expect(result).toStrictEqual({
			ok: false,
			code: 'STALE_DRAFT_REVISION',
			latestRevision: {
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				revisionId: 'draft-campaign-log-revision-002',
				origin: 'member_saved',
				createdBy: 'person-member-002',
				createdAt: '2026-06-14T14:00:00.000Z'
			}
		});
		expect(staleService.commands).toHaveLength(1);
		expect(JSON.stringify(result)).not.toContain('Secret stale');
		expectCampaignLogDraftRevisionResponseRedacted(result);
	});

	it('maps member processing status to UI-safe remote session and list responses', async () => {
		expect.hasAssertions();

		const processingStatuses = new FakeSessionProcessingStatusReader([
			{
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001'),
				status: 'failed',
				failedStep: 'campaign_log_generation',
				updatedAt: '2026-06-12T15:30:00.000Z'
			}
		]);
		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi({ processingStatuses }),
			getCaller: async () => ({ personId: 'person-member' })
		});

		const sessionResult = await handlers.openCampaignSession({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		const listResult = await handlers.listVisibleCampaignSessions({
			campaignId: 'campaign-m001'
		});

		expect(sessionResult).toMatchObject({
			ok: true,
			session: {
				processingStatus: {
					status: 'failed',
					label: 'Failed',
					failedStep: 'campaign_log_generation',
					failedStepLabel: 'Campaign Log Generation',
					updatedAt: '2026-06-12T15:30:00.000Z'
				}
			}
		});
		expect(listResult).toMatchObject({
			ok: true,
			sessions: [
				{
					processingStatus: {
						status: 'failed',
						label: 'Failed',
						failedStep: 'campaign_log_generation',
						failedStepLabel: 'Campaign Log Generation',
						updatedAt: '2026-06-12T15:30:00.000Z'
					}
				}
			]
		});
		expect(JSON.stringify(sessionResult)).not.toContain('provider');
		expect(JSON.stringify(sessionResult)).not.toContain('private/raw-audio');
		expect(JSON.stringify(sessionResult)).not.toContain('transcript content');
		expect(JSON.stringify(sessionResult)).not.toContain('campaign log content');
	});

	it('filters visible sessions and includes latest official published metadata for members', async () => {
		expect.hasAssertions();

		const memberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-member' })
		});
		const nonMemberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-non-member' })
		});

		const memberResult = await memberHandlers.listVisibleCampaignSessions({
			campaignId: 'campaign-m001'
		});
		const nonMemberResult = await nonMemberHandlers.listVisibleCampaignSessions({
			campaignId: 'campaign-m001'
		});

		expect(memberResult.ok).toBe(true);
		if (!memberResult.ok) {
			return;
		}
		expect(memberResult.sessions).toHaveLength(1);
		expect(memberResult.sessions[0]).toMatchObject({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			title: 'The Broken Bridge',
			latestPublishedRecord: {
				recordId: 'published-session-record-002',
				versionNumber: 2,
				title: 'The ambush at dawn',
				isOfficial: true
			}
		});
		expect(JSON.stringify(memberResult)).not.toContain('A draft transcript for the table.');
		expect(JSON.stringify(memberResult)).not.toContain('Speaker 1');
		expect(JSON.stringify(memberResult)).not.toContain('The party crossed the old bridge');
		expect(JSON.stringify(memberResult)).not.toContain('Return to the chapel');
		expect(nonMemberResult).toStrictEqual({ ok: true, sessions: [] });
	});

	it('maps not-found and latest-published remote responses with UI-safe codes', async () => {
		expect.hasAssertions();

		const handlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			handlers.openCampaignSession({
				campaignId: 'campaign-m001',
				sessionId: 'missing-session'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'SESSION_NOT_FOUND'
		});

		await expect(
			handlers.readLatestPublishedSessionRecord({
				campaignId: 'campaign-m001',
				sessionId: 'session-001'
			})
		).resolves.toMatchObject({
			ok: true,
			record: {
				recordId: 'published-session-record-002',
				versionNumber: 2,
				isOfficial: true
			}
		});
	});

	it('maps missing and unavailable transcript search targets to UI-safe codes', async () => {
		expect.hasAssertions();

		const defaultHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-member' })
		});

		const missingResult = await defaultHandlers.searchDraftTranscript({
			campaignId: 'campaign-m001',
			sessionId: 'missing-session',
			term: 'draft'
		});

		expect(missingResult).toStrictEqual({
			ok: false,
			code: 'SESSION_NOT_FOUND'
		});
		expectTranscriptSearchResponseRedacted(missingResult);

		const unavailableHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createSearchOnlyCampaignRecordServiceApi({
				ok: false,
				reason: 'draft_transcript_unavailable'
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});

		const unavailableResult = await unavailableHandlers.searchDraftTranscript({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			term: 'draft'
		});

		expect(unavailableResult).toStrictEqual({
			ok: false,
			code: 'DRAFT_TRANSCRIPT_UNAVAILABLE'
		});
		expectTranscriptSearchResponseRedacted(unavailableResult);
	});

	it('maps missing and unavailable transcript correction targets to UI-safe codes', async () => {
		expect.hasAssertions();

		const defaultHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-member' })
		});

		const missingResult = await defaultHandlers.correctDraftTranscriptText({
			campaignId: 'campaign-m001',
			sessionId: 'missing-session',
			correctedSegments: [{ text: 'Corrected draft transcript.' }]
		});

		expect(missingResult).toStrictEqual({
			ok: false,
			code: 'SESSION_NOT_FOUND'
		});
		expectTranscriptCorrectionResponseRedacted(missingResult);

		const unavailableHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createCorrectionOnlyCampaignRecordServiceApi({
				ok: false,
				reason: 'draft_transcript_unavailable'
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});

		const unavailableResult = await unavailableHandlers.correctDraftTranscriptText({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			correctedSegments: [{ text: 'Corrected draft transcript.' }]
		});

		expect(unavailableResult).toStrictEqual({
			ok: false,
			code: 'DRAFT_TRANSCRIPT_UNAVAILABLE'
		});
		expectTranscriptCorrectionResponseRedacted(unavailableResult);
	});

	it('maps missing and unavailable speaker-label mapping targets to UI-safe codes', async () => {
		expect.hasAssertions();

		const defaultHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createFakeUs001CampaignRecordServiceApi(),
			getCaller: async () => ({ personId: 'person-member' })
		});

		const missingResult = await defaultHandlers.mapDraftTranscriptSpeakerLabels({
			campaignId: 'campaign-m001',
			sessionId: 'missing-session',
			mappings: [
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
					mappedLabel: 'Ysolde'
				}
			]
		});

		expect(missingResult).toStrictEqual({
			ok: false,
			code: 'SESSION_NOT_FOUND'
		});
		expectSpeakerLabelMappingResponseRedacted(missingResult);

		const unavailableHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord: createSpeakerLabelMappingOnlyCampaignRecordServiceApi({
				ok: false,
				reason: 'draft_transcript_unavailable'
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});

		const unavailableResult = await unavailableHandlers.mapDraftTranscriptSpeakerLabels({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			mappings: [
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
					mappedLabel: 'Ysolde'
				}
			]
		});

		expect(unavailableResult).toStrictEqual({
			ok: false,
			code: 'DRAFT_TRANSCRIPT_UNAVAILABLE'
		});
		expectSpeakerLabelMappingResponseRedacted(unavailableResult);
	});
});

function remoteTypeOf(remoteFunction: unknown): string | undefined {
	return (remoteFunction as { __?: { type?: string } }).__?.type;
}

function expectTranscriptSearchResponseRedacted(value: unknown) {
	const serialized = JSON.stringify(value);

	for (const forbidden of [
		'raw-audio-session-001',
		'storageKey',
		'private/raw-audio',
		'provider',
		'prompt',
		'upload-token',
		'The ambush at dawn',
		'Latest official account.',
		'Return to the chapel'
	]) {
		expect(serialized).not.toContain(forbidden);
	}
}

function expectTranscriptCorrectionResponseRedacted(value: unknown) {
	const serialized = JSON.stringify(value);

	for (const forbidden of [
		'storageKey',
		'private/raw-audio',
		'provider',
		'prompt',
		'upload-token',
		'The ambush at dawn',
		'Latest official account.',
		'Return to the chapel'
	]) {
		expect(serialized).not.toContain(forbidden);
	}
}

function expectSpeakerLabelMappingResponseRedacted(value: unknown) {
	const serialized = JSON.stringify(value);

	for (const forbidden of [
		'storageKey',
		'private/raw-audio',
		'provider',
		'prompt',
		'upload-token',
		'The ambush at dawn',
		'Latest official account.',
		'Return to the chapel'
	]) {
		expect(serialized).not.toContain(forbidden);
	}
}

function expectCampaignLogDraftRevisionResponseRedacted(value: unknown) {
	const serialized = JSON.stringify(value);

	for (const forbidden of [
		'storageKey',
		'private/raw-audio',
		'provider',
		'prompt',
		'upload-token',
		'Latest official account.'
	]) {
		expect(serialized).not.toContain(forbidden);
	}
}

function expectPublicationResponseRedacted(value: unknown) {
	const serialized = JSON.stringify(value);

	for (const forbidden of [
		'raw-audio-session-001',
		'storageKey',
		'private/raw-audio',
		'provider',
		'prompt',
		'upload-token',
		'A draft transcript for the table.',
		'Speaker 1'
	]) {
		expect(serialized).not.toContain(forbidden);
	}
}

function expectCorrectionDraftResponseRedacted(value: unknown) {
	const serialized = JSON.stringify(value);

	for (const forbidden of [
		'raw-audio-session-001',
		'storageKey',
		'private/raw-audio',
		'provider',
		'prompt',
		'upload-token',
		'A draft transcript for the table.',
		'Speaker 1'
	]) {
		expect(serialized).not.toContain(forbidden);
	}
}

function expectCorrectedPublicationResponseRedacted(value: unknown) {
	const serialized = JSON.stringify(value);

	for (const forbidden of [
		'raw-audio-session-001',
		'storageKey',
		'private/raw-audio',
		'provider',
		'prompt',
		'upload-token',
		'A draft transcript for the table.',
		'Speaker 1'
	]) {
		expect(serialized).not.toContain(forbidden);
	}
}

function expectUnpublishedDeletionResponseRedacted(value: unknown) {
	const serialized = JSON.stringify(value);

	for (const forbidden of [
		'raw-audio-unpublished-001',
		'storageKey',
		'private/raw-audio',
		'provider',
		'prompt',
		'upload-token',
		'Unpublished private transcript content.',
		'Unpublished private campaign log content.'
	]) {
		expect(serialized).not.toContain(forbidden);
	}
}

function seededDefaultTranscriptSegments() {
	return [
		{
			startOffsetSeconds: 0,
			endOffsetSeconds: 4,
			speakerLabel: { kind: 'placeholder' as const, label: 'Speaker 1' },
			text: 'A draft transcript for the table.'
		},
		{
			startOffsetSeconds: 4,
			endOffsetSeconds: 10,
			speakerLabel: { kind: 'placeholder' as const, label: 'Speaker 2' },
			text: 'The table discusses the old bridge and the raven warning.'
		},
		{
			startOffsetSeconds: 10,
			endOffsetSeconds: 16,
			speakerLabel: { kind: 'placeholder' as const, label: 'Speaker 4' },
			text: 'They mark the chapel as the next place to investigate.'
		},
		{
			startOffsetSeconds: 16,
			endOffsetSeconds: 22,
			speakerLabel: { kind: 'placeholder' as const, label: 'Speaker 3' },
			text: 'A player asks whether the relic map should be trusted.'
		},
		{
			startOffsetSeconds: 22,
			endOffsetSeconds: 28,
			speakerLabel: { kind: 'placeholder' as const, label: 'Speaker 2' },
			text: 'The table agrees to review the draft campaign log before publishing.'
		}
	];
}

function campaignLogPayload(recap: string) {
	return {
		schemaVersion: 'campaign_log.v1',
		title: 'The bridge',
		language: 'fr',
		updatedAt: '2026-06-14T13:00:00.000Z',
		sourceTranscriptReferenceId: 'draft-transcript-001',
		isOfficial: false,
		sections: {
			recap: {
				description: recap,
				confidence: 'high',
				sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
			},
			keyEvents: [
				{
					title: 'Old bridge crossing',
					description: 'The party crossed the old bridge before dawn.',
					confidence: 'medium'
				}
			],
			npcsEncountered: [],
			locationsVisited: [],
			questUpdates: [],
			lootRewards: [],
			characterMoments: [],
			unresolvedQuestions: [],
			nextSessionHooks: []
		},
		uncertainties: []
	};
}

function expectStructuredDraftCampaignLogMaterial(
	material: RemoteCampaignSessionMaterial | undefined
) {
	expect(material).toMatchObject({
		materialType: 'draft_campaign_log',
		campaignLog: {
			title: 'The ambush at dawn',
			content: expect.stringContaining('Next-session hooks'),
			updatedAt: '2026-06-06T19:00:00.000Z',
			schemaVersion: 'campaign_log.v1',
			language: 'fr',
			sourceTranscriptReferenceId: 'transcript-draft-session-001',
			isOfficial: false,
			sections: {
				recap: {
					description: 'The party crossed the old bridge.'
				},
				keyEvents: [
					{
						title: 'Old bridge crossing',
						description: 'The party crossed the old bridge before dawn.'
					}
				],
				lootRewards: [],
				nextSessionHooks: [
					{
						title: 'Return to the chapel',
						description: 'Follow the rune clue before nightfall.'
					}
				]
			},
			uncertainties: []
		}
	});

	if (material?.materialType !== 'draft_campaign_log') {
		return;
	}

	const campaignLog = material.campaignLog;
	expect(campaignLog.schemaVersion).toBe('campaign_log.v1');
	expect(campaignLog.sections).toBeDefined();
	if (campaignLog.sections === undefined) {
		return;
	}
	expect(campaignLog.sections.recap.description).toBe('The party crossed the old bridge.');
	expect(campaignLog.sections.lootRewards).toStrictEqual([]);
	expect(campaignLog.isOfficial).toBe(false);
}

class FakeSessionProcessingStatusReader implements SessionProcessingStatusReader {
	constructor(private readonly statuses: readonly SessionProcessingStatusSnapshot[] = []) {}

	async getLatestProcessingStatus(
		lookup: SessionProcessingStatusLookup
	): Promise<SessionProcessingStatusSnapshot | null> {
		return (
			this.statuses.find(
				(status) => status.campaignId === lookup.campaignId && status.sessionId === lookup.sessionId
			) ?? null
		);
	}
}

function createUnpublishedDeletionCampaignRecordServiceApi(
	input: {
		processingStatuses?: SessionProcessingStatusReader;
	} = {}
): CampaignRecordServiceApi {
	return createUnpublishedDeletionCampaignRecordFixture(input).campaignRecord;
}

function createUnpublishedDeletionCampaignRecordFixture(
	input: {
		processingStatuses?: SessionProcessingStatusReader;
	} = {}
): {
	campaignRecord: CampaignRecordServiceApi;
	materials: FakeCampaignSessionMaterialRepository;
} {
	const materials = new FakeCampaignSessionMaterialRepository([unpublishedSessionMaterials()], [], {
		processingStatuses: input.processingStatuses
	});

	return {
		campaignRecord: createCampaignRecordServiceApi({
			access: new MembershipAndAccessCampaignRecordAccessPort(
				createFakeUs001MembershipAndAccessServiceApi()
			),
			sessionMaterials: materials,
			publishedRecords: materials,
			draftTranscriptSearch: materials,
			draftCampaignLogRevisions: materials,
			sessionUnpublishedDraftDeletions: materials,
			clock: {
				now: () => '2026-06-14T20:00:00.000Z'
			}
		}),
		materials
	};
}

function unpublishedSessionMaterials(): CampaignSessionMaterials {
	const ids = {
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-unpublished')
	};

	return {
		...ids,
		title: 'Unpublished cleanup target',
		materials: [
			{
				materialType: 'raw_audio',
				rawAudio: {
					referenceId: 'raw-audio-unpublished-001',
					fileName: 'session-unpublished.webm',
					contentType: 'audio/webm',
					durationSeconds: 3600,
					sizeBytes: 42_000_000,
					storageKey: 'private/raw-audio/campaign-m001/session-unpublished.webm'
				}
			},
			draftTranscriptMaterial({
				language: 'fr',
				updatedAt: '2026-06-14T19:10:00.000Z',
				sourceRawAudioReferenceId: 'raw-audio-unpublished-001',
				segments: [
					{
						startOffsetSeconds: 0,
						endOffsetSeconds: 6,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
						text: 'Unpublished private transcript content.'
					}
				]
			}),
			draftCampaignLogMaterial({
				schemaVersion: 'campaign_log.v1',
				title: 'Unpublished cleanup target',
				language: 'fr',
				updatedAt: '2026-06-14T19:20:00.000Z',
				sourceTranscriptReferenceId: 'draft-transcript-unpublished-001',
				sections: {
					recap: {
						description: 'Unpublished private campaign log content.'
					},
					keyEvents: [],
					npcsEncountered: [],
					locationsVisited: [],
					questUpdates: [],
					lootRewards: [],
					characterMoments: [],
					unresolvedQuestions: [],
					nextSessionHooks: []
				},
				uncertainties: []
			})
		]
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

function createSearchOnlyCampaignRecordServiceApi(
	result: SearchDraftTranscriptResult
): CampaignRecordServiceApi {
	return {
		...unimplementedCorrectedPublicationMethods('transcript search remote tests'),
		searchDraftTranscript: async () => result,
		openCampaignSession: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		listVisibleCampaignSessions: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		readLatestPublishedSessionRecord: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		readSessionPublicationReadiness: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		publishSessionRecord: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		readSessionCorrectionDraftReadiness: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		startSessionCorrectionDraft: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		readLatestCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		saveCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		initiateSessionAudioUpload: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		completeSessionAudioUpload: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		abortSessionAudioUpload: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		readSessionAudioUploadState: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		listCampaignVocabularyHints: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		addCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		editCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		removeCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		retryFailedProcessingStep: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		storeDraftTranscript: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		correctDraftTranscriptText: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		mapDraftTranscriptSpeakerLabels: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		},
		storeDraftCampaignLog: async () => {
			throw new Error('Not implemented for transcript search remote tests');
		}
	};
}

function createCorrectionOnlyCampaignRecordServiceApi(
	result: CorrectDraftTranscriptTextResult
): CampaignRecordServiceApi & { commands: CorrectDraftTranscriptTextCommand[] } {
	const commands: CorrectDraftTranscriptTextCommand[] = [];

	return {
		...unimplementedCorrectedPublicationMethods('transcript correction remote tests'),
		commands,
		correctDraftTranscriptText: async (command) => {
			commands.push(command);
			return result;
		},
		openCampaignSession: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		listVisibleCampaignSessions: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		readLatestPublishedSessionRecord: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		readSessionPublicationReadiness: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		publishSessionRecord: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		readSessionCorrectionDraftReadiness: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		startSessionCorrectionDraft: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		readLatestCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		saveCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		initiateSessionAudioUpload: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		completeSessionAudioUpload: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		abortSessionAudioUpload: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		readSessionAudioUploadState: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		searchDraftTranscript: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		listCampaignVocabularyHints: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		addCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		editCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		removeCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		retryFailedProcessingStep: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		storeDraftTranscript: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		mapDraftTranscriptSpeakerLabels: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		},
		storeDraftCampaignLog: async () => {
			throw new Error('Not implemented for transcript correction remote tests');
		}
	};
}

function createSpeakerLabelMappingOnlyCampaignRecordServiceApi(
	result: MapDraftTranscriptSpeakerLabelsResult
): CampaignRecordServiceApi & { commands: MapDraftTranscriptSpeakerLabelsCommand[] } {
	const commands: MapDraftTranscriptSpeakerLabelsCommand[] = [];

	return {
		...unimplementedCorrectedPublicationMethods('speaker-label mapping remote tests'),
		commands,
		mapDraftTranscriptSpeakerLabels: async (command) => {
			commands.push(command);
			return result;
		},
		openCampaignSession: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		listVisibleCampaignSessions: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		readLatestPublishedSessionRecord: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		readSessionPublicationReadiness: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		publishSessionRecord: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		readSessionCorrectionDraftReadiness: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		startSessionCorrectionDraft: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		readLatestCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		saveCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		initiateSessionAudioUpload: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		completeSessionAudioUpload: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		abortSessionAudioUpload: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		readSessionAudioUploadState: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		searchDraftTranscript: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		listCampaignVocabularyHints: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		addCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		editCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		removeCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		retryFailedProcessingStep: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		storeDraftTranscript: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		correctDraftTranscriptText: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		},
		storeDraftCampaignLog: async () => {
			throw new Error('Not implemented for speaker-label mapping remote tests');
		}
	};
}

function createCampaignLogDraftRevisionOnlyServiceApi(input: {
	saveResult: SaveCampaignLogDraftRevisionResult;
}): CampaignRecordServiceApi & { commands: SaveCampaignLogDraftRevisionCommand[] } {
	const commands: SaveCampaignLogDraftRevisionCommand[] = [];

	return {
		...unimplementedCorrectedPublicationMethods('campaign-log draft revision remote tests'),
		commands,
		saveCampaignLogDraftRevision: async (command) => {
			commands.push(command);
			return input.saveResult;
		},
		openCampaignSession: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		listVisibleCampaignSessions: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		readLatestPublishedSessionRecord: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		readSessionPublicationReadiness: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		publishSessionRecord: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		readSessionCorrectionDraftReadiness: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		startSessionCorrectionDraft: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		readLatestCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		initiateSessionAudioUpload: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		completeSessionAudioUpload: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		abortSessionAudioUpload: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		readSessionAudioUploadState: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		searchDraftTranscript: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		listCampaignVocabularyHints: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		addCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		editCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		removeCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		retryFailedProcessingStep: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		storeDraftTranscript: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		correctDraftTranscriptText: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		mapDraftTranscriptSpeakerLabels: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		},
		storeDraftCampaignLog: async () => {
			throw new Error('Not implemented for campaign-log draft revision remote tests');
		}
	};
}

function createPublicationOnlyCampaignRecordServiceApi(input: {
	readinessResult?: ReadSessionPublicationReadinessResult;
	publishResult?: PublishSessionRecordResult;
}): CampaignRecordServiceApi & {
	readinessQueries: ReadSessionPublicationReadinessQuery[];
	publishCommands: PublishSessionRecordCommand[];
} {
	const readinessQueries: ReadSessionPublicationReadinessQuery[] = [];
	const publishCommands: PublishSessionRecordCommand[] = [];

	return {
		...unimplementedCorrectedPublicationMethods('publication remote tests'),
		readinessQueries,
		publishCommands,
		readSessionPublicationReadiness: async (query) => {
			readinessQueries.push(query);
			return (
				input.readinessResult ?? {
					ok: false,
					reason: 'not_found'
				}
			);
		},
		publishSessionRecord: async (command) => {
			publishCommands.push(command);
			return (
				input.publishResult ?? {
					ok: false,
					reason: 'not_found'
				}
			);
		},
		openCampaignSession: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		listVisibleCampaignSessions: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		readLatestPublishedSessionRecord: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		readSessionCorrectionDraftReadiness: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		startSessionCorrectionDraft: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		readLatestCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		saveCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		initiateSessionAudioUpload: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		completeSessionAudioUpload: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		abortSessionAudioUpload: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		readSessionAudioUploadState: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		searchDraftTranscript: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		listCampaignVocabularyHints: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		addCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		editCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		removeCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		retryFailedProcessingStep: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		storeDraftTranscript: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		correctDraftTranscriptText: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		mapDraftTranscriptSpeakerLabels: async () => {
			throw new Error('Not implemented for publication remote tests');
		},
		storeDraftCampaignLog: async () => {
			throw new Error('Not implemented for publication remote tests');
		}
	};
}

function createUnpublishedDeletionOnlyCampaignRecordServiceApi(input: {
	readinessResult?: ReadUnpublishedSessionDeletionReadinessResult;
	deleteResult?: DeleteUnpublishedSessionDraftResult;
}): CampaignRecordServiceApi & {
	readinessQueries: ReadUnpublishedSessionDeletionReadinessQuery[];
	deleteCommands: DeleteUnpublishedSessionDraftCommand[];
} {
	const readinessQueries: ReadUnpublishedSessionDeletionReadinessQuery[] = [];
	const deleteCommands: DeleteUnpublishedSessionDraftCommand[] = [];

	return {
		...unimplementedCorrectedPublicationMethods('unpublished deletion remote tests'),
		readinessQueries,
		deleteCommands,
		readUnpublishedSessionDeletionReadiness: async (query) => {
			readinessQueries.push(query);
			return (
				input.readinessResult ?? {
					ok: false,
					reason: 'not_found'
				}
			);
		},
		deleteUnpublishedSessionDraft: async (command) => {
			deleteCommands.push(command);
			return (
				input.deleteResult ?? {
					ok: false,
					reason: 'not_found'
				}
			);
		},
		openCampaignSession: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		listVisibleCampaignSessions: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		readLatestPublishedSessionRecord: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		readSessionPublicationReadiness: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		publishSessionRecord: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		readSessionCorrectionDraftReadiness: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		startSessionCorrectionDraft: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		readLatestCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		saveCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		initiateSessionAudioUpload: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		completeSessionAudioUpload: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		abortSessionAudioUpload: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		readSessionAudioUploadState: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		searchDraftTranscript: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		listCampaignVocabularyHints: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		addCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		editCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		removeCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		retryFailedProcessingStep: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		storeDraftTranscript: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		correctDraftTranscriptText: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		mapDraftTranscriptSpeakerLabels: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		},
		storeDraftCampaignLog: async () => {
			throw new Error('Not implemented for unpublished deletion remote tests');
		}
	};
}

function createCorrectionDraftOnlyCampaignRecordServiceApi(input: {
	readinessResult?: ReadSessionCorrectionDraftReadinessResult;
	startResult?: StartSessionCorrectionDraftResult;
}): CampaignRecordServiceApi & {
	readinessQueries: ReadSessionCorrectionDraftReadinessQuery[];
	startCommands: StartSessionCorrectionDraftCommand[];
} {
	const readinessQueries: ReadSessionCorrectionDraftReadinessQuery[] = [];
	const startCommands: StartSessionCorrectionDraftCommand[] = [];

	return {
		...unimplementedCorrectedPublicationMethods('correction draft remote tests'),
		readinessQueries,
		startCommands,
		readSessionCorrectionDraftReadiness: async (query) => {
			readinessQueries.push(query);
			return (
				input.readinessResult ?? {
					ok: false,
					reason: 'not_found'
				}
			);
		},
		startSessionCorrectionDraft: async (command) => {
			startCommands.push(command);
			return (
				input.startResult ?? {
					ok: false,
					reason: 'not_found'
				}
			);
		},
		openCampaignSession: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		listVisibleCampaignSessions: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		readLatestPublishedSessionRecord: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		readSessionPublicationReadiness: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		publishSessionRecord: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		readLatestCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		saveCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		initiateSessionAudioUpload: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		completeSessionAudioUpload: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		abortSessionAudioUpload: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		readSessionAudioUploadState: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		searchDraftTranscript: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		listCampaignVocabularyHints: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		addCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		editCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		removeCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		retryFailedProcessingStep: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		storeDraftTranscript: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		correctDraftTranscriptText: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		mapDraftTranscriptSpeakerLabels: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		},
		storeDraftCampaignLog: async () => {
			throw new Error('Not implemented for correction draft remote tests');
		}
	};
}

function createCorrectedPublicationOnlyCampaignRecordServiceApi(input: {
	readinessResult?: ReadSessionCorrectedPublicationReadinessResult;
	publishResult?: PublishCorrectedSessionRecordResult;
	historyResult?: ReadSessionRecordVersionHistoryResult;
}): CampaignRecordServiceApi & {
	readinessQueries: ReadSessionCorrectedPublicationReadinessQuery[];
	publishCommands: PublishCorrectedSessionRecordCommand[];
	historyQueries: ReadSessionRecordVersionHistoryQuery[];
} {
	const readinessQueries: ReadSessionCorrectedPublicationReadinessQuery[] = [];
	const publishCommands: PublishCorrectedSessionRecordCommand[] = [];
	const historyQueries: ReadSessionRecordVersionHistoryQuery[] = [];

	return {
		readinessQueries,
		publishCommands,
		historyQueries,
		readSessionCorrectedPublicationReadiness: async (query) => {
			readinessQueries.push(query);
			return (
				input.readinessResult ?? {
					ok: false,
					reason: 'not_found'
				}
			);
		},
		publishCorrectedSessionRecord: async (command) => {
			publishCommands.push(command);
			return (
				input.publishResult ?? {
					ok: false,
					reason: 'not_found'
				}
			);
		},
		readSessionRecordVersionHistory: async (query) => {
			historyQueries.push(query);
			return (
				input.historyResult ?? {
					ok: false,
					reason: 'not_found'
				}
			);
		},
		createCampaign: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		createCampaignSession: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		listVisibleCampaigns: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		openCampaignSession: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		inspectSessionAudioUploadAvailability: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		listVisibleCampaignSessions: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		readLatestPublishedSessionRecord: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		readSessionPublicationReadiness: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		publishSessionRecord: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		readSessionCorrectionDraftReadiness: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		startSessionCorrectionDraft: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		readUnpublishedSessionDeletionReadiness: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		deleteUnpublishedSessionDraft: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		readLatestCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		saveCampaignLogDraftRevision: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		initiateSessionAudioUpload: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		completeSessionAudioUpload: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		abortSessionAudioUpload: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		readSessionAudioUploadState: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		searchDraftTranscript: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		listCampaignVocabularyHints: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		addCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		editCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		removeCampaignVocabularyHint: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		retryFailedProcessingStep: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		storeDraftTranscript: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		correctDraftTranscriptText: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		mapDraftTranscriptSpeakerLabels: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		},
		storeDraftCampaignLog: async () => {
			throw new Error('Not implemented for corrected publication remote tests');
		}
	};
}
