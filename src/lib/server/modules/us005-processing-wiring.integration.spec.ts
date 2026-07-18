import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { drizzle } from 'drizzle-orm/pglite';

import { authenticatedPerson } from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import {
	campaignId as processingCampaignId,
	campaignSessionId as processingCampaignSessionId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import * as schema from '$lib/server/db/schema';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { FakeLocalMultipartObjectStorageAdapter } from '$lib/server/modules/campaign-record/infra/object-storage-fake';
import { FakeMediaValidationAdapter } from '$lib/server/modules/campaign-record/infra/media-validation-fake';
import { SessionProcessingServiceStatusReader } from '$lib/server/modules/campaign-record/infra/session-processing-status-reader';
import { createDrizzleCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';
import { createFakeLocalSessionProcessingRuntime } from '$lib/server/modules/session-processing/wiring';

describe('US-005 fake/local processing status wiring', () => {
	it('records campaign-log generation status when fake/local processing has no campaign-log writer', async () => {
		expect.hasAssertions();

		const fixture = await createProcessingFixture();

		await completeAcceptedUpload(fixture);

		await expect(
			fixture.processing.service.inspectProcessingStatus(sessionLookup())
		).resolves.toMatchObject({
			ok: true,
			status: {
				...jobReference(),
				status: 'generating_campaign_log'
			}
		});
		expect(fixture.processing.transcription.requests).toHaveLength(1);
		expect(fixture.processing.campaignLogGeneration.requests).toHaveLength(1);
	});

	it('can deterministically move fake/local processing to campaign-log generation and ready', async () => {
		expect.hasAssertions();

		const fixture = await createProcessingFixture();
		await completeAcceptedUpload(fixture);

		await fixture.processing.markCampaignLogGenerationStarted(jobReference());

		await expect(
			fixture.processing.service.inspectProcessingStatus(sessionLookup())
		).resolves.toMatchObject({
			ok: true,
			status: {
				...jobReference(),
				status: 'generating_campaign_log'
			}
		});

		await fixture.processing.markCampaignLogGenerationSucceeded(jobReference());

		await expect(
			fixture.processing.service.inspectProcessingStatus(sessionLookup())
		).resolves.toMatchObject({
			ok: true,
			status: {
				...jobReference(),
				status: 'ready_for_review'
			}
		});
	});

	it('can deterministically record fake/local transcription and campaign-log failures', async () => {
		expect.hasAssertions();

		const transcriptionFailureFixture = await createProcessingFixture();
		await completeAcceptedUpload(transcriptionFailureFixture);
		await transcriptionFailureFixture.processing.recordTranscriptionFailure(jobReference(), {
			failureClass: 'fake_transcription_failure',
			failureReason: 'fake transcription failed'
		});

		await expect(
			transcriptionFailureFixture.processing.service.inspectProcessingStatus(sessionLookup())
		).resolves.toMatchObject({
			ok: true,
			status: {
				status: 'failed',
				failedStep: 'transcription',
				failureClass: 'fake_transcription_failure'
			}
		});

		const campaignLogFailureFixture = await createProcessingFixture();
		await completeAcceptedUpload(campaignLogFailureFixture);
		await campaignLogFailureFixture.processing.markCampaignLogGenerationStarted(jobReference());
		await campaignLogFailureFixture.processing.recordCampaignLogGenerationFailure(jobReference(), {
			failureClass: 'fake_campaign_log_failure',
			failureReason: 'fake campaign-log generation failed'
		});

		await expect(
			campaignLogFailureFixture.processing.service.inspectProcessingStatus(sessionLookup())
		).resolves.toMatchObject({
			ok: true,
			status: {
				status: 'failed',
				failedStep: 'campaign_log_generation',
				failureClass: 'fake_campaign_log_failure'
			}
		});
	});

	it('exposes latest durable processing status through Campaign Record reads', async () => {
		expect.hasAssertions();

		const fixture = await createProcessingFixture();
		await completeAcceptedUpload(fixture);

		const opened = await fixture.service.openCampaignSession({
			person: authenticatedPerson(authenticatedPersonId('person-member')),
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001')
		});
		const listed = await fixture.service.listVisibleCampaignSessions({
			person: authenticatedPerson(authenticatedPersonId('person-member')),
			campaignId: campaignId('campaign-m001')
		});

		expect(opened).toMatchObject({
			ok: true,
			session: {
				processingStatus: {
					status: 'generating_campaign_log',
					label: 'Generating Campaign Log',
					updatedAt: '2026-06-12T14:00:00.000Z'
				}
			}
		});
		expect(listed).toMatchObject({
			sessions: [
				{
					processingStatus: {
						status: 'generating_campaign_log',
						label: 'Generating Campaign Log',
						updatedAt: '2026-06-12T14:00:00.000Z'
					}
				}
			]
		});

		await fixture.processing.markCampaignLogGenerationStarted(jobReference());

		await expect(
			fixture.service.openCampaignSession({
				person: authenticatedPerson(authenticatedPersonId('person-member')),
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001')
			})
		).resolves.toMatchObject({
			ok: true,
			session: {
				processingStatus: {
					status: 'generating_campaign_log',
					label: 'Generating Campaign Log',
					updatedAt: '2026-06-12T14:00:00.000Z'
				}
			}
		});
	});
});

async function createProcessingFixture() {
	const { db } = await createMigratedDatabase();
	await seedCampaign(db);

	const storage = new FakeLocalMultipartObjectStorageAdapter({
		now: () => '2026-06-12T14:00:00.000Z'
	});
	const processing = createFakeLocalSessionProcessingRuntime({
		clock: { now: () => '2026-06-12T14:00:00.000Z' }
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
) {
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
		return;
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

	await expect(
		fixture.service.completeSessionAudioUpload({
			actor: standardActor('person-member'),
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001'),
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts
		})
	).resolves.toMatchObject({
		ok: true,
		upload: { state: 'uploaded' }
	});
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

function sessionLookup() {
	return {
		campaignId: processingCampaignId('campaign-m001'),
		sessionId: processingCampaignSessionId('session-001')
	};
}

function jobReference() {
	return {
		jobId: processingJobId('processing-job-upload-attempt-001'),
		campaignId: processingCampaignId('campaign-m001'),
		sessionId: processingCampaignSessionId('session-001')
	};
}

function createSequentialOperationalRecordId() {
	let nextId = 1;

	return () => `upload-operational-record-${String(nextId++).padStart(3, '0')}`;
}
