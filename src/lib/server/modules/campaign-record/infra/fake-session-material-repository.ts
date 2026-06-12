import type {
	CampaignRecordMaterial,
	CampaignSessionMaterials,
	CampaignSessionSummary,
	DraftTranscriptMaterialWrite,
	PublishedSessionRecord
} from '$lib/modules/campaign-record/core/domain/entities';
import type {
	DraftTranscriptMaterialWriter,
	CampaignSessionsLookup,
	LatestPublishedSessionRecordLookup,
	LatestPublishedSessionRecordReader,
	SessionMaterialReader,
	SessionMaterialsLookup
} from '$lib/modules/campaign-record/core/spi';
import {
	campaignId,
	campaignRecordVersionNumber,
	campaignSessionId,
	publishedSessionRecordId
} from '$lib/modules/campaign-record/core/domain/value-objects';

export class FakeCampaignSessionMaterialRepository
	implements
		SessionMaterialReader,
		LatestPublishedSessionRecordReader,
		DraftTranscriptMaterialWriter
{
	private readonly sessions: CampaignSessionMaterials[];

	constructor(
		sessions: readonly CampaignSessionMaterials[] = [],
		private readonly publishedRecords: readonly PublishedSessionRecord[] = []
	) {
		this.sessions = sessions.map((session) => ({
			...session,
			materials: [...session.materials]
		}));
	}

	static withSeededSession(input: {
		campaignId: string;
		sessionId: string;
		title: string;
	}): FakeCampaignSessionMaterialRepository {
		const ids = {
			campaignId: campaignId(input.campaignId),
			sessionId: campaignSessionId(input.sessionId)
		};
		const latestPublishedRecord: PublishedSessionRecord = {
			recordId: publishedSessionRecordId('published-session-record-002'),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			versionNumber: campaignRecordVersionNumber(2),
			title: 'The ambush at dawn',
			body: 'Latest official account.',
			publishedAt: '2026-06-06T19:30:00.000Z'
		};

		return new FakeCampaignSessionMaterialRepository(
			[
				{
					...ids,
					title: input.title,
					materials: defaultMaterials(latestPublishedRecord)
				}
			],
			[latestPublishedRecord]
		);
	}

	async getSessionMaterials(
		lookup: SessionMaterialsLookup
	): Promise<CampaignSessionMaterials | null> {
		return (
			this.sessions.find(
				(session) =>
					session.campaignId === lookup.campaignId && session.sessionId === lookup.sessionId
			) ?? null
		);
	}

	async listCampaignSessions(lookup: CampaignSessionsLookup): Promise<CampaignSessionSummary[]> {
		return this.sessions
			.filter((session) => session.campaignId === lookup.campaignId)
			.map((session) => ({
				campaignId: session.campaignId,
				sessionId: session.sessionId,
				title: session.title
			}));
	}

	async getLatestPublishedSessionRecord(
		lookup: LatestPublishedSessionRecordLookup
	): Promise<PublishedSessionRecord | null> {
		return (
			this.publishedRecords.find(
				(record) => record.campaignId === lookup.campaignId && record.sessionId === lookup.sessionId
			) ?? null
		);
	}

	async saveDraftTranscriptMaterial(write: DraftTranscriptMaterialWrite): Promise<void> {
		const sessionIndex = this.sessions.findIndex(
			(session) => session.campaignId === write.campaignId && session.sessionId === write.sessionId
		);

		if (sessionIndex < 0) {
			throw new Error('Cannot save draft transcript for an unknown campaign session');
		}

		const session = this.sessions[sessionIndex];
		const material: CampaignRecordMaterial = {
			materialType: 'draft_transcript',
			transcript: write.transcript
		};
		const materialIndex = session.materials.findIndex(
			(existingMaterial) => existingMaterial.materialType === 'draft_transcript'
		);
		const materials =
			materialIndex < 0
				? [...session.materials, material]
				: session.materials.map((existingMaterial, index) =>
						index === materialIndex ? material : existingMaterial
					);

		this.sessions[sessionIndex] = {
			...session,
			materials
		};
	}
}

function defaultMaterials(latestPublishedRecord: PublishedSessionRecord): CampaignRecordMaterial[] {
	return [
		{
			materialType: 'raw_audio',
			rawAudio: {
				referenceId: 'raw-audio-session-001',
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				durationSeconds: 7200
			}
		},
		{
			materialType: 'draft_transcript',
			transcript: {
				content: 'A draft transcript for the table.',
				language: 'fr',
				updatedAt: '2026-06-06T18:30:00.000Z',
				sourceRawAudioReferenceId: 'raw-audio-session-001',
				speakerLabelState: 'best_effort',
				segments: [
					{
						startOffsetSeconds: 0,
						endOffsetSeconds: 4,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
						text: 'A draft transcript for the table.'
					}
				]
			}
		},
		{
			materialType: 'draft_campaign_log',
			campaignLog: {
				title: 'The ambush at dawn',
				content: 'The party crossed the old bridge.',
				updatedAt: '2026-06-06T19:00:00.000Z'
			}
		},
		{
			materialType: 'published_session_record',
			publishedRecord: latestPublishedRecord
		}
	];
}
