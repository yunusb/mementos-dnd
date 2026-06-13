import { and, count, desc, eq } from 'drizzle-orm';

import type {
	RetainedRawAudioReference,
	SessionAudioFileCandidate,
	SessionAudioUploadRejectionReason,
	SessionAudioUploadState
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import type {
	AcceptedUploadCountLookup,
	AcceptedUploadCounter,
	RetainedRawAudioLookup,
	RetainedRawAudioReader,
	SessionAudioUploadRepository,
	UploadAttemptLookup
} from '$lib/modules/campaign-record/core/spi';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import {
	campaignRecordAcceptedUploads,
	campaignRecordRetainedRawAudioReferences,
	campaignRecordUploadAttempts,
	campaignRecordUploadOperationalRecords,
	type CampaignRecordUploadAttemptRecord
} from './schema';

type UploadOperationalEventType =
	| 'upload_attempt_created'
	| 'upload_validation_failed'
	| 'upload_accepted'
	| 'upload_aborted'
	| 'upload_guardrail_denied';

type UploadOperationalFailure = {
	failureClass: string;
	failureReason: SessionAudioUploadRejectionReason;
};

export interface DrizzleSessionAudioUploadRepositoryOptions {
	createOperationalRecordId?: () => string;
	now?: () => string;
}

export class DrizzleSessionAudioUploadRepository
	implements SessionAudioUploadRepository, AcceptedUploadCounter, RetainedRawAudioReader
{
	private readonly createOperationalRecordId: () => string;
	private readonly now: () => string;

	constructor(
		private readonly db: Us001DrizzleDatabase,
		options: DrizzleSessionAudioUploadRepositoryOptions = {}
	) {
		this.createOperationalRecordId =
			options.createOperationalRecordId ?? (() => crypto.randomUUID());
		this.now = options.now ?? (() => new Date().toISOString());
	}

	async createPendingUpload(state: SessionAudioUploadState): Promise<void> {
		if (state.state !== 'pending_multipart_upload') {
			throw new Error('createPendingUpload requires a pending multipart upload state');
		}

		await this.db.insert(campaignRecordUploadAttempts).values({
			id: state.uploadAttemptId,
			campaignId: state.campaignId,
			sessionId: state.sessionId,
			state: state.state,
			fileName: state.file.fileName,
			contentType: state.file.contentType,
			sizeBytes: state.file.sizeBytes,
			partCount: state.file.partCount,
			initiatedBy: state.initiatedBy,
			initiatedAt: state.initiatedAt,
			updatedAt: state.initiatedAt
		});

		await this.recordOperationalEvent({
			eventType: 'upload_attempt_created',
			state,
			personId: state.initiatedBy
		});
	}

	async getUploadAttempt(lookup: UploadAttemptLookup): Promise<SessionAudioUploadState | null> {
		const record = await this.findUploadAttempt(lookup);

		return record === null ? null : uploadAttemptRecordToDomain(record);
	}

	async markUploadRejected(state: SessionAudioUploadState): Promise<void> {
		if (state.state !== 'rejected') {
			throw new Error('markUploadRejected requires a rejected upload state');
		}

		const previous = await this.findUploadAttempt(state);

		await this.db
			.update(campaignRecordUploadAttempts)
			.set({
				state: state.state,
				rejectionReason: state.rejectionReason,
				rejectedAt: state.rejectedAt,
				updatedAt: state.rejectedAt
			})
			.where(uploadAttemptWhere(state));

		await this.recordOperationalEvent({
			eventType:
				state.rejectionReason === 'upload_limit_exceeded'
					? 'upload_guardrail_denied'
					: 'upload_validation_failed',
			state,
			personId: previous?.initiatedBy ?? null,
			failure: {
				failureClass:
					state.rejectionReason === 'upload_limit_exceeded'
						? 'guardrail_denied'
						: 'upload_rejected',
				failureReason: state.rejectionReason
			}
		});
	}

	async markUploadFailedValidation(state: SessionAudioUploadState): Promise<void> {
		if (state.state !== 'failed_validation') {
			throw new Error('markUploadFailedValidation requires a failed-validation upload state');
		}

		const previous = await this.findUploadAttempt(state);

		await this.db
			.update(campaignRecordUploadAttempts)
			.set({
				state: state.state,
				validationFailureReason: state.validationFailureReason,
				failedAt: state.failedAt,
				updatedAt: state.failedAt
			})
			.where(uploadAttemptWhere(state));

		await this.recordOperationalEvent({
			eventType: 'upload_validation_failed',
			state,
			personId: previous?.initiatedBy ?? null,
			failure: {
				failureClass: 'validation_failed',
				failureReason: state.validationFailureReason
			}
		});
	}

	async markUploadAborted(state: SessionAudioUploadState): Promise<void> {
		if (state.state !== 'aborted') {
			throw new Error('markUploadAborted requires an aborted upload state');
		}

		await this.db
			.update(campaignRecordUploadAttempts)
			.set({
				state: state.state,
				abortedBy: state.abortedBy,
				abortedAt: state.abortedAt,
				updatedAt: state.abortedAt
			})
			.where(uploadAttemptWhere(state));

		await this.recordOperationalEvent({
			eventType: 'upload_aborted',
			state,
			personId: state.abortedBy
		});
	}

	async markUploadAccepted(state: SessionAudioUploadState): Promise<void> {
		if (state.state !== 'uploaded') {
			throw new Error('markUploadAccepted requires an uploaded state');
		}

		await this.db.transaction(async (tx) => {
			await tx
				.update(campaignRecordUploadAttempts)
				.set({
					state: state.state,
					uploadedBy: state.uploadedBy,
					uploadedAt: state.uploadedAt,
					rawAudioReferenceId: state.rawAudio.referenceId,
					rawAudioStorageKey: state.rawAudio.storageKey,
					rawAudioFileName: state.rawAudio.fileName,
					rawAudioContentType: state.rawAudio.contentType,
					rawAudioSizeBytes: state.rawAudio.sizeBytes,
					rawAudioDurationSeconds: state.rawAudio.durationSeconds ?? null,
					updatedAt: state.uploadedAt
				})
				.where(uploadAttemptWhere(state));

			await tx.insert(campaignRecordRetainedRawAudioReferences).values({
				referenceId: state.rawAudio.referenceId,
				campaignId: state.campaignId,
				sessionId: state.sessionId,
				uploadAttemptId: state.uploadAttemptId,
				storageKey: state.rawAudio.storageKey,
				fileName: state.rawAudio.fileName,
				contentType: state.rawAudio.contentType,
				sizeBytes: state.rawAudio.sizeBytes,
				durationSeconds: state.rawAudio.durationSeconds ?? null,
				retainedAt: state.uploadedAt
			});

			await tx.insert(campaignRecordAcceptedUploads).values({
				uploadAttemptId: state.uploadAttemptId,
				personId: state.uploadedBy,
				campaignId: state.campaignId,
				sessionId: state.sessionId,
				rawAudioReferenceId: state.rawAudio.referenceId,
				acceptedAt: state.uploadedAt
			});

			await tx.insert(campaignRecordUploadOperationalRecords).values({
				id: this.createOperationalRecordId(),
				eventType: 'upload_accepted',
				personId: state.uploadedBy,
				campaignId: state.campaignId,
				sessionId: state.sessionId,
				uploadAttemptId: state.uploadAttemptId,
				uploadState: state.state,
				fileName: state.file.fileName,
				contentType: state.file.contentType,
				sizeBytes: state.file.sizeBytes,
				durationSeconds: state.rawAudio.durationSeconds ?? null,
				failureClass: null,
				failureReason: null,
				createdAt: this.now()
			});
		});
	}

	async countAcceptedUploads(lookup: AcceptedUploadCountLookup): Promise<number> {
		const [row] = await this.db
			.select({ value: count() })
			.from(campaignRecordAcceptedUploads)
			.where(
				and(
					eq(campaignRecordAcceptedUploads.personId, lookup.personId),
					eq(campaignRecordAcceptedUploads.campaignId, lookup.campaignId)
				)
			);

		return Number(row?.value ?? 0);
	}

	async getRetainedRawAudio(
		lookup: RetainedRawAudioLookup
	): Promise<RetainedRawAudioReference | null> {
		const [record] = await this.db
			.select()
			.from(campaignRecordRetainedRawAudioReferences)
			.where(
				and(
					eq(campaignRecordRetainedRawAudioReferences.campaignId, lookup.campaignId),
					eq(campaignRecordRetainedRawAudioReferences.sessionId, lookup.sessionId)
				)
			)
			.orderBy(desc(campaignRecordRetainedRawAudioReferences.retainedAt))
			.limit(1);

		return record === undefined
			? null
			: {
					referenceId: record.referenceId,
					storageKey: record.storageKey,
					fileName: record.fileName,
					contentType: record.contentType,
					sizeBytes: record.sizeBytes,
					durationSeconds: record.durationSeconds ?? undefined
				};
	}

	private async findUploadAttempt(
		lookup: UploadAttemptLookup
	): Promise<CampaignRecordUploadAttemptRecord | null> {
		const [record] = await this.db
			.select()
			.from(campaignRecordUploadAttempts)
			.where(uploadAttemptWhere(lookup))
			.limit(1);

		return record ?? null;
	}

	private async recordOperationalEvent(input: {
		eventType: UploadOperationalEventType;
		state: SessionAudioUploadState;
		personId: string | null;
		failure?: UploadOperationalFailure;
	}): Promise<void> {
		await this.db.insert(campaignRecordUploadOperationalRecords).values({
			id: this.createOperationalRecordId(),
			eventType: input.eventType,
			personId: input.personId,
			campaignId: input.state.campaignId,
			sessionId: input.state.sessionId,
			uploadAttemptId: input.state.uploadAttemptId,
			uploadState: input.state.state,
			fileName: input.state.file.fileName,
			contentType: input.state.file.contentType,
			sizeBytes: input.state.file.sizeBytes,
			durationSeconds: uploadDurationSeconds(input.state),
			failureClass: input.failure?.failureClass ?? null,
			failureReason: input.failure?.failureReason ?? null,
			createdAt: this.now()
		});
	}
}

function uploadAttemptWhere(lookup: UploadAttemptLookup) {
	return and(
		eq(campaignRecordUploadAttempts.campaignId, lookup.campaignId),
		eq(campaignRecordUploadAttempts.sessionId, lookup.sessionId),
		eq(campaignRecordUploadAttempts.id, lookup.uploadAttemptId)
	);
}

function uploadAttemptRecordToDomain(
	record: CampaignRecordUploadAttemptRecord
): SessionAudioUploadState {
	const base = {
		campaignId: campaignId(record.campaignId),
		sessionId: campaignSessionId(record.sessionId),
		uploadAttemptId: sessionAudioUploadAttemptId(record.id),
		file: uploadFileRecordToDomain(record)
	};

	switch (record.state) {
		case 'pending_multipart_upload':
			return {
				...base,
				state: record.state,
				initiatedBy: authenticatedPersonId(
					requiredUploadAttemptField(record, 'initiatedBy', record.initiatedBy)
				),
				initiatedAt: requiredUploadAttemptField(record, 'initiatedAt', record.initiatedAt)
			};
		case 'uploaded':
			return {
				...base,
				state: record.state,
				rawAudio: rawAudioRecordToDomain(record),
				uploadedBy: authenticatedPersonId(
					requiredUploadAttemptField(record, 'uploadedBy', record.uploadedBy)
				),
				uploadedAt: requiredUploadAttemptField(record, 'uploadedAt', record.uploadedAt)
			};
		case 'rejected':
			return {
				...base,
				state: record.state,
				rejectionReason: requiredUploadAttemptField(
					record,
					'rejectionReason',
					record.rejectionReason
				) as SessionAudioUploadRejectionReason,
				rejectedAt: requiredUploadAttemptField(record, 'rejectedAt', record.rejectedAt)
			};
		case 'aborted':
			return {
				...base,
				state: record.state,
				abortedBy: authenticatedPersonId(
					requiredUploadAttemptField(record, 'abortedBy', record.abortedBy)
				),
				abortedAt: requiredUploadAttemptField(record, 'abortedAt', record.abortedAt)
			};
		case 'failed_validation':
			return {
				...base,
				state: record.state,
				validationFailureReason: requiredUploadAttemptField(
					record,
					'validationFailureReason',
					record.validationFailureReason
				) as SessionAudioUploadRejectionReason,
				failedAt: requiredUploadAttemptField(record, 'failedAt', record.failedAt)
			};
	}
}

function uploadFileRecordToDomain(
	record: CampaignRecordUploadAttemptRecord
): SessionAudioFileCandidate {
	return {
		fileName: record.fileName,
		contentType: record.contentType,
		sizeBytes: record.sizeBytes,
		partCount: record.partCount
	};
}

function rawAudioRecordToDomain(
	record: CampaignRecordUploadAttemptRecord
): RetainedRawAudioReference {
	return {
		referenceId: requiredUploadAttemptField(
			record,
			'rawAudioReferenceId',
			record.rawAudioReferenceId
		),
		storageKey: requiredUploadAttemptField(record, 'rawAudioStorageKey', record.rawAudioStorageKey),
		fileName: requiredUploadAttemptField(record, 'rawAudioFileName', record.rawAudioFileName),
		contentType: requiredUploadAttemptField(
			record,
			'rawAudioContentType',
			record.rawAudioContentType
		),
		sizeBytes: requiredUploadAttemptField(record, 'rawAudioSizeBytes', record.rawAudioSizeBytes),
		durationSeconds: record.rawAudioDurationSeconds ?? undefined
	};
}

function uploadDurationSeconds(state: SessionAudioUploadState): number | null {
	if (state.state !== 'uploaded') {
		return null;
	}

	return state.rawAudio.durationSeconds ?? null;
}

function requiredUploadAttemptField<T>(
	record: CampaignRecordUploadAttemptRecord,
	field: keyof CampaignRecordUploadAttemptRecord,
	value: T | null
): T {
	if (value === null) {
		throw new Error(`Upload attempt ${record.id} is missing ${String(field)} for ${record.state}`);
	}

	return value;
}
