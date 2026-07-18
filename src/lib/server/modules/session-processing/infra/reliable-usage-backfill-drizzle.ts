import { eq, sql } from 'drizzle-orm';

import {
	classifyReliableUsageSource,
	type HistoricalProcessingStep,
	type HistoricalProviderUsageRecord,
	type HistoricalUsageIdentityStatus
} from '$lib/modules/session-processing/core/reliable-usage-backfill';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { campaignRecordAcceptedUploadHistory } from '$lib/server/modules/campaign-record/infra/schema';

import {
	sessionProcessingActivationStates,
	sessionProcessingAllowanceAttempts,
	sessionProcessingAllowanceDeploymentScopes,
	sessionProcessingAllowanceReservations,
	sessionProcessingAllowanceUsage,
	sessionProcessingAllowanceUserScopes,
	sessionProcessingAudioChunkAttempts,
	sessionProcessingCampaignLogGenerationAttempts,
	sessionProcessingQueueAttempts,
	sessionProcessingQueueJobs,
	sessionProcessingReliableUsageBackfillControl,
	sessionProcessingReliableUsageBackfillSources
} from './schema';

export interface ReliableUsageBackfillRunResult {
	processedSources: number;
	backfilledSources: number;
	alreadyAccountedSources: number;
	ambiguousSources: number;
	remainingSources: number;
}

export interface ReliableUsageAmbiguitySummary {
	reason: string;
	sourceCount: number;
}

interface HistoricalUsageSource {
	sourceAttemptKey: string;
	step: HistoricalProcessingStep;
	jobId: string;
	campaignId: string;
	sessionId: string;
	identityStatus: HistoricalUsageIdentityStatus;
	sourceAttemptStatus: 'resolved' | 'missing';
	personId: string | null;
	alreadyAccounted: boolean;
	existingUsageId: string | null;
	records: readonly HistoricalProviderUsageRecord[];
}

export class DrizzleReliableUsageBackfill {
	private readonly now: () => string;

	constructor(
		private readonly db: Us001DrizzleDatabase,
		options: { now?: () => string } = {}
	) {
		this.now = options.now ?? (() => new Date().toISOString());
	}

	async run(input: {
		currency: string;
		maxSources: number;
	}): Promise<ReliableUsageBackfillRunResult> {
		const currency = normalizeCurrency(input.currency);
		const maxSources = normalizeMaxSources(input.maxSources);

		return this.db.transaction(async (transaction) => {
			const database = transaction as unknown as Us001DrizzleDatabase;
			const processedAt = this.now();
			await database
				.insert(sessionProcessingReliableUsageBackfillControl)
				.values({ controlId: 'global', updatedAt: processedAt })
				.onConflictDoNothing();
			await database.execute(sql`
				SELECT control_id
				FROM ${sessionProcessingReliableUsageBackfillControl}
				WHERE ${sessionProcessingReliableUsageBackfillControl.controlId} = 'global'
				FOR UPDATE
			`);

			// A transaction owns one checked-out pg client; keep its reads sequential.
			const sources = await loadHistoricalUsageSources(database);
			const markers = await database.select().from(sessionProcessingReliableUsageBackfillSources);
			const marked = new Set(
				markers.map((marker) => sourceMarkerKey(marker.sourceAttemptKey, marker.step))
			);
			const pending = sources.filter(
				(source) => !marked.has(sourceMarkerKey(source.sourceAttemptKey, source.step))
			);
			const selected = pending.slice(0, maxSources);
			let backfilledSources = 0;
			let alreadyAccountedSources = 0;
			let ambiguousSources = 0;

			for (const source of selected) {
				const classification = classifyReliableUsageSource({
					step: source.step,
					expectedCurrency: currency,
					identityStatus: source.identityStatus,
					sourceAttemptStatus: source.sourceAttemptStatus,
					alreadyAccounted: source.alreadyAccounted,
					records: source.records
				});

				if (classification.classification === 'reliable') {
					if (source.personId === null) {
						throw new Error('Reliable historical usage requires a resolved person.');
					}
					const usageId = deterministicId('usage', source);
					const reservationId = deterministicId('reservation', source);
					const attemptId = deterministicId('attempt', source);
					const idempotencyKey = deterministicId('idempotency', source);
					const dispatchStartedAt = earliestStartedAt(source.records);
					await database
						.insert(sessionProcessingAllowanceDeploymentScopes)
						.values({ currency, createdAt: processedAt })
						.onConflictDoNothing();
					await database
						.insert(sessionProcessingAllowanceUserScopes)
						.values({ personId: source.personId, currency, createdAt: processedAt })
						.onConflictDoNothing();
					await database.insert(sessionProcessingAllowanceReservations).values({
						id: reservationId,
						idempotencyKey,
						personId: source.personId,
						campaignId: source.campaignId,
						sessionId: source.sessionId,
						jobId: source.jobId,
						attemptId,
						step: source.step,
						requestedAudioSeconds: classification.processedAudioSeconds,
						requestedCostMinorUnits: classification.costMinorUnits,
						currency,
						status: 'reconciled',
						createdAt: processedAt,
						updatedAt: processedAt
					});
					await database.insert(sessionProcessingAllowanceAttempts).values({
						attemptId,
						reservationId,
						personId: source.personId,
						campaignId: source.campaignId,
						sessionId: source.sessionId,
						jobId: source.jobId,
						step: source.step,
						state: 'reconciled',
						providerAttemptKey: source.sourceAttemptKey,
						providerDispatchStartedAt: dispatchStartedAt,
						createdAt: processedAt,
						updatedAt: processedAt
					});
					await database.insert(sessionProcessingAllowanceUsage).values({
						usageId,
						reservationId,
						idempotencyKey,
						personId: source.personId,
						campaignId: source.campaignId,
						sessionId: source.sessionId,
						jobId: source.jobId,
						attemptId,
						step: source.step,
						outcome: classification.outcome,
						processedAudioSeconds: classification.processedAudioSeconds,
						costMinorUnits: classification.costMinorUnits,
						currency,
						occurredAt: classification.occurredAt,
						createdAt: processedAt
					});
					await insertSourceMarker(database, {
						source,
						classification: 'backfilled',
						ambiguityReason: null,
						usageId,
						processedAt
					});
					backfilledSources += 1;
					continue;
				}

				if (classification.classification === 'already_accounted') {
					await insertSourceMarker(database, {
						source,
						classification: 'already_accounted',
						ambiguityReason: null,
						usageId: source.existingUsageId,
						processedAt
					});
					alreadyAccountedSources += 1;
					continue;
				}

				await insertSourceMarker(database, {
					source,
					classification: 'ambiguous',
					ambiguityReason: classification.reason,
					usageId: null,
					processedAt
				});
				ambiguousSources += 1;
			}

			await database
				.update(sessionProcessingReliableUsageBackfillControl)
				.set({ updatedAt: processedAt })
				.where(eq(sessionProcessingReliableUsageBackfillControl.controlId, 'global'));

			return {
				processedSources: selected.length,
				backfilledSources,
				alreadyAccountedSources,
				ambiguousSources,
				remainingSources: pending.length - selected.length
			};
		});
	}

	async listAmbiguitySummary(): Promise<ReliableUsageAmbiguitySummary[]> {
		const markers = await this.db
			.select({ reason: sessionProcessingReliableUsageBackfillSources.ambiguityReason })
			.from(sessionProcessingReliableUsageBackfillSources)
			.where(eq(sessionProcessingReliableUsageBackfillSources.classification, 'ambiguous'));
		const counts = new Map<string, number>();
		for (const marker of markers) {
			if (marker.reason !== null) {
				counts.set(marker.reason, (counts.get(marker.reason) ?? 0) + 1);
			}
		}
		return [...counts.entries()]
			.map(([reason, sourceCount]) => ({ reason, sourceCount }))
			.sort((left, right) => left.reason.localeCompare(right.reason));
	}
}

async function loadHistoricalUsageSources(
	database: Us001DrizzleDatabase
): Promise<HistoricalUsageSource[]> {
	const queueAttempts = await database.select().from(sessionProcessingQueueAttempts);
	const queueJobs = await database.select().from(sessionProcessingQueueJobs);
	const activations = await database.select().from(sessionProcessingActivationStates);
	const acceptedHistory = await database.select().from(campaignRecordAcceptedUploadHistory);
	const allowanceAttempts = await database.select().from(sessionProcessingAllowanceAttempts);
	const usage = await database.select().from(sessionProcessingAllowanceUsage);
	const audio = await database.select().from(sessionProcessingAudioChunkAttempts);
	const logs = await database.select().from(sessionProcessingCampaignLogGenerationAttempts);
	const jobsById = new Map(queueJobs.map((job) => [job.jobId, job]));
	const usageByReservationId = new Map(usage.map((entry) => [entry.reservationId, entry.usageId]));
	const sources: HistoricalUsageSource[] = [];
	const assignedProviderRecordIds = new Set<string>();

	for (const queueAttempt of queueAttempts) {
		const job = jobsById.get(queueAttempt.jobId);
		if (job === undefined) {
			continue;
		}
		const identity = resolveIdentity({ job, activations, acceptedHistory });
		for (const step of ['transcription', 'campaign_log_generation'] as const) {
			const sourceRecords = providerRecordsFor({
				step,
				jobId: job.jobId,
				sourceAttemptKey: queueAttempt.attemptId,
				audio,
				logs
			});
			for (const record of rawProviderRecordsFor({
				step,
				jobId: job.jobId,
				sourceAttemptKey: queueAttempt.attemptId,
				audio,
				logs
			})) {
				assignedProviderRecordIds.add(record.attemptId);
			}
			const existingAttempt = allowanceAttempts.find(
				(attempt) => attempt.providerAttemptKey === queueAttempt.attemptId && attempt.step === step
			);
			if (sourceRecords.length === 0 && existingAttempt === undefined) {
				continue;
			}
			sources.push({
				sourceAttemptKey: queueAttempt.attemptId,
				step,
				jobId: job.jobId,
				campaignId: job.campaignId,
				sessionId: job.sessionId,
				identityStatus: identity.status,
				sourceAttemptStatus: 'resolved',
				personId: identity.personId,
				alreadyAccounted: existingAttempt !== undefined,
				existingUsageId:
					existingAttempt === undefined
						? null
						: (usageByReservationId.get(existingAttempt.reservationId) ?? null),
				records: sourceRecords
			});
		}
	}

	for (const { step, record } of [
		...audio.map((record) => ({ step: 'transcription' as const, record })),
		...logs.map((record) => ({ step: 'campaign_log_generation' as const, record }))
	]) {
		if (assignedProviderRecordIds.has(record.attemptId)) continue;
		const job = jobsById.get(record.jobId);
		const existingAttempt = allowanceAttempts.find(
			(attempt) => attempt.providerAttemptKey === record.attemptId && attempt.step === step
		);
		sources.push({
			sourceAttemptKey: record.attemptId,
			step,
			jobId: record.jobId,
			campaignId: job?.campaignId ?? ('campaignId' in record ? record.campaignId : ''),
			sessionId: job?.sessionId ?? ('sessionId' in record ? record.sessionId : ''),
			identityStatus: 'missing',
			sourceAttemptStatus: 'missing',
			personId: null,
			alreadyAccounted: existingAttempt !== undefined,
			existingUsageId:
				existingAttempt === undefined
					? null
					: (usageByReservationId.get(existingAttempt.reservationId) ?? null),
			records: [mapProviderRecord(record)]
		});
	}

	return sources.sort((left, right) =>
		sourceMarkerKey(left.sourceAttemptKey, left.step).localeCompare(
			sourceMarkerKey(right.sourceAttemptKey, right.step)
		)
	);
}

function resolveIdentity(input: {
	job: typeof sessionProcessingQueueJobs.$inferSelect;
	activations: readonly (typeof sessionProcessingActivationStates.$inferSelect)[];
	acceptedHistory: readonly (typeof campaignRecordAcceptedUploadHistory.$inferSelect)[];
}): { status: HistoricalUsageIdentityStatus; personId: string | null } {
	const people = new Set<string>();
	let conflictingMetadata = false;
	for (const activation of input.activations.filter(
		(candidate) => candidate.jobId === input.job.jobId
	)) {
		if (
			activation.campaignId !== input.job.campaignId ||
			activation.sessionId !== input.job.sessionId
		) {
			conflictingMetadata = true;
		}
		people.add(activation.personId);
	}
	const rawAudioReferenceId = parseRawAudioReferenceId(input.job.rawAudioJson);
	if (rawAudioReferenceId !== null) {
		for (const accepted of input.acceptedHistory.filter(
			(candidate) => candidate.rawAudioReferenceId === rawAudioReferenceId
		)) {
			if (
				accepted.campaignId !== input.job.campaignId ||
				accepted.sessionId !== input.job.sessionId
			) {
				conflictingMetadata = true;
			}
			people.add(accepted.personId);
		}
	}
	if (conflictingMetadata || people.size > 1) {
		return { status: 'conflicting', personId: null };
	}
	const personId = people.values().next().value as string | undefined;
	return personId === undefined
		? { status: 'missing', personId: null }
		: { status: 'resolved', personId };
}

function providerRecordsFor(input: {
	step: HistoricalProcessingStep;
	jobId: string;
	sourceAttemptKey: string;
	audio: readonly (typeof sessionProcessingAudioChunkAttempts.$inferSelect)[];
	logs: readonly (typeof sessionProcessingCampaignLogGenerationAttempts.$inferSelect)[];
}): HistoricalProviderUsageRecord[] {
	return rawProviderRecordsFor(input).map(mapProviderRecord);
}

function rawProviderRecordsFor(input: {
	step: HistoricalProcessingStep;
	jobId: string;
	sourceAttemptKey: string;
	audio: readonly (typeof sessionProcessingAudioChunkAttempts.$inferSelect)[];
	logs: readonly (typeof sessionProcessingCampaignLogGenerationAttempts.$inferSelect)[];
}) {
	const records = input.step === 'transcription' ? input.audio : input.logs;
	return records.filter(
		(record) =>
			record.jobId === input.jobId && record.attemptId.startsWith(`${input.sourceAttemptKey}-`)
	);
}

function mapProviderRecord(
	record:
		| typeof sessionProcessingAudioChunkAttempts.$inferSelect
		| typeof sessionProcessingCampaignLogGenerationAttempts.$inferSelect
): HistoricalProviderUsageRecord {
	return {
		status: record.status,
		providerName: record.providerName,
		providerModel: record.providerModel,
		providerCorrelationId: record.providerCorrelationId,
		audioDurationMillis: 'audioDurationMillis' in record ? record.audioDurationMillis : null,
		estimatedCostMinorUnits: record.estimatedCostMinorUnits,
		costCurrency: record.costCurrency,
		startedAt: record.startedAt,
		finishedAt: record.finishedAt
	};
}

async function insertSourceMarker(
	database: Us001DrizzleDatabase,
	input: {
		source: HistoricalUsageSource;
		classification: 'backfilled' | 'already_accounted' | 'ambiguous';
		ambiguityReason: string | null;
		usageId: string | null;
		processedAt: string;
	}
): Promise<void> {
	await database.insert(sessionProcessingReliableUsageBackfillSources).values({
		sourceAttemptKey: input.source.sourceAttemptKey,
		step: input.source.step,
		classification: input.classification,
		ambiguityReason: input.ambiguityReason,
		usageId: input.usageId,
		providerRecordCount: input.source.records.length,
		processedAt: input.processedAt
	});
}

function deterministicId(kind: string, source: HistoricalUsageSource): string {
	return `backfill:${kind}:${source.step}:${source.sourceAttemptKey}`;
}

function sourceMarkerKey(sourceAttemptKey: string, step: string): string {
	return `${sourceAttemptKey}\u0000${step}`;
}

function parseRawAudioReferenceId(serialized: string): string | null {
	try {
		const value: unknown = JSON.parse(serialized);
		if (typeof value !== 'object' || value === null || !('referenceId' in value)) {
			return null;
		}
		return typeof value.referenceId === 'string' && value.referenceId.length > 0
			? value.referenceId
			: null;
	} catch {
		return null;
	}
}

function earliestStartedAt(records: readonly HistoricalProviderUsageRecord[]): string {
	return records
		.map((record) => record.startedAt)
		.reduce((earliest, candidate) => (candidate < earliest ? candidate : earliest));
}

function normalizeCurrency(value: string): string {
	const currency = value.trim().toUpperCase();
	if (!/^[A-Z]{3}$/.test(currency)) {
		throw new Error('Backfill currency must be a three-letter ISO code.');
	}
	return currency;
}

function normalizeMaxSources(value: number): number {
	if (!Number.isSafeInteger(value) || value < 1 || value > 1_000) {
		throw new Error('Backfill maxSources must be an integer from 1 to 1000.');
	}
	return value;
}
