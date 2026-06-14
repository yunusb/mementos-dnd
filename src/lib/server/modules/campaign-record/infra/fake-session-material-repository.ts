import {
	draftCampaignLogMaterial,
	type CampaignLogDraftRevision,
	type CampaignLogDraftRevisionMetadata,
	type CampaignRecordMaterial,
	type CampaignSessionMaterials,
	type CampaignSessionSummary,
	type DraftCampaignLogMaterialWrite,
	type DraftCampaignLogSections,
	type DraftTranscriptMaterialWrite,
	type StructuredDraftTranscript,
	type PublishedSessionRecord
} from '$lib/modules/campaign-record/core/domain/entities';
import type {
	DraftCampaignLogMaterialWriter,
	DraftCampaignLogRevisionRepository,
	DraftCampaignLogRevisionSave,
	DraftCampaignLogRevisionSaveResult,
	DraftCampaignLogRevisionReadRecord,
	DraftTranscriptCorrectionRecord,
	DraftTranscriptCorrectionRepository,
	DraftTranscriptMaterialWriter,
	DraftTranscriptSpeakerLabelMappingRepository,
	DraftTranscriptSearchLookup,
	DraftTranscriptSearchMatch,
	DraftTranscriptSearchReader,
	DraftTranscriptSearchRecord,
	CampaignSessionsLookup,
	LatestPublishedSessionRecordLookup,
	LatestPublishedSessionRecordReader,
	SessionMaterialReader,
	SessionMaterialsLookup
} from '$lib/modules/campaign-record/core/spi';
import {
	campaignId,
	campaignLogDraftRevisionId,
	campaignRecordVersionNumber,
	campaignSessionId,
	type CampaignLogDraftRevisionId,
	publishedSessionRecordId
} from '$lib/modules/campaign-record/core/domain/value-objects';

export class FakeCampaignSessionMaterialRepository
	implements
		SessionMaterialReader,
		LatestPublishedSessionRecordReader,
		DraftTranscriptMaterialWriter,
		DraftTranscriptCorrectionRepository,
		DraftTranscriptSpeakerLabelMappingRepository,
		DraftTranscriptSearchReader,
		DraftCampaignLogMaterialWriter,
		DraftCampaignLogRevisionRepository
{
	private readonly sessions: CampaignSessionMaterials[];
	private readonly draftCampaignLogRevisions: CampaignLogDraftRevision[] = [];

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
		const session = this.findSession(lookup);

		if (session === undefined) {
			return null;
		}

		const latestRevision = this.persistedDraftCampaignLogRevisions(lookup)[0] ?? null;
		if (latestRevision === null) {
			return session;
		}

		return {
			...session,
			materials: session.materials.map((material) =>
				material.materialType === 'draft_campaign_log'
					? {
							materialType: 'draft_campaign_log',
							campaignLog: latestRevision.campaignLog
						}
					: material
			)
		};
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

	async searchDraftTranscript(
		lookup: DraftTranscriptSearchLookup
	): Promise<DraftTranscriptSearchRecord> {
		const session = this.sessions.find(
			(candidate) =>
				candidate.campaignId === lookup.campaignId && candidate.sessionId === lookup.sessionId
		);

		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const transcriptMaterial = session.materials.find(
			(material) => material.materialType === 'draft_transcript'
		);

		if (transcriptMaterial === undefined) {
			return { status: 'draft_transcript_unavailable' };
		}

		const transcript = transcriptMaterial.transcript;
		const segments = transcript.segments;

		if (segments === undefined || segments.length === 0) {
			return { status: 'draft_transcript_unavailable' };
		}

		const normalizedTerm = lookup.term.toLocaleLowerCase();

		return {
			status: 'found',
			language: transcript.language,
			updatedAt: transcript.updatedAt,
			speakerLabelState: transcript.speakerLabelState,
			matches: segments
				.map((segment, segmentIndex): DraftTranscriptSearchMatch => ({ ...segment, segmentIndex }))
				.filter((segment) => segment.text.toLocaleLowerCase().includes(normalizedTerm))
		};
	}

	async getCurrentDraftTranscript(
		lookup: SessionMaterialsLookup
	): Promise<DraftTranscriptCorrectionRecord> {
		const session = this.sessions.find(
			(candidate) =>
				candidate.campaignId === lookup.campaignId && candidate.sessionId === lookup.sessionId
		);

		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const transcriptMaterial = session.materials.find(
			(material) => material.materialType === 'draft_transcript'
		);

		if (transcriptMaterial === undefined) {
			return { status: 'draft_transcript_unavailable' };
		}

		const transcript = transcriptMaterial.transcript;
		if (
			transcript.segments === undefined ||
			transcript.segments.length === 0 ||
			transcript.speakerLabelState === undefined
		) {
			return { status: 'draft_transcript_unavailable' };
		}

		const structuredTranscript: StructuredDraftTranscript = {
			...transcript,
			speakerLabelState: transcript.speakerLabelState,
			segments: transcript.segments
		};

		return {
			status: 'found',
			transcript: structuredTranscript
		};
	}

	async saveCorrectedDraftTranscriptMaterial(write: DraftTranscriptMaterialWrite): Promise<void> {
		await this.saveDraftTranscriptMaterial(write);
	}

	async saveMappedDraftTranscriptSpeakerLabels(write: DraftTranscriptMaterialWrite): Promise<void> {
		await this.saveDraftTranscriptMaterial(write);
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

	async saveDraftCampaignLogMaterial(write: DraftCampaignLogMaterialWrite): Promise<void> {
		const sessionIndex = this.sessions.findIndex(
			(session) => session.campaignId === write.campaignId && session.sessionId === write.sessionId
		);

		if (sessionIndex < 0) {
			throw new Error('Cannot save draft campaign log for an unknown campaign session');
		}

		const session = this.sessions[sessionIndex];
		const material: CampaignRecordMaterial = {
			materialType: 'draft_campaign_log',
			campaignLog: write.campaignLog
		};
		const materialIndex = session.materials.findIndex(
			(existingMaterial) => existingMaterial.materialType === 'draft_campaign_log'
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

	async getLatestDraftCampaignLogRevision(
		lookup: SessionMaterialsLookup
	): Promise<DraftCampaignLogRevisionReadRecord> {
		const session = this.findSession(lookup);

		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const persistedRevisions = this.persistedDraftCampaignLogRevisions(lookup);
		const latestRevision = persistedRevisions[0] ?? this.initialDraftCampaignLogRevision(session);

		if (latestRevision === null) {
			return { status: 'draft_campaign_log_unavailable' };
		}

		return {
			status: 'found',
			revision: latestRevision,
			revisionHistory: this.draftCampaignLogRevisionHistory(session)
		};
	}

	async saveDraftCampaignLogRevision(
		save: DraftCampaignLogRevisionSave
	): Promise<DraftCampaignLogRevisionSaveResult> {
		const session = this.findSession(save);

		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const persistedRevisions = this.persistedDraftCampaignLogRevisions(save);
		const initialRevision = this.initialDraftCampaignLogRevision(session);
		const latestRevision = persistedRevisions[0] ?? initialRevision;

		if (latestRevision === null) {
			return { status: 'draft_campaign_log_unavailable' };
		}

		if (latestRevision.revisionId !== save.baseRevisionId) {
			return {
				status: 'stale_conflict',
				latestRevision: draftCampaignLogRevisionMetadata(latestRevision)
			};
		}

		if (
			initialRevision !== null &&
			!this.draftCampaignLogRevisions.some(
				(revision) =>
					revision.campaignId === save.campaignId &&
					revision.sessionId === save.sessionId &&
					revision.revisionId === initialRevision.revisionId
			)
		) {
			this.draftCampaignLogRevisions.push(initialRevision);
		}

		const savedRevision: CampaignLogDraftRevision = {
			campaignId: save.campaignId,
			sessionId: save.sessionId,
			revisionId: save.revisionId,
			origin: 'member_saved',
			createdBy: save.savedBy,
			createdAt: save.savedAt,
			campaignLog: save.campaignLog
		};
		this.draftCampaignLogRevisions.push(savedRevision);
		await this.saveDraftCampaignLogMaterial({
			campaignId: save.campaignId,
			sessionId: save.sessionId,
			campaignLog: save.campaignLog
		});

		return {
			status: 'found',
			revision: savedRevision,
			revisionHistory: this.draftCampaignLogRevisionHistory(this.findSession(save) ?? session)
		};
	}

	private findSession(lookup: SessionMaterialsLookup): CampaignSessionMaterials | undefined {
		return this.sessions.find(
			(session) =>
				session.campaignId === lookup.campaignId && session.sessionId === lookup.sessionId
		);
	}

	private persistedDraftCampaignLogRevisions(
		lookup: SessionMaterialsLookup
	): CampaignLogDraftRevision[] {
		return this.draftCampaignLogRevisions
			.filter(
				(revision) =>
					revision.campaignId === lookup.campaignId && revision.sessionId === lookup.sessionId
			)
			.toSorted((left, right) => {
				const createdAtOrder = right.createdAt.localeCompare(left.createdAt);
				return createdAtOrder === 0
					? String(right.revisionId).localeCompare(String(left.revisionId))
					: createdAtOrder;
			});
	}

	private draftCampaignLogRevisionHistory(
		session: CampaignSessionMaterials
	): CampaignLogDraftRevision[] {
		const persistedRevisions = this.persistedDraftCampaignLogRevisions(session);

		if (
			persistedRevisions.some(
				(revision) => revision.revisionId === initialDraftCampaignLogRevisionId(session)
			)
		) {
			return persistedRevisions;
		}

		const initialRevision = this.initialDraftCampaignLogRevision(session);
		return initialRevision === null ? persistedRevisions : [...persistedRevisions, initialRevision];
	}

	private initialDraftCampaignLogRevision(
		session: CampaignSessionMaterials
	): CampaignLogDraftRevision | null {
		const material = session.materials.find(
			(candidate) => candidate.materialType === 'draft_campaign_log'
		);

		if (material === undefined) {
			return null;
		}

		const campaignLog = material.campaignLog;
		if (
			campaignLog.schemaVersion !== 'campaign_log.v1' ||
			campaignLog.language === undefined ||
			campaignLog.sections === undefined ||
			campaignLog.uncertainties === undefined
		) {
			return null;
		}

		return {
			campaignId: session.campaignId,
			sessionId: session.sessionId,
			revisionId: initialDraftCampaignLogRevisionId(session),
			origin: 'generated',
			createdAt: campaignLog.updatedAt ?? '1970-01-01T00:00:00.000Z',
			campaignLog: draftCampaignLogMaterial({
				schemaVersion: campaignLog.schemaVersion,
				title: campaignLog.title,
				language: campaignLog.language,
				updatedAt: campaignLog.updatedAt,
				sourceTranscriptReferenceId: campaignLog.sourceTranscriptReferenceId,
				sections: campaignLog.sections,
				uncertainties: campaignLog.uncertainties
			}).campaignLog
		};
	}
}

function initialDraftCampaignLogRevisionId(
	lookup: SessionMaterialsLookup
): CampaignLogDraftRevisionId {
	return campaignLogDraftRevisionId(
		`draft-campaign-log-revision-generated-${lookup.campaignId}-${lookup.sessionId}`
	);
}

function draftCampaignLogRevisionMetadata(
	revision: CampaignLogDraftRevisionMetadata
): CampaignLogDraftRevisionMetadata {
	return {
		campaignId: revision.campaignId,
		sessionId: revision.sessionId,
		revisionId: revision.revisionId,
		origin: revision.origin,
		createdAt: revision.createdAt,
		...(revision.createdBy === undefined ? {} : { createdBy: revision.createdBy })
	};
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
			campaignLog: draftCampaignLogMaterial({
				schemaVersion: 'campaign_log.v1',
				title: 'The ambush at dawn',
				language: 'fr',
				updatedAt: '2026-06-06T19:00:00.000Z',
				sourceTranscriptReferenceId: 'transcript-draft-session-001',
				sections: defaultCampaignLogSections(),
				uncertainties: []
			}).campaignLog
		},
		{
			materialType: 'published_session_record',
			publishedRecord: latestPublishedRecord
		}
	];
}

function defaultCampaignLogSections(): DraftCampaignLogSections {
	return {
		recap: {
			description: 'The party crossed the old bridge.'
		},
		keyEvents: [
			{
				title: 'Old bridge crossing',
				description: 'The party crossed the old bridge before dawn.'
			}
		],
		npcsEncountered: [
			{
				name: 'Ireena',
				description: 'Helped the party interpret the warning.'
			}
		],
		locationsVisited: [
			{
				name: 'Old bridge',
				description: 'A crossing marked by worn pillar runes.'
			}
		],
		questUpdates: [
			{
				title: 'Find the relic',
				description: 'The runes pointed toward the chapel.'
			}
		],
		lootRewards: [],
		characterMoments: [
			{
				title: 'Nadia refused the bargain',
				description: 'Nadia chose not to trade the relic map.',
				involvedNames: ['Nadia']
			}
		],
		unresolvedQuestions: [
			{
				title: 'Raven warning',
				description: 'The sender of the warning remains unknown.'
			}
		],
		nextSessionHooks: [
			{
				title: 'Return to the chapel',
				description: 'Follow the rune clue before nightfall.'
			}
		]
	};
}
