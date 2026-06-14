import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { and, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import {
	authenticatedPerson,
	draftTranscriptMaterial
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignLogDraftRevisionId,
	campaignSessionId,
	campaignVocabularyHintId,
	publishedSessionRecordId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import {
	campaignId as processingCampaignId,
	campaignSessionId as processingCampaignSessionId,
	processingAttemptId,
	processingJobId,
	transcriptDraftReferenceId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type { ProcessingJobReference } from '$lib/modules/session-processing/core/domain/entities';
import * as schema from '$lib/server/db/schema';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';
import { SessionProcessingServiceAbandonmentPort } from '$lib/server/modules/campaign-record/infra/session-processing-abandonment-port';
import { SessionProcessingServiceStatusReader } from '$lib/server/modules/campaign-record/infra/session-processing-status-reader';
import { createDrizzleCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';
import { createFakeLocalSessionProcessingRuntime } from '$lib/server/modules/session-processing/wiring';

describe('US-019 fake/local active-processing deletion wiring', () => {
	it.each([
		['transcribing', 'transcription'],
		['generating_campaign_log', 'campaign_log_generation']
	] as const)(
		'abandons active %s processing and ignores late fake/local outcomes',
		async (initialStatus, activeStep) => {
			expect.hasAssertions();

			const fixture = await createFixture(initialStatus);

			await expect(
				fixture.service.readUnpublishedSessionDeletionReadiness({
					person: authenticatedPerson(authenticatedPersonId('person-member')),
					campaignId: campaignId('campaign-m001'),
					sessionId: campaignSessionId('session-001')
				})
			).resolves.toMatchObject({
				ok: true,
				readiness: {
					activeProcessing: { activeStep }
				}
			});

			await expect(
				fixture.service.deleteUnpublishedSessionDraft({
					person: authenticatedPerson(authenticatedPersonId('person-member')),
					campaignId: campaignId('campaign-m001'),
					sessionId: campaignSessionId('session-001')
				})
			).resolves.toStrictEqual({
				ok: true,
				deletion: {
					campaignId: campaignId('campaign-m001'),
					sessionId: campaignSessionId('session-001'),
					deletedBy: authenticatedPersonId('person-member'),
					deletedAt: '2026-06-14T14:20:00.000Z',
					abandonedProcessing: { activeStep }
				}
			});

			await expect(inspectProcessingStatus(fixture)).resolves.toMatchObject({
				status: {
					status: 'abandoned',
					abandonedStep: activeStep,
					abandonedBy: 'person-member'
				}
			});
			await expect(openDeletedSession(fixture)).resolves.toStrictEqual({
				ok: false,
				reason: 'not_found'
			});
			expect(await rawAudioCleanupIntentCount(fixture.db)).toBe(1);

			if (initialStatus === 'transcribing') {
				await fixture.processing.deliverLateTranscriptionOutcome({
					...fixture.job,
					attemptId: processingAttemptId('processing-attempt-late-transcription'),
					rawAudio: rawAudioReference(),
					vocabularyContext: vocabularyContext()
				});
			} else {
				await fixture.processing.deliverLateCampaignLogOutcome({
					...fixture.job,
					attemptId: processingAttemptId('processing-attempt-late-campaign-log'),
					transcript: {
						transcriptReferenceId: transcriptDraftReferenceId('transcript-draft-before-delete'),
						language: 'fr'
					},
					vocabularyContext: vocabularyContext()
				});
			}

			await expect(inspectProcessingStatus(fixture)).resolves.toMatchObject({
				status: {
					status: 'abandoned',
					abandonedStep: activeStep,
					abandonedBy: 'person-member'
				}
			});
			await expect(openDeletedSession(fixture)).resolves.toStrictEqual({
				ok: false,
				reason: 'not_found'
			});
			expect(await draftTranscriptStorageCount(fixture.db)).toBe(0);
			expect(await draftCampaignLogStorageCount(fixture.db)).toBe(0);
			expectRedactedLateOutcomeDiagnostics(fixture.processing.diagnosticRecords, activeStep);
		}
	);
});

async function createFixture(initialStatus: 'transcribing' | 'generating_campaign_log') {
	const { db } = await createMigratedDatabase();
	await seedCampaign(db);
	await seedRawAudioMaterial(db);
	await seedRetainedRawAudioReference(db);

	const materials = new DrizzleCampaignSessionMaterialRepository(db);
	const processing = createFakeLocalSessionProcessingRuntime({
		clock: { now: () => '2026-06-14T14:20:00.000Z' },
		draftTranscripts: materials,
		draftCampaignLogs: materials
	});
	const job: ProcessingJobReference = {
		jobId: processingJobId('processing-job-session-001'),
		campaignId: processingCampaignId('campaign-m001'),
		sessionId: processingCampaignSessionId('session-001')
	};

	await processing.service.startProcessingJob(job);
	if (initialStatus === 'generating_campaign_log') {
		await seedDraftTranscript(materials);
		await processing.service.markCampaignLogGenerationStarted(job);
	}

	const service = createDrizzleCampaignRecordServiceApi(db, {
		processingStatuses: new SessionProcessingServiceStatusReader(processing.service),
		sessionProcessingAbandonment: new SessionProcessingServiceAbandonmentPort(
			processing.service,
			processing.diagnosticRecords
		),
		clock: { now: () => '2026-06-14T14:20:00.000Z' },
		nextUploadAttemptId: () => sessionAudioUploadAttemptId('upload-unused'),
		nextVocabularyHintId: () => campaignVocabularyHintId('vocabulary-unused'),
		nextCampaignLogDraftRevisionId: () => campaignLogDraftRevisionId('draft-unused'),
		nextPublishedSessionRecordId: () => publishedSessionRecordId('published-unused')
	});

	return { db, job, processing, service };
}

function inspectProcessingStatus(fixture: Awaited<ReturnType<typeof createFixture>>) {
	return fixture.processing.service.inspectProcessingStatus({
		campaignId: processingCampaignId('campaign-m001'),
		sessionId: processingCampaignSessionId('session-001')
	});
}

function openDeletedSession(fixture: Awaited<ReturnType<typeof createFixture>>) {
	return fixture.service.openCampaignSession({
		person: authenticatedPerson(authenticatedPersonId('person-member')),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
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
		'../db/migrations/0014_us019_abandoned_processing_columns.sql'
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

async function seedRawAudioMaterial(db: Us001DrizzleDatabase) {
	await db.insert(schema.campaignRecordSessionMaterials).values({
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		materialType: 'raw_audio',
		rawAudioReferenceId: 'raw-audio-session-001',
		rawAudioFileName: 'session-001.webm',
		rawAudioContentType: 'audio/webm',
		rawAudioDurationSeconds: 7200
	});
}

async function seedRetainedRawAudioReference(db: Us001DrizzleDatabase) {
	await db.insert(schema.campaignRecordRetainedRawAudioReferences).values({
		referenceId: 'raw-audio-session-001',
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		uploadAttemptId: 'upload-attempt-001',
		storageKey: 'private/raw-audio/campaign-m001/session-001.webm',
		fileName: 'session-001.webm',
		contentType: 'audio/webm',
		sizeBytes: 50_000_000,
		durationSeconds: 7200,
		retainedAt: '2026-06-14T14:00:00.000Z'
	});
}

async function seedDraftTranscript(materials: DrizzleCampaignSessionMaterialRepository) {
	await materials.saveDraftTranscriptMaterial({
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		transcript: draftTranscriptMaterial({
			language: 'fr',
			updatedAt: '2026-06-14T14:05:00.000Z',
			sourceRawAudioReferenceId: 'raw-audio-session-001',
			segments: [
				{
					text: 'Draft transcript before active deletion.',
					startOffsetSeconds: 1,
					endOffsetSeconds: 5,
					speakerLabel: { kind: 'placeholder', label: 'Speaker 1' }
				}
			]
		}).transcript
	});
}

function rawAudioReference() {
	return {
		referenceId: 'raw-audio-session-001',
		storageKey: 'private/raw-audio/campaign-m001/session-001.webm',
		fileName: 'session-001.webm',
		contentType: 'audio/webm',
		sizeBytes: 50_000_000,
		durationSeconds: 7200
	};
}

function vocabularyContext() {
	return {
		primaryLanguage: 'fr',
		preferredVocabulary: [{ text: 'Barovie' }]
	};
}

async function rawAudioCleanupIntentCount(db: Us001DrizzleDatabase) {
	return (
		await db
			.select({ referenceId: schema.campaignRecordRawAudioCleanupIntents.referenceId })
			.from(schema.campaignRecordRawAudioCleanupIntents)
			.where(
				and(
					eq(schema.campaignRecordRawAudioCleanupIntents.campaignId, 'campaign-m001'),
					eq(schema.campaignRecordRawAudioCleanupIntents.sessionId, 'session-001')
				)
			)
	).length;
}

async function draftTranscriptStorageCount(db: Us001DrizzleDatabase) {
	return (
		await db
			.select({ campaignId: schema.campaignRecordDraftTranscripts.campaignId })
			.from(schema.campaignRecordDraftTranscripts)
			.where(
				and(
					eq(schema.campaignRecordDraftTranscripts.campaignId, 'campaign-m001'),
					eq(schema.campaignRecordDraftTranscripts.sessionId, 'session-001')
				)
			)
	).length;
}

async function draftCampaignLogStorageCount(db: Us001DrizzleDatabase) {
	return (
		await db
			.select({ campaignId: schema.campaignRecordDraftCampaignLogs.campaignId })
			.from(schema.campaignRecordDraftCampaignLogs)
			.where(
				and(
					eq(schema.campaignRecordDraftCampaignLogs.campaignId, 'campaign-m001'),
					eq(schema.campaignRecordDraftCampaignLogs.sessionId, 'session-001')
				)
			)
	).length;
}

function expectRedactedLateOutcomeDiagnostics(records: unknown, activeStep: string) {
	const serialized = JSON.stringify(records);

	expect(serialized).toContain('"event":"processing_abandonment"');
	expect(serialized).toContain('"event":"late_outcome_ignored"');
	expect(serialized).toContain(`"step":"${activeStep}"`);
	expect(serialized).toContain('"ignoredLateOutcomeCount":1');
	for (const forbidden of [
		'Draft transcript before active deletion.',
		'A draft transcript for the table.',
		'The party crossed the old bridge before dawn.',
		'Barovie',
		'private/raw-audio/campaign-m001/session-001.webm'
	]) {
		expect(serialized).not.toContain(forbidden);
	}
}
