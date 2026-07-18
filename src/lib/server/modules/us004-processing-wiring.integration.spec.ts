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
	campaignVocabularyHintId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import type { CampaignRecordServiceApi } from '$lib/modules/campaign-record/core/api';
import * as schema from '$lib/server/db/schema';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { FakeLocalMultipartObjectStorageAdapter } from '$lib/server/modules/campaign-record/infra/object-storage-fake';
import { FakeMediaValidationAdapter } from '$lib/server/modules/campaign-record/infra/media-validation-fake';
import { createDrizzleCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';
import { createFakeLocalSessionProcessingRuntime } from '$lib/server/modules/session-processing/wiring';

describe('US-004 fake/local processing wiring', () => {
	it('records persisted vocabulary hints in fake transcription and campaign-log processing requests', async () => {
		expect.hasAssertions();

		const fixture = await createProcessingFixture();

		await addHint(fixture.service, 'Strahd von Zarovich');
		await addHint(fixture.service, 'Barovie');

		await completeAcceptedUpload(fixture);

		expect(fixture.processing.transcription.requests).toStrictEqual([
			expect.objectContaining({
				attemptKind: 'initial',
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: [{ text: 'Strahd von Zarovich' }, { text: 'Barovie' }]
				}
			})
		]);
		expect(fixture.processing.campaignLogGeneration.requests).toStrictEqual([
			expect.objectContaining({
				attemptKind: 'initial',
				transcript: {
					transcriptReferenceId: 'transcript-draft-upload-attempt-001',
					language: 'fr'
				},
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: [{ text: 'Strahd von Zarovich' }, { text: 'Barovie' }]
				}
			})
		]);
		expect(fixture.processing.diagnosticRecords).toStrictEqual([
			expect.objectContaining({
				step: 'transcription',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				primaryLanguage: 'fr',
				preferredVocabularyTermCount: 2
			}),
			expect.objectContaining({
				step: 'campaign_log_generation',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				primaryLanguage: 'fr',
				preferredVocabularyTermCount: 2
			})
		]);
		expect(JSON.stringify(fixture.processing.diagnosticRecords)).not.toContain(
			'Strahd von Zarovich'
		);
		expect(JSON.stringify(fixture.processing.diagnosticRecords)).not.toContain('Barovie');
	});

	it('records empty vocabulary context when no saved hints exist', async () => {
		expect.hasAssertions();

		const fixture = await createProcessingFixture();

		await completeAcceptedUpload(fixture);

		expect(fixture.processing.transcription.requests).toStrictEqual([
			expect.objectContaining({
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: []
				}
			})
		]);
		expect(fixture.processing.campaignLogGeneration.requests).toStrictEqual([
			expect.objectContaining({
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: []
				}
			})
		]);
	});

	it('does not record processing requests for denied or rejected upload paths', async () => {
		expect.hasAssertions();

		const deniedFixture = await createProcessingFixture();

		await expect(
			deniedFixture.service.initiateSessionAudioUpload({
				actor: standardActor('person-non-member'),
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001'),
				file: acceptedFile()
			})
		).resolves.toMatchObject({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member'
		});
		expect(deniedFixture.processing.transcription.requests).toStrictEqual([]);
		expect(deniedFixture.processing.campaignLogGeneration.requests).toStrictEqual([]);

		const rejectedFixture = await createProcessingFixture();

		await expect(
			rejectedFixture.service.initiateSessionAudioUpload({
				actor: standardActor('person-member'),
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001'),
				file: { ...acceptedFile(), fileName: 'session-001.wav', contentType: 'audio/wav' }
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'unsupported_format'
		});
		expect(rejectedFixture.processing.transcription.requests).toStrictEqual([]);
		expect(rejectedFixture.processing.campaignLogGeneration.requests).toStrictEqual([]);
	});
});

async function createProcessingFixture() {
	const { db } = await createMigratedDatabase();
	await seedCampaign(db);

	const storage = new FakeLocalMultipartObjectStorageAdapter({
		now: () => '2026-06-12T10:00:00.000Z'
	});
	const processing = createFakeLocalSessionProcessingRuntime();
	const service = createDrizzleCampaignRecordServiceApi(db, {
		objectStorage: storage,
		mediaValidation: new FakeMediaValidationAdapter({ defaultDurationSeconds: 7200 }),
		sessionProcessing: processing.startPort,
		clock: { now: () => '2026-06-12T10:00:00.000Z' },
		nextUploadAttemptId: () => sessionAudioUploadAttemptId('upload-attempt-001'),
		nextVocabularyHintId: createSequentialHintId(),
		createUploadOperationalRecordId: createSequentialOperationalRecordId()
	});

	return { db, processing, service, storage };
}

async function addHint(service: CampaignRecordServiceApi, text: string) {
	const result = await service.addCampaignVocabularyHint({
		person: authenticatedPerson(authenticatedPersonId('person-member')),
		campaignId: campaignId('campaign-m001'),
		text
	});

	expect(result).toMatchObject({ ok: true, hint: { text } });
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

function createSequentialHintId() {
	let nextId = 1;

	return () => campaignVocabularyHintId(`vocabulary-hint-${String(nextId++).padStart(3, '0')}`);
}

function createSequentialOperationalRecordId() {
	let nextId = 1;

	return () => `upload-operational-record-${String(nextId++).padStart(3, '0')}`;
}
