import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import { authenticatedPerson } from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId as campaignRecordCampaignId,
	campaignSessionId as campaignRecordSessionId,
	campaignVocabularyHintId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import { createCampaignRecordUploadRemoteHandlers } from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.adapter';
import {
	allowancePersonId,
	moneyMinorUnits,
	processedAudioSeconds,
	processingAllowanceIdempotencyKey,
	processingAllowancePolicy,
	processingAllowanceReservationId,
	processingUsageId
} from '$lib/modules/session-processing/core/api';
import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import * as schema from '$lib/server/db/schema';
import { SessionProcessingServiceAvailabilityPort } from '$lib/server/modules/campaign-record/infra/session-processing-availability-port';
import { DrizzleUploadRequestThrottle } from '$lib/server/modules/campaign-record/infra/upload-request-throttle-drizzle';
import { createDrizzleCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';
import { createDrizzleProcessingAllowanceRuntime } from '$lib/server/modules/session-processing/wiring';

const now = '2026-07-18T12:00:00.000Z';

describe('US023-T002 persisted processing availability remote boundary', () => {
	it('projects cross-campaign allowance and a persisted throttle without private facts', async () => {
		const { db } = await createMigratedDatabase();
		const policy = processingAllowancePolicy({
			rollingWindowSeconds: 30 * 24 * 60 * 60,
			userAudioLimitSeconds: processedAudioSeconds(3_600),
			deploymentCostLimitMinorUnits: moneyMinorUnits(10_000),
			currency: 'EUR'
		});
		const allowance = createDrizzleProcessingAllowanceRuntime({
			db,
			policy,
			clock: { now: () => now }
		});
		const idempotencyKey = processingAllowanceIdempotencyKey({
			jobId: processingJobId('job-other-campaign'),
			step: 'transcription',
			attemptId: processingAttemptId('attempt-other-campaign')
		});
		await allowance.service.reserveProcessingAllowance({
			personId: allowancePersonId('person-member'),
			campaignId: campaignId('campaign-other'),
			sessionId: campaignSessionId('session-other'),
			jobId: processingJobId('job-other-campaign'),
			attemptId: processingAttemptId('attempt-other-campaign'),
			step: 'transcription',
			reservationId: processingAllowanceReservationId('reservation-other-campaign'),
			idempotencyKey,
			requestedAudioSeconds: processedAudioSeconds(2_400),
			requestedCostMinorUnits: moneyMinorUnits(0),
			currency: 'EUR'
		});
		await allowance.service.reconcileProcessingAllowance({
			personId: allowancePersonId('person-member'),
			idempotencyKey,
			usageId: processingUsageId('usage-other-campaign'),
			outcome: 'succeeded',
			processedAudioSeconds: processedAudioSeconds(2_400),
			costMinorUnits: moneyMinorUnits(0),
			currency: 'EUR',
			occurredAt: '2026-07-17T12:00:00.000Z'
		});

		const throttle = new DrizzleUploadRequestThrottle(db, {
			maxRequests: 1,
			windowSeconds: 60
		});
		await throttle.consumeRequest({
			personId: authenticatedPersonId('person-member'),
			action: 'upload_initiation',
			requestedAt: now
		});
		const campaignRecord = createDrizzleCampaignRecordServiceApi(db, {
			clock: { now: () => now },
			nextCampaignId: () => campaignRecordCampaignId('campaign-selected'),
			nextCampaignSessionId: () => campaignRecordSessionId('session-selected'),
			nextUploadAttemptId: () => sessionAudioUploadAttemptId('upload-attempt-never-created'),
			nextVocabularyHintId: () => campaignVocabularyHintId('hint-unused'),
			processingAvailability: new SessionProcessingServiceAvailabilityPort(
				allowance.service,
				'EUR'
			),
			requestThrottle: throttle
		});
		const person = authenticatedPerson(authenticatedPersonId('person-member'));
		await campaignRecord.createCampaign({ person, title: 'Selected campaign' });
		await campaignRecord.createCampaignSession({
			person,
			campaignId: campaignRecordCampaignId('campaign-selected'),
			title: 'Selected session'
		});
		const handlers = createCampaignRecordUploadRemoteHandlers({
			campaignRecord,
			getCaller: async () => ({ personId: 'person-member' })
		});

		const availability = await handlers.inspectSessionAudioUploadAvailability({
			campaignId: 'campaign-selected',
			sessionId: 'session-selected',
			estimatedAudioSeconds: 1_300
		});
		expect(availability).toStrictEqual({
			ok: true,
			availability: {
				state: 'known_insufficient',
				estimatedAudioSeconds: 1_300,
				remainingAudioSeconds: 1_200,
				nextAudioRenewalAt: '2026-08-16T12:00:00.000Z'
			}
		});
		await expect(
			handlers.initiateSessionAudioUpload({
				campaignId: 'campaign-selected',
				sessionId: 'session-selected',
				estimatedAudioSeconds: 600,
				file: {
					fileName: 'private-selected-recording.webm',
					contentType: 'audio/webm',
					sizeBytes: 12_000,
					partCount: 1
				}
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'REQUEST_THROTTLED',
			retryAt: '2026-07-18T12:01:00.000Z'
		});
		expect(await db.select().from(schema.campaignRecordUploadAttempts)).toHaveLength(0);
		const serialized = JSON.stringify({
			availability,
			throttle: await db.select().from(schema.campaignRecordUploadRequestThrottleWindows)
		});
		expect(serialized).not.toMatch(
			/campaign-other|session-other|private-selected-recording|provider|cost|currency|transcript/i
		);
	});
});

async function createMigratedDatabase() {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationsDirectory = fileURLToPath(new URL('../db/migrations', import.meta.url));
	for (const fileName of (await readdir(migrationsDirectory)).toSorted()) {
		if (!fileName.endsWith('.sql')) continue;
		await client.exec(await readFile(`${migrationsDirectory}/${fileName}`, 'utf8'));
	}
	return { db };
}
