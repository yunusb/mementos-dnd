import path from 'node:path';

import { createSessionProcessingServiceApi } from '$lib/modules/session-processing/core/service';
import {
	createProcessingAllowanceServiceApi,
	type ProcessingAllowancePolicy
} from '$lib/modules/session-processing/core/api';
import type {
	ProcessingJobReference,
	ProcessingStep
} from '$lib/modules/session-processing/core/domain/entities';
import type { ProcessingStatusChangeResult } from '$lib/modules/session-processing/core/results';
import type {
	ClockPort,
	AudioChunkRepository,
	CampaignLogGenerationAttemptRepository,
	ProcessingStatusRepository
} from '$lib/modules/session-processing/core/spi';
import type { RuntimeEnvironment, RuntimeTargetConfig } from '$lib/server/runtime-target-config';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import type {
	DraftCampaignLogMaterialWriter,
	DraftTranscriptMaterialWriter
} from '$lib/modules/campaign-record/core/spi';

import {
	FakeLocalCampaignLogGenerationProviderAdapter,
	FakeLocalLateOutcomeControls,
	FakeLocalSessionProcessingRetryPort,
	FakeLocalSessionProcessingStartPort,
	FakeLocalTranscriptionProviderAdapter,
	type FakeLocalCampaignLogGenerationProviderOptions,
	type FakeLocalLateCampaignLogOutcomeRequest,
	type FakeLocalLateTranscriptionOutcomeRequest,
	type FakeLocalProcessingFailure,
	type FakeLocalSessionProcessingDiagnosticRecord,
	type FakeLocalTranscriptionProviderOptions
} from './infra/fake-local-processing';
import { FakeProcessingStatusRepository } from './infra/fake-processing-status-repository';
import { FfmpegAudioChunker } from './infra/ffmpeg-audio-chunker';
import { DrizzleProcessingAllowanceRepository } from './infra/repo-allowance-drizzle';
import {
	MistralVoxtralTranscriptionAdapter,
	type MistralVoxtralFetch
} from './infra/mistral-voxtral-transcription';
import {
	MistralSmallCampaignLogGenerationAdapter,
	type MistralSmallCampaignLogFetch,
	type MistralSmallTranscriptReader
} from './infra/mistral-small-campaign-log-generation';

export interface FakeLocalSessionProcessingRuntimeOptions {
	statuses?: ProcessingStatusRepository;
	clock?: ClockPort;
	draftTranscripts?: DraftTranscriptMaterialWriter;
	draftCampaignLogs?: DraftCampaignLogMaterialWriter;
	transcription?: FakeLocalTranscriptionProviderOptions;
	campaignLog?: FakeLocalCampaignLogGenerationProviderOptions;
	initialFailureStep?: ProcessingStep;
	retryFailures?: Partial<Record<ProcessingStep, FakeLocalProcessingFailure>>;
}

export interface SessionProcessingTranscriptionProviderRuntimeOptions {
	config: RuntimeTargetConfig;
	env?: RuntimeEnvironment;
	audioChunkRepository?: AudioChunkRepository;
	diagnosticRecords?: FakeLocalSessionProcessingDiagnosticRecord[];
	fakeTranscription?: FakeLocalTranscriptionProviderOptions;
	ffmpegPath?: string;
	fetch?: MistralVoxtralFetch;
	now?: () => string;
	createTranscriptReferenceId?: (
		request: Parameters<MistralVoxtralTranscriptionAdapter['startTranscription']>[0]
	) => string;
	privateStorageRoot?: string;
	chunkWorkspaceDirectory?: string;
	chunkOutputExtension?: string;
}

export interface SessionProcessingCampaignLogProviderRuntimeOptions {
	config: RuntimeTargetConfig;
	env?: RuntimeEnvironment;
	diagnosticRecords?: FakeLocalSessionProcessingDiagnosticRecord[];
	fakeCampaignLog?: FakeLocalCampaignLogGenerationProviderOptions;
	transcriptReader?: MistralSmallTranscriptReader;
	campaignLogAttemptRepository?: CampaignLogGenerationAttemptRepository;
	fetch?: MistralSmallCampaignLogFetch;
	now?: () => string;
	createCampaignLogReferenceId?: (
		request: Parameters<MistralSmallCampaignLogGenerationAdapter['generateCampaignLog']>[0]
	) => string;
}

export interface FakeLocalSessionProcessingRuntime {
	startPort: FakeLocalSessionProcessingStartPort;
	retryPort: FakeLocalSessionProcessingRetryPort;
	service: ReturnType<typeof createSessionProcessingServiceApi>;
	statuses: ProcessingStatusRepository;
	transcription: FakeLocalTranscriptionProviderAdapter;
	campaignLogGeneration: FakeLocalCampaignLogGenerationProviderAdapter;
	diagnosticRecords: FakeLocalSessionProcessingDiagnosticRecord[];
	markCampaignLogGenerationStarted(
		reference: ProcessingJobReference
	): Promise<ProcessingStatusChangeResult>;
	markCampaignLogGenerationSucceeded(
		reference: ProcessingJobReference
	): Promise<ProcessingStatusChangeResult>;
	recordTranscriptionFailure(
		reference: ProcessingJobReference,
		failure?: FakeLocalProcessingFailure
	): Promise<ProcessingStatusChangeResult>;
	recordCampaignLogGenerationFailure(
		reference: ProcessingJobReference,
		failure?: FakeLocalProcessingFailure
	): Promise<ProcessingStatusChangeResult>;
	deliverLateTranscriptionOutcome(request: FakeLocalLateTranscriptionOutcomeRequest): Promise<void>;
	deliverLateCampaignLogOutcome(request: FakeLocalLateCampaignLogOutcomeRequest): Promise<void>;
}

export interface DrizzleProcessingAllowanceRuntimeOptions {
	db: Us001DrizzleDatabase;
	clock: ClockPort;
	policy: ProcessingAllowancePolicy;
}

export function createDrizzleProcessingAllowanceRuntime(
	options: DrizzleProcessingAllowanceRuntimeOptions
) {
	const ledger = new DrizzleProcessingAllowanceRepository(options.db);
	return {
		ledger,
		service: createProcessingAllowanceServiceApi({
			ledger,
			activationReader: ledger,
			retainedAudioLifecycle: ledger,
			clock: options.clock,
			policy: options.policy
		})
	};
}

export function createFakeLocalSessionProcessingRuntime(
	options: FakeLocalSessionProcessingRuntimeOptions = {}
): FakeLocalSessionProcessingRuntime {
	const diagnosticRecords: FakeLocalSessionProcessingDiagnosticRecord[] = [];
	const transcription = new FakeLocalTranscriptionProviderAdapter(
		diagnosticRecords,
		options.transcription
	);
	const campaignLogGeneration = new FakeLocalCampaignLogGenerationProviderAdapter(
		diagnosticRecords,
		options.campaignLog
	);
	const statuses = options.statuses ?? new FakeProcessingStatusRepository();
	const service = createSessionProcessingServiceApi({
		transcription,
		campaignLogGeneration,
		statuses,
		clock: options.clock
	});
	const transcriptReferences = new Map<
		string,
		{ transcriptReferenceId: string; language: string }
	>();
	const controls = {
		initialFailureStep: options.initialFailureStep,
		retryFailures: options.retryFailures
	};
	const startPort = new FakeLocalSessionProcessingStartPort(
		service,
		options.draftTranscripts,
		options.draftCampaignLogs,
		transcriptReferences,
		controls
	);
	const retryPort = new FakeLocalSessionProcessingRetryPort(
		service,
		transcriptReferences,
		options.draftTranscripts,
		options.draftCampaignLogs,
		controls
	);
	const lateOutcomes = new FakeLocalLateOutcomeControls(
		service,
		options.draftTranscripts,
		options.draftCampaignLogs,
		transcriptReferences,
		diagnosticRecords
	);

	return {
		startPort,
		retryPort,
		service,
		statuses,
		transcription,
		campaignLogGeneration,
		diagnosticRecords,
		markCampaignLogGenerationStarted: (reference) =>
			service.markCampaignLogGenerationStarted(reference),
		markCampaignLogGenerationSucceeded: (reference) =>
			service.markCampaignLogGenerationSucceeded(reference),
		recordTranscriptionFailure: (reference, failure) =>
			recordFakeLocalFailure(service, reference, 'transcription', failure),
		recordCampaignLogGenerationFailure: (reference, failure) =>
			recordFakeLocalFailure(service, reference, 'campaign_log_generation', failure),
		deliverLateTranscriptionOutcome: (request) =>
			lateOutcomes.deliverLateTranscriptionOutcome(request),
		deliverLateCampaignLogOutcome: (request) => lateOutcomes.deliverLateCampaignLogOutcome(request)
	};
}

export function createSessionProcessingTranscriptionProviderForRuntimeTarget(
	options: SessionProcessingTranscriptionProviderRuntimeOptions
) {
	if (options.config.transcription.provider !== 'mistral_voxtral') {
		const env = options.env ?? process.env;
		return new FakeLocalTranscriptionProviderAdapter(options.diagnosticRecords ?? [], {
			...options.fakeTranscription,
			attemptRepository: options.audioChunkRepository,
			estimatedCostMinorUnits: readNonNegativeInteger(
				env,
				'SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS',
				0
			),
			currency: readRuntimeValue(env, 'SESSION_PROCESSING_ALLOWANCE_CURRENCY') ?? 'EUR',
			now: options.now
		});
	}

	const env = options.env ?? process.env;
	const apiKey = requiredRuntimeValue(env, 'MISTRAL_API_KEY');
	const privateStorageRoot =
		options.privateStorageRoot ?? requiredRuntimeValue(env, 'CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT');
	const chunkWorkspaceDirectory =
		options.chunkWorkspaceDirectory ??
		readRuntimeValue(env, 'SESSION_PROCESSING_CHUNK_WORKSPACE_DIRECTORY') ??
		path.join(privateStorageRoot, '.session-processing-chunks');
	const resolvedChunkWorkspaceDirectory = resolvePrivateLocalStoragePath(
		privateStorageRoot,
		chunkWorkspaceDirectory
	);
	const audioChunkRepository = options.audioChunkRepository;
	if (audioChunkRepository === undefined) {
		throw new Error('Audio chunk repository is required for local real-provider transcription.');
	}

	return new MistralVoxtralTranscriptionAdapter({
		apiKey,
		model: options.config.transcription.model,
		audioMinuteCap: options.config.transcription.audioMinuteCap,
		pricePerAudioMinuteEur: options.config.transcription.pricePerAudioMinuteEur,
		spendCapEur: options.config.transcription.spendCapEur,
		audioChunkRepository,
		resolveLocalAudioPath: (rawAudio) =>
			resolvePrivateLocalStoragePath(privateStorageRoot, rawAudio.storageKey),
		providerCapability: options.config.transcription.providerCapability,
		chunkPolicyConfiguration: options.config.transcription.chunkPolicy,
		chunker: new FfmpegAudioChunker({
			ffmpegPath: options.ffmpegPath,
			audioFilter: readRuntimeValue(env, 'SESSION_PROCESSING_CHUNK_AUDIO_FILTER')
		}),
		chunkWorkspaceDirectory: () => resolvedChunkWorkspaceDirectory,
		chunkOutputExtension:
			options.chunkOutputExtension ??
			readRuntimeValue(env, 'SESSION_PROCESSING_CHUNK_OUTPUT_EXTENSION') ??
			'm4a',
		fetch: options.fetch,
		now: options.now,
		createTranscriptReferenceId: options.createTranscriptReferenceId
	});
}

export function createSessionProcessingCampaignLogProviderForRuntimeTarget(
	options: SessionProcessingCampaignLogProviderRuntimeOptions
) {
	if (options.config.summary.provider !== 'mistral') {
		const env = options.env ?? process.env;
		return new FakeLocalCampaignLogGenerationProviderAdapter(options.diagnosticRecords ?? [], {
			...options.fakeCampaignLog,
			attemptRepository: options.campaignLogAttemptRepository,
			estimatedCostMinorUnits: readNonNegativeInteger(
				env,
				'SESSION_PROCESSING_CAMPAIGN_LOG_RESERVATION_COST_MINOR_UNITS',
				0
			),
			currency: readRuntimeValue(env, 'SESSION_PROCESSING_ALLOWANCE_CURRENCY') ?? 'EUR',
			now: options.now
		});
	}

	const env = options.env ?? process.env;
	const apiKey = requiredRuntimeValue(
		env,
		'MISTRAL_API_KEY',
		'local real-provider campaign-log generation'
	);
	const transcriptReader = options.transcriptReader;
	if (transcriptReader === undefined) {
		throw new Error(
			'Transcript reader is required for local real-provider campaign-log generation.'
		);
	}
	const attemptRepository = options.campaignLogAttemptRepository;
	if (attemptRepository === undefined) {
		throw new Error(
			'Campaign log generation attempt repository is required for local real-provider campaign-log generation.'
		);
	}

	return new MistralSmallCampaignLogGenerationAdapter({
		apiKey,
		model: options.config.summary.model,
		outputTokenCap: options.config.summary.outputTokenCap,
		inputPricePerMillionTokensEur: options.config.summary.inputPricePerMillionTokensEur,
		cachedInputPriceMultiplier: options.config.summary.cachedInputPriceMultiplier,
		outputPricePerMillionTokensEur: options.config.summary.outputPricePerMillionTokensEur,
		spendCapEur: options.config.summary.spendCapEur,
		transcriptReader,
		attemptRepository,
		fetch: options.fetch,
		now: options.now,
		createCampaignLogReferenceId: options.createCampaignLogReferenceId,
		requestDelayMs: readNonNegativeInteger(env, 'MISTRAL_SUMMARY_REQUEST_DELAY_MS', 60_000),
		repairDelayMs: readNonNegativeInteger(env, 'MISTRAL_SUMMARY_REPAIR_DELAY_MS', 30_000)
	});
}

export function resolvePrivateLocalStoragePath(rootDirectory: string, storageKey: string): string {
	const root = path.resolve(rootDirectory);
	const resolved = path.resolve(root, storageKey);
	const relative = path.relative(root, resolved);
	if (relative.startsWith('..') || path.isAbsolute(relative)) {
		throw new Error('Invalid private local storage key');
	}

	return resolved;
}

function recordFakeLocalFailure(
	service: ReturnType<typeof createSessionProcessingServiceApi>,
	reference: ProcessingJobReference,
	failedStep: ProcessingStep,
	failure: FakeLocalProcessingFailure = {}
): Promise<ProcessingStatusChangeResult> {
	return service.recordProcessingStepFailure({
		...reference,
		failedStep,
		failureClass: failure.failureClass,
		failureReason: failure.failureReason
	});
}

function requiredRuntimeValue(
	env: RuntimeEnvironment,
	variable: string,
	context = 'local real-provider transcription'
): string {
	const value = readRuntimeValue(env, variable);
	if (value === undefined) {
		throw new Error(`${variable} is required for ${context}.`);
	}

	return value;
}

function readRuntimeValue(env: RuntimeEnvironment, variable: string): string | undefined {
	const value = env[variable]?.trim();
	return value === undefined || value === '' ? undefined : value;
}

function readNonNegativeInteger(
	env: RuntimeEnvironment,
	variable: string,
	fallback: number
): number {
	const raw = readRuntimeValue(env, variable);
	if (raw === undefined) {
		return fallback;
	}

	const value = Number(raw);
	if (!Number.isSafeInteger(value) || value < 0) {
		throw new Error(`${variable} must be a non-negative integer.`);
	}

	return value;
}

export type {
	FakeLocalCampaignLogGenerationProviderOptions,
	FakeLocalLateCampaignLogOutcomeRequest,
	FakeLocalLateTranscriptionOutcomeRequest,
	FakeLocalSessionProcessingDiagnosticRecord,
	FakeLocalSessionProcessingDiagnosticStep,
	FakeLocalProcessingFailure,
	FakeLocalTranscriptionProviderOptions
} from './infra/fake-local-processing';
