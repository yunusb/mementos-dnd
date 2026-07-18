import { authenticatedPerson } from '$lib/modules/membership-and-access/core/domain/entities';
import { authenticatedPersonId } from '$lib/modules/membership-and-access/core/domain/value-objects';
import { createMembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/service';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import { DrizzleCampaignMembershipReader } from './infra/repo-drizzle';
import {
	DrizzleOperatorGrantRepository,
	type BootstrapOperatorAuthorityResult
} from './infra/repo-operator-grants-drizzle';

export const operatorGrantAdminActions = ['bootstrap', 'recover', 'grant', 'revoke'] as const;
export type OperatorGrantAdminAction = (typeof operatorGrantAdminActions)[number];

export interface OperatorGrantAdminCommandInput {
	db: Us001DrizzleDatabase;
	action: OperatorGrantAdminAction;
	actorPersonId: string;
	personId: string;
	now?: string;
}

export interface OperatorGrantAdminCommandOutput {
	ok: boolean;
	action: OperatorGrantAdminAction;
	outcome?: string;
	reason?: string;
	personReference: string;
	actorReference: string;
	revision?: number;
}

export async function runOperatorGrantAdminCommand(
	input: OperatorGrantAdminCommandInput
): Promise<OperatorGrantAdminCommandOutput> {
	const actorPersonId = authenticatedPersonId(input.actorPersonId);
	const personId = authenticatedPersonId(input.personId);
	const repository = new DrizzleOperatorGrantRepository(input.db);
	const now = input.now ?? new Date().toISOString();
	const references = {
		personReference: redactedPersonReference(),
		actorReference: redactedPersonReference()
	};

	if (input.action === 'bootstrap' || input.action === 'recover') {
		return administrativeOutput(
			input.action,
			await repository.bootstrapOperatorAuthority({
				actorPersonId,
				personId,
				occurredAt: now,
				mode: input.action
			}),
			references
		);
	}

	const service = createMembershipAndAccessServiceApi({
		campaignMemberships: new DrizzleCampaignMembershipReader(input.db),
		operatorGrants: repository,
		operatorGrantChanges: repository,
		clock: { now: () => now }
	});
	const command = { actor: authenticatedPerson(actorPersonId), personId };
	const result =
		input.action === 'grant'
			? await service.grantOperatorAuthority(command)
			: await service.revokeOperatorAuthority(command);

	return result.ok
		? {
				ok: true,
				action: input.action,
				outcome: result.outcome,
				...references,
				...(result.grant === null ? {} : { revision: result.grant.revision })
			}
		: {
				ok: false,
				action: input.action,
				reason: result.reason,
				...references
			};
}

export function redactedPersonReference(): '[redacted]' {
	return '[redacted]';
}

function administrativeOutput(
	action: 'bootstrap' | 'recover',
	result: BootstrapOperatorAuthorityResult,
	references: Pick<OperatorGrantAdminCommandOutput, 'personReference' | 'actorReference'>
): OperatorGrantAdminCommandOutput {
	return result.ok
		? {
				ok: true,
				action,
				outcome: result.outcome,
				...references,
				revision: result.grant.revision
			}
		: {
				ok: false,
				action,
				reason: result.reason,
				...references
			};
}
