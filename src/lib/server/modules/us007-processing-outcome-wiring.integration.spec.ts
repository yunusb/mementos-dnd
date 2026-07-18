import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { drizzle } from 'drizzle-orm/pglite';

import {
	authenticatedPerson,
	type UploadedSessionAudioUpload
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import type {
	DraftCampaignLogSections,
	DraftCampaignLogUncertainty,
	DraftTranscriptSegment
} from '$lib/modules/session-processing/core/domain/entities';
import * as schema from '$lib/server/db/schema';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { FakeLocalMultipartObjectStorageAdapter } from '$lib/server/modules/campaign-record/infra/object-storage-fake';
import { FakeMediaValidationAdapter } from '$lib/server/modules/campaign-record/infra/media-validation-fake';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';
import { SessionProcessingServiceStatusReader } from '$lib/server/modules/campaign-record/infra/session-processing-status-reader';
import { createDrizzleCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';
import { createFakeLocalSessionProcessingRuntime } from '$lib/server/modules/session-processing/wiring';

describe('US-007 fake/local campaign-log processing outcome wiring', () => {
	it('stores a structured draft campaign log and reaches ready for review after accepted upload processing', async () => {
		expect.hasAssertions();

		const fixture = await createProcessingFixture();

		await completeAcceptedUpload(fixture);

		const opened = await fixture.service.openCampaignSession({
			person: authenticatedPerson(authenticatedPersonId('person-member')),
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001')
		});

		expect(opened).toMatchObject({
			ok: true,
			session: {
				processingStatus: {
					status: 'ready_for_review',
					label: 'Ready for Review',
					updatedAt: '2026-06-12T14:00:00.000Z'
				}
			}
		});
		if (!opened.ok) {
			return;
		}

		const campaignLogMaterials = opened.session.materials.filter(
			(material) => material.materialType === 'draft_campaign_log'
		);
		expect(campaignLogMaterials).toHaveLength(1);
		expect(campaignLogMaterials[0]).toMatchObject({
			materialType: 'draft_campaign_log',
			campaignLog: {
				content: expect.stringContaining('Next-session hooks'),
				updatedAt: '2026-06-12T16:00:00.000Z',
				schemaVersion: 'campaign_log.v1',
				language: 'fr',
				sourceTranscriptReferenceId: 'transcript-draft-upload-attempt-001',
				isOfficial: false,
				sections: {
					recap: {
						description: 'The party crossed the old bridge before dawn.',
						confidence: 'high'
					},
					keyEvents: [
						{
							title: 'Ravens above the road',
							description: 'The ravens circled while the party approached the bridge.',
							confidence: 'medium'
						}
					],
					lootRewards: [],
					nextSessionHooks: [
						{
							title: 'Return to the chapel',
							description: 'Follow the rune clue before nightfall.',
							confidence: 'medium'
						}
					]
				},
				uncertainties: []
			}
		});
	});

	it('preserves deterministic empty sections and uncertainty notes from fake/local generation', async () => {
		expect.hasAssertions();

		const fixture = await createProcessingFixture({
			campaignLog: {
				sections: {
					...campaignLogSections(),
					lootRewards: [],
					unresolvedQuestions: []
				},
				uncertainties: [
					{
						description: 'The transcript does not identify who sent the raven warning.',
						confidence: 'low',
						sourceReferences: [{ transcriptSegmentId: 'segment-003' }]
					}
				]
			}
		});

		await completeAcceptedUpload(fixture);

		const opened = await fixture.service.openCampaignSession({
			person: authenticatedPerson(authenticatedPersonId('person-member')),
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001')
		});

		expect(opened).toMatchObject({ ok: true });
		if (!opened.ok) {
			return;
		}

		const campaignLog = opened.session.materials.find(
			(material) => material.materialType === 'draft_campaign_log'
		);
		expect(campaignLog).toMatchObject({
			materialType: 'draft_campaign_log',
			campaignLog: {
				sections: {
					lootRewards: [],
					unresolvedQuestions: []
				},
				uncertainties: [
					{
						description: 'The transcript does not identify who sent the raven warning.',
						confidence: 'low',
						sourceReferences: [{ transcriptSegmentId: 'segment-003' }]
					}
				]
			}
		});
	});

	it('safely overwrites the same draft campaign log on duplicate fake/local processing', async () => {
		expect.hasAssertions();

		const fixture = await createProcessingFixture();

		const upload = await completeAcceptedUpload(fixture);
		await fixture.processing.startPort.startProcessing({
			upload,
			vocabularyContext: {
				primaryLanguage: 'fr',
				preferredVocabulary: []
			}
		});

		const opened = await fixture.service.openCampaignSession({
			person: authenticatedPerson(authenticatedPersonId('person-member')),
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001')
		});

		expect(opened).toMatchObject({ ok: true });
		if (!opened.ok) {
			return;
		}

		const campaignLogMaterials = opened.session.materials.filter(
			(material) => material.materialType === 'draft_campaign_log'
		);
		expect(campaignLogMaterials).toHaveLength(1);
		expect(campaignLogMaterials[0]).toMatchObject({
			materialType: 'draft_campaign_log',
			campaignLog: {
				schemaVersion: 'campaign_log.v1',
				isOfficial: false,
				sections: {
					recap: {
						description: 'The party crossed the old bridge before dawn.'
					}
				}
			}
		});
	});

	it('keeps campaign-log and transcript content out of diagnostics and operational records', async () => {
		expect.hasAssertions();

		const fixture = await createProcessingFixture({
			transcriptSegments: [
				{
					startOffsetSeconds: 0,
					endOffsetSeconds: 4,
					text: 'The ravens circled while the party approached the bridge.'
				}
			]
		});

		await completeAcceptedUpload(fixture);

		const diagnostics = JSON.stringify(fixture.processing.diagnosticRecords);
		const operationalRecords = await fixture.db
			.select()
			.from(schema.campaignRecordUploadOperationalRecords);
		const serializedOperationalRecords = JSON.stringify(operationalRecords);

		for (const forbiddenValue of [
			'The ravens circled while the party approached the bridge.',
			'The party crossed the old bridge before dawn.',
			'Return to the chapel'
		]) {
			expect(diagnostics).not.toContain(forbiddenValue);
			expect(serializedOperationalRecords).not.toContain(forbiddenValue);
		}
	});
});

async function createProcessingFixture(
	options: {
		transcriptSegments?: readonly DraftTranscriptSegment[];
		campaignLog?: {
			sections?: DraftCampaignLogSections;
			uncertainties?: readonly DraftCampaignLogUncertainty[];
		};
	} = {}
) {
	const { db } = await createMigratedDatabase();
	await seedCampaign(db);

	const storage = new FakeLocalMultipartObjectStorageAdapter({
		now: () => '2026-06-12T14:00:00.000Z'
	});
	const materials = new DrizzleCampaignSessionMaterialRepository(db);
	const processing = createFakeLocalSessionProcessingRuntime({
		clock: { now: () => '2026-06-12T14:00:00.000Z' },
		draftTranscripts: materials,
		draftCampaignLogs: materials,
		transcription:
			options.transcriptSegments === undefined
				? undefined
				: { segments: options.transcriptSegments },
		campaignLog: options.campaignLog
	});
	const service = createDrizzleCampaignRecordServiceApi(db, {
		objectStorage: storage,
		mediaValidation: new FakeMediaValidationAdapter({ defaultDurationSeconds: 7200 }),
		sessionProcessing: processing.startPort,
		processingStatuses: new SessionProcessingServiceStatusReader(processing.service),
		clock: { now: () => '2026-06-12T14:00:00.000Z' },
		nextUploadAttemptId: () => sessionAudioUploadAttemptId('upload-attempt-001'),
		createUploadOperationalRecordId: createSequentialOperationalRecordId()
	});

	return { db, processing, service, storage };
}

async function completeAcceptedUpload(
	fixture: Awaited<ReturnType<typeof createProcessingFixture>>
): Promise<UploadedSessionAudioUpload> {
	const initiated = await fixture.service.initiateSessionAudioUpload({
		actor: standardActor('person-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		file: acceptedFile()
	});

	expect(initiated).toMatchObject({
		ok: true,
		upload: { state: 'pending_multipart_upload' }
	});
	if (!initiated.ok) {
		throw new Error('Expected upload initiation in US-007 fixture');
	}

	const completedParts = await Promise.all(
		initiated.uploadInstructions.parts.map((part) =>
			fixture.storage.uploadPart({
				uploadAttemptId: initiated.upload.uploadAttemptId,
				partNumber: part.partNumber,
				uploadToken: part.uploadToken,
				sizeBytes: 10_000_000
			})
		)
	);

	const completed = await fixture.service.completeSessionAudioUpload({
		actor: standardActor('person-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		uploadAttemptId: initiated.upload.uploadAttemptId,
		completedParts
	});

	expect(completed).toMatchObject({
		ok: true,
		upload: { state: 'uploaded' }
	});
	if (!completed.ok || completed.upload.state !== 'uploaded') {
		throw new Error('Expected accepted upload completion in US-007 fixture');
	}

	return completed.upload;
}

async function createMigratedDatabase() {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationFiles = [
		'../db/migrations/0001_us001_access_materials.sql',
		'../db/migrations/0002_campaign_record_access_denial_events.sql',
		'../db/migrations/0003_us002_uploads.sql',
		'../db/migrations/0004_us003_vocabulary_hints.sql',
		'../db/migrations/0005_us005_processing_status.sql',
		'../db/migrations/0006_us006_draft_transcripts.sql',
		'../db/migrations/0007_us007_draft_campaign_logs.sql',
		'../db/migrations/0008_us013_campaign_log_draft_revisions.sql',
		'../db/migrations/0009_us015_publication_snapshots.sql',
		'../db/migrations/0010_us016_correction_drafts.sql',
		'../db/migrations/0011_us017_corrected_publications.sql',
		'../db/migrations/0012_us018_unpublished_session_deletions.sql',
		'../db/migrations/0013_us019_abandoned_processing_state.sql',
		'../db/migrations/0014_us019_abandoned_processing_columns.sql',
		'../db/migrations/0026_us026_reliable_usage_backfill.sql'
	];

	for (const migrationFile of migrationFiles) {
		const migrationSql = await readFile(
			fileURLToPath(new URL(migrationFile, import.meta.url)),
			'utf8'
		);
		await client.exec(migrationSql);
	}

	return { client, db };
}

async function seedCampaign(db: Us001DrizzleDatabase) {
	await db.insert(schema.campaignRecordCampaigns).values({
		id: 'campaign-m001',
		title: 'Curse of Strahd'
	});
	await db.insert(schema.campaignRecordSessions).values({
		campaignId: 'campaign-m001',
		id: 'session-001',
		title: 'Session 1'
	});
	await db.insert(schema.membershipCampaignMemberships).values({
		personId: 'person-member',
		campaignId: 'campaign-m001',
		status: 'active'
	});
}

function standardActor(personId: string) {
	return {
		person: authenticatedPerson(authenticatedPersonId(personId)),
		isAdmin: false,
		billingControlsEnabled: false
	};
}

function acceptedFile() {
	return {
		fileName: 'session-001.webm',
		contentType: 'audio/webm',
		sizeBytes: 50_000_000,
		partCount: 3
	};
}

function createSequentialOperationalRecordId() {
	let nextId = 1;

	return () => `upload-operational-record-${String(nextId++).padStart(3, '0')}`;
}

function campaignLogSections(): DraftCampaignLogSections {
	return {
		recap: {
			description: 'The party crossed the old bridge before dawn.',
			confidence: 'high'
		},
		keyEvents: [
			{
				title: 'Ravens above the road',
				description: 'The ravens circled while the party approached the bridge.',
				confidence: 'medium'
			}
		],
		npcsEncountered: [
			{
				name: 'Ireena',
				description: 'Helped the party interpret the warning.',
				confidence: 'high'
			}
		],
		locationsVisited: [
			{
				name: 'Old bridge',
				description: 'A crossing marked by worn pillar runes.',
				confidence: 'high'
			}
		],
		questUpdates: [
			{
				title: 'Find the relic',
				description: 'The runes pointed toward the chapel.',
				confidence: 'medium'
			}
		],
		lootRewards: [],
		characterMoments: [
			{
				title: 'Nadia refused the bargain',
				description: 'Nadia chose not to trade the relic map.',
				involvedNames: ['Nadia'],
				confidence: 'high'
			}
		],
		unresolvedQuestions: [
			{
				title: 'Raven warning',
				description: 'The sender of the warning remains unknown.',
				confidence: 'low'
			}
		],
		nextSessionHooks: [
			{
				title: 'Return to the chapel',
				description: 'Follow the rune clue before nightfall.',
				confidence: 'medium'
			}
		]
	};
}
