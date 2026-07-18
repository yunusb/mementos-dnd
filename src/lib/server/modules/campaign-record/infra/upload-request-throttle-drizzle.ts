import { and, eq, sql } from 'drizzle-orm';

import type {
	UploadRequestThrottleCommand,
	UploadRequestThrottleDecision,
	UploadRequestThrottlePort
} from '$lib/modules/campaign-record/core/spi';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { campaignRecordUploadRequestThrottleWindows } from './schema';

export interface UploadRequestThrottlePolicy {
	maxRequests: number;
	windowSeconds: number;
}

export class DrizzleUploadRequestThrottle implements UploadRequestThrottlePort {
	private readonly policy: UploadRequestThrottlePolicy;

	constructor(
		private readonly db: Us001DrizzleDatabase,
		policy: UploadRequestThrottlePolicy
	) {
		this.policy = normalizePolicy(policy);
	}

	consumeRequest(command: UploadRequestThrottleCommand): Promise<UploadRequestThrottleDecision> {
		const requestedAt = normalizedInstant(command.requestedAt);
		return this.db.transaction(async (transaction) => {
			const database = transaction as unknown as Us001DrizzleDatabase;
			await database
				.insert(campaignRecordUploadRequestThrottleWindows)
				.values({
					personId: command.personId,
					action: command.action,
					windowStartedAt: requestedAt,
					requestCount: 0,
					updatedAt: requestedAt
				})
				.onConflictDoNothing();
			await database.execute(sql`
				SELECT person_id
				FROM ${campaignRecordUploadRequestThrottleWindows}
				WHERE ${campaignRecordUploadRequestThrottleWindows.personId} = ${command.personId}
					AND ${campaignRecordUploadRequestThrottleWindows.action} = ${command.action}
				FOR UPDATE
			`);

			const [current] = await database
				.select()
				.from(campaignRecordUploadRequestThrottleWindows)
				.where(
					and(
						eq(campaignRecordUploadRequestThrottleWindows.personId, command.personId),
						eq(campaignRecordUploadRequestThrottleWindows.action, command.action)
					)
				)
				.limit(1);
			if (current === undefined) {
				throw new Error('Upload request throttle row was not created.');
			}

			const requestedAtMilliseconds = Date.parse(requestedAt);
			const windowStartedAtMilliseconds = Date.parse(current.windowStartedAt);
			const expired =
				requestedAtMilliseconds >= windowStartedAtMilliseconds + this.policy.windowSeconds * 1_000;
			const windowStartedAt = expired ? requestedAt : current.windowStartedAt;
			const requestCount = expired ? 1 : current.requestCount + 1;
			await database
				.update(campaignRecordUploadRequestThrottleWindows)
				.set({ windowStartedAt, requestCount, updatedAt: requestedAt })
				.where(
					and(
						eq(campaignRecordUploadRequestThrottleWindows.personId, command.personId),
						eq(campaignRecordUploadRequestThrottleWindows.action, command.action)
					)
				);

			return requestCount <= this.policy.maxRequests
				? { allowed: true }
				: {
						allowed: false,
						retryAt: new Date(
							Date.parse(windowStartedAt) + this.policy.windowSeconds * 1_000
						).toISOString()
					};
		});
	}
}

function normalizePolicy(policy: UploadRequestThrottlePolicy): UploadRequestThrottlePolicy {
	if (!Number.isSafeInteger(policy.maxRequests) || policy.maxRequests <= 0) {
		throw new TypeError('maxRequests must be a positive integer.');
	}
	if (!Number.isSafeInteger(policy.windowSeconds) || policy.windowSeconds <= 0) {
		throw new TypeError('windowSeconds must be a positive integer.');
	}
	return { ...policy };
}

function normalizedInstant(value: string): string {
	const milliseconds = Date.parse(value);
	if (!Number.isFinite(milliseconds)) throw new TypeError('requestedAt must be a valid instant.');
	return new Date(milliseconds).toISOString();
}
