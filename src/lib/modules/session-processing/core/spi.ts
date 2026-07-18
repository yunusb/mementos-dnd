import type { RunCampaignLogGenerationStepCommand, RunTranscriptionStepCommand } from './commands';
import type { AudioChunkPlan, AudioChunkPlanChunk, AudioChunkUsage } from './chunking';
import type {
	DraftCampaignLogOutcome,
	DraftTranscriptOutcome,
	ProcessingJobReference,
	ProcessingJobStatus,
	ProcessingRawAudioReference,
	ProcessingStep,
	TranscriptProcessingReference,
	VocabularyContext
} from './domain/entities';
import type {
	CampaignId,
	CampaignSessionId,
	ProcessingAttemptId,
	ProcessingJobId
} from './domain/value-objects';

export type {
	ProcessingAllowanceLedgerPort,
	ProcessingAllowancePolicyRepositoryPort
} from './allowance.spi';

export type ProcessingAttemptKind = 'initial' | 'retry';

export interface TranscriptionProviderRequest extends RunTranscriptionStepCommand {
	attemptKind: ProcessingAttemptKind;
}

export interface CampaignLogGenerationProviderRequest extends RunCampaignLogGenerationStepCommand {
	attemptKind: ProcessingAttemptKind;
}

export interface TranscriptionProviderPort {
	startTranscription(request: TranscriptionProviderRequest): Promise<DraftTranscriptOutcome>;
}

export interface CampaignLogGenerationProviderPort {
	generateCampaignLog(
		request: CampaignLogGenerationProviderRequest
	): Promise<DraftCampaignLogOutcome>;
}

export interface CampaignLogGenerationUsage {
	inputTokens?: number;
	cachedInputTokens?: number;
	outputTokens?: number;
	totalTokens?: number;
	estimatedCostMinorUnits?: number;
	currency?: string;
}

export type CampaignLogGenerationAttemptStatus = 'completed' | 'failed';

export interface RecordCampaignLogGenerationAttemptRequest extends ProcessingJobReference {
	attemptId: ProcessingAttemptId;
	attemptNumber: number;
	status: CampaignLogGenerationAttemptStatus;
	providerName?: string;
	providerModel?: string;
	providerCorrelationId?: string;
	failureClass?: string;
	failureReason?: string;
	usage?: CampaignLogGenerationUsage;
	startedAt: string;
	finishedAt?: string;
}

export type PersistedCampaignLogGenerationAttempt = RecordCampaignLogGenerationAttemptRequest;

export interface CampaignLogGenerationAttemptRepository {
	recordCampaignLogGenerationAttempt(
		input: RecordCampaignLogGenerationAttemptRequest
	): Promise<void>;
	listCampaignLogGenerationAttempts(
		jobId: ProcessingJobId
	): Promise<readonly PersistedCampaignLogGenerationAttempt[]>;
}

export interface ProcessingStatusLookup {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ProcessingStatusRepository {
	getLatestProcessingStatus(lookup: ProcessingStatusLookup): Promise<ProcessingJobStatus | null>;
	saveProcessingStatus(status: ProcessingJobStatus): Promise<void>;
}

export interface EnqueueProcessingJobRequest extends ProcessingJobReference {
	rawAudio: ProcessingRawAudioReference;
	vocabularyContext: VocabularyContext;
	queuedAt: string;
	maxAttempts: number;
}

export interface RequeueFailedProcessingJobRequest extends ProcessingJobReference {
	rawAudio?: ProcessingRawAudioReference;
	vocabularyContext: VocabularyContext;
	transcript?: TranscriptProcessingReference;
	queuedAt: string;
	maxAttempts: number;
}

export interface ProcessingQueueClaim extends EnqueueProcessingJobRequest {
	attemptId: ProcessingAttemptId;
	attemptNumber: number;
	workerId: string;
	claimedAt: string;
	leaseExpiresAt: string;
	transcript?: TranscriptProcessingReference;
	campaignLogGenerated: boolean;
}

export interface ProcessingQueueClaimRequest {
	workerId: string;
	claimedAt: string;
	leaseExpiresAt: string;
}

export interface ProcessingQueueFailure {
	failureClass: string;
	failureReason?: string;
	transcript?: TranscriptProcessingReference;
}

export interface ProcessingQueueRetry extends ProcessingQueueFailure {
	availableAt: string;
}

export interface ProcessingQueueRepository {
	enqueueProcessingJob(job: EnqueueProcessingJobRequest): Promise<void>;
	requeueFailedProcessingJob(job: RequeueFailedProcessingJobRequest): Promise<boolean>;
	claimNextProcessingJob(
		request: ProcessingQueueClaimRequest
	): Promise<ProcessingQueueClaim | null>;
	recordProcessingJobTranscript(
		claim: ProcessingQueueClaim,
		transcript: TranscriptProcessingReference
	): Promise<void>;
	recordProcessingJobCampaignLogGenerated(claim: ProcessingQueueClaim): Promise<void>;
	completeProcessingJob(claim: ProcessingQueueClaim): Promise<void>;
	scheduleProcessingJobRetry(
		claim: ProcessingQueueClaim,
		input: ProcessingQueueRetry
	): Promise<void>;
	failProcessingJob(claim: ProcessingQueueClaim, input: ProcessingQueueFailure): Promise<void>;
	abandonProcessingJob(claim: ProcessingQueueClaim): Promise<void>;
}

export type ProcessingAttemptAccountingPreparationResult =
	| { status: 'ready' }
	| { status: 'not_applicable' }
	| { status: 'user_allowance_unavailable' }
	| { status: 'deployment_ceiling_reached' }
	| { status: 'outcome_unknown' }
	| { status: 'accounting_conflict' };

export type ProcessingAttemptAccountingRecoveryResult =
	| { status: 'recovered' }
	| { status: 'not_applicable' }
	| { status: 'outcome_unknown' }
	| { status: 'accounting_conflict' };

export type ProcessingAttemptAccountingOutcome = 'succeeded' | 'failed' | 'known_non_execution';

export type ProcessingAttemptAccountingSettlementResult =
	| { status: 'reconciled'; idempotentReplay: boolean }
	| { status: 'released'; idempotentReplay: boolean }
	| { status: 'outcome_unknown'; idempotentReplay: boolean };

export interface ProcessingAttemptAccountingPort {
	abandonProcessingAttempts(input: { claim: ProcessingQueueClaim }): Promise<void>;
	recoverProcessingAttempts(input: {
		claim: ProcessingQueueClaim;
		step: ProcessingStep;
	}): Promise<ProcessingAttemptAccountingRecoveryResult>;
	prepareProcessingAttempt(input: {
		claim: ProcessingQueueClaim;
		step: ProcessingStep;
	}): Promise<ProcessingAttemptAccountingPreparationResult>;
	settleProcessingAttempt(input: {
		claim: ProcessingQueueClaim;
		step: ProcessingStep;
		outcome: ProcessingAttemptAccountingOutcome;
		failureClass?: string;
	}): Promise<ProcessingAttemptAccountingSettlementResult>;
}

export type AudioChunkPersistenceStatus =
	| 'planned'
	| 'processing'
	| 'completed'
	| 'failed'
	| 'abandoned';

export interface SaveAudioChunkPlanRequest {
	plan: AudioChunkPlan;
	createdAt: string;
	artifactStorageKeys?: Readonly<Record<string, string>>;
}

export interface RecordAudioChunkAttemptRequest {
	jobId: ProcessingJobId;
	chunkId: string;
	attemptId: string;
	attemptNumber: number;
	status: Exclude<AudioChunkPersistenceStatus, 'planned'>;
	providerName?: string;
	providerModel?: string;
	providerCorrelationId?: string;
	failureClass?: string;
	failureReason?: string;
	usage?: AudioChunkUsage;
	startedAt: string;
	finishedAt?: string;
}

export interface PersistedAudioChunk extends AudioChunkPlanChunk {
	status: AudioChunkPersistenceStatus;
	attemptCount: number;
	artifactStorageKey?: string;
	providerName?: string;
	providerModel?: string;
	providerCorrelationId?: string;
	failureClass?: string;
	failureReason?: string;
	usage?: AudioChunkUsage;
	createdAt: string;
	updatedAt: string;
}

export interface PersistedAudioChunkAttempt {
	attemptId: string;
	jobId: ProcessingJobId;
	chunkId: string;
	attemptNumber: number;
	status: Exclude<AudioChunkPersistenceStatus, 'planned'>;
	providerName?: string;
	providerModel?: string;
	providerCorrelationId?: string;
	failureClass?: string;
	failureReason?: string;
	usage?: AudioChunkUsage;
	startedAt: string;
	finishedAt?: string;
}

export interface AudioChunkRepository {
	saveAudioChunkPlan(input: SaveAudioChunkPlanRequest): Promise<void>;
	recordAudioChunkAttempt(input: RecordAudioChunkAttemptRequest): Promise<void>;
	listAudioChunks(jobId: ProcessingJobId): Promise<readonly PersistedAudioChunk[]>;
	listAudioChunkAttempts(jobId: ProcessingJobId): Promise<readonly PersistedAudioChunkAttempt[]>;
}

export interface ClockPort {
	now(): string;
}

export interface SessionProcessingSpi {
	transcription?: TranscriptionProviderPort;
	campaignLogGeneration?: CampaignLogGenerationProviderPort;
	statuses?: ProcessingStatusRepository;
	clock?: ClockPort;
}
