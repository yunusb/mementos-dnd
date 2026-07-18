import type { MembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/api';
import { createMembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/service';
import type { CampaignRecordApplicationApi } from '$lib/modules/campaign-record/core/api';
import { createCampaignRecordServiceApi } from '$lib/modules/campaign-record/core/service';
import {
	campaignLogDraftRevisionId,
	campaignId,
	campaignVocabularyHintId,
	campaignSessionId,
	publishedSessionRecordId,
	sessionAudioUploadAttemptId,
	type CampaignId,
	type CampaignLogDraftRevisionId,
	type CampaignVocabularyHintId,
	type CampaignSessionId,
	type PublishedSessionRecordId,
	type SessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import type {
	CompletedUploadPart,
	CampaignVocabularyHintRepository,
	CampaignRecordObservabilityPort,
	CampaignRecordUploadObservabilityPort,
	ClockPort,
	MediaValidationPort,
	MultipartObjectStoragePort,
	SessionProcessingStatusReader,
	SessionProcessingActivationReader,
	SessionAudioUploadRepository,
	SessionProcessingStartRequest,
	SessionProcessingStartPort,
	RetainedRawAudioReader,
	DraftTranscriptProcessingReferenceReader,
	DraftTranscriptSearchReader,
	DraftTranscriptCorrectionRepository,
	DraftTranscriptSpeakerLabelMappingRepository,
	DraftCampaignLogRevisionRepository,
	SessionCorrectionDraftRepository,
	SessionCorrectedPublicationRepository,
	SessionProcessingRetryPort,
	SessionProcessingAbandonmentPort,
	ProcessingAvailabilityPort,
	UploadRequestThrottlePort
} from '$lib/modules/campaign-record/core/spi';
import type { RuntimeEnvironment } from '$lib/server/runtime-target-config';
import { createFakeUs001MembershipAndAccessServiceApi } from '$lib/server/modules/membership-and-access/wiring';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { createPostgresDrizzleConnection } from '$lib/server/db/postgres';
import {
	createDrizzleProcessingAllowanceRuntime,
	createFakeLocalSessionProcessingRuntime
} from '$lib/server/modules/session-processing/wiring';
import { createSessionProcessingServiceApi } from '$lib/modules/session-processing/core/service';
import {
	moneyMinorUnits,
	processedAudioSeconds,
	processingAllowancePolicy
} from '$lib/modules/session-processing/core/api';

import { FakeCampaignSessionMaterialRepository } from './infra/fake-session-material-repository';
import { FakeMediaValidationAdapter } from './infra/media-validation-fake';
import { MembershipAndAccessCampaignRecordAccessPort } from './infra/membership-access-port';
import { FakeLocalMultipartObjectStorageAdapter } from './infra/object-storage-fake';
import { PrivateLocalMultipartObjectStorageAdapter } from './infra/object-storage-private-local';
import { FakeSessionAudioUploadRepository } from './infra/fake-session-audio-upload-repository';
import { FakeCampaignVocabularyHintRepository } from './infra/fake-vocabulary-hint-repository';
import { DrizzleCampaignSessionMaterialRepository } from './infra/repo-drizzle';
import { DrizzleSessionAudioUploadRepository } from './infra/repo-upload-drizzle';
import { DrizzleCampaignVocabularyHintRepository } from './infra/repo-vocabulary-hints-drizzle';
import { SessionProcessingServiceStatusReader } from './infra/session-processing-status-reader';
import { SessionProcessingServiceAbandonmentPort } from './infra/session-processing-abandonment-port';
import { DrizzleCampaignMembershipReader } from '$lib/server/modules/membership-and-access/infra/repo-drizzle';
import { DrizzleOperatorGrantRepository } from '$lib/server/modules/membership-and-access/infra/repo-operator-grants-drizzle';
import { DrizzleDraftTranscriptProcessingReferenceReader } from './infra/draft-transcript-processing-reference-reader-drizzle';
import { DrizzleProcessingQueueRepository } from '$lib/server/modules/session-processing/infra/repo-processing-queue-drizzle';
import { DrizzleProcessingStatusRepository } from '$lib/server/modules/session-processing/infra/repo-processing-status-drizzle';
import { SessionProcessingQueueRetryPort } from '$lib/server/modules/session-processing/infra/session-processing-queue-retry-port';
import { SessionProcessingQueueStartPort } from '$lib/server/modules/session-processing/infra/session-processing-queue-start-port';
import { MembershipAndAccessCampaignCreatorMembershipPort } from './infra/campaign-creator-membership-port';
import { SessionProcessingServiceAvailabilityPort } from './infra/session-processing-availability-port';
import { DrizzleUploadRequestThrottle } from './infra/upload-request-throttle-drizzle';

export interface FakeUs001CampaignRecordServiceOptions {
	membershipAndAccess?: MembershipAndAccessServiceApi;
	observability?: CampaignRecordObservabilityPort;
	processingStatuses?: SessionProcessingStatusReader;
	processingActivations?: SessionProcessingActivationReader;
	draftTranscriptSearch?: DraftTranscriptSearchReader;
	draftTranscriptCorrections?: DraftTranscriptCorrectionRepository;
	draftTranscriptSpeakerLabels?: DraftTranscriptSpeakerLabelMappingRepository;
	draftCampaignLogRevisions?: DraftCampaignLogRevisionRepository;
	sessionCorrectionDrafts?: SessionCorrectionDraftRepository;
	sessionCorrectedPublications?: SessionCorrectedPublicationRepository;
	nextCampaignLogDraftRevisionId?: () => CampaignLogDraftRevisionId;
	nextPublishedSessionRecordId?: () => PublishedSessionRecordId;
	nextCampaignId?: () => CampaignId;
	nextCampaignSessionId?: () => CampaignSessionId;
}

export interface FakeUs002CampaignRecordServiceOptions extends FakeUs001CampaignRecordServiceOptions {
	uploadObservability?: CampaignRecordUploadObservabilityPort;
	uploads?: SessionAudioUploadRepository;
	vocabularyHints?: CampaignVocabularyHintRepository;
	objectStorage?: MultipartObjectStoragePort;
	mediaValidation?: MediaValidationPort;
	sessionProcessing?: SessionProcessingStartPort;
	retainedRawAudio?: RetainedRawAudioReader;
	draftTranscriptProcessingReferences?: DraftTranscriptProcessingReferenceReader;
	sessionProcessingRetry?: SessionProcessingRetryPort;
	sessionProcessingAbandonment?: SessionProcessingAbandonmentPort;
	processingAvailability?: ProcessingAvailabilityPort;
	requestThrottle?: UploadRequestThrottlePort;
	clock?: ClockPort;
	nextUploadAttemptId?: () => SessionAudioUploadAttemptId;
	nextVocabularyHintId?: () => CampaignVocabularyHintId;
	nextCampaignLogDraftRevisionId?: () => CampaignLogDraftRevisionId;
	nextPublishedSessionRecordId?: () => PublishedSessionRecordId;
	nextCampaignId?: () => CampaignId;
	nextCampaignSessionId?: () => CampaignSessionId;
}

export interface DrizzleCampaignRecordServiceOptions {
	membershipAndAccess?: MembershipAndAccessServiceApi;
	observability?: CampaignRecordObservabilityPort;
	uploadObservability?: CampaignRecordUploadObservabilityPort;
	objectStorage?: MultipartObjectStoragePort;
	mediaValidation?: MediaValidationPort;
	sessionProcessing?: SessionProcessingStartPort;
	processingStatuses?: SessionProcessingStatusReader;
	processingActivations?: SessionProcessingActivationReader;
	retainedRawAudio?: RetainedRawAudioReader;
	draftTranscriptProcessingReferences?: DraftTranscriptProcessingReferenceReader;
	draftTranscriptSearch?: DraftTranscriptSearchReader;
	draftTranscriptCorrections?: DraftTranscriptCorrectionRepository;
	draftTranscriptSpeakerLabels?: DraftTranscriptSpeakerLabelMappingRepository;
	sessionCorrectionDrafts?: SessionCorrectionDraftRepository;
	sessionCorrectedPublications?: SessionCorrectedPublicationRepository;
	sessionProcessingRetry?: SessionProcessingRetryPort;
	sessionProcessingAbandonment?: SessionProcessingAbandonmentPort;
	processingAvailability?: ProcessingAvailabilityPort;
	requestThrottle?: UploadRequestThrottlePort;
	clock?: ClockPort;
	nextUploadAttemptId?: () => SessionAudioUploadAttemptId;
	nextVocabularyHintId?: () => CampaignVocabularyHintId;
	nextCampaignLogDraftRevisionId?: () => CampaignLogDraftRevisionId;
	nextPublishedSessionRecordId?: () => PublishedSessionRecordId;
	nextCampaignId?: () => CampaignId;
	nextCampaignSessionId?: () => CampaignSessionId;
	createUploadOperationalRecordId?: () => string;
}

export interface FakeUs002CampaignRecordRuntime {
	campaignRecord: CampaignRecordApplicationApi;
	localObjectStorage: FakeLocalMultipartObjectStorageAdapter;
	localPartUploader: LocalMultipartPartUploader;
}

export interface CampaignRecordUploadRuntime {
	campaignRecord: CampaignRecordApplicationApi;
	localPartUploader: LocalMultipartPartUploader;
}

export interface CampaignRecordUploadRuntimeOptions extends FakeUs002CampaignRecordServiceOptions {
	campaignRecord?: CampaignRecordApplicationApi;
	env?: RuntimeEnvironment;
}

interface LocalMultipartPartUploader {
	uploadPart(input: {
		uploadAttemptId: SessionAudioUploadAttemptId;
		partNumber: number;
		uploadToken: string;
		sizeBytes: number;
		value?: Uint8Array;
	}): Promise<CompletedUploadPart>;
}

let defaultCampaignRecordUploadRuntime: CampaignRecordUploadRuntime | null = null;

export function createFakeUs001CampaignRecordServiceApi(
	options: FakeUs001CampaignRecordServiceOptions = {}
): CampaignRecordApplicationApi {
	const membershipAndAccess =
		options.membershipAndAccess ?? createFakeUs001MembershipAndAccessServiceApi();
	const materials = FakeCampaignSessionMaterialRepository.withSeededSession({
		campaignId: 'campaign-m001',
		campaignTitle: 'The Ashen Coast',
		sessionId: 'session-001',
		title: 'The Broken Bridge',
		processingStatuses: options.processingStatuses
	});

	return createCampaignRecordServiceApi({
		access: new MembershipAndAccessCampaignRecordAccessPort(membershipAndAccess),
		campaignStarts: materials,
		creatorMemberships: new MembershipAndAccessCampaignCreatorMembershipPort(membershipAndAccess),
		sessionMaterials: materials,
		publishedRecords: materials,
		draftTranscriptSearch: options.draftTranscriptSearch ?? materials,
		draftTranscriptCorrections: options.draftTranscriptCorrections ?? materials,
		draftTranscriptSpeakerLabels: options.draftTranscriptSpeakerLabels ?? materials,
		draftCampaignLogRevisions: options.draftCampaignLogRevisions ?? materials,
		sessionPublications: materials,
		sessionCorrectionDrafts: options.sessionCorrectionDrafts ?? materials,
		sessionCorrectedPublications: options.sessionCorrectedPublications ?? materials,
		sessionUnpublishedDraftDeletions: materials,
		processingStatuses: options.processingStatuses,
		processingActivations: options.processingActivations,
		observability: options.observability,
		ids: {
			nextCampaignId: options.nextCampaignId ?? createSequentialCampaignId(),
			nextCampaignSessionId: options.nextCampaignSessionId ?? createSequentialCampaignSessionId(),
			nextSessionAudioUploadAttemptId: createSequentialUploadId(),
			nextCampaignVocabularyHintId: createSequentialVocabularyHintId(),
			nextCampaignLogDraftRevisionId:
				options.nextCampaignLogDraftRevisionId ?? createSequentialDraftRevisionId(),
			nextPublishedSessionRecordId:
				options.nextPublishedSessionRecordId ?? createSequentialPublishedSessionRecordId()
		}
	});
}

class SeededActiveProcessingStatusReader implements SessionProcessingStatusReader {
	private readonly seededStatuses = new Map([
		[
			'campaign-m001:session-processing-delete',
			{
				jobId: 'processing-job-session-processing-delete',
				status: 'transcribing' as const,
				updatedAt: '2026-06-09T10:00:00.000Z'
			}
		],
		[
			'campaign-m001:session-processing-campaign-log-delete',
			{
				jobId: 'processing-job-session-processing-campaign-log-delete',
				status: 'generating_campaign_log' as const,
				updatedAt: '2026-06-09T10:05:00.000Z'
			}
		],
		[
			'campaign-m001:session-processing-locale',
			{
				jobId: 'processing-job-session-processing-locale',
				status: 'transcribing' as const,
				updatedAt: '2026-06-09T10:10:00.000Z'
			}
		],
		[
			'campaign-m001:session-retry-unavailable',
			{
				jobId: 'processing-job-session-retry-unavailable',
				status: 'failed' as const,
				failedStep: 'transcription' as const,
				updatedAt: '2026-06-09T10:12:00.000Z',
				failureClass: 'missing_retained_raw_audio',
				failureReason: 'Retained raw audio is no longer available.'
			}
		]
	]);

	constructor(private readonly delegate?: SessionProcessingStatusReader) {}

	async getLatestProcessingStatus(
		lookup: Parameters<SessionProcessingStatusReader['getLatestProcessingStatus']>[0]
	): ReturnType<SessionProcessingStatusReader['getLatestProcessingStatus']> {
		const delegated = (await this.delegate?.getLatestProcessingStatus(lookup)) ?? null;
		if (delegated !== null) {
			return delegated;
		}

		const seededStatus = this.seededStatuses.get(
			`${String(lookup.campaignId)}:${String(lookup.sessionId)}`
		);
		if (seededStatus !== undefined) {
			return {
				campaignId: lookup.campaignId,
				sessionId: lookup.sessionId,
				...seededStatus
			};
		}

		return null;
	}
}

export class FakeSessionProcessingStartPort implements SessionProcessingStartPort {
	readonly starts: SessionProcessingStartRequest[] = [];

	async startProcessing(request: SessionProcessingStartRequest) {
		this.starts.push(request);
		return { status: 'processing_started' as const, idempotentReplay: false };
	}
}

const fakeLocalProcessingAllowanceSeconds = 30 * 60 * 60;
const fakeLocalProcessingAvailability: ProcessingAvailabilityPort = {
	inspectProcessingAvailability: async ({ estimatedAudioSeconds }) => ({
		status:
			estimatedAudioSeconds !== null && estimatedAudioSeconds > fakeLocalProcessingAllowanceSeconds
				? 'user_allowance_unavailable'
				: 'available',
		remainingAudioSeconds: fakeLocalProcessingAllowanceSeconds,
		nextAudioRenewalAt: null
	})
};

export function createFakeUs002CampaignRecordServiceApi(
	options: FakeUs002CampaignRecordServiceOptions = {}
): CampaignRecordApplicationApi {
	const membershipAndAccess =
		options.membershipAndAccess ?? createFakeUs001MembershipAndAccessServiceApi();
	const seededMaterialProcessingStatuses =
		options.processingStatuses ?? new SeededActiveProcessingStatusReader();
	const materials = FakeCampaignSessionMaterialRepository.withSeededSessionAndUnpublishedDraft({
		campaignId: 'campaign-m001',
		campaignTitle: 'The Ashen Coast',
		sessionId: 'session-001',
		title: 'The Broken Bridge',
		emptySessions: [
			{
				sessionId: 'session-mvp-e2e',
				title: 'The Lantern Below'
			},
			{
				sessionId: 'session-retry-unavailable',
				title: 'The Lost Reliquary'
			}
		],
		unpublishedSessionId: 'session-unpublished',
		unpublishedTitle: 'Whispers at Blackwater',
		activeProcessingSessionId: 'session-processing-delete',
		activeProcessingTitle: 'The Gloamwood Crossing',
		activeProcessingSessions: [
			{
				sessionId: 'session-processing-campaign-log-delete',
				title: 'Bells Beneath Dunmire'
			},
			{
				sessionId: 'session-processing-locale',
				title: 'The Untranslated Vigil'
			}
		],
		processingStatuses: seededMaterialProcessingStatuses
	});
	const uploads = options.uploads ?? new FakeSessionAudioUploadRepository();
	const vocabularyHints = options.vocabularyHints ?? new FakeCampaignVocabularyHintRepository();
	const clock = options.clock ?? {
		now: () => new Date().toISOString()
	};
	const defaultSessionProcessing =
		options.sessionProcessing === undefined
			? createFakeLocalSessionProcessingRuntime({
					clock,
					draftTranscripts: materials,
					draftCampaignLogs: materials
				})
			: null;
	const defaultProcessingStatusReader =
		defaultSessionProcessing === null
			? undefined
			: new SessionProcessingServiceStatusReader(defaultSessionProcessing.service);
	const defaultSessionProcessingAbandonment =
		defaultSessionProcessing === null
			? undefined
			: new SessionProcessingServiceAbandonmentPort(
					defaultSessionProcessing.service,
					defaultSessionProcessing.diagnosticRecords
				);
	const processingStatuses =
		options.processingStatuses ??
		new SeededActiveProcessingStatusReader(defaultProcessingStatusReader);

	return createCampaignRecordServiceApi({
		access: new MembershipAndAccessCampaignRecordAccessPort(membershipAndAccess),
		campaignStarts: materials,
		creatorMemberships: new MembershipAndAccessCampaignCreatorMembershipPort(membershipAndAccess),
		sessionMaterials: materials,
		publishedRecords: materials,
		draftTranscriptSearch: options.draftTranscriptSearch ?? materials,
		draftTranscriptCorrections: options.draftTranscriptCorrections ?? materials,
		draftTranscriptSpeakerLabels: options.draftTranscriptSpeakerLabels ?? materials,
		draftCampaignLogRevisions: options.draftCampaignLogRevisions ?? materials,
		sessionPublications: materials,
		sessionCorrectionDrafts: options.sessionCorrectionDrafts ?? materials,
		sessionCorrectedPublications: options.sessionCorrectedPublications ?? materials,
		sessionUnpublishedDraftDeletions: materials,
		processingStatuses,
		processingActivations: options.processingActivations,
		observability: options.observability,
		uploadObservability: options.uploadObservability,
		uploads,
		retainedRawAudio:
			options.retainedRawAudio ??
			(uploads instanceof FakeSessionAudioUploadRepository ? uploads : undefined),
		draftTranscriptProcessingReferences:
			options.draftTranscriptProcessingReferences ?? defaultSessionProcessing?.retryPort,
		sessionProcessingRetry: options.sessionProcessingRetry ?? defaultSessionProcessing?.retryPort,
		sessionProcessingAbandonment:
			options.sessionProcessingAbandonment ?? defaultSessionProcessingAbandonment,
		processingAvailability: options.processingAvailability ?? fakeLocalProcessingAvailability,
		requestThrottle: options.requestThrottle,
		vocabularyHints,
		objectStorage:
			options.objectStorage ??
			new FakeLocalMultipartObjectStorageAdapter({
				now: clock.now
			}),
		mediaValidation: options.mediaValidation ?? new FakeMediaValidationAdapter(),
		sessionProcessing: options.sessionProcessing ?? defaultSessionProcessing?.startPort,
		clock,
		ids: {
			nextCampaignId: options.nextCampaignId ?? createSequentialCampaignId(),
			nextCampaignSessionId: options.nextCampaignSessionId ?? createSequentialCampaignSessionId(),
			nextSessionAudioUploadAttemptId: options.nextUploadAttemptId ?? createSequentialUploadId(),
			nextCampaignVocabularyHintId:
				options.nextVocabularyHintId ?? createSequentialVocabularyHintId(),
			nextCampaignLogDraftRevisionId:
				options.nextCampaignLogDraftRevisionId ?? createSequentialDraftRevisionId(),
			nextPublishedSessionRecordId:
				options.nextPublishedSessionRecordId ?? createSequentialPublishedSessionRecordId()
		}
	});
}

export function createDrizzleCampaignRecordServiceApi(
	db: Us001DrizzleDatabase,
	options: DrizzleCampaignRecordServiceOptions = {}
): CampaignRecordApplicationApi {
	const clock = options.clock ?? {
		now: () => new Date().toISOString()
	};
	const membershipRepository = new DrizzleCampaignMembershipReader(db);
	const operatorGrantRepository = new DrizzleOperatorGrantRepository(db);
	const membershipAndAccess =
		options.membershipAndAccess ??
		createMembershipAndAccessServiceApi({
			campaignMemberships: membershipRepository,
			campaignMembershipWrites: membershipRepository,
			operatorGrants: operatorGrantRepository,
			operatorGrantChanges: operatorGrantRepository,
			operatorGrantLedger: operatorGrantRepository
		});
	const materials = new DrizzleCampaignSessionMaterialRepository(db, {
		processingStatuses: options.processingStatuses
	});
	const uploads = new DrizzleSessionAudioUploadRepository(db, {
		createOperationalRecordId: options.createUploadOperationalRecordId,
		now: clock.now
	});

	return createCampaignRecordServiceApi({
		access: new MembershipAndAccessCampaignRecordAccessPort(membershipAndAccess),
		campaignStarts: materials,
		creatorMemberships: new MembershipAndAccessCampaignCreatorMembershipPort(membershipAndAccess),
		sessionMaterials: materials,
		publishedRecords: materials,
		draftTranscriptSearch: options.draftTranscriptSearch ?? materials,
		draftTranscriptCorrections: options.draftTranscriptCorrections ?? materials,
		draftTranscriptSpeakerLabels: options.draftTranscriptSpeakerLabels ?? materials,
		draftCampaignLogRevisions: materials,
		sessionPublications: materials,
		sessionCorrectionDrafts: options.sessionCorrectionDrafts ?? materials,
		sessionCorrectedPublications: options.sessionCorrectedPublications ?? materials,
		sessionUnpublishedDraftDeletions: materials,
		processingStatuses: options.processingStatuses,
		processingActivations: options.processingActivations,
		observability: options.observability,
		uploadObservability: options.uploadObservability,
		uploads,
		retainedRawAudio: options.retainedRawAudio ?? uploads,
		draftTranscriptProcessingReferences: options.draftTranscriptProcessingReferences,
		sessionProcessingRetry: options.sessionProcessingRetry,
		sessionProcessingAbandonment: options.sessionProcessingAbandonment,
		processingAvailability: options.processingAvailability,
		requestThrottle: options.requestThrottle,
		vocabularyHints: new DrizzleCampaignVocabularyHintRepository(db),
		objectStorage: options.objectStorage,
		mediaValidation: options.mediaValidation,
		sessionProcessing: options.sessionProcessing,
		clock,
		ids: {
			nextCampaignId: options.nextCampaignId ?? (() => campaignId(crypto.randomUUID())),
			nextCampaignSessionId:
				options.nextCampaignSessionId ?? (() => campaignSessionId(crypto.randomUUID())),
			nextSessionAudioUploadAttemptId:
				options.nextUploadAttemptId ?? (() => sessionAudioUploadAttemptId(crypto.randomUUID())),
			nextCampaignVocabularyHintId:
				options.nextVocabularyHintId ?? (() => campaignVocabularyHintId(crypto.randomUUID())),
			nextCampaignLogDraftRevisionId:
				options.nextCampaignLogDraftRevisionId ??
				(() => campaignLogDraftRevisionId(crypto.randomUUID())),
			nextPublishedSessionRecordId:
				options.nextPublishedSessionRecordId ??
				(() => publishedSessionRecordId(crypto.randomUUID()))
		}
	});
}

export function createFakeUs002CampaignRecordRuntime(
	options: FakeUs002CampaignRecordServiceOptions = {}
): FakeUs002CampaignRecordRuntime {
	const localObjectStorage =
		options.objectStorage instanceof FakeLocalMultipartObjectStorageAdapter
			? options.objectStorage
			: new FakeLocalMultipartObjectStorageAdapter({
					now: options.clock?.now
				});

	return {
		campaignRecord: createFakeUs002CampaignRecordServiceApi({
			...options,
			objectStorage: localObjectStorage
		}),
		localObjectStorage,
		localPartUploader: localObjectStorage
	};
}

export function createCampaignRecordUploadRuntime(
	options: CampaignRecordUploadRuntimeOptions = {}
): CampaignRecordUploadRuntime {
	const env = options.env ?? process.env;
	const objectStorage =
		options.objectStorage ?? createConfiguredUploadObjectStorage(env, options.clock?.now);
	const localPartUploader = requireLocalPartUploader(objectStorage);

	return {
		campaignRecord:
			options.campaignRecord ??
			createConfiguredCampaignRecordServiceApi({
				...options,
				env,
				objectStorage
			}),
		localPartUploader
	};
}

export function getCampaignRecordUploadRuntime(): CampaignRecordUploadRuntime {
	defaultCampaignRecordUploadRuntime ??= createCampaignRecordUploadRuntime();
	return defaultCampaignRecordUploadRuntime;
}

export function getCampaignRecordServiceApi(): CampaignRecordApplicationApi {
	return getCampaignRecordUploadRuntime().campaignRecord;
}

export function createCampaignRecordWiring() {
	return {
		campaignRecord: getCampaignRecordServiceApi()
	};
}

function createSequentialUploadId(): () => SessionAudioUploadAttemptId {
	let nextId = 1;

	return () => sessionAudioUploadAttemptId(`upload-attempt-${String(nextId++).padStart(3, '0')}`);
}

function createSequentialCampaignId(): () => CampaignId {
	let nextId = 1;

	return () => campaignId(`campaign-local-${String(nextId++).padStart(3, '0')}`);
}

function createSequentialCampaignSessionId(): () => CampaignSessionId {
	let nextId = 1;

	return () => campaignSessionId(`session-local-${String(nextId++).padStart(3, '0')}`);
}

function createConfiguredUploadObjectStorage(
	env: RuntimeEnvironment,
	now?: () => string
): MultipartObjectStoragePort {
	const adapter = readTrimmed(env, 'CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER') ?? 'fake_local';
	if (adapter === 'fake_local') {
		return new FakeLocalMultipartObjectStorageAdapter({ now });
	}
	if (adapter === 'private_local') {
		const rootDirectory = readTrimmed(env, 'CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT');
		if (rootDirectory === undefined) {
			throw new Error(
				'CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT is required when CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER=private_local.'
			);
		}
		return new PrivateLocalMultipartObjectStorageAdapter({ rootDirectory, now });
	}

	throw new Error(
		`CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER=${adapter} is not supported by the local upload runtime yet.`
	);
}

function createConfiguredCampaignRecordServiceApi(
	options: CampaignRecordUploadRuntimeOptions & {
		env: RuntimeEnvironment;
		objectStorage: MultipartObjectStoragePort;
	}
): CampaignRecordApplicationApi {
	const mediaValidation =
		options.mediaValidation ??
		new FakeMediaValidationAdapter({
			defaultDurationSeconds: readPositiveInteger(
				options.env,
				'CAMPAIGN_RECORD_FAKE_MEDIA_DURATION_SECONDS',
				7_200
			)
		});
	const queueAdapter = readTrimmed(options.env, 'SESSION_PROCESSING_QUEUE_ADAPTER') ?? 'fake_local';
	if (queueAdapter !== 'postgres') {
		return createFakeUs002CampaignRecordServiceApi({ ...options, mediaValidation });
	}

	const databaseUrl = readTrimmed(options.env, 'DATABASE_URL');
	if (databaseUrl === undefined) {
		throw new Error('DATABASE_URL is required when SESSION_PROCESSING_QUEUE_ADAPTER=postgres.');
	}

	const maxAttempts = readPositiveInteger(options.env, 'SESSION_PROCESSING_QUEUE_MAX_ATTEMPTS', 3);
	const allowancePolicy = processingAllowancePolicy({
		rollingWindowSeconds: readRequiredInteger(
			options.env,
			'SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS',
			1
		),
		userAudioLimitSeconds: processedAudioSeconds(
			readRequiredInteger(options.env, 'SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS', 0)
		),
		deploymentCostLimitMinorUnits: moneyMinorUnits(
			readRequiredInteger(options.env, 'SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS', 0)
		),
		currency: requiredRuntimeValue(options.env, 'SESSION_PROCESSING_ALLOWANCE_CURRENCY')
	});
	const transcriptionReservationCostMinorUnits = readRequiredInteger(
		options.env,
		'SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS',
		0
	);
	const uploadRequestThrottlePolicy = {
		maxRequests: readPositiveInteger(
			options.env,
			'CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_MAX_REQUESTS',
			6
		),
		windowSeconds: readPositiveInteger(
			options.env,
			'CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_WINDOW_SECONDS',
			60
		)
	};
	const connection = createPostgresDrizzleConnection(databaseUrl);
	const statuses = new DrizzleProcessingStatusRepository(connection.db, {
		now: options.clock?.now
	});
	const queue = new DrizzleProcessingQueueRepository(connection.db, {
		now: options.clock?.now
	});
	const sessionProcessing = createSessionProcessingServiceApi({
		statuses,
		clock: options.clock
	});
	const allowance = createDrizzleProcessingAllowanceRuntime({
		db: connection.db,
		clock: options.clock ?? { now: () => new Date().toISOString() },
		policy: allowancePolicy
	});
	const processingReader = new SessionProcessingServiceStatusReader(
		sessionProcessing,
		allowance.service
	);

	return createDrizzleCampaignRecordServiceApi(connection.db, {
		...options,
		objectStorage: options.objectStorage,
		mediaValidation,
		sessionProcessing: new SessionProcessingQueueStartPort({
			queue,
			sessionProcessing,
			clock: options.clock,
			maxAttempts,
			allowance: allowance.service,
			allowancePolicyRepository: allowance.ledger,
			allowancePolicy,
			transcriptionReservationCostMinorUnits
		}),
		sessionProcessingRetry:
			options.sessionProcessingRetry ??
			new SessionProcessingQueueRetryPort({
				queue,
				sessionProcessing,
				clock: options.clock,
				maxAttempts
			}),
		draftTranscriptProcessingReferences:
			options.draftTranscriptProcessingReferences ??
			new DrizzleDraftTranscriptProcessingReferenceReader(connection.db),
		processingStatuses: options.processingStatuses ?? processingReader,
		processingActivations: options.processingActivations ?? processingReader,
		sessionProcessingAbandonment:
			options.sessionProcessingAbandonment ??
			new SessionProcessingServiceAbandonmentPort(sessionProcessing, undefined, allowance.service),
		processingAvailability:
			options.processingAvailability ??
			new SessionProcessingServiceAvailabilityPort(allowance.service, allowancePolicy.currency),
		requestThrottle:
			options.requestThrottle ??
			new DrizzleUploadRequestThrottle(connection.db, uploadRequestThrottlePolicy)
	});
}

function requireLocalPartUploader(
	objectStorage: MultipartObjectStoragePort
): LocalMultipartPartUploader {
	if ('uploadPart' in objectStorage && typeof objectStorage.uploadPart === 'function') {
		return objectStorage as MultipartObjectStoragePort & LocalMultipartPartUploader;
	}

	throw new Error(
		'Configured object storage adapter does not support local multipart part upload.'
	);
}

function readTrimmed(env: RuntimeEnvironment, variable: string): string | undefined {
	const value = env[variable]?.trim();
	return value === '' ? undefined : value;
}

function readPositiveInteger(env: RuntimeEnvironment, variable: string, fallback: number): number {
	const raw = readTrimmed(env, variable);
	if (raw === undefined) {
		return fallback;
	}

	const value = Number(raw);
	if (!Number.isSafeInteger(value) || value <= 0) {
		throw new Error(`${variable} must be a positive integer.`);
	}

	return value;
}

function readRequiredInteger(env: RuntimeEnvironment, variable: string, minimum: number): number {
	const raw = requiredRuntimeValue(env, variable);
	const value = Number(raw);
	if (!Number.isSafeInteger(value) || value < minimum) {
		throw new Error(`${variable} must be an integer greater than or equal to ${minimum}.`);
	}
	return value;
}

function requiredRuntimeValue(env: RuntimeEnvironment, variable: string): string {
	const value = readTrimmed(env, variable);
	if (value === undefined) {
		throw new Error(`${variable} is required for Postgres-backed processing allowance.`);
	}
	return value;
}

function createSequentialVocabularyHintId(): () => CampaignVocabularyHintId {
	let nextId = 1;

	return () => campaignVocabularyHintId(`vocabulary-hint-${String(nextId++).padStart(3, '0')}`);
}

function createSequentialDraftRevisionId(): () => CampaignLogDraftRevisionId {
	let nextId = 1;

	return () =>
		campaignLogDraftRevisionId(`draft-campaign-log-revision-${String(nextId++).padStart(3, '0')}`);
}

function createSequentialPublishedSessionRecordId(): () => PublishedSessionRecordId {
	let nextId = 1;

	return () =>
		publishedSessionRecordId(`published-session-record-local-${String(nextId++).padStart(3, '0')}`);
}
