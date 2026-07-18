import { copyFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';

import { and, eq } from 'drizzle-orm';

import {
	allowancePersonId,
	moneyMinorUnits,
	processingAllowanceIdempotencyKey,
	processingAllowanceReservationId
} from '$lib/modules/session-processing/core/api';
import type { RunQueuedProcessingResult } from '$lib/modules/session-processing/core/queue';
import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import * as schema from '$lib/server/db/schema';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import type { RuntimeEnvironment } from '$lib/server/runtime-target-config';
import { createDrizzleProcessingAllowanceRuntime } from '$lib/server/modules/session-processing/wiring';

import { processingAllowancePolicyFromRuntimeEnvironment } from './worker-runtime';

const campaignReference = campaignId('campaign-m001');
const sessionReference = campaignSessionId('session-us027-worker-pipeline');
const personReference = allowancePersonId('person-us027-worker-pipeline-member');
const rawAudioReferenceId = 'raw-audio-us027-worker-pipeline';
const jobReference = processingJobId(`processing-job-${rawAudioReferenceId}`);
const transcriptionAttemptReference = processingAttemptId(
	`processing-attempt-${rawAudioReferenceId}-transcription`
);

export interface Us027WorkerPipelineSeed {
	jobId: string;
	campaignId: string;
	sessionId: string;
	personId: string;
	rawAudioStorageKey: string;
	rawAudioBytes: number;
	rawAudioDurationSeconds: number;
	activationStatus: 'processing_started';
	idempotentReplay: boolean;
}

export async function seedUs027WorkerPipeline(input: {
	db: Us001DrizzleDatabase;
	env: RuntimeEnvironment;
	fixture: { id: string; localPath: string; durationSeconds: number };
	now?: () => string;
}): Promise<Us027WorkerPipelineSeed> {
	const durationSeconds = positiveIntegerDuration(input.fixture.durationSeconds);
	const fixtureId = safeIdentifier(input.fixture.id);
	const rawAudioStorageKey = `private/raw-audio/${campaignReference}/${sessionReference}/${fixtureId}.m4a`;
	const privateStorageRoot = requiredEnvironmentValue(
		input.env,
		'CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT'
	);
	const rawAudioPath = path.join(privateStorageRoot, rawAudioStorageKey);
	await mkdir(path.dirname(rawAudioPath), { recursive: true });
	const source = await stat(input.fixture.localPath);
	if (!source.isFile() || source.size <= 0) {
		throw new Error('US027 worker fixture must be a non-empty private local file.');
	}
	await copyFile(input.fixture.localPath, rawAudioPath);
	const copied = await stat(rawAudioPath);
	if (!copied.isFile() || copied.size !== source.size) {
		throw new Error('US027 private retained-audio copy failed its byte-count check.');
	}

	const now = input.now?.() ?? new Date().toISOString();
	const nowDate = new Date(now);
	if (Number.isNaN(nowDate.getTime())) {
		throw new Error('US027 worker pipeline clock returned an invalid instant.');
	}

	await input.db
		.insert(schema.betterAuthUser)
		.values({
			id: personReference,
			name: 'US027 pipeline member',
			email: 'us027-worker-pipeline-member@example.test',
			emailVerified: true,
			createdAt: nowDate,
			updatedAt: nowDate
		})
		.onConflictDoNothing();
	await input.db
		.insert(schema.campaignRecordCampaigns)
		.values({ id: campaignReference, title: 'Campaign M001', createdAt: now })
		.onConflictDoNothing();
	await input.db
		.insert(schema.campaignRecordSessions)
		.values({
			campaignId: campaignReference,
			id: sessionReference,
			title: 'US027 real-provider worker pipeline',
			createdAt: now
		})
		.onConflictDoNothing();
	await input.db
		.insert(schema.membershipCampaignMemberships)
		.values({
			personId: personReference,
			campaignId: campaignReference,
			status: 'active',
			createdAt: now
		})
		.onConflictDoNothing();

	const clock = { now: () => now };
	const policy = processingAllowancePolicyFromRuntimeEnvironment(input.env);
	const allowance = createDrizzleProcessingAllowanceRuntime({ db: input.db, clock, policy });
	await allowance.ledger.saveProcessingAllowancePolicy(policy, now);
	const idempotencyKey = processingAllowanceIdempotencyKey({
		jobId: jobReference,
		step: 'transcription',
		attemptId: transcriptionAttemptReference
	});
	const activation = await allowance.service.activateRetainedAudioProcessing({
		personId: personReference,
		campaignId: campaignReference,
		sessionId: sessionReference,
		jobId: jobReference,
		attemptId: transcriptionAttemptReference,
		reservationId: processingAllowanceReservationId(
			`processing-reservation-${rawAudioReferenceId}-transcription`
		),
		idempotencyKey,
		rawAudio: {
			referenceId: rawAudioReferenceId,
			storageKey: rawAudioStorageKey,
			fileName: `${fixtureId}.m4a`,
			contentType: 'audio/mp4',
			sizeBytes: copied.size,
			durationSeconds
		},
		vocabularyContext: { primaryLanguage: 'fr', preferredVocabulary: [] },
		requestedCostMinorUnits: moneyMinorUnits(
			nonNegativeIntegerEnvironmentValue(
				input.env,
				'SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS'
			)
		),
		currency: policy.currency,
		queuedAt: now,
		maxAttempts: positiveIntegerEnvironmentValue(input.env, 'SESSION_PROCESSING_QUEUE_MAX_ATTEMPTS')
	});
	if (activation.status !== 'processing_started') {
		throw new Error(`US027 allowance activation did not start: ${activation.status}.`);
	}

	return {
		jobId: jobReference,
		campaignId: campaignReference,
		sessionId: sessionReference,
		personId: personReference,
		rawAudioStorageKey,
		rawAudioBytes: copied.size,
		rawAudioDurationSeconds: durationSeconds,
		activationStatus: activation.status,
		idempotentReplay: activation.idempotentReplay
	};
}

export interface Us027WorkerPipelineEvidence {
	authenticatedMemberCount: number;
	campaignMembershipCount: number;
	campaignSessionCount: number;
	activationState: string;
	jobStatus: string;
	queueState: string;
	queueAttemptCount: number;
	operationalRecordCount: number;
	allowanceReservationCount: number;
	allowanceUsageCount: number;
	reconciledSteps: string[];
	usageSteps: string[];
	transcriptionProcessedAudioSeconds: number;
	transcriptionCostMinorUnits: number;
	campaignLogCostMinorUnits: number;
	observedProviderCostEur: number;
	alreadySpentEur: number;
	cumulativeCapEur: number;
	audioChunkCount: number;
	audioChunkAttemptCount: number;
	audioCorrelationStatus: 'reported' | 'provider_unavailable';
	campaignLogAttemptCount: number;
	campaignLogCorrelationPresent: boolean;
	summaryInputTokens: number;
	summaryCachedInputTokens: number;
	summaryOutputTokens: number;
	summaryTotalTokens: number;
	draftTranscriptSegmentCount: number;
	draftCampaignLogSectionCount: number;
	rawAudioObjectBytes: number;
	workerIdleAfterCompletion: boolean;
	contentLoggingDisabled: true;
}

export async function assertUs027WorkerPipelineResult(input: {
	db: Us001DrizzleDatabase;
	env: RuntimeEnvironment;
	seed: Us027WorkerPipelineSeed;
	result: RunQueuedProcessingResult;
	idleReplay: RunQueuedProcessingResult;
	expectedTranscriptionProvider: string;
	expectedCampaignLogProvider: string;
}): Promise<Us027WorkerPipelineEvidence> {
	if (!input.result.claimed || input.result.outcome !== 'completed') {
		throw new Error('US027 worker pipeline did not complete its claimed job.');
	}
	if (input.idleReplay.claimed) {
		throw new Error('US027 worker pipeline produced duplicate queued work after completion.');
	}

	const byJob = eq(schema.sessionProcessingJobs.id, input.seed.jobId);
	const [
		users,
		memberships,
		campaignSessions,
		activations,
		jobs,
		queueJobs,
		queueAttempts,
		operationalRecords,
		reservations,
		usage
	] = await Promise.all([
		input.db
			.select()
			.from(schema.betterAuthUser)
			.where(eq(schema.betterAuthUser.id, input.seed.personId)),
		input.db
			.select()
			.from(schema.membershipCampaignMemberships)
			.where(
				and(
					eq(schema.membershipCampaignMemberships.personId, input.seed.personId),
					eq(schema.membershipCampaignMemberships.campaignId, input.seed.campaignId)
				)
			),
		input.db
			.select()
			.from(schema.campaignRecordSessions)
			.where(
				and(
					eq(schema.campaignRecordSessions.campaignId, input.seed.campaignId),
					eq(schema.campaignRecordSessions.id, input.seed.sessionId)
				)
			),
		input.db
			.select()
			.from(schema.sessionProcessingActivationStates)
			.where(eq(schema.sessionProcessingActivationStates.jobId, input.seed.jobId)),
		input.db.select().from(schema.sessionProcessingJobs).where(byJob),
		input.db
			.select()
			.from(schema.sessionProcessingQueueJobs)
			.where(eq(schema.sessionProcessingQueueJobs.jobId, input.seed.jobId)),
		input.db
			.select()
			.from(schema.sessionProcessingQueueAttempts)
			.where(eq(schema.sessionProcessingQueueAttempts.jobId, input.seed.jobId)),
		input.db
			.select()
			.from(schema.sessionProcessingOperationalRecords)
			.where(eq(schema.sessionProcessingOperationalRecords.jobId, input.seed.jobId)),
		input.db
			.select()
			.from(schema.sessionProcessingAllowanceReservations)
			.where(eq(schema.sessionProcessingAllowanceReservations.jobId, input.seed.jobId)),
		input.db
			.select()
			.from(schema.sessionProcessingAllowanceUsage)
			.where(eq(schema.sessionProcessingAllowanceUsage.jobId, input.seed.jobId))
	]);

	const [audioChunks, audioAttempts, campaignLogAttempts, transcriptSegments, campaignLogSections] =
		await Promise.all([
			input.db
				.select()
				.from(schema.sessionProcessingAudioChunks)
				.where(eq(schema.sessionProcessingAudioChunks.jobId, input.seed.jobId)),
			input.db
				.select()
				.from(schema.sessionProcessingAudioChunkAttempts)
				.where(eq(schema.sessionProcessingAudioChunkAttempts.jobId, input.seed.jobId)),
			input.db
				.select()
				.from(schema.sessionProcessingCampaignLogGenerationAttempts)
				.where(eq(schema.sessionProcessingCampaignLogGenerationAttempts.jobId, input.seed.jobId)),
			input.db
				.select()
				.from(schema.campaignRecordDraftTranscriptSegments)
				.where(
					and(
						eq(schema.campaignRecordDraftTranscriptSegments.campaignId, input.seed.campaignId),
						eq(schema.campaignRecordDraftTranscriptSegments.sessionId, input.seed.sessionId)
					)
				),
			input.db
				.select()
				.from(schema.campaignRecordDraftCampaignLogSections)
				.where(
					and(
						eq(schema.campaignRecordDraftCampaignLogSections.campaignId, input.seed.campaignId),
						eq(schema.campaignRecordDraftCampaignLogSections.sessionId, input.seed.sessionId)
					)
				)
		]);

	assertCount(users, 1, 'authenticated member');
	assertCount(memberships, 1, 'campaign membership');
	assertCount(campaignSessions, 1, 'campaign session');
	assertCount(activations, 1, 'allowance activation');
	assertCount(jobs, 1, 'processing job');
	assertCount(queueJobs, 1, 'queue job');
	assertCount(queueAttempts, 1, 'queue attempt');
	assertCount(reservations, 2, 'allowance reservation');
	assertCount(usage, 2, 'allowance usage');
	if (operationalRecords.length < 1) {
		throw new Error('US027 worker pipeline is missing redacted operational records.');
	}
	if (activations[0]?.state !== 'processing_started') {
		throw new Error('US027 worker pipeline activation state is not processing_started.');
	}
	if (jobs[0]?.status !== 'ready_for_review' || queueJobs[0]?.state !== 'completed') {
		throw new Error('US027 worker pipeline did not persist its ready/completed terminal state.');
	}
	if (queueAttempts[0]?.outcome !== 'completed') {
		throw new Error('US027 worker pipeline queue attempt is not completed.');
	}
	if (reservations.some((record) => record.status !== 'reconciled')) {
		throw new Error('US027 worker pipeline left a reservation unreconciled.');
	}
	if (usage.some((record) => record.outcome !== 'succeeded')) {
		throw new Error('US027 worker pipeline persisted non-success usage.');
	}
	const expectedSteps = ['campaign_log_generation', 'transcription'];
	if (
		reservations
			.map((record) => record.step)
			.sort()
			.join(',') !== expectedSteps.join(',') ||
		usage
			.map((record) => record.step)
			.sort()
			.join(',') !== expectedSteps.join(',')
	) {
		throw new Error('US027 worker pipeline did not reconcile exactly one row per processing step.');
	}
	if (audioAttempts.length < 1 || campaignLogAttempts.length < 1) {
		throw new Error('US027 worker pipeline is missing provider-attempt metadata.');
	}
	if (input.expectedTranscriptionProvider !== 'fake_local' && audioChunks.length < 1) {
		throw new Error('US027 real transcription pipeline is missing chunk metadata.');
	}
	if (
		input.expectedTranscriptionProvider !== 'fake_local' &&
		audioAttempts.length !== audioChunks.length
	) {
		throw new Error('US027 real transcription chunks are not reconciled one attempt each.');
	}
	if (
		audioAttempts.some(
			(record) =>
				record.status !== 'completed' ||
				record.providerName !== input.expectedTranscriptionProvider ||
				record.audioDurationMillis === null ||
				record.estimatedCostMinorUnits === null ||
				record.costCurrency !== 'EUR'
		)
	) {
		throw new Error('US027 transcription attempt metadata is incomplete or unexpected.');
	}
	if (
		campaignLogAttempts.some(
			(record) =>
				record.status !== 'completed' ||
				record.providerName !== input.expectedCampaignLogProvider ||
				record.inputTokens === null ||
				record.outputTokens === null ||
				record.estimatedCostMinorUnits === null ||
				record.costCurrency !== 'EUR'
		)
	) {
		throw new Error('US027 campaign-log attempt metadata is incomplete or unexpected.');
	}
	if (
		input.expectedCampaignLogProvider !== 'fake_local' &&
		campaignLogAttempts.some(
			(record) => record.cachedInputTokens === null || record.totalTokens === null
		)
	) {
		throw new Error('US027 real campaign-log token metadata is incomplete.');
	}
	if (
		input.expectedCampaignLogProvider !== 'fake_local' &&
		campaignLogAttempts.some((record) => record.providerCorrelationId === null)
	) {
		throw new Error('US027 real campaign-log provider correlation is missing.');
	}
	if (transcriptSegments.length < 1 || campaignLogSections.length !== 9) {
		throw new Error('US027 worker pipeline did not persist complete draft material metadata.');
	}

	const transcriptionUsage = usage.find((record) => record.step === 'transcription');
	const campaignLogUsage = usage.find((record) => record.step === 'campaign_log_generation');
	if (transcriptionUsage === undefined || campaignLogUsage === undefined) {
		throw new Error('US027 worker pipeline usage is missing a processing step.');
	}
	const expectedProcessedAudioSeconds = Math.ceil(
		audioAttempts.reduce((total, record) => total + (record.audioDurationMillis ?? 0), 0) / 1_000
	);
	const expectedTranscriptionCost = sum(
		audioAttempts.map((record) => record.estimatedCostMinorUnits)
	);
	const expectedCampaignLogCost = sum(
		campaignLogAttempts.map((record) => record.estimatedCostMinorUnits)
	);
	if (
		transcriptionUsage.processedAudioSeconds !== expectedProcessedAudioSeconds ||
		transcriptionUsage.costMinorUnits !== expectedTranscriptionCost ||
		campaignLogUsage.processedAudioSeconds !== 0 ||
		campaignLogUsage.costMinorUnits !== expectedCampaignLogCost
	) {
		throw new Error('US027 worker pipeline usage does not match provider-attempt metadata.');
	}
	const alreadySpentEur = nonNegativeNumberEnvironmentValue(
		input.env,
		'US027_PROVIDER_ALREADY_SPENT_EUR'
	);
	const cumulativeCapEur = positiveNumberEnvironmentValue(
		input.env,
		'US027_PROVIDER_CUMULATIVE_CAP_EUR'
	);
	const observedProviderCostEur =
		(transcriptionUsage.costMinorUnits + campaignLogUsage.costMinorUnits) / 100;
	if (alreadySpentEur + observedProviderCostEur > cumulativeCapEur) {
		throw new Error('US027 worker pipeline exceeded its cumulative provider authorization.');
	}

	const rawAudioPath = path.join(
		requiredEnvironmentValue(input.env, 'CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT'),
		input.seed.rawAudioStorageKey
	);
	const rawAudio = await stat(rawAudioPath);
	if (!rawAudio.isFile() || rawAudio.size !== input.seed.rawAudioBytes) {
		throw new Error('US027 retained audio is missing or changed after processing.');
	}
	const contentLoggingDisabled =
		input.env.US027_CONTENT_LOGGING_DISABLED === 'true' ||
		input.env.US020_CONTENT_LOGGING_DISABLED === 'true';
	if (!contentLoggingDisabled) {
		throw new Error('US027 content logging must remain disabled.');
	}

	return {
		authenticatedMemberCount: users.length,
		campaignMembershipCount: memberships.length,
		campaignSessionCount: campaignSessions.length,
		activationState: activations[0]?.state ?? 'missing',
		jobStatus: jobs[0]?.status ?? 'missing',
		queueState: queueJobs[0]?.state ?? 'missing',
		queueAttemptCount: queueAttempts.length,
		operationalRecordCount: operationalRecords.length,
		allowanceReservationCount: reservations.length,
		allowanceUsageCount: usage.length,
		reconciledSteps: expectedSteps,
		usageSteps: expectedSteps,
		transcriptionProcessedAudioSeconds: transcriptionUsage.processedAudioSeconds,
		transcriptionCostMinorUnits: transcriptionUsage.costMinorUnits,
		campaignLogCostMinorUnits: campaignLogUsage.costMinorUnits,
		observedProviderCostEur,
		alreadySpentEur,
		cumulativeCapEur,
		audioChunkCount: audioChunks.length,
		audioChunkAttemptCount: audioAttempts.length,
		audioCorrelationStatus: audioAttempts.every((record) => record.providerCorrelationId !== null)
			? 'reported'
			: 'provider_unavailable',
		campaignLogAttemptCount: campaignLogAttempts.length,
		campaignLogCorrelationPresent: campaignLogAttempts.every(
			(record) => record.providerCorrelationId !== null
		),
		summaryInputTokens: sum(campaignLogAttempts.map((record) => record.inputTokens)),
		summaryCachedInputTokens: sum(campaignLogAttempts.map((record) => record.cachedInputTokens)),
		summaryOutputTokens: sum(campaignLogAttempts.map((record) => record.outputTokens)),
		summaryTotalTokens: sum(campaignLogAttempts.map((record) => record.totalTokens)),
		draftTranscriptSegmentCount: transcriptSegments.length,
		draftCampaignLogSectionCount: campaignLogSections.length,
		rawAudioObjectBytes: rawAudio.size,
		workerIdleAfterCompletion: true,
		contentLoggingDisabled: true
	};
}

function safeIdentifier(value: string): string {
	const normalized = value.trim().replace(/[^A-Za-z0-9._-]/g, '-');
	if (normalized === '') {
		throw new Error('US027 fixture ID must contain a safe identifier character.');
	}
	return normalized;
}

function positiveIntegerDuration(value: number): number {
	if (!Number.isFinite(value) || value <= 0) {
		throw new Error('US027 fixture duration must be a positive finite number.');
	}
	return Math.ceil(value);
}

function requiredEnvironmentValue(env: RuntimeEnvironment, name: string): string {
	const value = env[name]?.trim();
	if (value === undefined || value === '') {
		throw new Error(`${name} is required for the US027 worker pipeline.`);
	}
	return value;
}

function nonNegativeIntegerEnvironmentValue(env: RuntimeEnvironment, name: string): number {
	const value = Number(requiredEnvironmentValue(env, name));
	if (!Number.isSafeInteger(value) || value < 0) {
		throw new Error(`${name} must be a non-negative integer.`);
	}
	return value;
}

function positiveIntegerEnvironmentValue(env: RuntimeEnvironment, name: string): number {
	const value = Number(requiredEnvironmentValue(env, name));
	if (!Number.isSafeInteger(value) || value <= 0) {
		throw new Error(`${name} must be a positive integer.`);
	}
	return value;
}

function nonNegativeNumberEnvironmentValue(env: RuntimeEnvironment, name: string): number {
	const value = Number(requiredEnvironmentValue(env, name));
	if (!Number.isFinite(value) || value < 0) {
		throw new Error(`${name} must be a non-negative finite number.`);
	}
	return value;
}

function positiveNumberEnvironmentValue(env: RuntimeEnvironment, name: string): number {
	const value = Number(requiredEnvironmentValue(env, name));
	if (!Number.isFinite(value) || value <= 0) {
		throw new Error(`${name} must be a positive finite number.`);
	}
	return value;
}

function assertCount(records: readonly unknown[], expected: number, label: string): void {
	if (records.length !== expected) {
		throw new Error(`US027 worker pipeline expected ${expected} ${label} record(s).`);
	}
}

function sum(values: readonly (number | null)[]): number {
	return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}
