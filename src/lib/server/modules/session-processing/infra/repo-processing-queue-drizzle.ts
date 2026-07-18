import { and, asc, eq, lte, or } from 'drizzle-orm';

import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId,
	transcriptDraftReferenceId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	ProcessingRawAudioReference,
	TranscriptProcessingReference,
	VocabularyContext
} from '$lib/modules/session-processing/core/domain/entities';
import type {
	EnqueueProcessingJobRequest,
	ProcessingQueueClaim,
	ProcessingQueueClaimRequest,
	ProcessingQueueFailure,
	ProcessingQueueRepository,
	ProcessingQueueRetry,
	RequeueFailedProcessingJobRequest
} from '$lib/modules/session-processing/core/spi';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import { sessionProcessingQueueAttempts, sessionProcessingQueueJobs } from './schema';
import type { SessionProcessingQueueJobRecord } from './schema';

export interface DrizzleProcessingQueueRepositoryOptions {
	createAttemptId?: () => string;
	now?: () => string;
}

export class DrizzleProcessingQueueRepository implements ProcessingQueueRepository {
	private readonly createAttemptId: () => string;
	private readonly now: () => string;

	constructor(
		private readonly db: Us001DrizzleDatabase,
		options: DrizzleProcessingQueueRepositoryOptions = {}
	) {
		this.createAttemptId = options.createAttemptId ?? (() => crypto.randomUUID());
		this.now = options.now ?? (() => new Date().toISOString());
	}

	async enqueueProcessingJob(job: EnqueueProcessingJobRequest): Promise<void> {
		await this.db
			.insert(sessionProcessingQueueJobs)
			.values({
				jobId: String(job.jobId),
				campaignId: String(job.campaignId),
				sessionId: String(job.sessionId),
				state: 'queued',
				rawAudioJson: JSON.stringify(job.rawAudio),
				vocabularyContextJson: JSON.stringify(job.vocabularyContext),
				transcriptJson: null,
				attemptCount: 0,
				maxAttempts: job.maxAttempts,
				availableAt: job.queuedAt,
				leaseOwner: null,
				leaseExpiresAt: null,
				lastFailureClass: null,
				lastFailureReason: null,
				createdAt: job.queuedAt,
				updatedAt: job.queuedAt,
				completedAt: null
			})
			.onConflictDoNothing({
				target: sessionProcessingQueueJobs.jobId
			});
	}

	async requeueFailedProcessingJob(job: RequeueFailedProcessingJobRequest): Promise<boolean> {
		return this.db.transaction(async (tx) => {
			const [existing] = await tx
				.select()
				.from(sessionProcessingQueueJobs)
				.where(eq(sessionProcessingQueueJobs.jobId, String(job.jobId)))
				.limit(1);

			if (existing === undefined || existing.state !== 'failed') {
				return false;
			}

			const [requeued] = await tx
				.update(sessionProcessingQueueJobs)
				.set({
					state: 'queued',
					rawAudioJson:
						job.rawAudio === undefined ? existing.rawAudioJson : JSON.stringify(job.rawAudio),
					vocabularyContextJson: JSON.stringify(job.vocabularyContext),
					transcriptJson: job.transcript === undefined ? null : JSON.stringify(job.transcript),
					attemptCount: 0,
					maxAttempts: job.maxAttempts,
					availableAt: job.queuedAt,
					leaseOwner: null,
					leaseExpiresAt: null,
					lastFailureClass: null,
					lastFailureReason: null,
					updatedAt: job.queuedAt,
					completedAt: null
				})
				.where(
					and(
						eq(sessionProcessingQueueJobs.jobId, String(job.jobId)),
						eq(sessionProcessingQueueJobs.state, 'failed')
					)
				)
				.returning({ jobId: sessionProcessingQueueJobs.jobId });

			return requeued !== undefined;
		});
	}

	async claimNextProcessingJob(
		request: ProcessingQueueClaimRequest
	): Promise<ProcessingQueueClaim | null> {
		return this.db.transaction(async (tx) => {
			const [record] = await tx
				.select()
				.from(sessionProcessingQueueJobs)
				.where(
					or(
						and(
							eq(sessionProcessingQueueJobs.state, 'queued'),
							lte(sessionProcessingQueueJobs.availableAt, request.claimedAt)
						),
						and(
							eq(sessionProcessingQueueJobs.state, 'leased'),
							lte(sessionProcessingQueueJobs.leaseExpiresAt, request.claimedAt)
						)
					)
				)
				.orderBy(
					asc(sessionProcessingQueueJobs.availableAt),
					asc(sessionProcessingQueueJobs.createdAt),
					asc(sessionProcessingQueueJobs.jobId)
				)
				.limit(1);

			if (record === undefined) {
				return null;
			}

			const attemptNumber = record.attemptCount + 1;
			const attemptId = this.createAttemptId();

			const [claimedRecord] = await tx
				.update(sessionProcessingQueueJobs)
				.set({
					state: 'leased',
					attemptCount: attemptNumber,
					leaseOwner: request.workerId,
					leaseExpiresAt: request.leaseExpiresAt,
					updatedAt: request.claimedAt
				})
				.where(claimableJob(record.jobId, request))
				.returning();

			if (claimedRecord === undefined) {
				return null;
			}

			if (record.state === 'leased') {
				await tx
					.update(sessionProcessingQueueAttempts)
					.set({
						outcome: 'lease_expired',
						finishedAt: request.claimedAt
					})
					.where(
						and(
							eq(sessionProcessingQueueAttempts.jobId, record.jobId),
							eq(sessionProcessingQueueAttempts.outcome, 'claimed')
						)
					);
			}

			await tx.insert(sessionProcessingQueueAttempts).values({
				attemptId,
				jobId: record.jobId,
				attemptNumber,
				workerId: request.workerId,
				claimedAt: request.claimedAt,
				leaseExpiresAt: request.leaseExpiresAt,
				finishedAt: null,
				outcome: 'claimed',
				failureClass: null,
				failureReason: null,
				createdAt: this.now()
			});

			return recordToClaim(claimedRecord, {
				attemptId,
				attemptNumber,
				workerId: request.workerId,
				claimedAt: request.claimedAt,
				leaseExpiresAt: request.leaseExpiresAt
			});
		});
	}

	async completeProcessingJob(claim: ProcessingQueueClaim): Promise<void> {
		const completedAt = this.now();
		await this.db.transaction(async (tx) => {
			await tx
				.update(sessionProcessingQueueJobs)
				.set({
					state: 'completed',
					leaseOwner: null,
					leaseExpiresAt: null,
					updatedAt: completedAt,
					completedAt
				})
				.where(matchingActiveClaimJob(claim));

			await tx
				.update(sessionProcessingQueueAttempts)
				.set({
					outcome: 'completed',
					finishedAt: completedAt,
					failureClass: null,
					failureReason: null
				})
				.where(matchingActiveClaimAttempt(claim));
		});
	}

	async recordProcessingJobTranscript(
		claim: ProcessingQueueClaim,
		transcript: TranscriptProcessingReference
	): Promise<void> {
		await this.db
			.update(sessionProcessingQueueJobs)
			.set({
				transcriptJson: JSON.stringify(transcript),
				updatedAt: this.now()
			})
			.where(matchingActiveClaimJob(claim));
	}

	async recordProcessingJobCampaignLogGenerated(claim: ProcessingQueueClaim): Promise<void> {
		const generatedAt = this.now();
		await this.db
			.update(sessionProcessingQueueJobs)
			.set({ campaignLogGeneratedAt: generatedAt, updatedAt: generatedAt })
			.where(matchingActiveClaimJob(claim));
	}

	async scheduleProcessingJobRetry(
		claim: ProcessingQueueClaim,
		input: ProcessingQueueRetry
	): Promise<void> {
		await this.db.transaction(async (tx) => {
			await tx
				.update(sessionProcessingQueueJobs)
				.set({
					state: 'queued',
					availableAt: input.availableAt,
					leaseOwner: null,
					leaseExpiresAt: null,
					transcriptJson: input.transcript === undefined ? null : JSON.stringify(input.transcript),
					lastFailureClass: input.failureClass,
					lastFailureReason: input.failureReason ?? null,
					updatedAt: input.availableAt
				})
				.where(matchingActiveClaimJob(claim));

			await tx
				.update(sessionProcessingQueueAttempts)
				.set({
					outcome: 'retry_scheduled',
					finishedAt: this.now(),
					failureClass: input.failureClass,
					failureReason: input.failureReason ?? null
				})
				.where(matchingActiveClaimAttempt(claim));
		});
	}

	async failProcessingJob(
		claim: ProcessingQueueClaim,
		input: ProcessingQueueFailure
	): Promise<void> {
		const failedAt = this.now();
		await this.db.transaction(async (tx) => {
			await tx
				.update(sessionProcessingQueueJobs)
				.set({
					state: 'failed',
					leaseOwner: null,
					leaseExpiresAt: null,
					lastFailureClass: input.failureClass,
					lastFailureReason: input.failureReason ?? null,
					updatedAt: failedAt
				})
				.where(matchingActiveClaimJob(claim));

			await tx
				.update(sessionProcessingQueueAttempts)
				.set({
					outcome: 'failed',
					finishedAt: failedAt,
					failureClass: input.failureClass,
					failureReason: input.failureReason ?? null
				})
				.where(matchingActiveClaimAttempt(claim));
		});
	}

	async abandonProcessingJob(claim: ProcessingQueueClaim): Promise<void> {
		const abandonedAt = this.now();
		await this.db.transaction(async (tx) => {
			await tx
				.update(sessionProcessingQueueJobs)
				.set({
					state: 'abandoned',
					leaseOwner: null,
					leaseExpiresAt: null,
					updatedAt: abandonedAt
				})
				.where(matchingActiveClaimJob(claim));

			await tx
				.update(sessionProcessingQueueAttempts)
				.set({
					outcome: 'abandoned',
					finishedAt: abandonedAt
				})
				.where(matchingActiveClaimAttempt(claim));
		});
	}
}

function claimableJob(jobId: string, request: ProcessingQueueClaimRequest) {
	return and(
		eq(sessionProcessingQueueJobs.jobId, jobId),
		or(
			and(
				eq(sessionProcessingQueueJobs.state, 'queued'),
				lte(sessionProcessingQueueJobs.availableAt, request.claimedAt)
			),
			and(
				eq(sessionProcessingQueueJobs.state, 'leased'),
				lte(sessionProcessingQueueJobs.leaseExpiresAt, request.claimedAt)
			)
		)
	);
}

function matchingActiveClaimJob(claim: ProcessingQueueClaim) {
	return and(
		eq(sessionProcessingQueueJobs.jobId, String(claim.jobId)),
		eq(sessionProcessingQueueJobs.state, 'leased'),
		eq(sessionProcessingQueueJobs.leaseOwner, claim.workerId),
		eq(sessionProcessingQueueJobs.leaseExpiresAt, claim.leaseExpiresAt)
	);
}

function matchingActiveClaimAttempt(claim: ProcessingQueueClaim) {
	return and(
		eq(sessionProcessingQueueAttempts.attemptId, String(claim.attemptId)),
		eq(sessionProcessingQueueAttempts.outcome, 'claimed')
	);
}

function recordToClaim(
	record: SessionProcessingQueueJobRecord,
	claim: {
		attemptId: string;
		attemptNumber: number;
		workerId: string;
		claimedAt: string;
		leaseExpiresAt: string;
	}
): ProcessingQueueClaim {
	return {
		jobId: processingJobId(record.jobId),
		campaignId: campaignId(record.campaignId),
		sessionId: campaignSessionId(record.sessionId),
		rawAudio: parseRawAudio(record.rawAudioJson),
		vocabularyContext: parseVocabularyContext(record.vocabularyContextJson),
		transcript: parseTranscript(record.transcriptJson),
		queuedAt: record.createdAt,
		maxAttempts: record.maxAttempts,
		attemptId: processingAttemptId(claim.attemptId),
		attemptNumber: claim.attemptNumber,
		workerId: claim.workerId,
		claimedAt: claim.claimedAt,
		leaseExpiresAt: claim.leaseExpiresAt,
		campaignLogGenerated: record.campaignLogGeneratedAt !== null
	};
}

function parseRawAudio(value: string): ProcessingRawAudioReference {
	return JSON.parse(value) as ProcessingRawAudioReference;
}

function parseVocabularyContext(value: string): VocabularyContext {
	return JSON.parse(value) as VocabularyContext;
}

function parseTranscript(value: string | null): TranscriptProcessingReference | undefined {
	if (value === null) {
		return undefined;
	}

	const parsed = JSON.parse(value) as { transcriptReferenceId: string; language: string };
	return {
		transcriptReferenceId: transcriptDraftReferenceId(parsed.transcriptReferenceId),
		language: parsed.language
	};
}
