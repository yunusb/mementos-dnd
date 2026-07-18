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
import * as schema from '$lib/server/db/schema';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { FakeLocalMultipartObjectStorageAdapter } from '$lib/server/modules/campaign-record/infra/object-storage-fake';
import { FakeMediaValidationAdapter } from '$lib/server/modules/campaign-record/infra/media-validation-fake';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';
import { SessionProcessingServiceStatusReader } from '$lib/server/modules/campaign-record/infra/session-processing-status-reader';
import { createDrizzleCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';
import { createFakeLocalSessionProcessingRuntime } from '$lib/server/modules/session-processing/wiring';

describe('US-008 fake/local retry processing wiring', () => {
	it('retries failed transcription from retained raw audio and continues to draft outputs without re-upload', async () => {
		expect.hasAssertions();

		const fixture = await createRetryFixture({ initialFailureStep: 'transcription' });
		await completeAcceptedUpload(fixture);

		await expect(openProcessingStatus(fixture)).resolves.toMatchObject({
			ok: true,
			session: {
				processingStatus: {
					status: 'failed',
					failedStep: 'transcription'
				}
			}
		});

		await expect(
			fixture.service.retryFailedProcessingStep({
				person: authenticatedPerson(authenticatedPersonId('person-member')),
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001'),
				failedStep: 'transcription'
			})
		).resolves.toStrictEqual({
			ok: true,
			retriedStep: 'transcription'
		});

		const opened = await openProcessingStatus(fixture);
		expect(opened).toMatchObject({
			ok: true,
			session: {
				processingStatus: {
					status: 'ready_for_review'
				}
			}
		});
		if (!opened.ok) {
			return;
		}

		expect(
			opened.session.materials.some((material) => material.materialType === 'draft_transcript')
		).toBe(true);
		expect(
			opened.session.materials.some((material) => material.materialType === 'draft_campaign_log')
		).toBe(true);
		expect(fixture.processing.transcription.requests).toStrictEqual([
			expect.objectContaining({
				attemptKind: 'retry',
				rawAudio: expect.objectContaining({
					referenceId: 'raw-audio-upload-attempt-001'
				})
			})
		]);
		const acceptedUploadRecords = await fixture.db
			.select()
			.from(schema.campaignRecordAcceptedUploadHistory);
		expect(acceptedUploadRecords).toHaveLength(1);
		expectRedactedRetryDiagnostics(fixture.processing.diagnosticRecords);
	});

	it('retries failed campaign-log generation from the existing transcript without rerunning transcription', async () => {
		expect.hasAssertions();

		const fixture = await createRetryFixture({
			initialFailureStep: 'campaign_log_generation'
		});
		await completeAcceptedUpload(fixture);

		await expect(openProcessingStatus(fixture)).resolves.toMatchObject({
			ok: true,
			session: {
				processingStatus: {
					status: 'failed',
					failedStep: 'campaign_log_generation'
				}
			}
		});

		await expect(
			fixture.service.retryFailedProcessingStep({
				person: authenticatedPerson(authenticatedPersonId('person-member')),
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001'),
				failedStep: 'campaign_log_generation'
			})
		).resolves.toStrictEqual({
			ok: true,
			retriedStep: 'campaign_log_generation'
		});

		const opened = await openProcessingStatus(fixture);
		expect(opened).toMatchObject({
			ok: true,
			session: {
				processingStatus: {
					status: 'ready_for_review'
				}
			}
		});
		if (!opened.ok) {
			return;
		}

		const campaignLog = opened.session.materials.find(
			(material) => material.materialType === 'draft_campaign_log'
		);
		expect(campaignLog).toMatchObject({
			materialType: 'draft_campaign_log',
			campaignLog: {
				sourceTranscriptReferenceId:
					'transcript-draft-processing-attempt-upload-attempt-001-transcription',
				schemaVersion: 'campaign_log.v1',
				isOfficial: false
			}
		});
		expect(fixture.processing.transcription.requests).toHaveLength(1);
		expect(fixture.processing.campaignLogGeneration.requests).toStrictEqual([
			expect.objectContaining({
				attemptKind: 'retry',
				transcript: {
					transcriptReferenceId:
						'transcript-draft-processing-attempt-upload-attempt-001-transcription',
					language: 'fr'
				}
			})
		]);
		expectRedactedRetryDiagnostics(fixture.processing.diagnosticRecords);
	});

	it('keeps the same failed step visible when fake/local retry fails again', async () => {
		expect.hasAssertions();

		const fixture = await createRetryFixture({
			initialFailureStep: 'campaign_log_generation',
			retryFailures: {
				campaign_log_generation: {
					failureClass: 'provider_unavailable',
					failureReason: 'retry campaign-log generation failed'
				}
			}
		});
		await completeAcceptedUpload(fixture);

		await expect(
			fixture.service.retryFailedProcessingStep({
				person: authenticatedPerson(authenticatedPersonId('person-member')),
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001'),
				failedStep: 'campaign_log_generation'
			})
		).resolves.toStrictEqual({
			ok: true,
			retriedStep: 'campaign_log_generation'
		});

		const opened = await openProcessingStatus(fixture);
		expect(opened).toMatchObject({
			ok: true,
			session: {
				processingStatus: {
					status: 'failed',
					failedStep: 'campaign_log_generation'
				}
			}
		});
		if (!opened.ok) {
			return;
		}

		expect(
			opened.session.materials.some((material) => material.materialType === 'draft_campaign_log')
		).toBe(false);
		expect(
			opened.session.materials.some((material) => material.materialType === 'draft_transcript')
		).toBe(true);
		expectRedactedRetryDiagnostics(fixture.processing.diagnosticRecords);
	});
});

async function createRetryFixture(options: {
	initialFailureStep: 'transcription' | 'campaign_log_generation';
	retryFailures?: {
		transcription?: { failureClass?: string; failureReason?: string };
		campaign_log_generation?: { failureClass?: string; failureReason?: string };
	};
}) {
	const { db } = await createMigratedDatabase();
	await seedCampaign(db);

	const storage = new FakeLocalMultipartObjectStorageAdapter({
		now: () => '2026-06-13T09:00:00.000Z'
	});
	const materials = new DrizzleCampaignSessionMaterialRepository(db);
	const processing = createFakeLocalSessionProcessingRuntime({
		clock: { now: () => '2026-06-13T09:00:00.000Z' },
		draftTranscripts: materials,
		draftCampaignLogs: materials,
		initialFailureStep: options.initialFailureStep,
		retryFailures: options.retryFailures
	});
	const service = createDrizzleCampaignRecordServiceApi(db, {
		objectStorage: storage,
		mediaValidation: new FakeMediaValidationAdapter({ defaultDurationSeconds: 7200 }),
		sessionProcessing: processing.startPort,
		processingStatuses: new SessionProcessingServiceStatusReader(processing.service),
		sessionProcessingRetry: processing.retryPort,
		draftTranscriptProcessingReferences: processing.retryPort,
		clock: { now: () => '2026-06-13T09:00:00.000Z' },
		nextUploadAttemptId: () => sessionAudioUploadAttemptId('upload-attempt-001'),
		createUploadOperationalRecordId: createSequentialOperationalRecordId()
	});

	return { db, processing, service, storage };
}

async function completeAcceptedUpload(
	fixture: Awaited<ReturnType<typeof createRetryFixture>>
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
		throw new Error('Expected upload initiation in US-008 fixture');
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
		throw new Error('Expected upload completion in US-008 fixture');
	}

	return completed.upload;
}

function openProcessingStatus(fixture: Awaited<ReturnType<typeof createRetryFixture>>) {
	return fixture.service.openCampaignSession({
		person: authenticatedPerson(authenticatedPersonId('person-member')),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	});
}

function expectRedactedRetryDiagnostics(records: unknown) {
	const serialized = JSON.stringify(records);

	for (const forbidden of [
		'A draft transcript for the table.',
		'The party crossed the old bridge before dawn.',
		'Return to the chapel',
		'private/campaign-m001/session-001/audio.webm'
	]) {
		expect(serialized).not.toContain(forbidden);
	}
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
		const sql = await readFile(fileURLToPath(new URL(migrationFile, import.meta.url)), 'utf8');
		await client.exec(sql);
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
